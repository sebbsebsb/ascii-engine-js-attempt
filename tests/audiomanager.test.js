import test from 'node:test';
import assert from 'node:assert/strict';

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
  
  audio.play('footstep');
  assert.equal(played.length, 1, 'the first step always plays');
  time = 199;
  audio.play('footstep');
  assert.equal(played.length, 1, 'too soon');
  time = 200;
  audio.play('footstep');
  assert.equal(played.length, 2);
  
  audio.play('menuMove');
  audio.play('menuMove');
  assert.equal(played.length, 4);
});
