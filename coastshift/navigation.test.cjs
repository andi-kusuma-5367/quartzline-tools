const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

// Street guidance is pure. Supply the same planar distance and heading conventions
// as the game without requiring a copy of the large input HTML or a WebGL device.
const next = runInNewContext(readFileSync(join(__dirname, 'street.js'), 'utf8') + '\nnextTurn13', {
  abs: Math.abs, atan: Math.atan2,
  ad: (a, b) => Math.atan2(Math.sin(a-b), Math.cos(a-b)),
  dist: (a, b) => Math.hypot(a.x-b.x, a.z-b.z)
});
const p = (x, z) => ({ x, z });
const center = (x, z) => ({ x, z, edge: {} });

test('first turn ignores the car to centre-line projection', () => {
  const path = [p(363.3,303), center(360,303), p(360,240), p(240,240), center(0,-737), p(3.3,-737)];
  assert.deepEqual([...next(path,0,1407)], ['↰','Left','63 m']);
});
test('straight intersections accumulate, repeated vertices do not introduce turns', () => {
  const path = [p(2,8),center(0,8),p(0,0),p(0,0),p(0,-120),center(80,-120),p(80,-124)];
  assert.deepEqual([...next(path,0,214)], ['↱','Right','128 m']);
});
test('same-road goal does not turn to the pavement, including short approaches', () => {
  const path = [p(3,90),center(0,90),center(0,10),p(-14,10)];
  assert.deepEqual([...next(path,0,97)], ['↑','Ahead','80 m']);
  assert.equal(next([p(0,12),p(0,0)],0,12)[1], 'Arriving');
});
test('reverse heading and missing destinations are explicit', () => {
  assert.equal(next([p(0,0),p(0,52)],0,52)[1], 'U-turn');
  assert.equal(next([],0,0),null);
});
