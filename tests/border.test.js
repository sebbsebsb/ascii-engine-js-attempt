import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers.js';

test('you cannot leave the world, not even with super speed', () => {
  const {press, glob} = createGame();
  glob.update({x: 500, y: 0});
  press('d');
  assert.equal(glob.toString(), '500,0');
  glob.update({x: 450, y: 0});
  press('4', 'd');
  assert.equal(glob.toString(), '450,0');
  press('a');
  assert.equal(glob.toString(), '350,0');
});
