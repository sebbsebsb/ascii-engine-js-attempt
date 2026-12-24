import { ACTIONS } from './Combat.js';
import { sym, txt } from './utils.js';

// [key, what it does], shown on the controls screen
const CONTROLS = [
  ['WASD / ARROWS', 'MOVE'],
  ['SHIFT + E', 'CHAMBER / UNJAM'],
  ['SHIFT + F', 'FIRE'],
  ['SHIFT + R', 'RELOAD'],
  ['SHIFT + V', 'VATS (SNIPER)'],
  ['F', 'PICK UP ITEM'],
  ['E', 'INVENTORY'],
  ['A / D IN INVENTORY', 'SWITCH TABS'],
  ['1 / 2 / 3 IN A FIGHT', 'ATTACK/BLOCK/CHARGE'],
  ['ESC / TILDE (~)', 'MAIN MENU / BACK'],
  ['ENTER / SPACE', 'SELECT IN MENU'],
  ['V', 'FREECAM'],
  ['1', 'DEBUG MODE'],
  ['3', 'PAUSE'],
  ['4', 'SUPER SPEED']
];





export default class Renderer {
  constructor({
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
  }) {
    this.WIDTH = WIDTH;
    this.HEIGHT = HEIGHT;
    this.world = world;
    this.colMap = colMap;
    this.mainMenu = mainMenu;
    this.toggle = toggle;
    this.glob = glob;
    this.entityHandler = entityHandler;
    this.inventory = inventory;
    this.effects = effects;
    this.items = items;
    this.groundItems = groundItems;
    this.portals = portals;
    this.player = player;
    this.vats = vats;
    this.combatVisuals = combatVisuals;
    this.deathCircle = null; // the black tiles of the death screen, stays the same until you're alive again
  }
  
  draw(gameState = this.toggle.gameState, coords = this.glob) {
    this.drawSidePanels(gameState);
    if (!this.player.isDead) this.deathCircle = null;
    
    if(this.toggle.flash) {
      this.flash();
    } else if(this.player.isDead && !this.toggle.inMainMenu) {
      this.deathScreen();
    } else {
      if (gameState === 'game') {
        this.drawGame(coords);
      } else if (gameState === 'vats') {
        this.drawGame(this.getVatsView());
      } else if (gameState === 'combat') {
        this.drawCombat(coords);
      } else if (gameState === 'controls') {
        this.drawControls(coords);
      } else {
        // whatever opens a menu also sets toggle.currentMenu
        this.drawMenu(coords);
      }
    }
  }
  // panels in the empty space beside the game, hidden in menus and when dead
  drawSidePanels(gameState) {
    const visible = this.isInWorld(gameState) && !this.player.isDead;
    document.getElementById('leftPanel').textContent = visible ? (gameState === 'vats' ? this.vatsPanel() : this.leftPanel()).join('\n') : '';
    document.getElementById('rightPanel').textContent = visible ? this.rightPanel().join('\n') : '';
  }
  // the states that show the map instead of a menu
  isInWorld(gameState) {
    return gameState === 'game' || gameState === 'vats';
  }
  // stays on the player, unless the target is too far away to be on screen
  getVatsView() {
    const {loc} = this.vats.target;
    const isOnScreen = Math.abs(loc.x - this.glob.x) <= this.WIDTH / 2 && Math.abs(loc.y - this.glob.y) <= this.HEIGHT / 2;
    return isOnScreen ? this.glob : loc;
  }
  // replaces the left panel while aiming, 18 characters at most
  vatsPanel() {
    const {target, targets, index} = this.vats;
    return [
      '\u2550\u2550\u2550\u2550\u2550\u2550\u2550VATS\u2550\u2550\u2550\u2550\u2550\u2550\u2550',
      `TARGET ${index + 1}/${targets.length}`,
      target.name,
      `HP ${target.health}/${target.maxHealth}`,
      `DISTANCE ${this.glob.distMax(target.loc)}`,
      '',
      'A/D: NEXT TARGET',
      'SHIFT + F: FIRE',
      'ESC: CANCEL'
    ];
  }
  // add lines here to display in the left panel, 18 characters at most
  leftPanel() {
    const item = this.groundItems.get(this.glob);
    return [
      '\u2550\u2550\u2550\u2550\u2550\u2550PLAYER\u2550\u2550\u2550\u2550\u2550\u2550',
      `HP ${this.player.health}/${this.player.maxHealth}`,
      ...(item ? ['', 'ON THE GROUND:', item.getShortName(), 'F TO PICK UP'] : []),
      ...this.seenAlert(),
      ...this.incomingAlert()
    ];
  }
  // warns about zombies that can see you
  seenAlert() {
    const count = this.entityHandler.countWatching();
    if (!count) return [];
    return ['', count === 1 ? 'A ZOMBIE SEES YOU!' : `${count} ZOMBIES SEE YOU`];
  }
  // warns about zombies that heard a noise near you and are on their way to it
  incomingAlert() {
    const incoming = this.entityHandler.getIncoming(this.glob);
    if (!incoming.length) return [];
    return [
      '',
      '!!!!! DANGER !!!!!',
      `${incoming.length} ZOMBIE${incoming.length === 1 ? '' : 'S'} COMING`,
      `NEAREST: ${this.glob.distMax(incoming[0].loc)} TILES`
    ];
  }
  // add lines here to display in the right panel, 18 characters at most
  rightPanel() {
    const gun = this.player.objectEquipped;
    return [
      '\u2550\u2550\u2550\u2550\u2550\u2550WEAPON\u2550\u2550\u2550\u2550\u2550\u2550',
      ...(gun ? gun.getInfo() : ['UNARMED']),
      ...(gun && this.isEnemyInRange(gun) ? ['ENEMY IN RANGE'] : []),
      ...(this.player.melee ? [`MELEE: ${this.player.melee.getShortName()}`] : [])
    ];
  }
  // if there is an enemy the gun could hit from here, so not behind a wall
  isEnemyInRange(gun) {
    return this.entityHandler.getTargets(this.glob, gun).some(target => target.isEnemy);
  }
  // flash screen then update
  flash() {
    let output = '';
    output += this.topHUD();
    // tiles on each side of the center
    const halfWidth = Math.floor(this.WIDTH / 2);
    const halfHeight = Math.floor(this.HEIGHT / 2);
    for (let j = this.glob.y + halfHeight; j >= this.glob.y - halfHeight; j--) { // y rows
      
      // put stuff here to display on the left side
      output += this.leftHUD();
      
      for (let i = this.glob.x - halfWidth; i <= this.glob.x + halfWidth; i++) { // x columns
        const b = Math.ceil(Math.random() * 6);
        switch (b) {
          case 1:
            output += '\u2588\u2588';
            break;
          case 2:
            output += '\u2591\u2591';
            break;
          case 3:
            output += '\u2592\u2592';
            break;
          case 4:
            output += '\u2593\u2593';
            break;
          case 5:
            output += '  ';
            break;
          case 6:
            output += '  ';
            break;
          default:
            console.log('default in flash()');
            break;
        }
      }
      
      // put stuff here to display on the right side
      output += this.rightHUD();
      
      output += '\n';
    }
    output += this.bottomHUD(this.glob);
    document.getElementById('grid').textContent = output;
    
    const flash = this.toggle.flash;
    setTimeout(() => {
      flash.screens--;
      // a newer shot may have started its own flash
      if (this.toggle.flash === flash && flash.screens < 1) this.toggle.flash = null;
      this.draw(this.toggle.gameState, this.glob);
    }, flash.time);
  }
  // a messy black circle over the middle of the game, you still see the world around it
  deathScreen() {
    const radius = Math.floor(this.HEIGHT / 2);
    this.deathCircle ??= this.combatVisuals.getMessyCircle(radius);
    
    const rows = this.getGameRows(this.glob, (x, y) => this.deathCircle.has(`${x},${y}`) ? '  ' : this.chooseChar(x, y, this.glob));
    const middle = Math.floor(rows.length / 2);
    rows[middle - 1] = this.writeInMiddle(rows[middle - 1], 'YOU DIED RIP');
    rows[middle + 1] = this.writeInMiddle(rows[middle + 1], 'ESC: LOAD A SAVE');
    rows[middle + 2] = this.writeInMiddle(rows[middle + 2], 'R: RESTART');
    this.showRows(rows, this.glob);
  }
  // replaces the middle of a row with the text and some space around it
  writeInMiddle(row, text) {
    const padded = `  ${text}  `;
    const start = Math.floor((row.length - padded.length) / 2);
    return row.slice(0, start) + padded + row.slice(start + padded.length);
  }
  drawGame(coords) {
    this.showRows(this.getGameRows(coords, (x, y) => this.chooseChar(x, y, coords)), coords);
  }
  // the lines of the viewport around coords, getTile returns the 2 characters of a tile
  getGameRows(coords, getTile) {
    const rows = [];
    // tiles on each side of the center
    const halfWidth = Math.floor(this.WIDTH / 2);
    const halfHeight = Math.floor(this.HEIGHT / 2);
    for (let j = coords.y + halfHeight; j >= coords.y - halfHeight; j--) { // y rows
      
      // put stuff here to display on the left side
      let row = this.leftHUD();
      
      for (let i = coords.x - halfWidth; i <= coords.x + halfWidth; i++) { // x columns
        row += getTile(i, j);
      }
      
      // put stuff here to display on the right side
      row += this.rightHUD();
      
      rows.push(row);
    }
    return rows;
  }
  showRows(rows, coords) {
    const viewport = rows.map(row => row + '\n').join('');
    document.getElementById('grid').textContent = this.topHUD() + viewport + this.bottomHUD(coords);
  }
  topHUD() { // add stuff here to display above viewport
    let output = '';
    // you can die with the inventory open, the death screen still shows the world then
    const isDeathScreen = this.player.isDead && !this.toggle.inMainMenu;
    if (!this.isInWorld(this.toggle.gameState) && !isDeathScreen) return output;
    
    output += txt('HEALTH', '\u2550', this.WIDTH);
    
    let input = ''
    for (let i = 0; i < (this.player.health / this.player.maxHealth) * this.WIDTH * 2; i++) {
      input += '\u2593';
    }
    
    output += txt(input, '\u2591', this.WIDTH);
    
    
    
    return output;
  }
  bottomHUD(coords) { // add stuff here to display below viewport
    let output = ' ' + sym('\u2550', this.WIDTH * 2) + ' \n'; // bottom bar
    if (this.toggle.debug) {
      output += 'Coords:' + coords.toString(); // global coords
      output += ' tick:' + this.toggle.tick + '\n';
      
      // toggles
      output += this.toggle.toString();
      
        
      output += '\n';
    } else {
      output += '\n\n'; // same height as the debug info, so the game doesn't move
    }
    return output;
  }
  leftHUD() {
    return ' ';
  }
  rightHUD() {
    return ' ';
  }
  
  drawControls(coords) {
    let output = txt('CONTROLS', '\u2550', this.WIDTH);
    for (const [key, action] of CONTROLS) {
      output += txt(key.padEnd(20) + action.padEnd(20), ' ', this.WIDTH);
    }
    output += txt('', ' ', this.WIDTH);
    output += txt('BACK', '\u2550', this.WIDTH);
    output += this.bottomHUD(coords);
    
    document.getElementById('grid').textContent = output;
  }
  
  drawCombat(coords) {
    const {enemy, weapon, charges, blocksLeft, log, message, selected} = this.toggle.combat;
    const line = (text = '', char = ' ') => txt(text, char, this.WIDTH);
    
    let output = line('COMBAT', '\u2550');
    output += line(enemy.name);
    output += line(this.healthBar(enemy));
    output += line();
    // always the same height, so the options don't jump around
    for (let i = 0; i < 5; i++) output += line(log[i]);
    output += line('YOU', '\u2550');
    output += line(this.healthBar(this.player));
    output += line(`WEAPON: ${weapon.name} (${weapon.minDamage}-${weapon.maxDamage})  CHARGES: ${charges}  BLOCKS: ${blocksLeft}/${weapon.blocks}`);
    output += line();
    ACTIONS.forEach((action, i) => output += line(`${i + 1}: ${action}`, i === selected ? '\u2550' : ' '));
    output += line();
    output += line(message || 'E: INVENTORY   ESC: MAIN MENU');
    output += this.bottomHUD(coords);
    
    document.getElementById('grid').textContent = output;
  }
  healthBar({health, maxHealth}) {
    const SIZE = 40;
    const full = Math.ceil(health / maxHealth * SIZE);
    return `${sym('\u2593', full)}${sym('\u2591', SIZE - full)} HP ${health}/${maxHealth}`;
  }
  
  // passing coords here for debug mode
  drawMenu(coords) {
    let output = '';
    output += this.topHUD();
    
    output += this.toggle.currentMenu.render(this.WIDTH, coords);
    
    // the game doesn't stop in the inventory
    if (this.toggle.gameState !== 'mainMenu' && !this.toggle.combat) {
      output += txt('', ' ', this.WIDTH);
      output += txt('! The game is still running in the background !', ' ', this.WIDTH);
    }
    
    output += this.bottomHUD(coords);
    
    document.getElementById('grid').textContent = output;
  }
  
  
  chooseChar(x, y, coords) {
    const key = `${x},${y}`;
    
    // render what VATS is aiming at
    if (this.toggle.gameState === 'vats' && this.vats.target.loc.toString() === key) {
      return '<>';
    }
    
    // render visuals
    if (this.effects.has(key)) {
      return this.effects.get(key).text;
    }
    
    // render player
    if (this.glob.x === x && this.glob.y === y) {
      return 'ii';
    }else if (coords.x === x && coords.y === y) {
      return '++';
    } 
    
    
    
    // add 'BANG' when a shot is fired
    // then add exposion noise around the player
    
    
    // Check if there is an entity at this location
    const entityAtCoords = this.entityHandler.entitiesArray.find(entity => entity.loc.x === x && entity.loc.y === y);
    if (entityAtCoords) {
      return entityAtCoords.render(); // Render entity
    }
    
    // render items you can pick up
    if (this.groundItems.map.has(key)) {
      return '[]';
    }
    
    // render items
    if (this.items.has(key)) {
      return this.items.get(key);
    }
    
    
    // render portals
    if (this.portals.map.has(key)) {
      return '()';
    }
    
    // render map
    if (this.world.has(key)) {
        return this.world.get(key);
    }
    
    
    
    return '  '; // default return
  }
  
}