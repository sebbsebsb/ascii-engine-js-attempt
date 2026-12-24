import test from 'node:test';
import assert from 'node:assert/strict';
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

test('reload only swaps an empty mag', () => {
  const {gun, gunMag, spareMag, toggle} = createGame();
  assert.equal(gun.reload(), false);
  gunMag.bulletsLeft = 0;
  assert.equal(gun.reload(), true);
  assert.equal(gun.mag, spareMag);
  assert.equal(toggle.reloading, '9mm');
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
  assert.equal(entityHandler.shootNearestEntity(glob, gun), entitiesArray[0]);
  assert.equal(entitiesArray[0].health, 90);
  entitiesArray[0].loc.update({x: 100, y: 100});
  assert.equal(entityHandler.shootNearestEntity(glob, gun), null);
  assert.equal(entitiesArray[0].health, 90);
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
