import test from 'node:test';
import assert from 'node:assert/strict';
import Gun from '../Gun.js';
import Silencer from '../Silencer.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

function createSilenced(shots = 20) {
  const game = createGame();
  game.entitiesArray.length = 0;
  const silencer = new Silencer(game.invArr, game.itemConfig, shots);
  return {...game, silencer, spawner: new Spawner(game)};
}

test('the sniper is louder than the 9mm', () => {
  const {spawner, invArr} = createSilenced();
  spawner.spawn(0, 0, 'start', '1');
  spawner.spawn(0, 0, 'start', '13');
  const [, beretta, sniper] = invArr.filter(item => item instanceof Gun);
  assert.deepEqual([beretta.getNoise(), sniper.getNoise()], [40, 80]);
});

test('a silencer makes a gun quieter, so zombies have to be closer to hear it', () => {
  const {press, gun, silencer, spawner, entitiesArray, colMap} = createSilenced();
  colMap.set('5,0', true); // so it can't see you
  spawner.spawn(11, 0, 'entity', '1');
  const [zombie] = entitiesArray;
  zombie.decideMove = () => {};
  gun.silencer = silencer;
  press('E', 'F');
  assert.equal(zombie.isAlert, false, '11 tiles away');
  gun.silencer = null;
  press('F');
  assert.equal(zombie.isAlert, true, 'without the silencer');
});

test('a silencer breaks after its last shot, which is still quiet', () => {
  const {press, gun, silencer, invArr, entityHandler, effects} = createSilenced(2);
  const noises = [];
  entityHandler.makeNoise = (loc, loudness) => { noises.push(loudness); return []; };
  gun.silencer = silencer;
  press('E', 'F');
  assert.equal(silencer.shotsLeft, 1);
  press('F');
  assert.equal(gun.silencer, null);
  assert.ok(!invArr.includes(silencer));
  assert.ok([...effects.values()].some(({text}) => text === 'SI'), 'it says so');
  press('F');
  assert.deepEqual(noises, [10, 10, 40]);
});

test('clicks and jams do not wear it out', () => {
  const {press, gun, silencer} = createSilenced();
  gun.silencer = silencer;
  press('F');
  gun.reliability = 0;
  press('E', 'F');
  assert.ok(gun.jammed);
  assert.equal(silencer.shotsLeft, 20);
});

test('silencers go on and off in the menu of the gun', () => {
  const {press, gun, silencer, inventory, toggle} = createSilenced();
  press('e', 'd', 'Enter', 'w', 'Enter'); // the last option
  assert.equal(toggle.currentMenu.title, 'SELECT SILENCER');
  press('Escape');
  assert.equal(toggle.currentMenu, gun.menu);
  press('Enter', 'Enter');
  assert.equal(gun.silencer, silencer);
  assert.equal(toggle.currentMenu, gun.menu);
  assert.ok(gun.getInfo().includes('SILENCER 20/20'));
  assert.ok(!inventory.getAvailableItems().includes(silencer));
  press('Enter');
  assert.equal(gun.silencer, null);
  assert.ok(inventory.getAvailableItems().includes(silencer));
});

test('the gun menu says when you have no silencer', () => {
  const {press, gun, invArr} = createSilenced();
  invArr.pop();
  press('e', 'd', 'Enter', 'w', 'Enter');
  assert.equal(gun.menu.message, 'NO SILENCERS');
});

test('selecting a silencer puts it on the gun you hold', () => {
  const {press, gun, silencer, inventory} = createSilenced();
  press('e', 'd', 'd', 'd', 'd', 'd', 'Enter');
  assert.equal(gun.silencer, silencer);
  gun.silencer = null;
  gun.equipUnequip();
  press('Enter');
  assert.equal(gun.silencer, null);
  assert.equal(inventory.menu.message, 'EQUIP A GUN FIRST');
});

test('silencers are found on the map and saved, also on a gun', () => {
  const {press, spawner, storage, invArr, silencer, gun} = createSilenced();
  spawner.spawn(0, 0, 'item', '17');
  press('f');
  gun.silencer = silencer;
  silencer.shotsLeft = 7;
  storage.save('TEST');
  gun.silencer = null;
  storage.load(storage.list()[0].key);
  const loaded = invArr.find(item => item instanceof Gun);
  assert.equal(loaded.silencer.shotsLeft, 7);
  assert.ok(invArr.includes(loaded.silencer));
  assert.equal(invArr.filter(item => item instanceof Silencer).length, 2);
  assert.equal(loaded.loudness, 40);
});

test('version 5 saves get the loudness of their guns', () => {
  const {storage, player, spawner, invArr} = createSilenced();
  invArr.pop();
  spawner.spawn(0, 0, 'start', '13');
  const old = JSON.parse(JSON.stringify(storage.getState()));
  for (const gun of old.inventory.filter(item => item.kind === 'gun')) {
    delete gun.loudness;
    delete gun.silencerIndex;
  }
  localStorage.setItem('ascii-engine-save', JSON.stringify({...old, version: 5}));
  assert.match(storage.load('ascii-engine-save'), /^LOADED/);
  assert.equal(player.objectEquipped.getNoise(), 40);
  assert.deepEqual(invArr.filter(item => item instanceof Gun).map(gun => gun.getNoise()), [40, 80]);
});

test('names and stats fit on the screen', () => {
  const {silencer, spawner, invArr} = createSilenced();
  spawner.spawn(0, 0, 'start', '13');
  assert.ok(silencer.getShortName().length <= 18);
  for (const gun of invArr.filter(item => item instanceof Gun)) assert.ok(gun.getStats().length <= 66, gun.getStats());
});
