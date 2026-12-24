import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import Bullets from '../Bullets.js';
import Cow from '../Cow.js';
import Gun from '../Gun.js';
import Mag from '../Mag.js';
import MapLoader from '../MapLoader.js';
import Spawner from '../Spawner.js';
import Vector from '../Vector.js';
import Zombie from '../Zombie.js';
import { createGame } from './helpers.js';

function createSpawner() {
  const game = createGame();
  game.entitiesArray.length = 0;
  game.invArr.length = 0;
  game.player.objectEquipped = null;
  return {...game, spawner: new Spawner(game)};
}

function collectErrors(t) {
  const errors = [];
  t.mock.method(console, 'error', message => errors.push(message));
  return errors;
}

test('spawns entities by number', () => {
  const {spawner, entitiesArray} = createSpawner();
  spawner.spawn(3, -4, 'entity', '1');
  spawner.spawn(5, 6, 'entity', '2');
  assert.ok(entitiesArray[0] instanceof Zombie);
  assert.equal(entitiesArray[0].loc.toString(), '3,-4');
  assert.ok(entitiesArray[1] instanceof Cow);
});

test('spawns items on the ground', () => {
  const {spawner, groundItems, invArr} = createSpawner();
  spawner.spawn(1, 1, 'item', '4');
  spawner.spawn(2, 2, 'item', '11');
  const mag = groundItems.get(new Vector(1, 1));
  assert.ok(mag instanceof Mag);
  assert.deepEqual([mag.bulletsLeft, mag.maxBullets], [6, 12]);
  const bullets = groundItems.get(new Vector(2, 2));
  assert.ok(bullets instanceof Bullets);
  assert.equal(bullets.amount, 20);
  assert.equal(invArr.length, 0);
});

test('start items go to the inventory and only the first gun is equipped', () => {
  const {spawner, player, invArr, groundItems} = createSpawner();
  spawner.spawn(1, 1, 'start', '2');
  spawner.spawn(2, 1, 'start', '1');
  const guns = invArr.filter(item => item instanceof Gun);
  assert.equal(player.objectEquipped, guns[0]);
  assert.deepEqual(guns.map(gun => gun.equipped), [true, false]);
  assert.ok(invArr.includes(guns[0].mag));
  assert.equal(groundItems.map.size, 0);
});

test('mistakes in the map are skipped and reported', t => {
  const errors = collectErrors(t);
  const {spawner, entitiesArray, groundItems, invArr} = createSpawner();
  spawner.spawn(1, 1, 'entity', '99');
  spawner.spawn(1, 1, 'item', '99');
  spawner.spawn(1, 1, 'start', undefined);
  spawner.spawn(1, 1, 'car', '1');
  assert.equal(errors.length, 4);
  assert.equal(entitiesArray.length + groundItems.map.size + invArr.length, 0);
});

test('a gun on the ground keeps its mag when saved, and brings it when picked up', () => {
  const {spawner, storage, groundItems, press, invArr, player} = createSpawner();
  spawner.spawn(0, 0, 'item', '2');
  storage.save('TEST');
  groundItems.map.clear();
  assert.equal(storage.load(storage.list()[0].key), 'LOADED "TEST"');
  press('f');
  const gun = invArr.find(item => item instanceof Gun);
  assert.equal(gun.mag.bulletsLeft, 12);
  assert.ok(invArr.includes(gun.mag));
  assert.equal(player.objectEquipped, null);
});

test('cells become world coords, on windows and mac line endings', async t => {
  const files = {walls: 'x,y\r\n501,501\r\n502,500\r\n', spawns: 'x,y,type,number\r500,499,entity,1\r'};
  t.mock.method(globalThis, 'fetch', async url => ({ok: true, text: async () => files[url]}));
  t.mock.method(console, 'log', () => {});
  const walls = [], spawns = [];
  await new MapLoader({bd: (...args) => walls.push(args), fillFloorGaps() {}}, {spawn: (...args) => spawns.push(args)}, 500).load('walls', 'spawns');
  assert.deepEqual(walls, [[0, 0], [1, 1]]);
  assert.deepEqual(spawns, [[-1, 2, 'entity', '1']]);
});

test('a missing map file is an error', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ok: false}));
  await assert.rejects(new MapLoader({}, {}, 500).load('walls', 'spawns'), /could not load walls/);
});

test('the real map has no mistakes, and nothing spawns inside a wall', async t => {
  const errors = collectErrors(t);
  const read = async name => (await readFile(new URL(`../MapStuff/${name}`, import.meta.url), 'utf8')).trim().split(/\r\n|\r|\n/).slice(1);
  const walls = new Set(await read('coords.csv'));
  const {spawner, player} = createSpawner();
  for (const line of await read('spawns.csv')) {
    const [x, y, type, number] = line.split(',');
    assert.ok(!walls.has(`${x},${y}`), line);
    spawner.spawn(Number(x), Number(y), type, number);
  }
  assert.deepEqual(errors, []);
  assert.ok(player.objectEquipped, 'the player starts with a gun');
});

test('the sniper is the gun with VATS', () => {
  const {spawner, invArr} = createSpawner();
  for (const number of ['2', '13', '14', '15', '16']) spawner.spawn(0, 0, 'start', number);
  const [beretta, sniper] = invArr.filter(item => item instanceof Gun);
  assert.deepEqual([beretta.name, beretta.accuracy, beretta.hasVats], ['BERETTA M9', 95, false]);
  assert.deepEqual([sniper.name, sniper.hasVats, sniper.mag.bulletsLeft], ['REMINGTON 700', true, 5]);
  assert.ok(sniper.getValidMags().every(mag => mag.type === '.308'));
});

test('equipping a gun puts the other one away', () => {
  const {spawner, invArr, player} = createSpawner();
  spawner.spawn(0, 0, 'start', '2');
  spawner.spawn(0, 0, 'start', '13');
  const [beretta, sniper] = invArr.filter(item => item instanceof Gun);
  sniper.equipUnequip();
  assert.equal(player.objectEquipped, sniper);
  assert.deepEqual([beretta.equipped, sniper.equipped], [false, true]);
});
