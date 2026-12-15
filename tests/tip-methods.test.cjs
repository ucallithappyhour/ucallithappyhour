const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");

const code = ts.transpileModule(fs.readFileSync("lib/tipMethods.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 }
}).outputText;
const helpers = {};
vm.runInNewContext(code, { exports: helpers, URL });
const { publicTips, tipUrl } = helpers;
const empty = { tip_link: null, tip_type: null };
const setup = { tip_type: "Venmo", tip_link: "@sample-artist" };
const venmo = {
  payment_type: "Venmo", payment_link: "https://venmo.com/u/sample-artist",
  button_text: "Use Venmo", is_active: true
};
const paypal = {
  payment_type: "PayPal", payment_link: "paypal.me/artist", button_text: "", is_active: true
};

test("empty profiles have no tips and setup-only links still open directly", () => {
  assert.equal(publicTips(empty, []).length, 0);
  const choices = publicTips(setup, []);
  assert.equal(choices.length, 1);
  assert.equal(choices[0].url, venmo.payment_link);
});

test("adding PayPal keeps the Venmo entered at setup", () => {
  const choices = publicTips(setup, [paypal]);
  assert.deepEqual(Array.from(choices, x => x.provider), ["Venmo", "PayPal"]);
  assert.equal(choices[1].url, "https://paypal.me/artist");
});

test("respect dashboard order and button text and omit duplicate destinations", () => {
  const choices = publicTips(setup, [paypal, venmo, venmo, { ...venmo, is_active: false }]);
  assert.deepEqual(Array.from(choices, x => x.label), ["PayPal", "Use Venmo"]);
  assert.deepEqual(Object.keys(choices[0]).sort(), ["label", "provider", "url"]);
});

test("a disabled or replaced provider never falls back to the old handle", () => {
  assert.equal(publicTips(setup, [{ ...venmo, is_active: false }]).length, 0);
  const choices = publicTips(setup, [{ ...venmo, payment_link: "@replacement" }]);
  assert.equal(choices.length, 1);
  assert.equal(choices[0].url, "https://venmo.com/u/replacement");
});

test("accept supported profile links and handles, reject unsafe or mismatched links", () => {
  assert.equal(tipUrl("Cash App", "$sample"), "https://cash.app/$sample");
  assert.equal(tipUrl("PayPal", "https://www.paypal.com/paypalme/sample"), "https://www.paypal.com/paypalme/sample");
  assert.equal(tipUrl("Zelle", "https://enroll.zellepay.com/qr-codes?data=example"), "https://enroll.zellepay.com/qr-codes?data=example");
  assert.equal(tipUrl("Other", "tips.example.org/artist"), "https://tips.example.org/artist");
  assert.equal(tipUrl("Venmo", "https://venmo.com.example.org/artist"), "");
  for (const invalid of ["", "javascript:alert(1)", "mailto:artist@example.org", "//example.org", "https://user@example.org", "a bad link"]) {
    assert.equal(tipUrl("Other", invalid), "");
  }
});
