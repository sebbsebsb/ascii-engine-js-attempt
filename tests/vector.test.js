import test from 'node:test';
import assert from 'node:assert/strict';
import Vector from '../Vector.js';

test('tryMove moves into free space and is blocked by walls', () => {
  const position = new Vector(0, 0);
  const walls = new Map([['1,0', true]]);
  
  assert.equal(position.tryMove(new Vector(1, 0), walls), false);
  assert.equal(position.toString(), '0,0');
  assert.equal(position.tryMove(new Vector(0, 1), walls), true);
  assert.equal(position.toString(), '0,1');
});

test('distAvg is the same both ways and leaves the vectors alone', () => {
  const a = new Vector(-2, 5);
  const b = new Vector(4, 1);
  
  assert.equal(a.distAvg(b), 5);
  assert.equal(b.distAvg(a), 5);
  assert.equal(a.toString(), '-2,5');
  assert.equal(b.toString(), '4,1');
});

test('getDirection points one step toward the target', () => {
  assert.equal(new Vector(0, 0).getDirection(new Vector(9, -3)).toString(), '1,-1');
  assert.equal(new Vector(2, 2).getDirection(new Vector(2, 2)).toString(), '0,0');
});

test('getLineVectors includes both ends', () => {
  const line = new Vector(0, 0).getLineVectors(new Vector(-3, 1)).map(String);
  assert.equal(line[0], '0,0');
  assert.equal(line.at(-1), '-3,1');
  assert.equal(line.length, 4);
});
