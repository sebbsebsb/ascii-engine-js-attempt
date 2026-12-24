import test from 'node:test';
import assert from 'node:assert/strict';
import Entity from '../Entity.js';
import Vector from '../Vector.js';
import Zombie from '../Zombie.js';
import { createGame } from './helpers.js';

const SAVE_KEY = 'ascii-engine-save';
const snapshot = storage => JSON.stringify(storage.getState());

// broken saves are logged on purpose, keep that out of the test output
test.beforeEach(t => t.mock.method(console, 'error', () => {}));

test('loading restores the whole game', () => {
  const {storage, glob, player, toggle, items, effects, entitiesArray, gun, gunMag} = createGame();
  items.set('5,5', 'XX');
  gun.eject();
  assert.equal(storage.save(), 'GAME SAVED');
  const saved = snapshot(storage);
  
  glob.update({x: 9, y: 9});
  player.hurt(999);
  toggle.tick = 500;
  toggle.freeCam = true;
  items.clear();
  effects.set('1,1', {text: 'HI', ticksRemaining: 5});
  entitiesArray.pop();
  gunMag.bulletsLeft = 0;
  gun.equipUnequip();
  assert.notEqual(snapshot(storage), saved);
  
  assert.equal(storage.load(), 'GAME LOADED');
  assert.equal(snapshot(storage), saved);
  assert.equal(toggle.freeCam, false);
  assert.equal(effects.size, 0);
});

test('loaded objects work together again', () => {
  const {storage, player, invArr, entitiesArray, glob, colMap} = createGame();
  storage.save();
  storage.load();
  
  const [, mag, gun] = invArr;
  assert.equal(player.objectEquipped, gun);
  assert.equal(gun.mag, mag);
  assert.equal(entitiesArray[0].constructor, Entity);
  assert.equal(entitiesArray[1].constructor, Zombie);
  assert.ok(entitiesArray[1].loc instanceof Vector);
  assert.equal(entitiesArray[1].glob, glob);
  assert.equal(entitiesArray[1].colMap, colMap);
});

test('empty mags, missing mags and reloads in progress are kept', () => {
  const {storage, invArr, gun, gunMag, toggle} = createGame();
  gunMag.bulletsLeft = 0;
  gun.mag = null;
  toggle.startReload(5, '9mm');
  storage.save();
  toggle.reloading = null;
  storage.load();
  
  assert.equal(invArr[1].bulletsLeft, 0);
  assert.equal(invArr[2].mag, null);
  assert.equal(toggle.reloading, '9mm');
  assert.equal(toggle.reloadTicksLeft, 5);
});

test("can't save when dead, and the old save is kept", () => {
  const {storage, player} = createGame();
  storage.save();
  const saved = localStorage.getItem(SAVE_KEY);
  player.hurt(999);
  assert.equal(storage.save(), "CAN'T SAVE WHEN DEAD");
  assert.equal(localStorage.getItem(SAVE_KEY), saved);
  storage.load();
  assert.equal(player.isDead, false);
});

test('missing and unreadable saves change nothing', () => {
  const {storage} = createGame();
  const before = snapshot(storage);
  assert.equal(storage.load(), 'NO SAVE FOUND');
  localStorage.setItem(SAVE_KEY, '{oops');
  assert.equal(storage.load(), 'NO SAVE FOUND');
  assert.equal(snapshot(storage), before);
});

test('a broken save is undone', () => {
  const {storage, player} = createGame();
  const broken = JSON.parse(JSON.stringify(storage.getState()));
  delete broken.inventory;
  broken.health = 1;
  localStorage.setItem(SAVE_KEY, JSON.stringify(broken));
  
  const before = snapshot(storage);
  assert.equal(storage.load(), 'SAVE IS BROKEN');
  assert.equal(snapshot(storage), before);
  assert.equal(player.health, 150);
});

test('saves from another version are refused', () => {
  const {storage} = createGame();
  localStorage.setItem(SAVE_KEY, JSON.stringify({...storage.getState(), version: 999}));
  assert.equal(storage.load(), 'SAVE IS FROM ANOTHER VERSION');
});

test('old saves still load the position', () => {
  const {storage, glob} = createGame();
  localStorage.setItem('glob', '{"x":7,"y":-2}');
  assert.equal(storage.load(), 'OLD SAVE LOADED (POSITION ONLY)');
  assert.equal(glob.toString(), '7,-2');
});

test('types that saving does not know about fail without touching the old save', () => {
  const {storage, invArr, entitiesArray} = createGame();
  storage.save();
  const saved = localStorage.getItem(SAVE_KEY);
  
  invArr.push(new class Grenade {});
  assert.equal(storage.save(), 'SAVE FAILED');
  invArr.pop();
  entitiesArray.push(new class Boss extends Zombie {}(10, new Vector(), new Map(), new Vector(), 1));
  assert.equal(storage.save(), 'SAVE FAILED');
  assert.equal(localStorage.getItem(SAVE_KEY), saved);
});
