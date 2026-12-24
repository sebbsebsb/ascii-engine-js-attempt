import test from 'node:test';
import assert from 'node:assert/strict';
import Cow from '../Cow.js';
import Renderer from '../Renderer.js';
import Vector from '../Vector.js';
import { createGame } from './helpers.js';

// two targets in range: 3 tiles and 6 tiles away
function createSniper() {
  const game = createGame();
  const {gun, entitiesArray, colMap, effects} = game;
  gun.hasVats = true;
  gun.range = 15;
  gun.bulletInChamber = true;
  const far = new Cow(100, new Vector(0, 6), colMap, game.glob, 5);
  entitiesArray.push(far);
  entitiesArray.forEach(entity => entity.decideMove = () => {});
  const says = text => [...effects.values()].some(effect => effect.text === text);
  return {...game, near: entitiesArray[0], far, says};
}

test('only guns with VATS can use it', () => {
  const {press, gun, toggle, says} = createSniper();
  gun.hasVats = false;
  press('V');
  assert.equal(toggle.gameState, 'game');
  assert.ok(says(' V'));
});

test('the game is frozen while aiming', () => {
  const {press, toggle, vats, near, far} = createSniper();
  press('V');
  assert.equal(toggle.gameState, 'vats');
  assert.equal(vats.target, near);
  press('d');
  assert.equal(vats.target, far);
  press('d');
  assert.equal(vats.target, near, 'goes around');
  press('a');
  assert.equal(vats.target, far);
  assert.equal(toggle.tick, 0);
  press('Escape');
  assert.equal(toggle.gameState, 'game');
  assert.equal(toggle.tick, 0);
});

test('firing hits the chosen target, takes a turn and leaves VATS', () => {
  const {press, toggle, near, far} = createSniper();
  press('V', 'd', 'F');
  assert.equal(far.health, 90);
  assert.equal(near.health, 100);
  assert.equal(toggle.tick, 1);
  assert.equal(toggle.gameState, 'game');
});

test('you cannot aim at anything behind a wall', () => {
  const {press, toggle, vats, colMap, near, far, says} = createSniper();
  colMap.set('0,3', true);
  press('V');
  assert.deepEqual(vats.targets, [near]);
  press('Escape');
  near.loc.update(far.loc);
  press('V');
  assert.equal(toggle.gameState, 'game');
  assert.ok(says('NO'));
});

test('the screen marks the target and moves to one that is off screen', () => {
  const game = createSniper();
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25, world: new Map()});
  game.far.loc.update({x: 0, y: 25});
  game.press('V');
  renderer.draw();
  assert.match(screen.grid.textContent, /<>/);
  assert.match(screen.grid.textContent, /ii/);
  assert.match(screen.leftPanel.textContent, /VATS.*\nTARGET 1\/2\nCOW\nHP 100\/100\nDISTANCE 3/);
  assert.ok(screen.leftPanel.textContent.split('\n').every(line => line.length <= 18));
  game.press('d');
  renderer.draw();
  assert.equal(screen.grid.textContent.split('\n')[14].slice(33, 35), '<>', 'in the middle');
});
