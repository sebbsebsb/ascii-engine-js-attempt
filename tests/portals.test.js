import test from 'node:test';
import assert from 'node:assert/strict';
import Renderer from '../Renderer.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

// portals is a list of [x, y, number]
function createPortals(...portals) {
  const game = createGame();
  const spawner = new Spawner(game);
  portals.forEach(([x, y, number]) => spawner.spawn(x, y, 'portal', number));
  return {...game, spawner};
}

test('portals with the same number take you to each other', () => {
  const {press, glob, audio} = createPortals([1, 0, '1'], [50, 50, '1'], [9, 9, '2'], [-50, 9, '2']);
  press('d');
  assert.equal(glob.toString(), '50,50');
  assert.ok(audio.played.includes('play teleport'));
  press('d', 'a');
  assert.equal(glob.toString(), '1,0', 'and back');
});

test('you stay at the other side until you step on a portal again', () => {
  const {press, glob} = createPortals([1, 0, '1'], [50, 50, '1']);
  press('d', '1', 'f');
  assert.equal(glob.toString(), '50,50');
});

test('three portals with the same number go around in a circle', () => {
  const {press, glob} = createPortals([1, 0, '1'], [20, 0, '1'], [40, 0, '1']);
  const visited = [];
  press('d');
  visited.push(glob.toString());
  for (let i = 0; i < 2; i++) {
    press('d', 'a');
    visited.push(glob.toString());
  }
  assert.deepEqual(visited, ['20,0', '40,0', '1,0']);
});

test('a portal without a partner does nothing', () => {
  const {press, glob, effects} = createPortals([1, 0, '1'], [50, 50, '2']);
  press('d');
  assert.equal(glob.toString(), '1,0');
  assert.ok(effects.size > 0, 'it says there is no exit');
});

test('freecam flies over portals', () => {
  const {press, glob} = createPortals([1, 0, '1'], [50, 50, '1']);
  press('v', 'd', 'v');
  assert.equal(glob.toString(), '0,0');
});

test('a portal without a number is skipped', t => {
  const errors = [];
  t.mock.method(console, 'error', message => errors.push(message));
  const {portals} = createPortals([1, 0, ''], [2, 0, undefined]);
  assert.equal(portals.map.size, 0);
  assert.equal(errors.length, 2);
});

test('portals are drawn, also when there is floor under them', () => {
  const game = createPortals([1, 0, '1'], [50, 50, '1']);
  game.builder.buildFloor(1, 0, 'wood');
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  new Renderer({...game, WIDTH: 33, HEIGHT: 25}).draw();
  assert.match(screen.grid.textContent, /ii\(\)/);
});
