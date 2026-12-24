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
  for (const [floor, sound] of [['wood', /casingWood/], [undefined, /casingGround/]]) {
    played.length = 0;
    audio.playCasing(floor);
    t.mock.timers.tick(200);
    assert.equal(played.length, 0);
    t.mock.timers.tick(300);
    assert.equal(played.length, 1);
    assert.match(played[0], sound);
  }
});

test('the zombie sound comes after the shot and does not start over', async t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const played = [];
  globalThis.Audio = class {
    constructor(src) { this.src = src; this.paused = true; this.ended = false; }
    play() { played.push(this.src); this.paused = false; }
  };
  const { default: AudioManager } = await import('../AudioManager.js');
  const audio = new AudioManager();
  audio.playZombieHeard();
  assert.equal(played.length, 0);
  audio.playZombieHeard();
  t.mock.timers.tick(1000);
  assert.deepEqual(played, ['./Sounds/ZombieHeardthat.mp3']);
  audio.zombieHeard.ended = true;
  audio.playZombieHeard();
  t.mock.timers.tick(1000);
  assert.equal(played.length, 2);
});
