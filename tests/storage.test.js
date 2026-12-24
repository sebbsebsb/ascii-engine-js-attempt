import test from 'node:test';
import assert from 'node:assert/strict';
import Bullets from '../Bullets.js';
import Cow from '../Cow.js';
import Mag from '../Mag.js';
import Vector from '../Vector.js';
import Zombie from '../Zombie.js';
import { createGame } from './helpers.js';

const SAVE_KEY = 'ascii-engine-save';
const LOADED = /^LOADED /;
const snapshot = storage => JSON.stringify(storage.getState());

// broken saves are logged on purpose, keep that out of the test output
test.beforeEach(t => t.mock.method(console, 'error', () => {}));

test('loading restores the whole game', () => {
  const {storage, glob, player, toggle, items, effects, entitiesArray, gun, gunMag} = createGame();
  items.set('5,5', 'XX');
  gun.eject();
  gun.accuracy = 42;
  assert.equal(storage.save('TEST', SAVE_KEY), 'SAVED "TEST"');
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
  
  assert.match(storage.load(SAVE_KEY), LOADED);
  assert.equal(snapshot(storage), saved);
  assert.equal(toggle.freeCam, false);
  assert.equal(effects.size, 0);
});

test('loaded objects work together again', () => {
  const {storage, player, invArr, entitiesArray, glob, colMap} = createGame();
  storage.save('TEST', SAVE_KEY);
  storage.load(SAVE_KEY);
  
  const [, mag, gun] = invArr;
  assert.equal(player.objectEquipped, gun);
  assert.equal(gun.mag, mag);
  assert.equal(entitiesArray[0].constructor, Cow);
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
  storage.save('TEST', SAVE_KEY);
  toggle.reloading = null;
  storage.load(SAVE_KEY);
  
  assert.equal(invArr[1].bulletsLeft, 0);
  assert.equal(invArr[2].mag, null);
  assert.equal(toggle.reloading, '9mm');
  assert.equal(toggle.reloadTicksLeft, 5);
});

test('ground items, loose bullets and noises are kept', () => {
  const {storage, groundItems, itemConfig, bullets, invArr, entitiesArray} = createGame();
  groundItems.place('4,4', new Mag([], itemConfig, '9mm', 30, 0));
  groundItems.place('5,5', new Bullets([], itemConfig, '9mm', 9));
  bullets.amount = 3;
  entitiesArray[1].hear(new Vector(190, 190), 40);
  storage.save('TEST', SAVE_KEY);
  const saved = snapshot(storage);
  
  groundItems.map.clear();
  bullets.takeOne();
  entitiesArray[1].investigating = null;
  assert.match(storage.load(SAVE_KEY), LOADED);
  assert.equal(snapshot(storage), saved);
  assert.equal(groundItems.get('4,4').bulletsLeft, 0);
  assert.equal(invArr.length, 4, 'ground items are not in the inventory');
  entitiesArray[1].decideMove();
});

test('version 1 saves still load and keep the loot on the ground', () => {
  const {storage, player, groundItems, itemConfig} = createGame();
  groundItems.place('4,4', new Mag([], itemConfig, '9mm', 30));
  const {groundItems: _, ...old} = JSON.parse(snapshot(storage));
  old.entities.forEach(entity => delete entity.investigating);
  old.inventory.forEach(item => delete item.accuracy);
  localStorage.setItem(SAVE_KEY, JSON.stringify({...old, version: 1, health: 77}));
  
  assert.match(storage.load(SAVE_KEY), LOADED);
  assert.equal(player.health, 77);
  assert.equal(player.objectEquipped.accuracy, 95);
  assert.equal(groundItems.map.size, 1);
});

test('version 2 saves get the accuracy of the 9mm', () => {
  const {storage, player} = createGame();
  const old = JSON.parse(snapshot(storage));
  old.inventory.forEach(item => delete item.accuracy);
  localStorage.setItem(SAVE_KEY, JSON.stringify({...old, version: 2}));
  assert.match(storage.load(SAVE_KEY), LOADED);
  assert.equal(player.objectEquipped.accuracy, 95);
});

test('version 3 saves get gun stats and are moved inside the world border', () => {
  const {storage, player, glob, groundItems, spareMag} = createGame();
  groundItems.place('1,1', spareMag);
  const old = JSON.parse(snapshot(storage));
  for (const gun of old.inventory.filter(item => item.kind === 'gun')) {
    for (const key of ['name', 'reliability', 'hasVats', 'jammed']) delete gun[key];
  }
  localStorage.setItem(SAVE_KEY, JSON.stringify({...old, version: 3, position: {x: 900, y: -3}}));
  assert.match(storage.load(SAVE_KEY), LOADED);
  const gun = player.objectEquipped;
  assert.deepEqual([gun.name, gun.reliability, gun.hasVats, gun.jammed], ['BERETTA M9', 95, false, false]);
  assert.equal(glob.toString(), '500,-3');
});

test('version 4 saves called cows entities', () => {
  const {storage, entitiesArray} = createGame();
  const old = JSON.parse(snapshot(storage));
  assert.deepEqual(old.entities.map(entity => entity.kind), ['cow', 'zombie']);
  old.entities[0].kind = 'entity';
  localStorage.setItem(SAVE_KEY, JSON.stringify({...old, version: 4}));
  assert.match(storage.load(SAVE_KEY), LOADED);
  assert.deepEqual(entitiesArray.map(entity => entity.name), ['COW', 'ZOMBIE']);
});

test('jams are saved', () => {
  const {storage, player, gun} = createGame();
  gun.jammed = true;
  storage.save('TEST', SAVE_KEY);
  gun.jammed = false;
  storage.load(SAVE_KEY);
  assert.equal(player.objectEquipped.jammed, true);
});

test("can't save when dead, and the old save is kept", () => {
  const {storage, player} = createGame();
  storage.save('TEST', SAVE_KEY);
  const saved = localStorage.getItem(SAVE_KEY);
  player.hurt(999);
  assert.equal(storage.save('TEST', SAVE_KEY), "CAN'T SAVE WHEN DEAD");
  assert.equal(localStorage.getItem(SAVE_KEY), saved);
  storage.load(SAVE_KEY);
  assert.equal(player.isDead, false);
});

test('missing and unreadable saves change nothing', () => {
  const {storage} = createGame();
  const before = snapshot(storage);
  assert.equal(storage.load(SAVE_KEY), 'NO SAVE FOUND');
  localStorage.setItem(SAVE_KEY, '{oops');
  assert.equal(storage.load(SAVE_KEY), 'SAVE IS BROKEN');
  assert.equal(snapshot(storage), before);
});

test('a broken save is undone', () => {
  const {storage, player} = createGame();
  const broken = JSON.parse(JSON.stringify(storage.getState()));
  delete broken.inventory;
  broken.health = 1;
  localStorage.setItem(SAVE_KEY, JSON.stringify(broken));
  
  const before = snapshot(storage);
  assert.equal(storage.load(SAVE_KEY), 'SAVE IS BROKEN');
  assert.equal(snapshot(storage), before);
  assert.equal(player.health, 150);
});

test('saves from another version are refused', () => {
  const {storage} = createGame();
  localStorage.setItem(SAVE_KEY, JSON.stringify({...storage.getState(), version: 999}));
  assert.equal(storage.load(SAVE_KEY), 'SAVE IS FROM ANOTHER VERSION');
});

test('old saves still load the position', () => {
  const {storage, glob} = createGame();
  localStorage.setItem('glob', '{"x":7,"y":-2}');
  assert.equal(storage.load('glob'), 'OLD SAVE LOADED (POSITION ONLY)');
  assert.equal(glob.toString(), '7,-2');
});

test('types that saving does not know about fail without touching the old save', () => {
  const {storage, invArr, entitiesArray} = createGame();
  storage.save('TEST', SAVE_KEY);
  const saved = localStorage.getItem(SAVE_KEY);
  
  invArr.push(new class Grenade {});
  assert.equal(storage.save('TEST', SAVE_KEY), 'SAVE FAILED');
  invArr.pop();
  entitiesArray.push(new class Boss extends Zombie {}(10, new Vector(), new Map(), new Vector(), 1));
  assert.equal(storage.save('TEST', SAVE_KEY), 'SAVE FAILED');
  assert.equal(localStorage.getItem(SAVE_KEY), saved);
});
