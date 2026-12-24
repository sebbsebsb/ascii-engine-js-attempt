import test from 'node:test';
import assert from 'node:assert/strict';
import Spawner from '../Spawner.js';
import Vector from '../Vector.js';
import { createGame } from './helpers.js';

// spawns one entity from the map into an otherwise empty game
function createWith(number, x, y) {
  const game = createGame();
  game.entitiesArray.length = 0;
  new Spawner(game).spawn(x, y, 'entity', number);
  return {...game, zombie: game.entitiesArray[0]};
}

test('normal zombies die in one 9mm hit, the other two take two', () => {
  for (const [number, name, hits] of [['1', 'ZOMBIE', 1], ['3', 'TOUGH ZOMBIE', 2], ['4', 'HUNTER ZOMBIE', 2]]) {
    const {zombie, entityHandler, glob, gun} = createWith(number, 2, 0);
    assert.equal(zombie.name, name);
    assert.ok(name.length <= 18, 'fits in the side panel');
    for (let i = 1; i <= hits; i++) {
      assert.ok(zombie.health > 0);
      entityHandler.shoot(glob, gun);
    }
    assert.equal(zombie.health, 0);
  }
});

test('apart from that they are the same as a normal zombie', () => {
  const [normal, tough, hunter] = ['1', '3', '4'].map(number => createWith(number, 2, 0).zombie);
  for (const zombie of [tough, hunter]) {
    assert.deepEqual([zombie.damage, zombie.reach], [normal.damage, normal.reach]);
    for (const state of ['idle', 'chasing', 'investigating']) {
      normal.state = zombie.state = state;
      assert.equal(zombie.render(), normal.render());
    }
  }
  assert.equal(tough.hearingRange, normal.hearingRange);
});

test('only the hunter hears a shot from the other side of the map', () => {
  for (const [number, hears] of [['1', false], ['3', false], ['4', true]]) {
    const {zombie, glob, entityHandler} = createWith(number, 500, 500);
    glob.update({x: -500, y: -500});
    entityHandler.makeNoise(glob);
    assert.equal(zombie.investigating !== null, hears, zombie.name);
  }
});

test('the hunter remembers the shot long enough to get there', () => {
  const {zombie, glob} = createWith('4', 500, 500);
  zombie.hear(new Vector(-500, -500));
  glob.update({x: -500, y: 500}); // far from the way there
  for (let i = 0; i < 3000 && zombie.investigating; i++) zombie.decideMove();
  assert.ok(zombie.loc.distMax(new Vector(-500, -500)) <= 1);
});

test('the new zombies are saved with what they heard', () => {
  for (const number of ['3', '4']) {
    const {storage, zombie, entitiesArray} = createWith(number, 30, 0);
    zombie.hear(new Vector(1, 2));
    zombie.hurt(10);
    storage.save('TEST');
    entitiesArray.length = 0;
    assert.equal(storage.load(storage.list()[0].key), 'LOADED "TEST"');
    const [loaded] = entitiesArray;
    assert.equal(loaded.constructor, zombie.constructor);
    assert.equal(loaded.health, 10);
    assert.deepEqual(loaded.investigating, zombie.investigating);
  }
});

test('hunters have their own sound, and only zombies that were not alert yet count', () => {
  for (const [number, sound] of [['1', 'playZombieHeard false'], ['3', 'playZombieHeard false'], ['4', 'playZombieHeard true']]) {
    const {zombie, press, audio} = createWith(number, 30, 0);
    const sounds = () => audio.played.filter(name => name.startsWith('playZombieHeard'));
    zombie.decideMove = () => {};
    press('E', 'F', 'F');
    assert.deepEqual(sounds(), [sound], 'only the first shot');
    zombie.investigating = null; // gave up
    press('F');
    assert.deepEqual(sounds(), [sound, sound]);
  }
});

test('a hunter that hears you together with normal zombies plays its own sound', () => {
  const game = createWith('4', 30, 0);
  new Spawner(game).spawn(20, 0, 'entity', '1');
  game.press('E', 'F');
  assert.deepEqual(game.audio.played.filter(name => name.startsWith('playZombieHeard')), ['playZombieHeard true']);
});
