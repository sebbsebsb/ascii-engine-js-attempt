import test from 'node:test';
import assert from 'node:assert/strict';
import Mag from '../Mag.js';
import Renderer from '../Renderer.js';
import { createGame } from './helpers.js';

function createScreen() {
  const game = createGame();
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25, world: new Map()});
  return {...game, screen, renderer};
}

test('items on the ground are drawn, even on top of a body', () => {
  const {renderer, screen, groundItems, items, itemConfig} = createScreen();
  items.set('1,0', 'XX');
  groundItems.place('1,0', new Mag([], itemConfig, '9mm', 30, 7));
  renderer.draw();
  assert.match(screen.grid.textContent, /ii\[\]/);
});

test('turning debug mode off keeps the screen the same height, so the game stays in place', () => {
  const {renderer, screen, toggle} = createScreen();
  const countLines = () => {
    renderer.draw();
    return screen.grid.textContent.split('\n').length;
  };
  toggle.debug = true;
  const height = countLines();
  toggle.debug = false;
  assert.equal(countLines(), height);
  assert.doesNotMatch(screen.grid.textContent, /Coords/);
});

test('the left panel shows what you are standing on', () => {
  const {renderer, screen, groundItems, itemConfig} = createScreen();
  renderer.draw();
  assert.doesNotMatch(screen.leftPanel.textContent, /GROUND/);
  groundItems.place('0,0', new Mag([], itemConfig, '9mm', 30, 7));
  renderer.draw();
  assert.match(screen.leftPanel.textContent, /ON THE GROUND:\n9mm MAG 7\/30\nF TO PICK UP$/);
});
