import test from 'node:test';
import assert from 'node:assert/strict';
import Spawner from '../Spawner.js';
import { createGame } from './helpers.js';

function createFloors() {
  const game = createGame();
  return {...game, spawner: new Spawner(game)};
}

test('footsteps sound like the floor you step on', () => {
  const {spawner, audio, press} = createFloors();
  spawner.spawn(1, 0, 'floor', '1');
  const steps = () => audio.played.filter(sound => sound.startsWith('playFootstep'));
  press('d');
  assert.deepEqual(steps(), ['playFootstep wood']);
  press('d');
  assert.equal(steps().length, 2);
  assert.notEqual(steps()[1], 'playFootstep wood');
});

test('floors can be walked on and are two characters wide', () => {
  const {spawner, world, colMap} = createFloors();
  spawner.spawn(1, 0, 'floor', '1');
  assert.equal(world.get('1,0').length, 2);
  assert.ok(!colMap.has('1,0'));
});

test('an unknown floor number is skipped', t => {
  const errors = [];
  t.mock.method(console, 'error', message => errors.push(message));
  const {spawner, floors} = createFloors();
  spawner.spawn(1, 0, 'floor', '99');
  assert.equal(floors.size, 0);
  assert.equal(errors.length, 1);
});

test('things standing on a floor do not leave a hole in it', () => {
  const {builder, floors} = createFloors();
  // two items next to each other in a floor, and one outside with floor on one side
  for (let x = 0; x < 4; x++) for (let y = 0; y < 3; y++) {
    if (y !== 1 || (x !== 1 && x !== 2)) builder.buildFloor(x, y, 'wood');
  }
  builder.fillFloorGaps([{x: 1, y: 1}, {x: 2, y: 1}, {x: 4, y: 1}]);
  assert.equal(floors.get('1,1'), 'wood');
  assert.equal(floors.get('2,1'), 'wood');
  assert.ok(!floors.has('4,1'));
});

test('only real shots drop a casing, on the floor you stand on', () => {
  const {spawner, audio, press, gun} = createFloors();
  const casings = () => audio.played.filter(sound => sound.startsWith('playCasing'));
  spawner.spawn(0, 0, 'floor', '1');
  press('F');
  assert.equal(casings().length, 0, 'empty chamber');
  press('E', 'F');
  assert.deepEqual(casings(), ['playCasing wood']);
  gun.reliability = 0;
  press('F');
  assert.equal(casings().length, 1, 'jammed');
});
