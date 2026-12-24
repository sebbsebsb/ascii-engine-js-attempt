import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers.js';

test('the tilde key does the same as escape, with or without shift', () => {
  for (const key of ['`', '~']) {
    const {press, toggle, player} = createGame();
    press(key);
    assert.equal(toggle.gameState, 'mainMenu');
    press(key);
    assert.equal(toggle.gameState, 'game');
    press('e', 'Enter', key);
    assert.equal(toggle.gameState, 'inventory');
    press(key);
    assert.equal(toggle.gameState, 'game');
    
    player.hurt(999);
    press(key);
    assert.equal(toggle.gameState, 'mainMenu', 'also when dead');
  }
});
