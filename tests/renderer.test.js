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

// a dead player in a world full of walls
function createDeath() {
  const game = createScreen();
  for (let x = -20; x <= 20; x++) for (let y = -20; y <= 20; y++) game.renderer.world.set(`${x},${y}`, '##');
  game.renderer.draw();
  const height = game.screen.grid.textContent.split('\n').length;
  game.player.hurt(game.player.health);
  game.renderer.draw();
  return {...game, height, lines: () => game.screen.grid.textContent.split('\n')};
}

test('the death screen is a black circle over the game world', () => {
  const {lines, height} = createDeath();
  assert.equal(lines().length, height, 'the game stays in place');
  const text = lines().join('\n');
  assert.equal(text.match(/YOU DIED RIP/g).length, 1);
  assert.equal(text.match(/ESC: LOAD A SAVE/g).length, 1);
  
  const viewport = lines().slice(2, 27);
  assert.ok(viewport.every(line => line.length === 68), 'no line is moved');
  for (const line of viewport) assert.match(line, /^ ########.*######## $/, 'the world is still at the edges');
  // the 9 x 9 tiles in the middle are nearly all black
  const middle = viewport.slice(8, 17).map(line => line.slice(1 + 12 * 2, 1 + 21 * 2)).join('');
  assert.ok((middle.match(/##/g) ?? []).length < 8);
});

test('the death circle stays the same until you are alive again', () => {
  const {lines, renderer, player} = createDeath();
  const before = lines().join('\n');
  renderer.draw();
  assert.equal(lines().join('\n'), before);
  player.health = 10;
  renderer.draw();
  assert.doesNotMatch(lines().join('\n'), /YOU DIED/);
  player.hurt(10);
  renderer.draw();
  assert.notEqual(lines().join('\n'), before);
});

test('dying with the inventory open shows the same death screen', () => {
  const {lines, renderer, toggle} = createDeath();
  const before = lines().join('\n');
  toggle.gameState = 'inventory';
  renderer.draw('inventory');
  assert.equal(lines().join('\n'), before);
});
