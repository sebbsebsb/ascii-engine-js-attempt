import Vector from "./Vector.js";
import Menu from "./Menu.js";
import WorldBuilder from "./WorldBuilder.js";
import Renderer from "./Renderer.js";
import KeyHandler from "./KeyHandler.js";
import Toggles from "./Toggles.js";
import Storage from "./Storage.js";
import MapLoader from "./MapLoader.js";
import AudioManager from "./AudioManager.js";
import EntityHandler from "./EntityHandler.js";
import Inventory from "./Inventory.js";
import Spawner from "./Spawner.js";
import GroundItems from "./GroundItems.js";
import Portals from "./Portals.js";
import Player from "./Player.js";
import CombatVisuals from "./CombatVisuals.js";
import Vats from "./Vats.js";
import LoadingScreen from "./LoadingScreen.js";
import SaveMenus from "./SaveMenus.js";




//////////////////////////////////////////////////GLOBAL VARS ETC

// game view in tiles, both have to be odd. if you change them, update font-size in index.html too
const WIDTH = 33;
const HEIGHT = 25;
const WORLDMAPSIZE = 500; // half the map, used to fill it with grass and to read the map files

const {glob, FCglob, world, floors, colMap, audio, effects, toggle, items, groundItems, portals, player, combatVisuals} = initCore();

const entitiesArray = []; // array of entities, filled from the map

const itemConfig = {player, audio, toggle};

const vats = new Vats(); // aiming with the sniper

const {mainMenu, invArr, inventory, builder, loader} = initSecond();

const {renderer, keyHandler, entityHandler} = initThird();

// storage to save and load game
const storage = new Storage({glob, colMap, player, toggle, effects, items, groundItems, entitiesArray, invArr, itemConfig, WORLDMAPSIZE});
const saveMenus = new SaveMenus({storage, toggle, mainMenu, audio});









///////////////////////////////////////////////////WORLD CREATION
initWorld(builder);

////////////////////////////////////////////////////FUNCTIONS

async function initWorld(builder) {
  const loadingScreen = new LoadingScreen(document.getElementById('loadingScreen'));
  await loadingScreen.show();
  
  builder.populate();
  builder.buildBorder();
  
  // walls, entities and items
  await loader.load('./MapStuff/coords.csv', './MapStuff/spawns.csv');

  await loadingScreen.hide();

  // draws first frame
  renderer.draw(toggle.gameState, glob);
  
  // keys only work once the world is ready
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey) return; // browser shortcuts like refresh
    if (e.repeat && e.key === 'Enter') return; // holding enter would rush through the menus
    keyHandler.handleKey(e.key);
  });
}

function initCore() {
  const glob = new Vector(); // global coords and where the player is
  const FCglob = new Vector(); //freecam coords
  const world = new Map(); // world mapppp
  const floors = new Map(); // which tiles have a floor, and what type
  const colMap = new Map(); // collision mapppppppppppppppppp
  const audio =  new AudioManager(); // audio
  const effects = new Map(); // effects map
  const combatVisuals = new CombatVisuals(glob, effects);
  const toggle = new Toggles(effects, combatVisuals, audio); // toggles like freecam and debug mode
  const items = new Map(); // items map
  const groundItems = new GroundItems(); // items you can pick up
  const portals = new Portals(); // tiles that teleport you
  
  // Character object
  const player = new Player(153, null, 140);
  
  return {glob, FCglob, world, floors, colMap, audio, effects, toggle, items, groundItems, portals, player, combatVisuals};
}

function initSecond() {
  
  // main menu class construct
  const mainMenu = new Menu('MAIN MENU', ['SAVE', 'LOAD', 'DELETE SAVE', 'CONTROLS'], (action) => { 
    if (action === 'SAVE') return saveMenus.openSave();
    else if (action === 'LOAD') return saveMenus.openLoad();
    else if (action === 'DELETE SAVE') return saveMenus.openDelete();
    else if (action === 'CONTROLS') toggle.gameState = 'controls';
  }, audio);
  
  const invArr = []; // inv array
  const inventory = new Inventory(invArr, audio); // inv object

  const builder = new WorldBuilder(world, colMap, WORLDMAPSIZE, floors);
  const spawner = new Spawner({glob, colMap, player, entitiesArray, groundItems, inventory, itemConfig, builder, portals});
  const loader = new MapLoader(builder, spawner, WORLDMAPSIZE);


  
  
  
  
  
  return {mainMenu, invArr, inventory, builder, loader};
}

function initThird() {
  const entityHandler = new EntityHandler(entitiesArray, items, glob, player, combatVisuals, colMap);
  const renderer = new Renderer({
    WIDTH, 
    HEIGHT, 
    world, 
    colMap, 
    mainMenu, 
    toggle, 
    glob, 
    entityHandler, 
    inventory,
    effects,
    items,
    groundItems,
    portals,
    player,
    vats,
    combatVisuals
  }); // renderer
  const keyHandler = new KeyHandler({
    glob, 
    FCglob, 
    colMap, 
    renderer, 
    toggle, 
    mainMenu, 
    audio, 
    entityHandler, 
    inventory, 
    player,
    effects,
    combatVisuals,
    groundItems,
    vats,
    floors,
    portals,
    WORLDMAPSIZE,
    restart: () => location.reload() // loads the map again, saves are kept
  }); // key hander
  
  return {entityHandler, renderer, keyHandler}
}