import test from 'node:test';
import assert from 'node:assert/strict';
import Bullets from '../Bullets.js';
import Mag from '../Mag.js';
import { createGame } from './helpers.js';

test('f picks up the item you stand on', () => {
  const {press, glob, groundItems, invArr, itemConfig, audio} = createGame();
  const mag = new Mag([], itemConfig, '9mm', 30, 7);
  groundItems.place('1,0', mag);
  
  press('f');
  assert.ok(!invArr.includes(mag), 'too far away');
  press('d', 'f');
  assert.equal(glob.toString(), '1,0');
  assert.ok(invArr.includes(mag));
  assert.equal(mag.invArr, invArr);
  assert.equal(groundItems.map.size, 0);
  assert.ok(audio.played.includes('play pickup'));
});

test('picked up mags work in the gun', () => {
  const {press, glob, groundItems, itemConfig, gun} = createGame();
  const mag = new Mag([], itemConfig, '9mm', 30);
  groundItems.place(glob, mag);
  press('f', 'R');
  assert.equal(gun.mag, mag);
});

test('picked up bullets join your stack', () => {
  const {press, glob, groundItems, invArr, itemConfig, bullets} = createGame();
  const count = invArr.length;
  groundItems.place(glob, new Bullets([], itemConfig, '9mm', 10));
  press('f');
  assert.equal(bullets.amount, 34);
  assert.equal(invArr.length, count);
  
  groundItems.place(glob, new Bullets([], itemConfig, '20mm', 3));
  press('f');
  assert.equal(invArr.length, count + 1, 'another type gets its own stack');
});

test('loose bullets load into a mag one at a time, each taking a turn', () => {
  const {press, toggle, spareMag, bullets} = createGame();
  spareMag.bulletsLeft = 20;
  press('e', 'Enter'); // the spare mag is first
  assert.equal(toggle.currentMenu, spareMag.menu);
  const {tick} = toggle;
  press('Enter', 'Enter');
  assert.equal(spareMag.bulletsLeft, 22);
  assert.equal(bullets.amount, 22);
  assert.equal(toggle.tick, tick + 2);
});

test('a full mag takes no more bullets', () => {
  const {spareMag, bullets} = createGame();
  spareMag.menu.select();
  assert.equal(spareMag.menu.message, 'MAG IS FULL');
  assert.equal(bullets.amount, 24);
});

test('the bullets leave the inventory when they run out', () => {
  const {spareMag, bullets, invArr, inventory} = createGame();
  spareMag.bulletsLeft = 0;
  bullets.amount = 1;
  inventory.menu.selected = inventory.menu.options.length - 1;
  
  spareMag.menu.select();
  assert.ok(!invArr.includes(bullets));
  spareMag.menu.select();
  assert.equal(spareMag.menu.message, 'NO LOOSE BULLETS');
  assert.equal(spareMag.bulletsLeft, 1);
  
  inventory.menu.render(33);
  assert.ok(inventory.menu.options[inventory.menu.selected], 'something is still selected');
});

test('scrapping a mag gives its bullets and goes back to the inventory', () => {
  const {press, toggle, spareMag, bullets, invArr, inventory} = createGame();
  spareMag.bulletsLeft = 7;
  press('e', 'Enter', 's', 'Enter');
  assert.ok(!invArr.includes(spareMag));
  assert.equal(bullets.amount, 31);
  assert.equal(toggle.gameState, 'inventory');
  assert.equal(toggle.currentMenu, inventory.menu);
  assert.match(inventory.menu.render(33), /GOT 7 BULLETS/);
});

test('scrapping makes a new stack when you have no loose bullets', () => {
  const {press, spareMag, bullets, invArr} = createGame();
  invArr.splice(invArr.indexOf(bullets), 1);
  spareMag.bulletsLeft = 1;
  press('e', 'Enter', 's', 'Enter');
  const [stack] = invArr.filter(item => item instanceof Bullets);
  assert.equal(stack.amount, 1);
  assert.equal(stack.type, '9mm');
});

test('scrapping an empty mag gives nothing', () => {
  const {press, spareMag, bullets, invArr, inventory} = createGame();
  invArr.splice(invArr.indexOf(bullets), 1);
  spareMag.bulletsLeft = 0;
  press('e', 'Enter', 's', 'Enter');
  assert.ok(!invArr.includes(spareMag));
  assert.ok(!invArr.some(item => item instanceof Bullets));
  assert.match(inventory.menu.render(33), /MAG WAS EMPTY/);
});

test('scrap is never selected when you open a mag', () => {
  const {press, toggle, spareMag} = createGame();
  press('e', 'Enter', 's', 'Escape', 'Enter');
  assert.equal(toggle.currentMenu, spareMag.menu);
  assert.equal(spareMag.menu.selected, 0);
});
