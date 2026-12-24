import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers.js';

test('the main menu freezes the game, including opening and closing it', () => {
  const {press, toggle, entityHandler} = createGame();
  let turns = 0;
  entityHandler.update = () => { turns++; };
  
  press('Escape', 's', 'w', 'x', 'Escape');
  assert.equal(toggle.gameState, 'game');
  assert.equal(toggle.tick, 0);
  assert.equal(turns, 0);
});

test('the game keeps going in the inventory', () => {
  const {press, toggle, entityHandler} = createGame();
  let turns = 0;
  entityHandler.update = () => { turns++; };
  
  press('e', 's', 'w');
  assert.equal(toggle.gameState, 'inventory');
  assert.equal(toggle.tick, 3);
  assert.equal(turns, 3);
});

test('menus are ready before the next frame is drawn', () => {
  const {press, toggle, mainMenu, inventory} = createGame();
  press('Escape');
  assert.equal(toggle.currentMenu, mainMenu);
  press('Escape', 'e');
  assert.equal(toggle.currentMenu, inventory.menu);
});

test('leaving the controls screen goes back to the main menu', () => {
  const {press, toggle} = createGame();
  for (const key of ['Enter', ' ', 'Escape', 'e']) {
    press('Escape');
    toggle.gameState = 'controls';
    press(key);
    assert.equal(toggle.gameState, 'mainMenu', `key "${key}"`);
    press('Escape');
  }
});

test('only the main menu works when dead', () => {
  const {press, toggle, player, glob} = createGame();
  player.hurt(999);
  press('d', 'e', 'v', 'F');
  assert.equal(glob.toString(), '0,0');
  assert.equal(toggle.gameState, 'game');
  assert.equal(toggle.tick, 0);
  press('Escape');
  assert.equal(toggle.gameState, 'mainMenu');
});

test('shift + r with no mag in the gun does not crash', () => {
  const {press, gun, spareMag} = createGame();
  gun.mag = null;
  press('R');
  assert.equal(gun.mag, spareMag);
});

test('r restarts the game, but only when dead and not in the main menu', () => {
  const {press, player, restarts} = createGame();
  press('r', 'R');
  assert.equal(restarts.length, 0, 'alive');
  player.hurt(999);
  press('Escape', 'r');
  assert.equal(restarts.length, 0, 'in the main menu');
  press('Escape', 'r', 'R');
  assert.equal(restarts.length, 2);
});
