import test from 'node:test';
import assert from 'node:assert/strict';
import Renderer from '../Renderer.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

// one entity from the map at x,0 and the player at 0,0. the gun reaches 10 tiles in a straight line
function createRange(number, x) {
  const game = createGame();
  game.entitiesArray.length = 0;
  new Spawner(game).spawn(x, 0, 'entity', number);
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25, world: new Map()});
  const showsEnemy = () => {
    renderer.draw();
    return /\nENEMY IN RANGE$/.test(screen.rightPanel.textContent);
  };
  return {...game, showsEnemy};
}

test('the weapon panel says when any type of zombie is in range', () => {
  for (const number of ['1', '3', '4']) {
    assert.equal(createRange(number, 10).showsEnemy(), true);
    assert.equal(createRange(number, 11).showsEnemy(), false);
  }
});

test('zombies behind a wall and dead ones do not count', () => {
  const {showsEnemy, colMap, entitiesArray} = createRange('1', 5);
  colMap.set('2,0', true);
  assert.equal(showsEnemy(), false);
  colMap.clear();
  assert.equal(showsEnemy(), true);
  entitiesArray[0].hurt(999);
  assert.equal(showsEnemy(), false);
});

test('cows are not enemies', () => {
  assert.equal(createRange('2', 5).showsEnemy(), false);
});

test('nothing is in range without a gun', () => {
  const {showsEnemy, gun} = createRange('1', 5);
  gun.equipUnequip();
  assert.equal(showsEnemy(), false);
});
