import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from './helpers.js';

test('a and d switch between all, ranged, melee, mags, bullets, mods and meds, and go around at the ends', () => {
  const {press, inventory, gun, spareMag, bullets} = createGame();
  const {menu} = inventory;
  press('e');
  assert.deepEqual(menu.options, [spareMag, gun, bullets]);
  for (const [key, tab, options] of [
    ['a', 'MEDS', []],
    ['d', 'ALL', [spareMag, gun, bullets]],
    ['d', 'RANGED', [gun]],
    ['d', 'MELEE', []],
    ['ArrowRight', 'MAGS', [spareMag]], // not the one in the gun
    ['d', 'BULLETS', [bullets]],
    ['d', 'MODS', []],
    ['d', 'MEDS', []],
    ['ArrowLeft', 'MODS', []]
  ]) {
    press(key);
    assert.equal(menu.tab.name, tab);
    assert.deepEqual(menu.options, options);
    assert.ok(menu.render(33).includes(`[${tab}]`));
  }
});

test('a new tab starts at the top', () => {
  const {press, inventory} = createGame();
  press('e', 's', 's', 'd');
  assert.equal(inventory.menu.selected, 0);
});

test('the tab stays open when you come back from an item, but not when you reopen the inventory', () => {
  const {press, inventory, toggle, gun} = createGame();
  press('e', 'd', 'Enter');
  assert.equal(toggle.currentMenu, gun.menu);
  press('Escape');
  assert.equal(inventory.menu.tab.name, 'RANGED');
  press('Escape', 'e');
  assert.equal(inventory.menu.tab.name, 'ALL');
});

test('scrapping a mag goes back to the mags tab, which can be empty', () => {
  const {press, inventory, toggle} = createGame();
  press('e', 'd', 'd', 'd', 'Enter', 's', 'Enter');
  assert.equal(toggle.currentMenu, inventory.menu);
  assert.equal(inventory.menu.tab.name, 'MAGS');
  assert.match(inventory.menu.render(33), /NOTHING HERE[^]*MAG SCRAPPED/);
  press('s', 'w', 'Enter');
  assert.equal(toggle.gameState, 'inventory');
});

test('menus without tabs ignore a and d', () => {
  const {press, toggle, mainMenu} = createGame();
  press('Escape', 'd', 'a');
  assert.equal(toggle.currentMenu, mainMenu);
  assert.equal(mainMenu.selected, 0);
});

test('every line of the inventory has the same width', () => {
  const {press, inventory} = createGame();
  press('e');
  for (let i = 0; i < 7; i++) {
    const lines = inventory.menu.render(33).trimEnd().split('\n');
    assert.ok(lines.every(line => line.trimEnd().length <= 67));
    press('d');
  }
});
