import test from 'node:test';
import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import { FLOORS } from '../Spawner.js';
import { FLOOR_TILES } from '../WorldBuilder.js';

test('footsteps have a cooldown, other sounds do not', async t => {
  const played = [];
  globalThis.Audio = class {
    constructor(src) { this.src = src; }
    play() { played.push(this.src); }
  };
  let time = 0;
  t.mock.method(performance, 'now', () => time);
  const { default: AudioManager } = await import('../AudioManager.js');
  const audio = new AudioManager();
  
  audio.playFootstep();
  assert.equal(played.length, 1, 'the first step always plays');
  time = 199;
  audio.playFootstep();
  assert.equal(played.length, 1, 'too soon');
  time = 200;
  audio.playFootstep();
  assert.equal(played.length, 2);
  
  audio.play('menuMove');
  audio.play('menuMove');
  assert.equal(played.length, 4);
});

test('wood floors have their own footsteps, unknown floors sound like the ground', async t => {
  const played = [];
  globalThis.Audio = class {
    constructor(src) { this.src = src; }
    play() { played.push(this.src); }
  };
  let time = 0;
  t.mock.method(performance, 'now', () => time += 1000);
  const { default: AudioManager } = await import('../AudioManager.js');
  const audio = new AudioManager();
  for (const [floor, sound] of [['wood', /woodFootstep/], [undefined, /footstepSound/], ['lava', /footstepSound/]]) {
    audio.playFootstep(floor);
    assert.match(played.at(-1), sound);
  }
});

test('every sound file exists', async () => {
  const sources = [];
  globalThis.Audio = class {
    constructor(src) { sources.push(src); }
  };
  const { default: AudioManager } = await import('../AudioManager.js');
  new AudioManager();
  for (const src of sources) await access(new URL(`../${src}`, import.meta.url));
});

test('every floor has a look, footsteps and casing sounds of its own', async () => {
  globalThis.Audio = class {};
  const { default: AudioManager } = await import('../AudioManager.js');
  const {floorSounds} = new AudioManager();
  for (const floor of [...Object.values(FLOORS), 'ground']) {
    if (floor !== 'ground') assert.equal(FLOOR_TILES[floor]?.length, 2, `${floor} look`);
    assert.ok(floorSounds[floor]?.footsteps?.length, `${floor} footsteps`);
    assert.ok(floorSounds[floor]?.casings?.length, `${floor} casings`);
    assert.ok(floorSounds[floor].casingVolume > 0 && floorSounds[floor].casingVolume <= 1, `${floor} casing volume`);
  }
});

test('the casing lands a moment after the shot, and sounds like the floor', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const played = [];
  globalThis.Audio = class {
    constructor(src) { this.src = src; }
    play() { played.push(this.src); }
  };
  const { default: AudioManager } = await import('../AudioManager.js');
  const audio = new AudioManager();
  for (const [floor, sound] of [['wood', /woodCasing/], [undefined, /groundCasing/]]) {
    played.length = 0;
    audio.playCasing(floor);
    t.mock.timers.tick(200);
    assert.equal(played.length, 0);
    t.mock.timers.tick(300);
    assert.equal(played.length, 1);
    assert.match(played[0], sound);
  }
});

test('zombie sounds come after the shot, do not start over, and the dangerous one wins', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const played = [];
  globalThis.Audio = class {
    constructor(src) { this.src = src; this.paused = true; this.ended = false; }
    play() { played.push(this.src.match(/\w+(?=\.mp3)/)[0]); this.paused = false; }
    pause() { this.paused = true; }
  };
  const { default: AudioManager } = await import('../AudioManager.js');
  const audio = new AudioManager();
  const [normal, dangerous] = ['ZombieHeardthat', 'ZombieHeardthat2'];
  audio.playZombieHeard(false);
  assert.equal(played.length, 0);
  audio.playZombieHeard(false);
  t.mock.timers.tick(1000);
  assert.deepEqual(played, [normal]);
  
  audio.playZombieHeard(true);
  t.mock.timers.tick(1000);
  assert.deepEqual(played, [normal, dangerous]);
  assert.equal(audio.zombieHeard.paused, true);
  
  audio.playZombieHeard(false);
  audio.playZombieHeard(true);
  t.mock.timers.tick(1000);
  assert.equal(played.length, 2, 'nothing interrupts the dangerous one');
  audio.dangerousZombieHeard.ended = true;
  audio.playZombieHeard(false);
  t.mock.timers.tick(1000);
  assert.deepEqual(played, [normal, dangerous, normal]);
});
