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

test('apart from their health and hearing they are the same as a normal zombie', () => {
  const [normal, tough, hunter] = ['1', '3', '4'].map(number => createWith(number, 2, 0).zombie);
  for (const zombie of [tough, hunter]) {
    assert.deepEqual([zombie.damage, zombie.reach], [normal.damage, normal.reach]);
    for (const state of ['idle', 'chasing', 'investigating']) {
      normal.state = zombie.state = state;
      assert.equal(zombie.render(), normal.render());
    }
  }
});

test('each type hears the same shot from a different distance', () => {
  for (const [number, tiles] of [['1', 40], ['3', 20], ['4', 160]]) {
    for (const [x, hears] of [[tiles, true], [tiles + 1, false]]) {
      const {zombie, glob, entityHandler} = createWith(number, x, 0);
      entityHandler.makeNoise(glob, 40);
      assert.equal(zombie.investigating !== null, hears, `${zombie.name} from ${x} tiles`);
    }
  }
});

test('the hunter remembers the shot long enough to get there', () => {
  const {zombie, glob} = createWith('4', 500, 500);
  zombie.hear(new Vector(-500, -500), 250);
  glob.update({x: -500, y: 500}); // far from the way there
  for (let i = 0; i < 3000 && zombie.investigating; i++) zombie.decideMove();
  assert.ok(zombie.loc.distMax(new Vector(-500, -500)) <= 1);
});

test('the new zombies are saved with what they heard', () => {
  for (const number of ['3', '4']) {
    const {storage, zombie, entitiesArray} = createWith(number, 30, 0);
    zombie.hear(new Vector(1, 2), 80);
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

const heardSounds = ({audio}) => audio.played.filter(name => name.startsWith('playZombieHeard'));

test('only zombies that were not alert yet count for the sound, whatever type they are', () => {
  for (const number of ['1', '3', '4']) {
    const {zombie, press, audio, colMap} = createWith(number, 15, 0);
    colMap.set('5,0', true); // so it can't see you
    zombie.decideMove = () => {};
    press('E', 'F', 'F');
    assert.deepEqual(heardSounds({audio}), ['playZombieHeard 1'], 'only the first shot');
    zombie.investigating = null; // gave up
    press('F');
    assert.equal(heardSounds({audio}).length, 2);
  }
});

test('zombies that are already after you do not make a group bigger', () => {
  const game = createWith('1', 30, 0);
  const spawner = new Spawner(game);
  for (let i = 1; i < 10; i++) spawner.spawn(30, i, 'entity', i % 2 ? '1' : '4');
  game.entitiesArray.forEach(zombie => zombie.decideMove = () => {});
  game.press('E', 'F');
  assert.deepEqual(heardSounds(game), ['playZombieHeard 10']);
  game.zombie.investigating = null;
  game.press('F');
  assert.deepEqual(heardSounds(game), ['playZombieHeard 10', 'playZombieHeard 1']);
});
