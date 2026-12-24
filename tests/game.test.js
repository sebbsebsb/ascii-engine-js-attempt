// starts the real game (index.js) with a fake browser and plays it by its keys and screen
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fakeLocalStorage } from './helpers.js';

const grid = {textContent: ''};
const leftPanel = {textContent: ''};
const rightPanel = {textContent: ''};
const loadingScreen = {textContent: ''};
let loadingArt;
let onKey;

test.before(async () => {
  let gameReady;
  const ready = new Promise(resolve => gameReady = resolve);
  globalThis.localStorage = fakeLocalStorage();
  globalThis.Audio = class { play() {} };
  globalThis.document = {
    getElementById: id => ({grid, leftPanel, rightPanel, loadingScreen})[id],
    addEventListener: (type, listener) => {
      onKey = listener; // the game is ready
      gameReady();
    }
  };
  globalThis.fetch = async url => ({ok: true, text: () => readFile(new URL(`.${url}`, import.meta.url), 'utf8')});
  
  await import('../index.js');
  setTimeout(() => loadingArt = loadingScreen.textContent, 500);
  await ready;
});

const press = (...keys) => keys.forEach(key => onKey({key}));

test('ascii art shows while loading and is gone when the game starts', () => {
  assert.equal(loadingArt.split('\n').length, 30);
  assert.equal(loadingScreen.textContent, '');
});

test('draws the first frame', () => {
  assert.match(grid.textContent, /HEALTH/);
  assert.match(grid.textContent, /ii/);
  assert.match(grid.textContent, /\u2588\u2588/, 'map walls');
});

test('the view is 33 by 25 tiles with the player in the middle', () => {
  const rows = grid.textContent.split('\n').slice(2, 27); // below the health bar
  assert.ok(rows.every(row => row.length === 33 * 2 + 2));
  assert.equal(rows[12].slice(33, 35), 'ii');
  assert.match(grid.textContent.split('\n')[27], /^ \u2550{66} $/);
});

test('the 9mm is 95% accurate', () => {
  press('e', 's', 'Enter');
  assert.match(grid.textContent, /BERETTA M9 .*ACC:95%/);
  press('Escape', 'w', 'Escape');
});

test('controls can be opened from the main menu', () => {
  press('Escape', 'w', 'Enter'); // the last option
  assert.match(grid.textContent, /CHAMBER \/ UNJAM/);
  press('Escape', 's', 'Escape');
});

test('the inventory warns that the game is still running, the main menu does not', () => {
  press('e');
  assert.match(grid.textContent, /still running/i);
  press('e', 'Escape');
  assert.doesNotMatch(grid.textContent, /still running/i);
  press('Escape');
});

test('side panels show beside the game and hide in menus', () => {
  assert.match(leftPanel.textContent, /PLAYER.*\nHP 140\/153/);
  assert.match(rightPanel.textContent, /WEAPON.*\nBERETTA M9\nMAG 12\/12\nEMPTY CHAMBER$/);
  for (const panel of [leftPanel, rightPanel]) {
    assert.ok(panel.textContent.split('\n').every(line => line.length <= 18));
  }
  for (const key of ['e', 'Escape']) {
    press(key);
    assert.equal(leftPanel.textContent, '', `key ${key}`);
    assert.equal(rightPanel.textContent, '', `key ${key}`);
    press(key);
  }
  assert.match(rightPanel.textContent, /WEAPON/);
});

test('the right panel says when you have no gun', () => {
  const toggleEquipped = ['e', 's', 'Enter', 'Enter', 'Escape', 'Escape'];
  press(...toggleEquipped);
  assert.match(rightPanel.textContent, /UNARMED/);
  press('e', 'Enter', 'Enter', 'Escape', 'Escape');
  assert.match(rightPanel.textContent, /BERETTA M9/);
});

test('save, move, load goes back', () => {
  press('Escape', 'Enter');
  assert.match(grid.textContent, /SAVE GAME[^]*NEW SAVE/);
  press('Enter', 'h', 'e', 'y', 'Enter');
  assert.match(grid.textContent, /MAIN MENU[^]*SAVED "HEY"/);
  press('Escape', 'd');
  assert.match(grid.textContent, /Coords:1,0/);
  press('Escape', 's', 'Enter');
  assert.match(grid.textContent, /LOAD GAME[^]*HEY  \d{4}-\d\d-\d\d \d\d:\d\d/);
  press('Enter');
  assert.match(grid.textContent, /LOADED "HEY"/);
  assert.match(grid.textContent, /Coords:0,0/);
});
