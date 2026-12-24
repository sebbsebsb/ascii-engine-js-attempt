import test from 'node:test';
import assert from 'node:assert/strict';
import Vector from '../Vector.js';
import { createGame } from './helpers.js';

// a game where the only thing around is one zombie that stands still
function createZombie(x, y) {
  const game = createGame();
  game.entitiesArray.shift();
  const [zombie] = game.entitiesArray;
  zombie.loc.update({x, y});
  return {...game, zombie};
}

test('zombies only get you on your own tile, and then they stay there', () => {
  for (const [x, y, gets] of [[0, 0, true], [1, 0, false], [-1, 1, false]]) {
    const {entityHandler, player, zombie} = createZombie(x, y);
    let moves = 0;
    zombie.decideMove = () => { moves++; };
    assert.equal(entityHandler.update(), gets ? zombie : null, `zombie at ${x},${y}`);
    assert.equal(moves, gets ? 0 : 1);
    assert.equal(player.health, 150, 'the fight decides that');
  }
});

test('entities that do not fight just hurt you on your tile', () => {
  const {entityHandler, entitiesArray, player} = createGame();
  const [entity] = entitiesArray;
  Object.defineProperty(entity, 'fightStyle', {value: null});
  entity.decideMove = () => {};
  entity.loc.update({x: 1, y: 0});
  entityHandler.update();
  assert.equal(player.health, 150);
  entity.loc.update({x: 0, y: 0});
  assert.equal(entityHandler.update(), null);
  assert.equal(player.health, 145);
});

test('a shot is heard within 40 tiles', () => {
  for (const [x, hears] of [[40, true], [41, false]]) {
    const {press, zombie, gun} = createZombie(x, 0);
    zombie.decideMove = () => {};
    press('F');
    assert.equal(zombie.investigating, null, 'an empty click is silent');
    gun.bulletInChamber = true;
    press('F');
    assert.equal(zombie.investigating !== null, hears, `${x} tiles away`);
  }
});

test('zombies walk to where the shot was, not to where you went', t => {
  t.mock.method(Math, 'random', () => 0.5); // no random steps
  const {zombie, glob, entityHandler} = createZombie(30, 0);
  entityHandler.makeNoise(glob, 40);
  glob.update({x: 200, y: 200});
  
  zombie.decideMove();
  assert.equal(zombie.loc.toString(), '29,0');
  assert.equal(zombie.render(), '??');
  for (let i = 0; i < 29; i++) zombie.decideMove();
  assert.equal(zombie.loc.toString(), '0,0');
  assert.equal(zombie.investigating, null, 'stops looking when it gets there');
});

test('zombies give up on a noise they cannot reach', t => {
  t.mock.method(Math, 'random', () => 0.5);
  const {zombie, colMap} = createZombie(30, 0);
  zombie.hear(new Vector(0, 0), 40);
  for (let x = 29; x <= 31; x++) for (let y = -1; y <= 1; y++) colMap.set(`${x},${y}`, true);
  for (let i = 0; i < 99; i++) zombie.decideMove();
  assert.ok(zombie.investigating);
  zombie.decideMove();
  assert.equal(zombie.investigating, null);
});

test('seeing you matters more than a noise', () => {
  const {zombie} = createZombie(5, 0);
  zombie.hear(new Vector(30, 0), 40);
  zombie.decideMove();
  assert.equal(zombie.investigating.loc.toString(), '0,0', 'where you are');
});

test('entities slide along walls', () => {
  const {zombie, colMap} = createZombie(5, 5);
  colMap.set('4,4', true);
  zombie.moveTowardLoc(new Vector(0, 0));
  assert.equal(zombie.loc.toString(), '4,5');
});

test('zombies cannot walk or attack through a diagonal wall', () => {
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const {zombie, colMap, glob, entityHandler, player} = createZombie(x, y);
    colMap.set(`${x},0`, true);
    colMap.set(`0,${y}`, true);
    assert.ok(!zombie.moveTowardLoc(glob));
    assert.equal(zombie.loc.toString(), `${x},${y}`);
    zombie.decideMove = () => {};
    entityHandler.update();
    assert.equal(player.health, 150);
  }
});

test('zombies can still go around a single corner', () => {
  const {zombie, colMap, glob} = createZombie(1, 1);
  colMap.set('1,0', true);
  assert.ok(zombie.moveTowardLoc(glob));
  assert.equal(zombie.loc.toString(), '0,0');
});

test('zombies cannot see you through a wall, but still hear you', t => {
  t.mock.method(Math, 'random', () => 0.9); // always chases when it can
  const {zombie, colMap, entityHandler, glob} = createZombie(5, 0);
  colMap.set('2,0', true);
  zombie.decideMove();
  assert.equal(zombie.state, 'idle');
  
  zombie.loc.update({x: 5, y: 0});
  entityHandler.makeNoise(glob, 40);
  zombie.decideMove();
  assert.equal(zombie.state, 'investigating');
  
  zombie.loc.update({x: 5, y: 0});
  colMap.clear();
  zombie.decideMove();
  assert.equal(zombie.state, 'chasing');
});

test('zombies that lose you walk to where they last saw you', t => {
  t.mock.method(Math, 'random', () => 0.9); // no random steps
  const {zombie, colMap, glob} = createZombie(6, 0);
  zombie.decideMove();
  assert.equal(zombie.state, 'chasing');
  
  // you go around the corner of a wall
  for (let x = 1; x <= 8; x++) colMap.set(`${x},1`, true);
  glob.update({x: 0, y: 5});
  zombie.decideMove();
  assert.equal(zombie.state, 'investigating');
  assert.equal(zombie.investigating.loc.toString(), '0,0', 'not where you are now');
  
  for (let i = 0; i < 10 && zombie.state !== 'chasing'; i++) zombie.decideMove();
  assert.equal(zombie.state, 'chasing', 'and sees you again from there');
});

test('zombies that find nothing there go back to wandering', t => {
  t.mock.method(Math, 'random', () => 0.9);
  const {zombie, glob} = createZombie(6, 0);
  zombie.decideMove();
  glob.update({x: 300, y: 300});
  for (let i = 0; i < 5; i++) zombie.decideMove();
  assert.equal(zombie.loc.toString(), '0,0');
  assert.equal(zombie.investigating, null);
  zombie.decideMove();
  assert.equal(zombie.state, 'idle');
});

test('a sound tells you that a zombie heard your shot', () => {
  const heardSounds = game => game.audio.played.filter(sound => sound.startsWith('playZombieHeard')).length;
  for (const [x, sounds] of [[40, 1], [41, 0]]) {
    const game = createZombie(x, 0);
    game.zombie.decideMove = () => {};
    game.press('F');
    assert.equal(heardSounds(game), 0, 'an empty click');
    game.press('E', 'F');
    assert.equal(heardSounds(game), sounds, `${x} tiles away`);
  }
});

test('no sound if only a cow heard it, or if the shot killed the only listener', () => {
  const played = game => game.audio.played.some(sound => sound.startsWith('playZombieHeard'));
  const withCow = createGame();
  withCow.entitiesArray.pop(); // the zombie
  withCow.press('E', 'F');
  assert.ok(!played(withCow));
  
  const killed = createZombie(2, 0);
  killed.zombie.decideMove = () => {};
  killed.press('E', 'F');
  assert.equal(killed.zombie.health, 0);
  assert.ok(!played(killed));
});

// a room around 0,0 with its only door on the far side from the zombie at 10,0
function createRoom() {
  const game = createZombie(10, 0);
  for (let i = -3; i <= 3; i++) {
    for (const spot of [`3,${i}`, `-3,${i}`, `${i},3`, `${i},-3`]) game.colMap.set(spot, true);
  }
  game.colMap.delete('-3,0');
  return game;
}

test('zombies find the door to where the shot was', t => {
  t.mock.method(Math, 'random', () => 0.5); // never stops
  const {zombie, glob, entityHandler} = createRoom();
  entityHandler.makeNoise(glob, 40);
  glob.update({x: 300, y: 300});
  for (let i = 0; i < 30 && zombie.investigating; i++) zombie.decideMove();
  assert.equal(zombie.loc.toString(), '0,0');
  assert.equal(zombie.investigating, null);
});

test('a new shot changes the way, seeing you ends it', t => {
  t.mock.method(Math, 'random', () => 0.9);
  const {zombie, glob} = createZombie(30, 0);
  glob.update({x: 300, y: 300});
  zombie.hear(new Vector(0, 0), 40);
  zombie.decideMove();
  assert.equal(zombie.loc.toString(), '29,0');
  zombie.hear(new Vector(60, 0), 40);
  zombie.decideMove();
  assert.equal(zombie.loc.toString(), '30,0');
  
  glob.update({x: 30, y: 5});
  zombie.decideMove();
  assert.equal(zombie.state, 'chasing');
  assert.equal(zombie.investigating.isNoise, false);
  assert.equal(zombie.routeMap, null);
});

test('zombies without a gunshot do not use the way around walls', t => {
  t.mock.method(Math, 'random', () => 0.9);
  const {zombie, glob, colMap} = createRoom();
  const walls = [...colMap.keys()];
  colMap.clear();
  zombie.decideMove(); // sees you
  walls.forEach(wall => colMap.set(wall, true));
  glob.update({x: 300, y: 300});
  for (let i = 0; i < 50; i++) zombie.decideMove();
  assert.equal(zombie.state, 'investigating');
  assert.equal(zombie.loc.toString(), '4,0', 'stuck at the wall');
});

test('a loaded zombie finds its way to the shot again', t => {
  t.mock.method(Math, 'random', () => 0.5);
  const {zombie, glob, entityHandler, storage, entitiesArray} = createRoom();
  entityHandler.makeNoise(glob, 40);
  zombie.decideMove();
  storage.save('TEST');
  assert.match(storage.load(storage.list()[0].key), /^LOADED/);
  const [loaded] = entitiesArray;
  glob.update({x: 300, y: 300});
  for (let i = 0; i < 30 && loaded.investigating; i++) loaded.decideMove();
  assert.equal(loaded.loc.toString(), '0,0');
});
