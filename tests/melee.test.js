import test from 'node:test';
import assert from 'node:assert/strict';
import Combat from '../Combat.js';
import MeleeWeapon, { HANDS, MELEE_WEAPONS } from '../MeleeWeapon.js';
import Renderer from '../Renderer.js';
import Spawner from '../Spawner.js';
import { FIGHT_STYLES } from '../fightStyles.js';
import { createGame } from './helpers.js';

// zombies at these places that stand still, the player is at 0,0
function createZombies(...places) {
  const game = createGame();
  game.entitiesArray.length = 0;
  const spawner = new Spawner(game);
  places.forEach(([x, y, number = '1']) => spawner.spawn(x, y, 'entity', number));
  game.entitiesArray.forEach(zombie => zombie.decideMove = () => {});
  return {...game, spawner};
}
// a fight where you decide what the enemy does and every roll is the highest
function createFight(t, {style = 'wildDog', health = 1000, melee = null} = {}) {
  t.mock.method(Math, 'random', () => 0.999);
  const game = createGame();
  const enemy = {name: 'ZOMBIE', health, maxHealth: health, fightStyle: FIGHT_STYLES[style], hurt(amount) { this.health = Math.max(0, this.health - amount); }};
  if (melee) new MeleeWeapon(game.invArr, game.itemConfig, melee, true);
  const combat = new Combat(enemy, game.player);
  const round = (action, enemyAction) => {
    if (enemyAction) combat.chooseEnemyAction = () => enemyAction;
    const before = {enemy: enemy.health, player: game.player.health};
    combat.act(action);
    return {dealt: before.enemy - enemy.health, taken: before.player - game.player.health};
  };
  return {...game, enemy, combat, round};
}

test('a fight starts when a zombie is on your tile, next to you it does not', () => {
  const {press, toggle, entitiesArray, player} = createZombies([1, 0]);
  press('x');
  assert.equal(toggle.gameState, 'game');
  assert.equal(player.health, 150);
  entitiesArray[0].loc.update({x: 0, y: 0});
  press('x');
  assert.equal(toggle.gameState, 'combat');
  assert.equal(toggle.combat.enemy, entitiesArray[0]);
});

test('you can still shoot a zombie next to you', () => {
  const {press, toggle, entitiesArray} = createZombies([1, 0]);
  press('E', 'F');
  assert.equal(entitiesArray.length, 0);
  assert.equal(toggle.combat, null);
});

test('no time passes during a fight, also not in its menus', () => {
  const {press, toggle} = createZombies([0, 0]);
  press('x');
  const {tick, combat} = toggle;
  press('3', 'w', 'e', 's', 'Escape', 'Escape', 'Escape');
  assert.equal(toggle.tick, tick);
  assert.equal(toggle.gameState, 'combat');
  assert.equal(toggle.combat, combat);
});

test('a fight also starts from the inventory', () => {
  const {press, toggle, entitiesArray} = createZombies([5, 0]);
  press('e');
  entitiesArray[0].loc.update({x: 0, y: 0});
  press('s');
  assert.equal(toggle.gameState, 'combat');
});

test('several zombies on your tile fight you one by one', () => {
  const {press, toggle, entitiesArray} = createZombies([0, 0], [0, 0]);
  press('x');
  const first = toggle.combat.enemy;
  first.health = 1;
  toggle.combat.chooseEnemyAction = () => 'CHARGE';
  press('3', '1');
  assert.equal(first.health, 0);
  assert.equal(toggle.gameState, 'game', 'one turn to get away');
  press('x');
  assert.equal(toggle.gameState, 'combat');
  assert.notEqual(toggle.combat.enemy, first);
  assert.equal(entitiesArray.length, 1);
});

test('dying in a fight ends it', () => {
  const {press, toggle, player} = createZombies([0, 0]);
  press('x');
  player.health = 1;
  toggle.combat.enemyCharges = 1;
  toggle.combat.chooseEnemyAction = () => 'ATTACK';
  press('3');
  assert.ok(player.isDead);
  assert.equal(toggle.combat, null);
  assert.equal(toggle.gameState, 'game');
});

test('an attack needs a charge, extra charges make it stronger', t => {
  const {combat, round} = createFight(t);
  assert.deepEqual(round('ATTACK', 'CHARGE'), {dealt: 0, taken: 0});
  assert.equal(combat.message, 'YOU HAVE NO ATTACK CHARGED');
  assert.equal(combat.enemyCharges, 0, 'that was not a round');
  for (const [charges, damage, left] of [[1, 6, 0], [2, 12, 0], [3, 18, 0], [4, 18, 1]]) {
    combat.charges = charges;
    assert.equal(round('ATTACK', 'CHARGE').dealt, damage);
    assert.equal(combat.charges, left);
  }
});

test('a block takes damage off, until three charges break the defense', t => {
  const {combat, round} = createFight(t, {style: 'brawler'});
  combat.charges = 1;
  assert.equal(round('ATTACK', 'BLOCK').dealt, 1);
  combat.charges = 3;
  assert.equal(round('ATTACK', 'BLOCK').dealt, 1);
  assert.equal(combat.charges, 0);
  combat.charges = 1;
  assert.equal(round('ATTACK', 'BLOCK').dealt, 6, 'its defense is broken');
});

test('your blocks run out', t => {
  const {combat, round} = createFight(t);
  combat.enemyCharges = 99;
  assert.equal(round('CHARGE', 'ATTACK').taken, 15);
  for (let i = 0; i < 5; i++) assert.equal(round('BLOCK', 'ATTACK').taken, 12);
  assert.equal(round('BLOCK', 'ATTACK').taken, 0);
  assert.equal(combat.message, 'YOU ARE OUT OF BLOCKS');
});

test('the enemy needs a charge to attack and only blocks when you could attack', () => {
  const {player, entitiesArray} = createZombies([0, 0]);
  const combat = new Combat(entitiesArray[0], player);
  for (const [charges, enemyCharges, expected] of [
    [0, 0, ['CHARGE']], [1, 0, ['BLOCK', 'CHARGE']], [0, 1, ['ATTACK', 'CHARGE']], [1, 1, ['ATTACK', 'BLOCK', 'CHARGE']]
  ]) {
    Object.assign(combat, {charges, enemyCharges});
    const seen = new Set(Array.from({length: 300}, () => combat.chooseEnemyAction()));
    assert.deepEqual([...seen].sort(), expected);
  }
});

test('the turtle blocks while it does other things, until its defense is broken', t => {
  const {combat, round} = createFight(t, {style: 'snappingTurtle'});
  combat.charges = 1;
  combat.enemyCharges = 1;
  assert.deepEqual(round('ATTACK', 'ATTACK'), {dealt: 0, taken: 25});
  combat.charges = 3;
  round('ATTACK', 'CHARGE');
  combat.charges = 1;
  assert.equal(round('ATTACK', 'CHARGE').dealt, 6);
});

test('every style can be fought and every zombie has one', () => {
  assert.equal(Object.keys(FIGHT_STYLES).length, 9);
  const {entitiesArray, player} = createZombies([0, 0, '1'], [0, 0, '3'], [0, 0, '4']);
  const {wildDog, largeSpider} = FIGHT_STYLES;
  assert.deepEqual(entitiesArray.map(zombie => zombie.fightStyle), [wildDog, largeSpider, largeSpider]);
  for (const fightStyle of Object.values(FIGHT_STYLES)) {
    const combat = new Combat({name: 'TEST', health: 10, maxHealth: 10, fightStyle, hurt(n) { this.health -= n; }}, player);
    for (let i = 0; i < 2000 && !combat.isOver; i++) {
      player.health = 150;
      combat.act(combat.charges >= 3 ? 'ATTACK' : 'CHARGE');
    }
    assert.ok(combat.isOver);
  }
});

test('melee weapons have the stats of Adventure 1', () => {
  const stats = ({minDamage, maxDamage, blocks, blockDamage, healing}) => [minDamage, maxDamage, blocks, blockDamage, healing];
  assert.deepEqual(stats(HANDS), [3, 6, 5, 3, 0]);
  assert.deepEqual(stats(MELEE_WEAPONS.brick), [3, 8, 6, 4, 0]);
  assert.deepEqual(stats(MELEE_WEAPONS.scissors), [2, 15, 2, 20, 7]);
  assert.deepEqual(stats(MELEE_WEAPONS.knife), [10, 12, 6, 10, 4]);
});

test('the knife hits harder and heals when it blocks an attack', t => {
  const {combat, round, player} = createFight(t, {melee: 'knife'});
  combat.charges = 1;
  assert.equal(round('ATTACK', 'CHARGE').dealt, 12);
  player.health = 100;
  assert.equal(round('BLOCK', 'ATTACK').taken, 1, '15 - 10 - 4 healed');
  assert.equal(round('BLOCK', 'CHARGE').taken, 0, 'nothing to block, no healing');
});

test('you can use a bandage and switch weapons during a fight', () => {
  const {press, toggle, spawner, player, invArr} = createZombies([0, 0]);
  spawner.spawn(0, 0, 'start', '24');
  spawner.spawn(0, 0, 'start', '26');
  spawner.spawn(0, 0, 'start', '18');
  assert.equal(player.melee.type, 'brick', 'the first one is equipped');
  press('x');
  player.health = 10;
  press('e', 'd', 'd', 'd', 'd', 'd', 'd', 'Enter');
  assert.equal(player.health, 85);
  press('a', 'a', 'a', 'a', 's', 'Enter', 'Escape');
  assert.equal(toggle.gameState, 'combat');
  assert.equal(toggle.combat.weapon, MELEE_WEAPONS.knife);
  assert.ok(player.objectEquipped, 'you keep your gun');
  invArr.at(-1).select();
  assert.equal(toggle.combat.weapon, HANDS);
});

test('melee weapons are saved, and loading ends the fight', () => {
  const {press, toggle, spawner, storage, player, invArr} = createZombies([0, 0]);
  spawner.spawn(0, 0, 'start', '24');
  spawner.spawn(0, 0, 'item', '25');
  press('f');
  assert.ok(toggle.combat);
  storage.save('TEST');
  player.melee = null;
  assert.match(storage.load(storage.list()[0].key), /^LOADED/);
  assert.equal(toggle.combat, null);
  assert.equal(player.melee.type, 'brick');
  assert.ok(invArr.includes(player.melee));
  assert.equal(invArr.filter(item => item instanceof MeleeWeapon).length, 2);
});

test('the fight screen always has the same size', () => {
  const game = createZombies([0, 0, '3']);
  new MeleeWeapon(game.invArr, game.itemConfig, 'scissors', true);
  assert.ok(String(game.player.melee).length <= 66);
  const screen = {grid: {}, leftPanel: {}, rightPanel: {}};
  globalThis.document = {getElementById: id => screen[id]};
  const renderer = new Renderer({...game, WIDTH: 33, HEIGHT: 25});
  game.press('x');
  game.toggle.flash = null;
  const {combat} = game.toggle;
  const heights = new Set();
  for (let i = 0; i < 300; i++) {
    game.player.health = 150;
    combat.enemy.health = 20;
    combat.act(['ATTACK', 'BLOCK', 'CHARGE', 'CHARGE'][i % 4]);
    assert.ok(combat.log.length <= 5);
    renderer.draw();
    const lines = screen.grid.textContent.split('\n');
    heights.add(lines.length);
    assert.ok(lines.every(line => line.trimEnd().length <= 67), screen.grid.textContent);
  }
  assert.equal(heights.size, 1);
});

test('cows fight with the stats of the snapping turtle, also only on your tile', () => {
  const {press, toggle, entitiesArray} = createZombies([1, 0, '2']);
  const [cow] = entitiesArray;
  press('x');
  assert.equal(toggle.combat, null);
  cow.loc.update({x: 0, y: 0});
  press('x');
  assert.equal(toggle.combat.enemy, cow);
  assert.equal(toggle.combat.style, FIGHT_STYLES.snappingTurtle);
  assert.equal(cow.maxHealth, 10);
  
  const {combat} = toggle;
  combat.chooseEnemyAction = () => 'CHARGE';
  press('3', '1');
  assert.equal(cow.health, 10, 'it always blocks');
  press('3', '3', '3', '1');
  assert.equal(combat.enemyBlockDamage, 0, 'three charges break its defense');
  press('3', '3', '1');
  assert.equal(cow.health, 0);
  assert.equal(toggle.combat, null);
});
