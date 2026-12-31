// Engine tests: stub the "obsidian" module, then load the built main.js.
const Module = require("module");
const orig = Module._load;
Module._load = function (req, ...rest) {
  if (req === "obsidian") return { Plugin: class {}, ItemView: class {}, Notice: class {} };
  return orig.call(this, req, ...rest);
};
const assert = require("assert");
const e = require("./main.js")._engine;
assert(e, "engine export present");
assert.strictEqual(e.stateValue(e.setValue(e.emptyState(), 12345)), 12345);
assert.strictEqual(e.stateValue(e.setValue(e.emptyState(), 987654321)), 987654321);
let s = e.toggleUpper(e.emptyState(), 12); s = e.setLower(s, 12, 3);
assert.strictEqual(e.stateValue(s), 8);
for (let lvl = 0; lvl < 8; lvl++) {
  const d = e.drill(lvl, () => 0.5);
  assert.strictEqual(d.ans, e.answer(d.a, d.op, d.b), "level " + (lvl + 1));
}
assert.strictEqual(e.flashSeq(3, () => 0.5).length, 3);
console.log("Abacus engine tests PASS");
