import Vector from './Vector.js';
import Cow from './Cow.js';
import Zombie from './Zombie.js';
import ToughZombie from './ToughZombie.js';
import HunterZombie from './HunterZombie.js';
import Mag from './Mag.js';
import Bullets from './Bullets.js';
import Gun from './Gun.js';
import Silencer from './Silencer.js';
import Healing from './Healing.js';
import MeleeWeapon from './MeleeWeapon.js';

// in the map spreadsheet the color of a cell is the type (floor, entity, item, start or portal)
// and the number in it is one of the numbers below. portals can have any number, see Portals.js.
// if you add one or change its stats, also update the Spawn Guide sheet in MapImporter.xlsm.
// don't reuse or change old numbers, or existing maps will change

export const FLOORS = {
  1: 'wood'
};

const ENTITIES = {
  1: 'zombie',
  2: 'cow',
  3: 'toughZombie',
  4: 'hunterZombie'
};

// used for both items on the ground and items the player starts with
const ITEMS = {
  1: {kind: 'gun', type: '9mm'},
  2: {kind: 'gun', type: '9mm', mag: {size: 12, bullets: 12}},
  3: {kind: 'mag', type: '9mm', size: 12, bullets: 12},
  4: {kind: 'mag', type: '9mm', size: 12, bullets: 6},
  5: {kind: 'mag', type: '9mm', size: 12, bullets: 0},
  6: {kind: 'mag', type: '9mm', size: 24, bullets: 24},
  7: {kind: 'mag', type: '9mm', size: 24, bullets: 12},
  8: {kind: 'mag', type: '9mm', size: 24, bullets: 0},
  9: {kind: 'bullets', type: '9mm', bullets: 5},
  10: {kind: 'bullets', type: '9mm', bullets: 10},
  11: {kind: 'bullets', type: '9mm', bullets: 20},
  12: {kind: 'bullets', type: '9mm', bullets: 24},
  13: {kind: 'gun', type: '.308', mag: {size: 5, bullets: 5}},
  14: {kind: 'mag', type: '.308', size: 5, bullets: 5},
  15: {kind: 'mag', type: '.308', size: 5, bullets: 0},
  16: {kind: 'bullets', type: '.308', bullets: 10},
  17: {kind: 'silencer', shots: 20},
  18: {kind: 'healing', name: 'BANDAGE', percent: 50},
  19: {kind: 'healing', name: 'MED KIT', percent: 100},
  20: {kind: 'gun', type: '.50', mag: {size: 7, bullets: 7}},
  21: {kind: 'mag', type: '.50', size: 7, bullets: 7},
  22: {kind: 'mag', type: '.50', size: 7, bullets: 0},
  23: {kind: 'bullets', type: '.50', bullets: 10},
  24: {kind: 'melee', type: 'brick'},
  25: {kind: 'melee', type: 'scissors'},
  26: {kind: 'melee', type: 'knife'}
};

// stats of each gun, by ammo type. loudness is how many tiles away a normal zombie hears it.
// new ammo types also need sounds in AudioManager.js
const GUN_STATS = {
  '9mm': {name: 'BERETTA M9', magType: '9mm', damage: 10, range: 5, accuracy: 95, reliability: 95, loudness: 40, hasVats: false, reloadTime: 5},
  '.308': {name: 'REMINGTON 700', magType: '.308', damage: 50, range: 15, accuracy: 98, reliability: 98, loudness: 80, hasVats: true, reloadTime: 8},
  '.50': {name: 'DEAGLE', magType: '.50', damage: 50, range: 6, accuracy: 90, reliability: 90, loudness: 50, hasVats: false, reloadTime: 5}
};

export default class Spawner {
  constructor({glob, colMap, player, entitiesArray, groundItems, inventory, itemConfig, builder, portals}) {
    this.glob = glob;
    this.colMap = colMap;
    this.player = player;
    this.entitiesArray = entitiesArray;
    this.groundItems = groundItems;
    this.inventory = inventory;
    this.itemConfig = itemConfig;
    this.builder = builder;
    this.portals = portals;
  }
  
  // a mistake in the map skips that spawn, so the rest of the game still works
  spawn(x, y, type, number) {
    try {
      const loc = new Vector(x, y);
      switch (type) {
        case 'floor':
          if (!FLOORS[number]) throw new Error('unknown floor number');
          this.builder.buildFloor(loc, null, FLOORS[number]);
          break;
        case 'entity':
          this.entitiesArray.push(this.createEntity(number, loc));
          break;
        case 'item':
          this.groundItems.place(loc, this.createItem(number));
          break;
        case 'start':
          this.giveToPlayer(this.createItem(number));
          break;
        case 'portal':
          if (!/^\d+$/.test(number)) throw new Error('portals need a number');
          this.portals.place(loc, Number(number));
          break;
        default:
          throw new Error('unknown type');
      }
    } catch (error) {
      console.error(`bad spawn "${type} ${number}" at ${x},${y}: ${error.message}`);
    }
  }
  // the first gun and the first melee weapon are equipped
  giveToPlayer(item) {
    this.inventory.add(item);
    if (item instanceof Gun && !this.player.objectEquipped) {
      item.equipped = true;
      this.player.equip(item);
    }
    if (item instanceof MeleeWeapon) this.player.melee ??= item;
  }
  createEntity(number, loc) {
    switch (ENTITIES[number]) {
      case 'zombie':
        return new Zombie(10, loc, this.colMap, this.glob, 10);
      case 'cow':
        return new Cow(100, loc, this.colMap, this.glob, 5);
      case 'toughZombie':
        return new ToughZombie(20, loc, this.colMap, this.glob, 10); // 2 shots with the 9mm
      case 'hunterZombie':
        return new HunterZombie(20, loc, this.colMap, this.glob, 10);
      default:
        throw new Error('unknown entity number');
    }
  }
  createItem(number) {
    const item = ITEMS[number];
    switch (item?.kind) {
      case 'gun':
        return this.createGun(item);
      case 'mag':
        return this.createMag(item);
      case 'bullets':
        return new Bullets([], this.itemConfig, item.type, item.bullets);
      case 'silencer':
        return new Silencer([], this.itemConfig, item.shots);
      case 'healing':
        return new Healing([], this.itemConfig, item.name, item.percent);
      case 'melee':
        return new MeleeWeapon([], this.itemConfig, item.type);
      default:
        throw new Error('unknown item number');
    }
  }
  createMag({type, size, bullets}) {
    return new Mag([], this.itemConfig, type, size, bullets);
  }
  createGun({type, mag}) {
    const loadedMag = mag ? this.createMag({type, ...mag}) : null;
    return new Gun([], this.itemConfig, GUN_STATS[type], {mag: loadedMag});
  }
}
