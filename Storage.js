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

const SAVE_PREFIX = 'ascii-engine-save:'; // every save has its own key: this and a number
const OLD_SAVE_KEY = 'ascii-engine-save'; // from when there was only one save
const SAVE_VERSION = 6; // raise this when the save format changes, and convert older saves in upgrade()
const OLD_POSITION_KEY = 'glob'; // even older saves only had the player's position

// like 2026-12-24 10:30, in local time
function formatDate(time) {
  const date = new Date(time);
  const two = n => String(n).padStart(2, '0');
  const day = [date.getFullYear(), two(date.getMonth() + 1), two(date.getDate())].join('-');
  return `${day} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

// what each entity type is called in a save, new types need adding here
const ENTITY_KINDS = {
  cow: Cow,
  zombie: Zombie,
  toughZombie: ToughZombie,
  hunterZombie: HunterZombie
};

// saves and loads the whole game. new item types need adding to the pack/unpack functions
// save(), load() and delete() return a message for the menu
export default class Storage {
  constructor({glob, colMap, player, toggle, effects, items, groundItems, entitiesArray, invArr, itemConfig, WORLDMAPSIZE}) {
    this.glob = glob;
    this.colMap = colMap;
    this.player = player;
    this.toggle = toggle;
    this.effects = effects;
    this.items = items;
    this.groundItems = groundItems;
    this.entitiesArray = entitiesArray;
    this.invArr = invArr;
    this.itemConfig = itemConfig;
    this.WORLDMAPSIZE = WORLDMAPSIZE;
  }
  
  // all saves for the menus, newest first
  list() {
    const saves = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key.startsWith(SAVE_PREFIX) || key === OLD_SAVE_KEY || key === OLD_POSITION_KEY) {
        saves.push(this.describe(key));
      }
    }
    return saves.sort((a, b) => b.savedAt - a.savedAt);
  }
  describe(key) {
    let {name, savedAt = 0} = this.read(key) ?? {};
    if (key === OLD_POSITION_KEY) name = 'OLD SAVE (POSITION ONLY)';
    else if (key === OLD_SAVE_KEY) name ??= 'OLD SAVE';
    else name ??= 'UNREADABLE SAVE';
    
    return {key, name, savedAt, toString: () => savedAt ? `${name}  ${formatDate(savedAt)}` : name};
  }
  // the first one that isn't taken: SAVE 1, SAVE 2 etc
  getDefaultName() {
    const names = this.list().map(save => save.name);
    let number = 1;
    while (names.includes(`SAVE ${number}`)) number++;
    return `SAVE ${number}`;
  }
  getSaveProblem() {
    return this.player.isDead ? "CAN'T SAVE WHEN DEAD" : null;
  }
  getNewKey() {
    let id = Date.now();
    while (localStorage.getItem(SAVE_PREFIX + id) !== null) id++;
    return SAVE_PREFIX + id;
  }
  
  // makes a new save, or overwrites one if you pass its key
  save(name, key = this.getNewKey()) {
    const problem = this.getSaveProblem();
    if (problem) return problem;
    
    try {
      localStorage.setItem(key, JSON.stringify({name, savedAt: Date.now(), state: this.getState()}));
    } catch (error) {
      console.error(error);
      return 'SAVE FAILED';
    }
    return `SAVED "${name}"`;
  }
  delete(key) {
    const {name} = this.describe(key);
    localStorage.removeItem(key);
    return `DELETED "${name}"`;
  }
  load(key) {
    const save = this.read(key);
    if (!save) return localStorage.getItem(key) === null ? 'NO SAVE FOUND' : 'SAVE IS BROKEN';
    if (key === OLD_POSITION_KEY) return this.loadPosition(save);
    
    // before there were multiple saves, the state was not wrapped with a name
    const state = this.upgrade(save.state ?? save);
    if (state.version !== SAVE_VERSION) return 'SAVE IS FROM ANOTHER VERSION';
    
    const backup = structuredClone(this.getState());
    try {
      this.setState(state);
    } catch (error) {
      // broken save, put everything back how it was
      console.error(error);
      this.setState(backup);
      return 'SAVE IS BROKEN';
    }
    return `LOADED "${this.describe(key).name}"`;
  }
  loadPosition(position) {
    if (this.player.isDead) return "CAN'T LOAD ONLY A POSITION WHEN DEAD";
    this.glob.update(this.moveIntoWorld(position));
    return 'OLD SAVE LOADED (POSITION ONLY)';
  }
  // converts saves from older versions
  upgrade(state) {
    // version 1 had nothing on the ground, so keep what is there now
    if (state?.version === 1) {
      state = {...state, version: 2, groundItems: this.packGroundItems()};
    }
    // version 2 had no accuracy, and the only gun was the 95% accurate 9mm
    if (state?.version === 2) {
      const inventory = state.inventory?.map(item => item.kind === 'gun' ? {...item, accuracy: 95} : item);
      state = {...state, version: 3, inventory};
    }
    // version 3 had no gun names, jams, VATS or world border, and the only gun was the 9mm
    if (state?.version === 3) {
      const addStats = item => item.kind === 'gun'
        ? {...item, name: 'BERETTA M9', reliability: 95, hasVats: false, jammed: false}
        : item;
      state = {
        ...state,
        version: 4,
        position: this.moveIntoWorld(state.position),
        inventory: state.inventory?.map(addStats),
        groundItems: state.groundItems?.map(([key, item]) => [key, addStats(item)])
      };
    }
    // version 4 called cows entities
    if (state?.version === 4) {
      const entities = state.entities?.map(saved => saved.kind === 'entity' ? {...saved, kind: 'cow'} : saved);
      state = {...state, version: 5, entities};
    }
    // version 5 had no silencers, and every gun was as loud as the 9mm
    if (state?.version === 5) {
      const addNoise = item => item.kind === 'gun'
        ? {...item, loudness: item.name === 'REMINGTON 700' ? 80 : 40, silencerIndex: -1}
        : item;
      state = {
        ...state,
        version: 6,
        inventory: state.inventory?.map(addNoise),
        groundItems: state.groundItems?.map(([key, item]) => [key, addNoise(item)])
      };
    }
    return state;
  }
  // older saves could be outside of where the world border is now
  moveIntoWorld(position) {
    const clamp = n => Math.max(-this.WORLDMAPSIZE, Math.min(this.WORLDMAPSIZE, n));
    return position && {x: clamp(position.x), y: clamp(position.y)};
  }
  // returns null if the save is missing or unreadable
  read(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch (error) {
      console.error(error);
      return null;
    }
  }
  
  
  ////////////////////////////////////////////////// GAME -> SAVE
  
  getState() {
    return {
      version: SAVE_VERSION,
      position: this.glob,
      health: this.player.health,
      tick: this.toggle.tick,
      reloading: this.toggle.reloading,
      reloadTicksLeft: this.toggle.reloadTicksLeft,
      items: [...this.items],
      groundItems: this.packGroundItems(),
      entities: this.entitiesArray.map(entity => this.packEntity(entity)),
      inventory: this.invArr.map(item => this.packItem(item))
    };
  }
  packEntity(entity) {
    const kind = Object.keys(ENTITY_KINDS).find(key => ENTITY_KINDS[key] === entity.constructor);
    if (!kind) throw new Error(`can't save entity type: ${entity.constructor.name}`);
    
    const {maxHealth, health, damage, state, loc, investigating} = entity;
    return {kind, maxHealth, health, damage, state, loc, investigating};
  }
  packGroundItems() {
    return [...this.groundItems.map].map(([key, item]) => [key, this.packItem(item)]);
  }
  packItem(item) {
    if (item instanceof Mag) {
      const {type, maxBullets, bulletsLeft} = item;
      return {kind: 'mag', type, maxBullets, bulletsLeft};
    }
    if (item instanceof Bullets) {
      const {type, amount} = item;
      return {kind: 'bullets', type, amount};
    }
    if (item instanceof Silencer) {
      const {maxShots, shotsLeft} = item;
      return {kind: 'silencer', maxShots, shotsLeft};
    }
    if (item instanceof Healing) {
      const {name, percent} = item;
      return {kind: 'healing', name, percent};
    }
    if (item instanceof MeleeWeapon) {
      const {type, equipped} = item;
      return {kind: 'melee', type, equipped};
    }
    if (item instanceof Gun) {
      const {name, damage, range, accuracy, reliability, loudness, hasVats, magType, reloadTime} = item;
      const {bulletInChamber, jammed, equipped} = item;
      const magIndex = this.invArr.indexOf(item.mag); // -1 if there is no mag
      const mag = item.mag && magIndex === -1 ? this.packItem(item.mag) : null; // guns on the ground keep their mag
      return {
        kind: 'gun',
        name, damage, range, accuracy, reliability, loudness, hasVats, magType, reloadTime,
        bulletInChamber, jammed, equipped, magIndex, mag,
        silencerIndex: this.invArr.indexOf(item.silencer) // -1 if there is none
      };
    }
    throw new Error(`can't save item type: ${item.constructor.name}`);
  }
  
  
  ////////////////////////////////////////////////// SAVE -> GAME
  
  setState(state) {
    this.glob.update(state.position);
    this.player.health = state.health;
    
    this.toggle.tick = state.tick;
    this.toggle.reloading = state.reloading;
    this.toggle.reloadTicksLeft = state.reloadTicksLeft;
    this.toggle.freeCam = false;
    this.toggle.combat = null; // a zombie that was on you starts a new fight
    this.effects.clear();
    
    this.items.clear();
    state.items.forEach(([key, text]) => this.items.set(key, text));
    
    this.groundItems.map.clear();
    state.groundItems.forEach(([key, saved]) => this.groundItems.place(key, this.unpackItem([], saved)));
    
    this.entitiesArray.length = 0;
    state.entities.forEach(saved => this.entitiesArray.push(this.unpackEntity(saved)));
    
    this.unpackInventory(state.inventory);
  }
  unpackEntity({kind, maxHealth, health, damage, state, loc, investigating}) {
    const Kind = ENTITY_KINDS[kind];
    if (!Kind) throw new Error(`unknown entity type: ${kind}`);
    
    const entity = new Kind(maxHealth, new Vector(loc.x, loc.y), this.colMap, this.glob, damage, health);
    entity.state = state;
    if (investigating) {
      const {loc: spot, turnsLeft, isNoise = false, sawYou = !isNoise} = investigating;
      entity.investigating = {loc: new Vector(spot.x, spot.y), turnsLeft, isNoise, sawYou};
    }
    return entity;
  }
  unpackInventory(savedItems) {
    this.invArr.length = 0;
    this.player.unequip();
    this.player.melee = null;
    
    savedItems.forEach(saved => this.unpackItem(this.invArr, saved));
    
    // put mags and silencers back on their guns once every item exists
    savedItems.forEach((saved, i) => {
      if (saved.kind !== 'gun') return;
      this.invArr[i].mag = this.invArr[saved.magIndex] ?? null;
      this.invArr[i].silencer = this.invArr[saved.silencerIndex] ?? null;
    });
  }
  // new items add themselves to invArr, and an equipped gun equips itself
  unpackItem(invArr, saved) {
    switch (saved.kind) {
      case 'mag':
        return new Mag(invArr, this.itemConfig, saved.type, saved.maxBullets, saved.bulletsLeft);
      case 'bullets':
        return new Bullets(invArr, this.itemConfig, saved.type, saved.amount);
      case 'silencer':
        return new Silencer(invArr, this.itemConfig, saved.maxShots, saved.shotsLeft);
      case 'healing':
        return new Healing(invArr, this.itemConfig, saved.name, saved.percent);
      case 'melee':
        return new MeleeWeapon(invArr, this.itemConfig, saved.type, saved.equipped);
      case 'gun': {
        const mag = saved.mag ? this.unpackItem([], saved.mag) : null;
        return new Gun(invArr, this.itemConfig, saved, {...saved, mag});
      }
      default:
        throw new Error(`unknown item in save: ${saved.kind}`);
    }
  }
}
