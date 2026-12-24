import Vector from './Vector.js';
import Entity from './Entity.js';
import Zombie from './Zombie.js';
import Mag from './Mag.js';
import Gun from './Gun.js';

const SAVE_KEY = 'ascii-engine-save';
const SAVE_VERSION = 1; // raise this when the save format changes, and convert older saves in load()
const OLD_SAVE_KEY = 'glob'; // older saves only had the player's position

// saves and loads the whole game. new item or entity types need adding to the pack/unpack functions
// save() and load() return a message for the menu
export default class Storage {
  constructor({glob, colMap, player, toggle, effects, items, entitiesArray, invArr, gunConfig}) {
    this.glob = glob;
    this.colMap = colMap;
    this.player = player;
    this.toggle = toggle;
    this.effects = effects;
    this.items = items;
    this.entitiesArray = entitiesArray;
    this.invArr = invArr;
    this.gunConfig = gunConfig;
  }
  
  save() {
    if (this.player.isDead) return "CAN'T SAVE WHEN DEAD";
    
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(this.getState()));
    } catch (error) {
      console.error(error);
      return 'SAVE FAILED';
    }
    return 'GAME SAVED';
  }
  load() {
    const state = this.read(SAVE_KEY);
    if (state) {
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
      return 'GAME LOADED';
    }
    
    const oldPosition = this.read(OLD_SAVE_KEY);
    if (oldPosition && !this.player.isDead) {
      this.glob.update(oldPosition);
      return 'OLD SAVE LOADED (POSITION ONLY)';
    }
    return 'NO SAVE FOUND';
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
      entities: this.entitiesArray.map(entity => this.packEntity(entity)),
      inventory: this.invArr.map(item => this.packInventoryItem(item))
    };
  }
  packEntity(entity) {
    const kinds = new Map([[Entity, 'entity'], [Zombie, 'zombie']]);
    const kind = kinds.get(entity.constructor);
    if (!kind) throw new Error(`can't save entity type: ${entity.constructor.name}`);
    
    const {maxHealth, health, damage, state, loc} = entity;
    return {kind, maxHealth, health, damage, state, loc};
  }
  packInventoryItem(item) {
    if (item instanceof Mag) {
      const {type, maxBullets, bulletsLeft} = item;
      return {kind: 'mag', type, maxBullets, bulletsLeft};
    }
    if (item instanceof Gun) {
      const {damage, range, magType, reloadTime, bulletInChamber, equipped} = item;
      const magIndex = this.invArr.indexOf(item.mag); // -1 if there is no mag
      return {kind: 'gun', damage, range, magType, reloadTime, bulletInChamber, equipped, magIndex};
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
    this.effects.clear();
    
    this.items.clear();
    state.items.forEach(([key, text]) => this.items.set(key, text));
    
    this.entitiesArray.length = 0;
    state.entities.forEach(saved => this.entitiesArray.push(this.unpackEntity(saved)));
    
    this.unpackInventory(state.inventory);
  }
  unpackEntity({kind, maxHealth, health, damage, state, loc}) {
    const location = new Vector(loc.x, loc.y);
    const entity = kind === 'zombie'
      ? new Zombie(maxHealth, location, this.colMap, this.glob, damage, health)
      : new Entity(maxHealth, location, this.colMap, damage, health);
    entity.state = state;
    return entity;
  }
  unpackInventory(savedItems) {
    this.invArr.length = 0;
    this.player.unequip();
    
    // new items add themselves to invArr, and an equipped gun equips itself
    for (const saved of savedItems) {
      if (saved.kind === 'mag') {
        new Mag(this.invArr, this.player, saved.type, saved.maxBullets, saved.bulletsLeft);
      } else {
        new Gun(this.invArr, this.gunConfig, saved.damage, saved.range, saved.magType, saved.reloadTime, null, saved.bulletInChamber, saved.equipped);
      }
    }
    // put mags back in their guns once every item exists
    savedItems.forEach((saved, i) => {
      if (saved.kind === 'gun') this.invArr[i].mag = this.invArr[saved.magIndex] ?? null;
    });
  }
}
