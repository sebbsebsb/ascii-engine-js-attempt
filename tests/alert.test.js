import test from 'node:test';
import assert from 'node:assert/strict';
import Renderer from '../Renderer.js';
import Spawner from '../Spawner.js';
import Vector from '../Vector.js';
import { createGame } from './helpers.js';

// zombies is a list of [x, y], the player is at 0,0
function createAlert(...zombies) {
  const game = createGame();
  game.entitiesArray.length = 0;
  const spawner = new Spawner(game);
  zombies.forEach(([x, y]) => spawner.spawn(x, y, 'entity', '1'));
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25, world: new Map()});
  const panel = () => {
    renderer.draw();
    return screen.leftPanel.textContent;
  };
  return {...game, spawner, panel};
}

test('warns about zombies that heard a noise near you, and how far the nearest is', () => {
  const {panel, entityHandler, glob} = createAlert([30, 0], [0, -20], [200, 0]);
  assert.doesNotMatch(panel(), /DANGER/);
  entityHandler.makeNoise(glob, 40);
  assert.match(panel(), /DANGER[^]*\n2 ZOMBIES COMING\nNEAREST: 20 TILES$/, 'the third is too far away to hear it');
});

test('one zombie is not plural', () => {
  const {panel, entityHandler, glob} = createAlert([30, 0]);
  entityHandler.makeNoise(glob, 40);
  assert.match(panel(), /\n1 ZOMBIE COMING\n/);
});

test('no warning when the noise was somewhere else, until you go near it', () => {
  const {panel, entityHandler, glob} = createAlert([30, 0]);
  entityHandler.makeNoise(new Vector(16, 0), 40);
  assert.doesNotMatch(panel(), /DANGER/);
  glob.update({x: 1, y: 0});
  assert.match(panel(), /DANGER/);
});

test('the warning ends when they are dead, gave up or only saw you', () => {
  const {panel, entityHandler, entitiesArray, glob} = createAlert([30, 0]);
  const [zombie] = entitiesArray;
  entityHandler.makeNoise(glob, 40);
  const {investigating} = zombie;
  zombie.investigating = null;
  assert.doesNotMatch(panel(), /DANGER/);
  zombie.investigating = {...investigating, isNoise: false};
  assert.doesNotMatch(panel(), /DANGER/);
  zombie.investigating = investigating;
  assert.match(panel(), /DANGER/);
  zombie.hurt(999);
  assert.doesNotMatch(panel(), /DANGER/);
});

test('cows are never in the warning, and every line fits in the panel', () => {
  const {panel, entityHandler, glob, spawner} = createAlert(...Array.from({length: 150}, (_, i) => [40, i % 40]));
  spawner.spawn(5, 5, 'entity', '2');
  entityHandler.makeNoise(glob, 40);
  assert.match(panel(), /\n150 ZOMBIES COMING\nNEAREST: 40 TILES$/);
  assert.ok(panel().split('\n').every(line => line.length <= 18));
});
