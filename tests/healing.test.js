import test from 'node:test';
import assert from 'node:assert/strict';
import Healing from '../Healing.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

// a hurt player (full health is 150) that starts with one healing item from the map
function createHurt(number, health) {
  const game = createGame();
  const spawner = new Spawner(game);
  spawner.spawn(0, 0, 'start', number);
  game.player.health = health;
  const openMeds = () => game.press('e', 'd', 'd', 'd', 'd', 'd', 'd');
  const countMeds = () => game.invArr.filter(item => item instanceof Healing).length;
  return {...game, spawner, openMeds, countMeds};
}

test('a bandage heals 50% and a med kit 100%, and they are used up', () => {
  for (const [number, name, health] of [['18', 'BANDAGE', 85], ['19', 'MED KIT', 150]]) {
    const {press, player, inventory, openMeds, countMeds} = createHurt(number, 10);
    openMeds();
    assert.equal(inventory.menu.tab.name, 'MEDS');
    assert.equal(inventory.menu.options[0].getShortName(), name);
    press('Enter');
    assert.equal(player.health, health);
    assert.equal(countMeds(), 0);
    assert.equal(inventory.menu.message, `HEALED ${health - 10} HP, NOW ${health}/150`);
  }
});

test('healing never goes over full health', () => {
  const {press, player, openMeds} = createHurt('18', 140);
  openMeds();
  press('Enter');
  assert.equal(player.health, 150);
});

test('health stays a whole number', () => {
  const {press, player, openMeds} = createHurt('18', 10);
  player.maxHealth = 153;
  openMeds();
  press('Enter');
  assert.equal(player.health, 87);
});

test('it is not wasted when you are not hurt, or dead', () => {
  const {press, player, inventory, openMeds, countMeds} = createHurt('19', 150);
  openMeds();
  press('Enter');
  assert.equal(inventory.menu.message, 'YOU ARE NOT HURT');
  assert.equal(countMeds(), 1);
  player.health = 0;
  assert.equal(player.heal(100), 0);
  assert.ok(player.isDead);
});

test('healing items are picked up and saved, also on the ground', () => {
  const {press, player, spawner, storage, invArr, groundItems, countMeds} = createHurt('18', 10);
  spawner.spawn(0, 0, 'item', '19');
  press('f');
  spawner.spawn(5, 5, 'item', '18');
  assert.equal(countMeds(), 2);
  storage.save('TEST');
  invArr.length = 0;
  groundItems.map.clear();
  assert.match(storage.load(storage.list()[0].key), /^LOADED/);
  assert.deepEqual(invArr.filter(item => item instanceof Healing).map(String), ['BANDAGE +50% HP', 'MED KIT +100% HP']);
  assert.equal(String([...groundItems.map.values()][0]), 'BANDAGE +50% HP');
  invArr.at(-1).select();
  assert.equal(player.health, 150);
});
