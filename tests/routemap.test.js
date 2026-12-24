import test from 'node:test';
import assert from 'node:assert/strict';
import Vector from '../Vector.js';
import RouteMap, { getRouteMap } from '../RouteMap.js';
import { createGame } from './helpers.js';

// '#' is a wall, 'A' the start and 'B' the goal
function parse(...rows) {
  const colMap = new Map();
  const spots = {};
  rows.forEach((row, y) => [...row].forEach((char, x) => {
    if (char === '#') colMap.set(`${x},${y}`, true);
    else if (char !== ' ') spots[char] = new Vector(x, y);
  }));
  return {colMap, from: spots.A, to: spots.B};
}

// follows the way with the normal movement rules, returns how many steps it took. null if there is none
function walk({from, to, colMap}) {
  const routeMap = new RouteMap(to, colMap);
  const expected = routeMap.getSteps(from);
  if (expected === null) {
    assert.equal(routeMap.getNextTile(from), null);
    return null;
  }
  const loc = from.clone();
  let steps = 0;
  for (let tile = routeMap.getNextTile(loc); tile; tile = routeMap.getNextTile(loc)) {
    assert.equal(loc.distMax(tile), 1, 'one tile at a time');
    assert.ok(loc.tryMove(new Vector(tile.x - loc.x, tile.y - loc.y), colMap), `can step to ${tile}`);
    steps++;
  }
  assert.ok(loc.equals(to), 'ends at the goal');
  assert.equal(steps, expected);
  return steps;
}

test('goes straight when nothing is in the way', () => {
  const colMap = new Map();
  assert.equal(walk({from: new Vector(0, 0), to: new Vector(-30, 12), colMap}), 30);
  assert.equal(walk({from: new Vector(3, 3), to: new Vector(3, 3), colMap}), 0);
});

test('finds the way out of a dead end', () => {
  const steps = walk(parse(
    '          ',
    ' ######   ',
    '      #   ',
    '   A  # B ',
    '      #   ',
    ' ######   ',
    '          '
  ));
  assert.equal(steps, 12);
});

test('does not squeeze through diagonal gaps', () => {
  assert.equal(walk(parse(
    '#####',
    '#A# #',
    '## B#',
    '#####'
  )), null);
});

test('there is no way into a closed room, into a wall, or from too far away', () => {
  const map = parse(
    '      ',
    ' ###  ',
    ' #B# A',
    ' ###  '
  );
  assert.equal(walk(map), null);
  assert.equal(walk({...map, to: new Vector(1, 1)}), null);
  assert.equal(walk({from: new Vector(150, 0), to: new Vector(0, 0), colMap: new Map()}), 150);
  assert.equal(walk({from: new Vector(151, 0), to: new Vector(0, 0), colMap: new Map()}), null);
});

test('is as short as possible on random maps', () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let found = 0;
  for (let round = 0; round < 60; round++) {
    const colMap = new Map();
    for (let x = -1; x <= 15; x++) for (let y = -1; y <= 15; y++) {
      if (x < 0 || y < 0 || x > 14 || y > 14 || random() < 0.3) colMap.set(`${x},${y}`, true);
    }
    const from = new Vector(0, 0);
    const to = new Vector(14, 14);
    colMap.delete('0,0');
    colMap.delete('14,14');
    
    // checked against repeating "one more than my best neighbor" until nothing changes
    const steps = new Map([['14,14', 0]]);
    for (let changed = true; changed;) {
      changed = false;
      for (let x = 0; x <= 14; x++) for (let y = 0; y <= 14; y++) {
        if (colMap.has(`${x},${y}`)) continue;
        for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
          const next = new Vector(x, y);
          if (!next.tryMove(new Vector(dx, dy), colMap)) continue;
          const better = (steps.get(next.toString()) ?? Infinity) + 1;
          if (better < (steps.get(`${x},${y}`) ?? Infinity)) {
            steps.set(`${x},${y}`, better);
            changed = true;
          }
        }
      }
    }
    assert.equal(walk({from, to, colMap}), steps.get('0,0') ?? null);
    if (steps.has('0,0')) found++;
  }
  assert.ok(found > 10 && found < 60, 'some with and some without a way');
});

test('everyone who heard the same shot shares one route map', () => {
  const {entityHandler, entitiesArray, colMap, glob} = createGame();
  const [, zombie] = entitiesArray;
  entitiesArray.length = 0;
  for (let i = 0; i < 100; i++) {
    entitiesArray.push(new zombie.constructor(10, new Vector(20 + i % 10, i % 20), colMap, glob, 10));
  }
  entityHandler.makeNoise(glob, 40);
  glob.update({x: 300, y: 300});
  entityHandler.update();
  assert.equal(new Set(entitiesArray.map(entity => entity.routeMap)).size, 1);
  assert.ok(entitiesArray[0].routeMap);
});

test('a new goal or new walls make a new route map', () => {
  const colMap = new Map();
  const first = getRouteMap(new Vector(1, 1), colMap);
  assert.equal(getRouteMap(new Vector(1, 1), colMap), first);
  colMap.set('0,0', true);
  const second = getRouteMap(new Vector(1, 1), colMap);
  assert.notEqual(second, first);
  assert.notEqual(getRouteMap(new Vector(2, 1), colMap), second);
});
