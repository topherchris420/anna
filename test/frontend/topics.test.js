const assert = require("node:assert/strict");
const test = require("node:test");

const topics = require("../../frontend/topics.js");

test("an arXiv code reads as arXiv's own name for it", () => {
  assert.equal(Object.keys(topics.NAMES).length, 155);
  assert.equal(topics.label("cs.RO"), "Robotics");
  assert.equal(topics.full("cs.RO"), "Robotics (cs.RO)");
  assert.equal(topics.name("quant-ph"), "Quantum Physics");
});

test("topics that share a name show the code that tells them apart", () => {
  assert.equal(topics.label("cs.LG"), "Machine Learning (cs.LG)");
  assert.equal(topics.label("stat.ML"), "Machine Learning (stat.ML)");
  const labels = Object.keys(topics.NAMES).map(topics.label);
  assert.equal(new Set(labels).size, labels.length);
});

test("categories from other sources are left as they are", () => {
  for (const value of ["Direct Downloads", "constructor", "toString", ""]) {
    assert.equal(topics.label(value), value);
    assert.equal(topics.full(value), value);
  }
  assert.equal(topics.label(undefined), "");
});
