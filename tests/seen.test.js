import test from 'node:test';
import assert from 'node:assert/strict';
import Renderer from '../Renderer.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

// entities at these places, the player is at 0,0. seen() is the line in the left panel or undefined
function createWatched(...places) {
  const game = createGame();
  game.entitiesArray.length = 0;
  const spawner = new Spawner(game);
  places.forEach(([x, number = '1']) => spawner.spawn(x, 0, 'entity', number));
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25});
  const seen = () => {
    renderer.draw();
    return screen.leftPanel.textContent.split('\n').find(line => /SEES? YOU/.test(line));
  };
  return {...game, seen};
}

test('the left panel says when a zombie sees you, from as far as it can', () => {
  for (const number of ['1', '3', '4']) {
    assert.equal(createWatched([19, number]).seen(), 'A ZOMBIE SEES YOU!');
    assert.equal(createWatched([20, number]).seen(), undefined);
  }
});

test('it counts them and fits in the panel', () => {
  assert.equal(createWatched([2], [3], [30]).seen(), '2 ZOMBIES SEE YOU');
  assert.ok(createWatched(...Array(99).fill([5])).seen().length <= 18);
});

test('walls block their sight, dead zombies and cows do not count', () => {
  const {seen, colMap, entitiesArray} = createWatched([5], [3, '2']);
  colMap.set('4,0', true);
  assert.equal(seen(), undefined);
  colMap.clear();
  assert.equal(seen(), 'A ZOMBIE SEES YOU!');
  entitiesArray[0].hurt(999);
  assert.equal(seen(), undefined);
});

test('the sound plays when a zombie spots you, but not again while it is after you', t => {
  t.mock.method(Math, 'random', () => 0.5); // no random steps
  const {press, colMap, entitiesArray, audio} = createWatched([15], [14]);
  for (const zombie of entitiesArray) zombie.decideMove = () => {};
  const sounds = () => audio.played.filter(name => name === 'playZombieSees').length;
  colMap.set('5,0', true);
  press('x');
  assert.equal(sounds(), 0, 'behind a wall');
  colMap.clear();
  press('x', 'x');
  assert.equal(sounds(), 1, 'once for both');
  colMap.set('5,0', true);
  press('x');
  colMap.clear();
  press('x');
  assert.equal(sounds(), 1, 'it was still after you');
  entitiesArray[0].investigating = null;
  press('x');
  assert.equal(sounds(), 2, 'it had given up');
});

test('a zombie that only heard you can still spot you', () => {
  const {press, glob, entityHandler, entitiesArray, audio} = createWatched([15]);
  entitiesArray[0].decideMove = () => {};
  entityHandler.makeNoise(glob, 40);
  press('x');
  assert.ok(audio.played.includes('playZombieSees'));
});

test('a shot does not make zombies that are after you spot you again', () => {
  for (const number of ['1', '3', '4']) {
    const {press, colMap, storage, audio, entitiesArray} = createWatched([15, number]);
    entitiesArray[0].decideMove = () => {};
    const sounds = () => audio.played.filter(name => name === 'playZombieSees').length;
    press('E');
    assert.equal(sounds(), 1);
    press('F', 'F');
    assert.equal(sounds(), 1, 'it kept seeing you');
    
    colMap.set('5,0', true);
    press('F');
    storage.save('TEST');
    storage.load(storage.list()[0].key);
    entitiesArray[0].decideMove = () => {};
    assert.ok(entitiesArray[0].investigating.isNoise, 'it goes to the noise');
    colMap.clear();
    press('x');
    assert.equal(sounds(), 1, 'it was still after you');
  }
});
