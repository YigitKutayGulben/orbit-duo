const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { webcrypto } = require('node:crypto');

const page = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
function section(from, to) {
  const a = page.indexOf(from);
  const b = page.indexOf(to, a);
  assert(a >= 0 && b > a);
  return page.slice(a, b);
}
const source = section('function randomIndex(n)', 'function setup(){') +
  section('const clamp=(x,a,b)=>', 'const V=(x,y,z)=>');
const { newGrid, simulate } = new Function('crypto', source +
  ';return {newGrid, simulate}')(webcrypto);

const size = 200;
const grid = newGrid(size);
const expected = Array.from({length: size}, (_, i) => i);
function run() {
  const race = simulate(structuredClone(grid));
  const order = race.order.map(({id, time}) => [race.slots[id], time]);
  assert.deepEqual(order.map(([person]) => person).sort((a, b) => a - b), expected);
  assert(order.every(([, t], i) => Number.isFinite(t) && t > 0 && (!i || t >= order[i - 1][1])));
  return order;
}
assert.deepEqual(run(), run());
console.log('All 200 participants finished once. Replaying the grid reproduced all places and times.');
