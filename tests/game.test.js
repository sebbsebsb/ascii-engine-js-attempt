// starts the real game (index.js) with a fake browser and plays it by its keys and screen
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fakeLocalStorage } from './helpers.js';

const grid = {textContent: ''};
let onKey;

test.before(async () => {
  globalThis.localStorage = fakeLocalStorage();
  globalThis.Audio = class { play() {} };
  globalThis.document = {
    getElementById: () => grid,
    addEventListener: (type, listener) => onKey = listener
  };
  globalThis.fetch = async url => ({text: () => readFile(new URL(`.${url}`, import.meta.url), 'utf8')});
  
  const mapLoaded = new Promise(resolve => {
    const log = console.log;
    console.log = message => {
      if (message !== 'map loaded') return;
      console.log = log;
      setImmediate(resolve); // the first frame is drawn right after this message
    };
  });
  await import('../index.js');
  await mapLoaded;
});

const press = (...keys) => keys.forEach(key => onKey({key}));

test('draws the first frame', () => {
  assert.match(grid.textContent, /HEALTH/);
  assert.match(grid.textContent, /ii/);
  assert.match(grid.textContent, /\u2588\u2588/, 'map walls');
});

test('controls can be opened from the main menu', () => {
  press('Escape', 's', 's', 'Enter');
  assert.match(grid.textContent, /CHAMBER A ROUND/);
  press('Escape', 'w', 'w', 'Escape');
});

test('the inventory warns that the game is still going, the main menu does not', () => {
  press('e');
  assert.match(grid.textContent, /STILL GOING ON/);
  press('e', 'Escape');
  assert.doesNotMatch(grid.textContent, /STILL GOING ON/);
  press('Escape');
});

test('save, move, load goes back', () => {
  press('Escape', 'Enter');
  assert.match(grid.textContent, /GAME SAVED/);
  press('Escape', 'd');
  assert.match(grid.textContent, /Coords:1,0/);
  press('Escape', 's', 'Enter');
  assert.match(grid.textContent, /GAME LOADED/);
  assert.match(grid.textContent, /Coords:0,0/);
});
