import test from 'node:test';
import assert from 'node:assert/strict';
import WorldBuilder from '../WorldBuilder.js';

const GRASS = '\u2591\u2591';

function createWorld() {
  const world = new Map();
  const colMap = new Map();
  const builder = new WorldBuilder(world, colMap, 100); // 200 x 200 tiles
  builder.populate();
  return {world, colMap, builder};
}

test('grass grows on about 1 in 30 tiles', () => {
  const {world} = createWorld();
  const share = [...world.values()].filter(tile => tile === GRASS).length / world.size;
  assert.ok(share > 0.025 && share < 0.042, `${share}`);
});

test('grass can be walked on', () => {
  assert.equal(createWorld().colMap.size, 0);
});

test('walls replace grass', () => {
  const {world, colMap, builder} = createWorld();
  const [key] = [...world].find(([, tile]) => tile === GRASS);
  builder.bd(...key.split(',').map(Number));
  assert.equal(world.get(key), '\u2588\u2588');
  assert.ok(colMap.has(key));
});

test('every tile is two characters wide', () => {
  assert.ok([...createWorld().world.values()].every(tile => tile.length === 2));
});

test('the world border has no gaps and leaves the inside alone', () => {
  const {colMap, builder} = createWorld();
  builder.buildBorder();
  for (let i = -101; i <= 101; i++) {
    for (const key of [`${i},101`, `${i},-101`, `101,${i}`, `-101,${i}`]) assert.ok(colMap.has(key), key);
  }
  assert.equal(colMap.size, 4 * 202);
});
