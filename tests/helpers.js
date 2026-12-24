import Vector from '../Vector.js';
import Player from '../Player.js';
import Toggles from '../Toggles.js';
import CombatVisuals from '../CombatVisuals.js';
import Cow from '../Cow.js';
import EntityHandler from '../EntityHandler.js';
import Zombie from '../Zombie.js';
import Mag from '../Mag.js';
import Bullets from '../Bullets.js';
import GroundItems from '../GroundItems.js';
import Gun from '../Gun.js';
import Inventory from '../Inventory.js';
import KeyHandler from '../KeyHandler.js';
import Menu from '../Menu.js';
import Portals from '../Portals.js';
import SaveMenus from '../SaveMenus.js';
import Storage from '../Storage.js';
import Vats from '../Vats.js';
import WorldBuilder from '../WorldBuilder.js';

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
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    key: i => [...data.keys()][i] ?? null,
    get length() { return data.size; }
  };
}

// a small game with no browser: one far away zombie, one cow, two mags, an equipped gun and loose bullets
export function createGame() {
  globalThis.localStorage = fakeLocalStorage();
  
  const glob = new Vector();
  const colMap = new Map();
  const effects = new Map();
  const items = new Map();
  const groundItems = new GroundItems();
  const portals = new Portals();
  const audio = fakeAudio();
  const player = new Player(150);
  const combatVisuals = new CombatVisuals(glob, effects);
  const toggle = new Toggles(effects, combatVisuals, audio);
  const entitiesArray = [
    new Cow(100, new Vector(3, 3), colMap, glob, 5),
    new Zombie(10, new Vector(200, 200), colMap, glob, 10)
  ];
  const entityHandler = new EntityHandler(entitiesArray, items, glob, player, combatVisuals, colMap);
  const vats = new Vats();
  const WORLDMAPSIZE = 500;
  const world = new Map();
  const floors = new Map();
  const builder = new WorldBuilder(world, colMap, WORLDMAPSIZE, floors);
  
  const invArr = [];
  const itemConfig = {player, audio, toggle};
  const inventory = new Inventory(invArr, audio);
  const spareMag = new Mag(invArr, itemConfig, '9mm', 24);
  const gunMag = new Mag(invArr, itemConfig, '9mm', 12);
  const gun = new Gun(
    invArr, itemConfig,
    {name: 'BERETTA M9', damage: 10, range: 5, accuracy: 100, reliability: 100, loudness: 40, hasVats: false, magType: '9mm', reloadTime: 5},
    {mag: gunMag, equipped: true}
  );
  const bullets = new Bullets(invArr, itemConfig, '9mm', 24);
  
  const storage = new Storage({glob, colMap, player, toggle, effects, items, groundItems, entitiesArray, invArr, itemConfig, WORLDMAPSIZE});
  const mainMenu = new Menu('MAIN MENU', ['SAVE', 'LOAD', 'DELETE SAVE'], action => {
    if (action === 'SAVE') return saveMenus.openSave();
    if (action === 'LOAD') return saveMenus.openLoad();
    return saveMenus.openDelete();
  }, audio);
  const saveMenus = new SaveMenus({storage, toggle, mainMenu, audio});
  const restarts = []; // one entry for every restart
  const keyHandler = new KeyHandler({
    restart: () => restarts.push('restart'),
    glob, FCglob: new Vector(), colMap, renderer: {draw() {}}, toggle, mainMenu, audio,
    entityHandler, inventory, player, effects, combatVisuals, groundItems, vats, floors, portals, WORLDMAPSIZE
  });
  const press = (...keys) => keys.forEach(key => keyHandler.handleKey(key));
  
  return {
    glob, colMap, effects, items, audio, player, toggle, entitiesArray, entityHandler,
    invArr, inventory, spareMag, gunMag, gun, bullets, groundItems, itemConfig, storage, mainMenu, press, vats, combatVisuals, world, floors, builder, portals, restarts
  };
}
