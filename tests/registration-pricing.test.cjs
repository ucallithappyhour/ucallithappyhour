const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, imports = {}, instant = '2026-12-02T17:00:00Z') {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [instant])); }
    static now() { return Date.parse(instant); }
  }
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, {
    exports,
    require(name) {
      if (!(name in imports)) throw Error(`Unexpected import ${name}`);
      return imports[name];
    },
    Date: FixedDate,
    crypto: { randomUUID: () => 'test-token' },
    console: { log() {}, error() {} },
    process: { env: { STRIPE_SECRET_KEY: 'test-only', STRIPE_WEBHOOK_SECRET: 'test-only', RESEND_API_KEY: 'test-only' } }
  });
  return exports;
}
const pricing = load('lib/registrationPricing.ts');
const quote = (at, ref = '', agent = '') => pricing.getRegistrationPricing(ref, agent, Date.parse(at));
const response = { NextResponse: { json: (body, options) => ({ body, status: options?.status || 200 }) } };

test('Cyber Week begins Sunday and ends after Saturday night, in Eastern time', () => {
  assert.equal(quote('2026-11-29T04:59:59.999Z').setupFee, 99);
  assert.equal(quote('2026-11-29T05:00:00Z').setupFee, 50);
  assert.equal(quote('2026-12-05T05:00:00Z').setupFee, 50);
  assert.equal(quote('2026-12-06T04:59:59.999Z').setupFee, 50);
  assert.equal(quote('2026-12-06T05:00:00Z').setupFee, 99);
});

test('everyone gets $50 during the sale without stacking referral discounts', () => {
  for (const [ref, agent] of [['', ''], ['ARTIST20', ''], ['', 'AGENT25'], ['ARTIST20', 'AGENT25']]) {
    const offer = quote('2026-12-02T17:00:00Z', ref, agent);
    assert.equal(offer.setupFee, 50);
    assert.equal(offer.setupAmount, 5000);
    assert.equal(offer.discountType, 'cyber_week');
    assert.equal(offer.savings, 49);
  }
});

test('standard and referral prices resume at expiry', () => {
  assert.equal(quote('2026-12-06T05:00:00Z').setupFee, 99);
  assert.equal(quote('2026-12-06T05:00:00Z', 'ARTIST20').setupFee, 79);
  assert.equal(quote('2026-12-06T05:00:00Z', '', 'AGENT25').setupFee, 74);
  assert.equal(quote('2026-12-06T05:00:00Z', 'ARTIST20', 'AGENT25').setupFee, 74);
});

function checkout(instant) {
  const calls = [];
  class Stripe {
    checkout = { sessions: { create: async value => { calls.push(value); return { url: 'https://checkout.stripe.com/test-only' }; } } };
  }
  const api = load('app/api/create-checkout-session/route.ts', {
    'next/server': response, stripe: Stripe,
    '../../../lib/registrationPricing': load('lib/registrationPricing.ts', {}, instant)
  }, instant);
  return { calls, post: body => api.POST({ json: async () => body }) };
}

test('checkout charges 5,000 cents for normal, artist and agent registrations', async () => {
  for (const referral of [{}, {referredBy: 'ARTIST20'}, {referringAgent: 'AGENT25'}]) {
    const api = checkout('2026-12-02T17:00:00Z');
    const result = await api.post({ registrationId: 123, email: 'test@example.invalid', expectedSetupFee: 50, setupAmount: 1, ...referral });
    assert.equal(result.status, 200);
    assert.equal(api.calls[0].line_items[0].price_data.unit_amount, 5000);
    assert.equal(api.calls[0].metadata.setup_amount, '5000');
    assert.equal(api.calls[0].metadata.discount_type, 'cyber_week');
    assert.equal(api.calls[0].metadata.referred_by, referral.referredBy || '');
    assert.equal(api.calls[0].metadata.referring_agent, referral.referringAgent || '');
  }
});

test('checkout blocks a stale $50 quote at expiry instead of silently charging $99', async () => {
  const api = checkout('2026-12-06T05:00:00Z');
  const result = await api.post({ registrationId: 123, expectedSetupFee: 50 });
  assert.equal(result.status, 409);
  assert.match(result.body.error, /\$99/);
  assert.equal(api.calls.length, 0);
  const accepted = await api.post({ registrationId: 123, expectedSetupFee: 99 });
  assert.equal(accepted.status, 200);
  assert.equal(api.calls[0].line_items[0].price_data.unit_amount, 9900);
});

function database(responses) {
  const calls = [];
  return { calls, db: { from(table) {
    const operations = [];
    calls.push({table, operations});
    const chain = {};
    for (const method of ['select', 'eq', 'insert', 'update', 'maybeSingle']) {
      chain[method] = (...args) => { operations.push([method, ...args]); return chain; };
    }
    chain.then = (resolve, reject) => {
      const item = responses.shift();
      if (!item) return Promise.reject(Error(`Unexpected query on ${table}`)).then(resolve, reject);
      assert.equal(table, item.table);
      return Promise.resolve({error: null, ...item.result}).then(resolve, reject);
    };
    return chain;
  } } };
}
class Resend { emails = { send: async () => ({data: {id: 'test-only'}}) }; }

test('registration saves the $50 fee and rejects an expired price before inserting', async () => {
  const saved = database([{table: 'artist_registrations', result: {data: [{id: 123}]}}]);
  const api = load('app/api/register/route.ts', {
    'next/server': response, resend: {Resend}, '../../../lib/supabaseAdmin': {supabaseAdmin: saved.db},
    '../../../lib/registrationPricing': pricing
  });
  const result = await api.POST({json: async () => ({artistName: 'Test Only', contactName: 'Test', email: 'test@example.invalid', expectedSetupFee: 50})});
  assert.equal(result.status, 200);
  assert.equal(saved.calls[0].operations.find(op => op[0] === 'insert')[1].setup_fee, 50);
  assert.equal(result.body.setupFee, 50);

  const expired = database([]);
  const expiredApi = load('app/api/register/route.ts', {
    'next/server': response, resend: {Resend}, '../../../lib/supabaseAdmin': {supabaseAdmin: expired.db},
    '../../../lib/registrationPricing': load('lib/registrationPricing.ts', {}, '2026-12-06T05:00:00Z')
  });
  const stale = await expiredApi.POST({json: async () => ({expectedSetupFee: 50})});
  assert.equal(stale.status, 409);
  assert.equal(expired.calls.length, 0);
});

test('payment confirmation preserves the amount actually paid after the offer ends', async () => {
  const session = {id: 'cs_test_only', payment_status: 'paid', amount_total: 5000, currency: 'usd', metadata: {registration_id: '123'}};
  const mock = database([
    {table: 'artist_registrations', result: {data: {id: 123, artist_name: 'Test Only', setup_fee: 99, status: 'unpaid'}}},
    {table: 'artist_registrations', result: {}},
    {table: 'artists', result: {data: {artist_slug: 'test-only'}}},
    {table: 'artist_registrations', result: {}}
  ]);
  class Stripe { webhooks = {constructEvent: () => ({type: 'checkout.session.completed', data: {object: session}})}; }
  const api = load('app/api/stripe-webhook/route.ts', {
    'next/server': response, stripe: Stripe, resend: {Resend},
    '../../../lib/supabaseAdmin': {supabaseAdmin: mock.db},
    '../../../lib/registrationPricing': load('lib/registrationPricing.ts', {}, '2026-12-07T12:00:00Z')
  }, '2026-12-07T12:00:00Z');
  const result = await api.POST({text: async () => 'signed-test-payload', headers: new Headers({'stripe-signature': 'test-only'})});
  assert.equal(result.status, 200);
  const updates = mock.calls.flatMap(call => call.operations.filter(op => op[0] === 'update').map(op => op[1]));
  assert.equal(updates.length, 2);
  assert.ok(updates.every(value => value.setup_fee === 50));
});

test('payment amounts are validated and existing referral payments retain their actual price', () => {
  for (const amount of [5000, 7400, 7900, 9900]) {
    assert.equal(pricing.getPaidRegistrationFee({payment_status: 'paid', amount_total: amount, currency: 'usd'}), amount / 100);
  }
  for (const amount of [null, 0, -1, 50.5]) {
    assert.throws(() => pricing.getPaidRegistrationFee({payment_status: 'paid', amount_total: amount, currency: 'usd'}));
  }
  assert.throws(() => pricing.getPaidRegistrationFee({payment_status: 'unpaid', amount_total: 5000, currency: 'usd'}));
});

test('Christmas pricing is $74 from December 21 through Christmas Day Eastern time', () => {
  assert.equal(quote('2026-12-21T04:59:59.999Z').setupFee, 99);
  for (const [ref, agent] of [['', ''], ['ARTIST20', ''], ['', 'AGENT25'], ['ARTIST20', 'AGENT25']]) {
    for (const instant of ['2026-12-21T05:00:00Z', '2026-12-26T04:59:59.999Z']) {
      const offer = quote(instant, ref, agent);
      assert.equal(offer.setupFee, 74);
      assert.equal(offer.setupAmount, 7400);
      assert.equal(offer.savings, 25);
      assert.equal(offer.discountType, 'christmas');
      assert.equal(offer.isChristmas, true);
    }
  }
  assert.equal(quote('2026-12-26T05:00:00Z').setupFee, 99);
  assert.equal(quote('2026-12-26T05:00:00Z', 'ARTIST20').setupFee, 79);
  assert.equal(quote('2026-12-26T05:00:00Z', '', 'AGENT25').setupFee, 74);
});

test('Christmas checkout charges exactly 7,400 cents and preserves referral attribution', async () => {
  for (const referral of [{}, {referredBy: 'ARTIST20'}, {referringAgent: 'AGENT25'}]) {
    const api = checkout('2026-12-21T17:00:00Z');
    const result = await api.post({registrationId: 123, expectedSetupFee: 74, ...referral});
    assert.equal(result.status, 200);
    assert.equal(api.calls[0].line_items[0].price_data.unit_amount, 7400);
    assert.equal(api.calls[0].metadata.discount_type, 'christmas');
    assert.equal(api.calls[0].metadata.referred_by, referral.referredBy || '');
    assert.equal(api.calls[0].metadata.referring_agent, referral.referringAgent || '');
  }
  const expired = checkout('2026-12-26T05:00:00Z');
  assert.equal((await expired.post({registrationId: 123, expectedSetupFee: 74})).status, 409);
  assert.equal(expired.calls.length, 0);
});
