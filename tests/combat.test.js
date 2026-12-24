import test from 'node:test';
import assert from 'node:assert/strict';
import Mag from '../Mag.js';
import Vector from '../Vector.js';
import { createGame } from './helpers.js';

test('chambering and firing use up bullets', () => {
  const {gun, gunMag} = createGame();
  assert.equal(gun.fire(), false, 'nothing chambered yet');
  gun.eject();
  assert.equal(gunMag.bulletsLeft, 11);
  assert.equal(gun.fire(), true);
  assert.equal(gunMag.bulletsLeft, 10);
});

test('the last bullet leaves the chamber empty', () => {
  const {gun, gunMag} = createGame();
  gunMag.bulletsLeft = 1;
  gun.eject();
  assert.equal(gun.fire(), true);
  assert.equal(gun.fire(), false);
});

test('chambering with no bullets left clicks like an empty shot', () => {
  for (const key of ['F', 'E']) {
    const {press, gun, gunMag, audio, effects} = createGame();
    const clicked = () => audio.played.includes('playClick 9mm') && [...effects.values()].some(effect => effect.text === 'CL');
    
    gunMag.bulletsLeft = 0;
    press(key);
    assert.ok(clicked(), `empty mag, key ${key}`);
    
    audio.played.length = 0;
    effects.clear();
    gun.mag = null;
    press(key);
    assert.ok(clicked(), `no mag, key ${key}`);
  }
});

test('chambering a bullet does not click', () => {
  const {press, audio} = createGame();
  press('E');
  assert.deepEqual(audio.played, ['playEject 9mm']);
});

test('gun info follows the gun', () => {
  const {press, gun, gunMag, toggle} = createGame();
  assert.deepEqual(gun.getInfo(), ['BERETTA M9', 'MAG 12/12', 'EMPTY CHAMBER']);
  press('E');
  assert.deepEqual(gun.getInfo(), ['BERETTA M9', 'MAG 11/12', 'BULLET IN CHAMBER']);
  
  gunMag.bulletsLeft = 0;
  press('R');
  assert.deepEqual(gun.getInfo(), ['BERETTA M9', 'MAG 24/24', 'RELOADING (4)']);
  press('x', 'x', 'x', 'x');
  assert.equal(toggle.reloading, null);
  assert.deepEqual(gun.getInfo().slice(2), ['BULLET IN CHAMBER']);
  
  gun.mag = null;
  assert.equal(gun.getInfo()[1], 'NO MAG');
});

test('reload swaps to the fullest mag at any time', () => {
  const {gun, gunMag, spareMag, invArr, itemConfig, toggle} = createGame();
  const almostEmpty = new Mag(invArr, itemConfig, '9mm', 30, 1);
  gunMag.bulletsLeft = 5;
  assert.equal(gun.reload(), true);
  assert.equal(gun.mag, spareMag);
  assert.equal(toggle.reloading, '9mm');
  assert.equal(gunMag.bulletsLeft, 5, 'the old mag keeps its bullets');
  assert.ok(invArr.includes(gunMag) && invArr.includes(almostEmpty));
});

test('reload does not waste turns on a mag that is no better', () => {
  const {gun, gunMag, spareMag, toggle} = createGame();
  spareMag.bulletsLeft = 12;
  assert.equal(gun.reload(), false);
  assert.equal(gun.mag, gunMag);
  assert.equal(toggle.reloading, null);
});

test('reload ignores mags of another type', () => {
  const {gun, spareMag} = createGame();
  spareMag.type = '20mm';
  assert.equal(gun.reload(), false);
});

test('reload works when the gun has no mag', () => {
  const {gun, spareMag} = createGame();
  gun.mag = null;
  assert.equal(gun.reload(), true);
  assert.equal(gun.mag, spareMag);
});

test('reload does nothing when every mag is empty', () => {
  const {gun, gunMag, spareMag} = createGame();
  gunMag.bulletsLeft = 0;
  spareMag.bulletsLeft = 0;
  assert.equal(gun.reload(), false);
});

test('shots hit the nearest entity, only in range', () => {
  const {entityHandler, entitiesArray, glob, gun} = createGame();
  assert.equal(entityHandler.shoot(glob, gun), entitiesArray[0]);
  assert.equal(entitiesArray[0].health, 90);
  entitiesArray[0].loc.update({x: 100, y: 100});
  assert.equal(entityHandler.shoot(glob, gun), null);
  assert.equal(entitiesArray[0].health, 90);
});

test('the hit chance is the accuracy of the gun', t => {
  const {gun} = createGame();
  let roll;
  t.mock.method(Math, 'random', () => (roll - 1) / 100); // rolls 1 to 100
  for (const accuracy of [95, 50, 0, 100]) {
    gun.accuracy = accuracy;
    let hits = 0;
    for (roll = 1; roll <= 100; roll++) if (gun.isAccurateShot()) hits++;
    assert.equal(hits, accuracy);
  }
});

test('a miss does no damage, says so, uses a bullet and still makes noise', () => {
  const {press, gun, gunMag, entitiesArray, effects, toggle} = createGame();
  gun.accuracy = 0;
  press('E');
  const heard = [];
  entitiesArray[1].hear = loc => heard.push(loc);
  press('F');
  assert.equal(entitiesArray[0].health, 100);
  assert.ok([...effects.values()].some(effect => effect.text === 'MI'));
  assert.equal(toggle.flash, null);
  assert.equal(gunMag.bulletsLeft, 10);
  assert.equal(heard.length, 1);
});

test('dead entities are removed and leave a body', () => {
  const {entityHandler, entitiesArray, items} = createGame();
  entitiesArray[0].hurt(999);
  assert.equal(entitiesArray[0].health, 0);
  entityHandler.update();
  assert.equal(entitiesArray.length, 1);
  assert.equal(items.get('3,3'), 'XX');
});

test('health never goes below zero', () => {
  const {player} = createGame();
  player.hurt(149);
  assert.equal(player.isDead, false);
  player.hurt(50);
  assert.equal(player.health, 0);
  assert.equal(player.isDead, true);
});

test('a jam fires nothing, stays until you chamber a new round', () => {
  const {press, gun, gunMag, entitiesArray, effects, toggle} = createGame();
  press('E');
  gun.reliability = 0;
  const heard = [];
  entitiesArray[1].hear = loc => heard.push(loc);
  press('F');
  assert.equal(gun.jammed, true);
  assert.equal(gun.getInfo()[2], 'JAMMED: SHIFT + E');
  assert.ok([...effects.values()].some(effect => effect.text === 'JA'));
  
  gun.reliability = 100;
  press('F');
  assert.equal(entitiesArray[0].health, 100, 'still jammed');
  assert.equal(heard.length, 0);
  assert.equal(toggle.flash, null);
  assert.equal(gunMag.bulletsLeft, 11);
  
  press('E');
  assert.equal(gun.jammed, false);
  assert.equal(gunMag.bulletsLeft, 10, 'the stuck bullet is lost');
  press('F');
  assert.equal(entitiesArray[0].health, 90);
});

test('reloading does not clear a jam', () => {
  const {press, gun} = createGame();
  gun.jammed = true;
  press('R');
  assert.equal(gun.jammed, true);
});

test('gun lines fit on the screen', () => {
  const {gun, press, toggle} = createGame();
  gun.name = 'REMINGTON 700 LONG'; // the longest name allowed
  gun.hasVats = true;
  gun.jammed = true;
  assert.ok(gun.getStats().length <= 66 && gun.toString().length <= 66);
  assert.ok(gun.getInfo().every(line => line.length <= 18));
  press('e');
  gun.select();
  assert.equal(toggle.currentMenu.title, gun.getStats());
});

test('walls stop bullets', () => {
  const {entityHandler, entitiesArray, glob, gun, colMap} = createGame();
  const [entity] = entitiesArray;
  entity.loc.update({x: 4, y: 0});
  colMap.set('2,0', true);
  assert.equal(entityHandler.shoot(glob, gun), null);
  assert.equal(entity.health, 100);
  colMap.delete('2,0');
  assert.equal(entityHandler.shoot(glob, gun), entity);
});

test('diagonal walls stop bullets, a single corner does not', () => {
  const {entityHandler, entitiesArray, glob, gun, colMap} = createGame();
  entitiesArray[0].loc.update({x: 3, y: 3});
  colMap.set('1,2', true);
  assert.ok(entityHandler.shoot(glob, gun));
  colMap.set('2,1', true);
  assert.equal(entityHandler.shoot(glob, gun), null);
});

test('you shoot the nearest one you can see, not the one behind a wall', () => {
  const {entityHandler, entitiesArray, glob, gun, colMap} = createGame();
  const [near, far] = entitiesArray;
  near.loc.update({x: 2, y: 0});
  far.loc.update({x: 0, y: 6});
  colMap.set('1,0', true);
  assert.equal(entityHandler.shoot(glob, gun), far);
});

test('seeing works the same in both directions', () => {
  const colMap = new Map([['2,1', true], ['5,3', true], ['1,4', true]]);
  const a = new Vector(0, 0);
  for (let x = -8; x <= 8; x++) for (let y = -8; y <= 8; y++) {
    const b = new Vector(x, y);
    assert.equal(a.canSee(b, colMap), b.canSee(a, colMap), `${b}`);
  }
});

test('a kill flashes two statics, a hit only one', () => {
  const {press, toggle, entitiesArray} = createGame();
  press('E', 'F');
  assert.equal(toggle.flash.screens, 1);
  entitiesArray[0].health = 5;
  press('F');
  assert.equal(toggle.flash.screens, 2);
});
