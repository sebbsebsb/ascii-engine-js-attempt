import test from 'node:test';
import assert from 'node:assert/strict';
import AudioManager from '../AudioManager.js';
import Gun from '../Gun.js';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

// starts with only what the map gives
function createWith(...numbers) {
  const game = createGame();
  game.invArr.length = 0;
  game.entitiesArray.length = 0;
  game.player.unequip();
  const spawner = new Spawner(game);
  numbers.forEach(number => spawner.spawn(0, 0, 'start', number));
  return {...game, spawner, deagle: game.invArr.find(item => item instanceof Gun)};
}

test('the deagle has its stats and a full mag', () => {
  const {deagle, player} = createWith('20');
  assert.equal(player.objectEquipped, deagle);
  assert.equal(deagle.getStats(), 'DEAGLE DAM:50 RAN:6 ACC:90% REL:90% NOISE:50');
  assert.deepEqual(deagle.getInfo(), ['DEAGLE', 'MAG 7/7', 'EMPTY CHAMBER']);
});

test('one hit kills a tough zombie 12 tiles away, but it does not reach 13', t => {
  t.mock.method(Math, 'random', () => 0); // never jams or misses
  for (const [x, dies] of [[12, true], [13, false]]) {
    const {press, spawner, entitiesArray} = createWith('20');
    spawner.spawn(x, 0, 'entity', '3');
    const [zombie] = entitiesArray;
    zombie.decideMove = () => {};
    press('E', 'F');
    assert.equal(zombie.health < 1, dies, `${x} tiles`);
  }
});

test('it only takes its own mags, which take its own bullets', () => {
  const {deagle, invArr} = createWith('20', '3', '14', '21', '22', '23');
  assert.deepEqual(deagle.getValidMags().map(String), ['.50 MAG 7/7']);
  const empty = invArr.find(item => String(item) === '.50 MAG 0/7');
  empty.addBullet();
  assert.equal(String(empty), '.50 MAG 1/7');
  assert.ok(invArr.some(item => String(item) === '.50 BULLETS x9'));
});

test('it is saved', () => {
  const {storage, invArr} = createWith('20');
  storage.save('TEST');
  invArr.length = 0;
  assert.match(storage.load(storage.list()[0].key), /^LOADED/);
  assert.equal(invArr[0].getStats(), 'DEAGLE DAM:50 RAN:6 ACC:90% REL:90% NOISE:50');
  assert.equal(String(invArr[0].mag), '.50 MAG 7/7');
});

test('every gun on the map has all its sounds', t => {
  globalThis.Audio = class { play() {} pause() {} };
  const warn = t.mock.method(console, 'warn', () => {});
  t.mock.method(globalThis, 'setTimeout', () => {});
  const audio = new AudioManager();
  for (const number of ['1', '13', '20']) {
    const {magType} = createWith(number).deagle;
    for (const sound of ['playGunshot', 'playEject', 'playClick', 'playReload']) audio[sound](magType);
  }
  assert.equal(warn.mock.callCount(), 0);
});
