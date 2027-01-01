const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, imports = {}, clock = Date) {
  const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
  }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, require: name => {
    if (!(name in imports)) throw Error(`Unexpected import ${name}`);
    return imports[name];
  }, Date: clock, Intl, console, process: { env: { SUPABASE_SERVICE_ROLE_KEY: 'test-only' } } });
  return exports;
}
const schedule = load('lib/gigSchedule.ts');
const gig = (id, start_time, end_time, extra = {}) => ({ id, gig_date: '2026-11-10', start_time, end_time, recurring_type: 'One-Time', ...extra });
const shows = [gig(1, '17:00', '19:00'), gig(2, '20:00', '22:00')];
const at = (gigs, time, count = 4) => schedule.upcomingGigOccurrences(gigs, new Date(time), count);

test('same-day selection advances at the end and starts the second show', () => {
  assert.equal(at(shows, '2026-11-10T23:00:00Z')[0].gig.id, 1);
  assert.equal(at(shows, '2026-11-11T00:00:00Z')[0].gig.id, 2);
  assert.equal(at(shows, '2026-11-11T00:30:00Z')[0].isPlaying, false);
  const second = at(shows, '2026-11-11T01:00:00Z')[0];
  assert.equal(second.gig.id, 2); assert.equal(second.isPlaying, true);
  assert.equal(second.occurrenceDate, '2026-11-10');
  assert.equal(at(shows, '2026-11-11T03:00:00Z').length, 0);
});
test('input order does not determine the next show', () => {
  assert.equal(at([...shows].reverse(), '2026-11-10T21:00:00Z')[0].gig.id, 1);
});
test('overnight show retains original occurrence date until end', () => {
  const overnight = [gig(1, '22:00', '02:00')];
  const selected = at(overnight, '2026-11-11T05:30:00Z')[0];
  assert.equal(selected.isPlaying, true); assert.equal(selected.occurrenceDate, '2026-11-10');
  assert.equal(at(overnight, '2026-11-11T07:00:00Z').length, 0);
});
test('weekly shows advance after ending, including old anchors', () => {
  const weekly = [gig(1, '17:00', '19:00', {gig_date:'2020-11-10',recurring_type:'Weekly'})];
  assert.equal(at(weekly, '2026-11-11T01:00:00Z')[0].occurrenceDate, '2026-11-17');
  assert.equal(at(weekly, '2026-11-10T23:00:00Z')[0].isPlaying, true);
});
test('monthly dates clamp short months without drifting', () => {
  const monthly = [gig(1,'17:00','19:00',{gig_date:'2026-01-31',recurring_type:'Monthly'})];
  assert.equal(at(monthly,'2026-02-01T12:00:00Z')[0].occurrenceDate, '2026-02-28');
  assert.equal(at(monthly,'2026-02-01T12:00:00Z')[1].occurrenceDate, '2026-03-31');
});
test('viewer timezone does not change Eastern selection; summer DST works', () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ['UTC','America/Los_Angeles','Asia/Tokyo']) {
      process.env.TZ = zone;
      assert.equal(at(shows,'2026-11-11T01:30:00Z')[0].gig.id,2);
      assert.equal(at([gig(1,'17:00','19:00',{gig_date:'2026-07-10'})],'2026-07-10T21:00:00Z')[0].isPlaying,true);
    }
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
});
test('single gig, missing times, and invalid dates are handled', () => {
  assert.equal(at([shows[0]],'2026-11-10T23:00:00Z')[0].gig.id,1);
  assert.equal(at([gig(1,null,null)],'2026-11-10T23:00:00Z')[0].isPlaying,false);
  assert.equal(at([gig(1,'17:00','19:00',{gig_date:'2026-02-30'})],'2026-02-01T12:00:00Z').length,0);
});

class FixedDate extends Date {
  constructor(...args) { super(...(args.length ? args : ['2026-11-11T01:30:00Z'])); }
  static now() { return new Date('2026-11-11T01:30:00Z').getTime(); }
}
function mockDatabase(responses, user = {email:'owner@example.com'}) {
  const calls = [];
  const db = { auth: {getUser: async () => ({data:{user},error:null})}, from(table) {
    const operations = [];
    const call = {table, operations}; calls.push(call);
    const chain = {};
    for (const method of ['select','eq','in','insert','update','maybeSingle']) {
      chain[method] = (...args) => {operations.push([method,...args]); return chain;};
    }
    chain.then = (resolve, reject) => {
      const next = responses.shift();
      if (!next) return Promise.reject(Error(`Unexpected database call ${table}`)).then(resolve,reject);
      assert.equal(table,next.table);
      return Promise.resolve({error:null,...next.result}).then(resolve,reject);
    };
    return chain;
  }};
  return {db,calls};
}
function endpoint(file, responses, user) {
  const mock = mockDatabase(responses, user);
  const module = load(file, {
    'next/server': {NextResponse:{json:(body,opts) => ({body,status:opts?.status || 200})}},
    '@supabase/supabase-js': {createClient:() => mock.db},
    '../../../lib/gigSchedule': load('lib/gigSchedule.ts',{},FixedDate)
  },FixedDate);
  return {...mock, post:(body, token='test-token') => module.POST({
    headers: new Headers(token ? {authorization:`Bearer ${token}`} : {}), json: async () => body
  })};
}
const requestBody = {song:'Song',artist:'Band',artist_slug:'brian-quinn',gig_id:2,occurrence_date:'2026-11-10',visitor_id:'visitor',request_type:'tonight'};
const activeGig = {...shows[1],artist_slug:'brian-quinn',allow_requests:true};
const row = (table,data,extra={}) => ({table,result:{data,...extra}});
const occurrence = {status:'active',archive_at:'2026-11-11T05:00:00Z'};

test('disabled gig is rejected even through a direct request', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',{...activeGig,allow_requests:false})]);
  assert.equal((await e.post(requestBody)).status,403);
  assert.equal(e.calls.some(c=>c.operations.some(o=>o[0]==='insert')),false);
});
test('cross-artist gig rejected', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',null)]);
  assert.equal((await e.post(requestBody)).status,400);
});
test('expired first-show link rejected during second show', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',shows[0])]);
  assert.equal((await e.post({...requestBody,gig_id:1})).status,400);
});
test('direct QR request resolves to second gig and preserves occurrence date', async () => {
  const e=endpoint('app/api/song-request/route.ts',[
    row('gigs',shows),row('gigs',activeGig),row('gig_occurrences',occurrence),
    row('song_requests',null,{count:0}),row('song_requests',null)
  ]);
  assert.equal((await e.post({...requestBody,gig_id:null,occurrence_date:null})).status,200);
  const payload=e.calls.at(-1).operations.find(o=>o[0]==='insert')[1];
  assert.equal(payload.gig_id,2);assert.equal(payload.occurrence_date,'2026-11-10');
});
test('new same-day gig creates missing occurrence and accepts the request', async () => {
  const e=endpoint('app/api/song-request/route.ts',[
    row('gigs',activeGig),row('gig_occurrences',null),row('gig_occurrences',null),
    row('gig_occurrences',occurrence),row('song_requests',null,{count:0}),row('song_requests',null)
  ]);
  assert.equal((await e.post(requestBody)).status,200);
  const inserted=e.calls[2].operations.find(o=>o[0]==='insert')[1];
  assert.equal(inserted.gig_id,2); assert.equal(inserted.occurrence_date,'2026-11-10');
  assert.equal(inserted.start_time,'20:00'); assert.equal(inserted.end_time,'22:00');
});
test('concurrent occurrence creation reloads the existing record', async () => {
  const e=endpoint('app/api/song-request/route.ts',[
    row('gigs',activeGig),row('gig_occurrences',null),
    row('gig_occurrences',null,{error:{code:'23505'}}),row('gig_occurrences',occurrence),
    row('song_requests',null,{count:0}),row('song_requests',null)
  ]);
  assert.equal((await e.post(requestBody)).status,200);
});
test('unscheduled dates cannot create occurrence records', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',activeGig)]);
  assert.equal((await e.post({...requestBody,occurrence_date:'2026-11-11'})).status,400);
  assert.equal(e.calls.length,1);
});
test('creation failure does not insert a song request', async () => {
  const e=endpoint('app/api/song-request/route.ts',[
    row('gigs',activeGig),row('gig_occurrences',null),row('gig_occurrences',null,{error:{code:'42501'}})
  ]);
  assert.equal((await e.post(requestBody)).status,500);
  assert.equal(e.calls.some(c=>c.table==='song_requests'),false);
});
test('archived occurrences are never reopened by a request', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',activeGig),row('gig_occurrences',{...occurrence,status:'archived'})]);
  assert.equal((await e.post(requestBody)).status,400); assert.equal(e.calls.length,2);
});
test('recurrence validation accepts actual weekly/monthly dates only', () => {
  assert.equal(schedule.isScheduledOccurrence({...shows[0],recurring_type:'Weekly'},'2026-11-17'),true);
  assert.equal(schedule.isScheduledOccurrence({...shows[0],recurring_type:'Weekly'},'2026-11-18'),false);
  assert.equal(schedule.isScheduledOccurrence({...shows[0],gig_date:'2026-01-31',recurring_type:'Monthly'},'2026-02-28'),true);
  assert.equal(schedule.isScheduledOccurrence(shows[0],'2026-02-30'),false);
});
test('three request limit remains enforced per occurrence', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',activeGig),row('gig_occurrences',occurrence),row('song_requests',null,{count:3})]);
  assert.equal((await e.post(requestBody)).status,429);
});
test('general future suggestions remain available without a gig', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('song_requests',null)]);
  assert.equal((await e.post({...requestBody,request_type:'future',gig_id:null,occurrence_date:null})).status,200);
});
test('status updates require a login', async () => {
  const e=endpoint('app/api/song-request-status/route.ts',[]);
  assert.equal((await e.post({ids:[1],status:'played'},null)).status,401);assert.equal(e.calls.length,0);
});
test('status updates reject another artists request without writing', async () => {
  const e=endpoint('app/api/song-request-status/route.ts',[row('artists',[{artist_slug:'brian-quinn'}]),row('song_requests',[{id:1,artist_slug:'someone-else'}])]);
  assert.equal((await e.post({ids:[1],status:'played'})).status,403);
  assert.equal(e.calls.some(c=>c.operations.some(o=>o[0]==='update')),false);
});
test('owner can update requests, including existing playlist workflow', async () => {
  for (const status of ['played','skipped','reviewed','added_to_playlist']) {
    const e=endpoint('app/api/song-request-status/route.ts',[row('artists',[{artist_slug:'brian-quinn'}]),row('song_requests',[{id:1,artist_slug:'brian-quinn'}]),row('song_requests',null)]);
    assert.equal((await e.post({ids:[1],status})).status,200);
    assert.ok(e.calls.at(-1).operations.some(o=>o[0]==='in' && o[1]==='artist_slug'));
  }
});

test('recurring gigs skip consecutive dates and continue the original series', () => {
  const weekly = {...shows[0], recurring_type:'Weekly', excluded_dates:['2026-11-10','2026-11-17','2026-11-24','2026-12-01','2026-12-08']};
  assert.equal(at([weekly],'2026-11-10T12:00:00Z',1)[0].occurrenceDate,'2026-12-15');
  assert.equal(schedule.isScheduledOccurrence(weekly,'2026-11-17'),false);
  assert.equal(schedule.isScheduledOccurrence(weekly,'2026-12-15'),true);
  assert.equal(at([{...weekly,excluded_dates:[]}],'2026-11-10T12:00:00Z',1)[0].occurrenceDate,'2026-11-10');
});
test('monthly exceptions preserve the anchored date and validate input', () => {
  const monthly = {...shows[0],gig_date:'2026-01-31',recurring_type:'Monthly',excluded_dates:['2026-02-28']};
  assert.equal(at([monthly],'2026-02-01T12:00:00Z',1)[0].occurrenceDate,'2026-03-31');
  assert.equal(schedule.validExcludedDates('2026-01-31','Monthly',['2026-02-28','2026-03-30','2026-02-28']).join(','),'2026-02-28');
  assert.equal(schedule.validExcludedDates('2026-01-31','One-Time',['2026-01-31']).length,0);
});
test('direct song request for a skipped occurrence is rejected before inserting data', async () => {
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',{...activeGig,recurring_type:'Weekly',excluded_dates:['2026-11-10']})]);
  assert.equal((await e.post(requestBody)).status,400);
  assert.equal(e.calls.length,1);
});


test('tonight includes same-day pre-show and overnight live, but excludes future dates', () => {
  const now = new Date('2026-11-10T16:00:00Z');
  assert.equal(schedule.isTonightOccurrence(at(shows, now)[0], now), true);
  const tomorrow = {...shows[0], gig_date:'2026-11-11'};
  assert.equal(schedule.isTonightOccurrence(at([tomorrow], now)[0], now), false);
  assert.equal(schedule.isTonightOccurrence(null, now), false);
  const midnight = new Date('2026-11-11T05:30:00Z');
  assert.equal(schedule.isTonightOccurrence(at([gig(1,'22:00','02:00')],midnight)[0],midnight),true);
});
test('a direct tonight request cannot target a future gig', async () => {
  const future = {...activeGig,gig_date:'2026-11-12'};
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',[future])]);
  assert.equal((await e.post({...requestBody,gig_id:null,occurrence_date:null})).status,400);
  assert.equal(e.calls.length,1);
});
test('explicit future gig cannot be submitted as tonight, but future request works', async () => {
  const future={...activeGig,gig_date:'2026-11-12'};
  const body={...requestBody,occurrence_date:'2026-11-12'};
  const e=endpoint('app/api/song-request/route.ts',[row('gigs',future)]);
  assert.equal((await e.post(body)).status,400);
  assert.equal(e.calls.length,1);
  const allowed=endpoint('app/api/song-request/route.ts',[row('gigs',future),row('gig_occurrences',{status:'active',archive_at:null}),row('song_requests',null)]);
  assert.equal((await allowed.post({...body,request_type:'future'})).status,200);
});

test('every other Wednesday preserves the original two-week cadence', () => {
  const g = gig(1,'17:00','19:00',{gig_date:'2027-01-06',recurring_type:'Every Other Week'});
  assert.equal(at([g],'2027-01-05T12:00:00Z',3).map(x=>x.occurrenceDate).join(','),'2027-01-06,2027-01-20,2027-02-03');
  assert.equal(schedule.isScheduledOccurrence(g,'2027-01-13'),false);
  assert.equal(schedule.isScheduledOccurrence(g,'2027-01-20'),true);
});
test('first Saturday, third Friday, last Sunday and custom frequency', () => {
  for (const [anchor,rule,expected] of [
    ['2027-01-02','Monthly: First Saturday','2027-01-02,2027-02-06,2027-03-06'],
    ['2027-01-15','Monthly: Third Friday','2027-01-15,2027-02-19,2027-03-19'],
    ['2027-01-31','Monthly: Last Sunday','2027-01-31,2027-02-28,2027-03-28'],
    ['2027-01-06','Every 3 weeks','2027-01-06,2027-01-27,2027-02-17'],
    ['2027-01-31','Every 2 months','2027-01-31,2027-03-31,2027-05-31']
  ]) {
    const g = gig(1,'17:00','19:00',{gig_date:anchor,recurring_type:rule});
    const dates = at([g],'2027-01-01T12:00:00Z',3).map(x=>x.occurrenceDate);
    assert.equal(dates.join(','),expected);
    assert.ok(dates.every(d=>schedule.isScheduledOccurrence(g,d)));
    assert.equal(schedule.recurrenceError(anchor,rule),'');
  }
});
test('end date is inclusive; exceptions skip and restoring keeps the cadence', () => {
  const g = gig(1,'17:00','19:00',{gig_date:'2027-01-02',recurring_type:'Monthly: First Saturday · Ends 2027-03-06',excluded_dates:['2027-02-06']});
  assert.equal(at([g],'2027-01-01T12:00:00Z',4).map(x=>x.occurrenceDate).join(','),'2027-01-02,2027-03-06');
  assert.equal(schedule.isScheduledOccurrence(g,'2027-02-06'),false);
  assert.equal(schedule.isScheduledOccurrence(g,'2027-04-03'),false);
  assert.equal(at([{...g,excluded_dates:[]}],'2027-01-01T12:00:00Z',4).map(x=>x.occurrenceDate).join(','),'2027-01-02,2027-02-06,2027-03-06');
  assert.equal(schedule.validExcludedDates(g.gig_date,g.recurring_type,['2027-02-06','2027-02-13','2027-04-03']).join(','),'2027-02-06');
  assert.ok(schedule.recurrenceError('2027-01-09','Monthly: First Saturday'));
  assert.ok(schedule.recurrenceError('2027-01-02','Weekly · Ends 2027-01-01'));
  assert.equal(at([g],'2027-04-03T12:00:00Z').length,0);
});

test('song requests honor the new cadence and end date', async () => {
  const recurring={...activeGig,gig_date:'2026-11-03',recurring_type:'Every Other Week · Ends 2026-11-17'};
  for (const date of ['2026-11-10','2026-12-01']) {
    const denied=endpoint('app/api/song-request/route.ts',[row('gigs',recurring)]);
    assert.equal((await denied.post({...requestBody,occurrence_date:date,request_type:'future'})).status,400);
    assert.equal(denied.calls.length,1);
  }
  const allowed=endpoint('app/api/song-request/route.ts',[row('gigs',recurring),row('gig_occurrences',{status:'active',archive_at:null}),row('song_requests',null)]);
  assert.equal((await allowed.post({...requestBody,occurrence_date:'2026-11-17',request_type:'future'})).status,200);
});
