import Vector from '../Vector.js';
import Player from '../Player.js';
import Toggles from '../Toggles.js';
import CombatVisuals from '../CombatVisuals.js';
import Entity from '../Entity.js';
import EntityHandler from '../EntityHandler.js';
import Zombie from '../Zombie.js';
import Mag from '../Mag.js';
import Gun from '../Gun.js';
import Inventory from '../Inventory.js';
import KeyHandler from '../KeyHandler.js';
import Menu from '../Menu.js';
import Storage from '../Storage.js';

// records which sounds were asked for instead of playing them
export function fakeAudio() {
  const played = [];
  return new Proxy({played}, {
    get: (target, name) => target[name] ?? ((...args) => played.push([name, ...args].join(' ')))
  });
}

export function fakeLocalStorage() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value))
  };
}

// a small game with no browser: one far away zombie, one entity, two mags and an equipped gun
export function createGame() {
  globalThis.localStorage = fakeLocalStorage();
  
  const glob = new Vector();
  const colMap = new Map();
  const effects = new Map();
  const items = new Map();
  const audio = fakeAudio();
  const player = new Player(150);
  const combatVisuals = new CombatVisuals(glob, effects);
  const toggle = new Toggles(effects, combatVisuals, audio);
  const entitiesArray = [
    new Entity(100, new Vector(3, 3), colMap, 5),
    new Zombie(10, new Vector(200, 200), colMap, glob, 10)
  ];
  const entityHandler = new EntityHandler(entitiesArray, items, glob, player, combatVisuals);
  
  const invArr = [];
  const gunConfig = {player, audio, toggle};
  const inventory = new Inventory(invArr, audio);
  const spareMag = new Mag(invArr, player, '9mm', 24);
  const gunMag = new Mag(invArr, player, '9mm', 12);
  const gun = new Gun(invArr, gunConfig, 10, 5, '9mm', 5, gunMag, false, true);
  
  const storage = new Storage({glob, colMap, player, toggle, effects, items, entitiesArray, invArr, gunConfig});
  const mainMenu = new Menu('MAIN MENU', ['SAVE', 'LOAD'], action => action === 'SAVE' ? storage.save() : storage.load(), audio);
  const keyHandler = new KeyHandler({
    glob, FCglob: new Vector(), colMap, renderer: {draw() {}}, toggle, mainMenu, audio,
    entityHandler, inventory, player, effects, combatVisuals
  });
  const press = (...keys) => keys.forEach(key => keyHandler.handleKey(key));
  
  return {
    glob, colMap, effects, items, audio, player, toggle, entitiesArray, entityHandler,
    invArr, inventory, spareMag, gunMag, gun, storage, mainMenu, press
  };
}
