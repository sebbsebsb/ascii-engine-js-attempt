import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers.js';

test('a cow next to you does not attack', () => {
  const {entitiesArray, entityHandler, player} = createGame();
  const [cow] = entitiesArray;
  assert.equal(cow.name, 'COW');
  assert.equal(cow.render(), 'oo');
  cow.decideMove = () => {};
  cow.loc.update({x: 1, y: 0});
  const health = player.health;
  entityHandler.update();
  assert.equal(player.health, health);
});
