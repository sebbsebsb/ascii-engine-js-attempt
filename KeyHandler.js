import Vector from "./Vector.js";
import Combat, { ACTIONS } from "./Combat.js";


export default class KeyHandler {
  //////////////////////////////////////////////////////KEY HANDLER
  
  constructor({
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
    restart
  }) {
    this.glob = glob;
    this.FCglob = FCglob;
    this.colMap = colMap;
    this.renderer = renderer;
    this.toggle = toggle;
    this.mainMenu = mainMenu;
    this.audio = audio;
    this.entityHandler = entityHandler;
    this.inventory = inventory;
    this.player = player;
    this.effects = effects;
    this.combatVisuals = combatVisuals;
    this.groundItems = groundItems;
    this.vats = vats;
    this.floors = floors;
    this.portals = portals;
    this.WORLDMAPSIZE = WORLDMAPSIZE;
    this.restart = restart; // starts the game over
  }
  
  
  // i want to combine all the menus together
  
  handleKey(key) {
    // the tilde key works as a second escape key
    if (key === '`' || key === '~') key = 'Escape';
    
    
    
    const gameState = this.toggle.gameState;
    const wasInMainMenu = this.toggle.inMainMenu;
    const wasFrozen = this.toggle.isFrozen;
    let firedInVats = false;
    if (this.player.isDead && !wasInMainMenu) {
      // only these work when dead
      if (key === 'Escape') this.openMainMenu();
      if (key === 'r' || key === 'R') return this.restart();
    } else if (gameState === 'game') {
      // this.toggle.pause = false;
      
      if (this.toggle.freeCam) {
        this.handleFreeCamInput(key)
      } else {
        this.handleGameInput(key);
      }
      
    } else if (gameState === 'vats') {
      firedInVats = this.handleVatsInput(key);
    } else if (gameState === 'combat') {
      this.handleCombatInput(key);
    } else if (gameState === 'mainMenu') {
      this.toggle.pause = true;
      
      this.handleMenuInput(key);
    } else if (gameState === 'controls') {
      this.handleControlsInput(key);
    } else if (gameState === 'inventory') {
      this.toggle.pause = false;
      
      this.handleMenuInput(key);
    } else if (gameState === 'inventory sub-menu') {
      this.handleMenuInput(key);
    }
    
    // im sending it because it doesnt need to be changed in renderer
    const coords = new Vector();
    // use freecam coords or use global coords depending on if freecam is on
    this.toggle.freeCam ? coords.update(this.FCglob) : coords.update(this.glob);
    
    // the keypress that opens or closes the main menu or VATS doesn't count as a turn either
    const isTurn = firedInVats || (!wasFrozen && !this.toggle.isFrozen);
    if (isTurn && !this.player.isDead) {
      // update entities
      const attacker = this.entityHandler.update();
      // this is the only place where tick is updated
      this.toggle.update();
      if (this.entityHandler.spottedBy) this.audio.playZombieSees();
      if (attacker && !this.player.isDead) this.startCombat(attacker);
    }
    // closing a menu goes back to the fight
    if (this.toggle.combat && this.toggle.gameState === 'game') this.toggle.gameState = 'combat';
    // next frame
    this.renderer.draw(this.toggle.gameState, coords);
  }
  // also closes the inventory if it was open
  startCombat(enemy) {
    this.toggle.combat = new Combat(enemy, this.player);
    this.toggle.gameState = 'combat';
    this.toggle.startFlash(true);
  }
  handleCombatInput(key) {
    const {combat} = this.toggle;
    switch (key) {
      case 'w':
      case 'ArrowUp':
        this.audio.play('menuMove');
        combat.navigate(-1);
        break;
        
      case 's':
      case 'ArrowDown':
        this.audio.play('menuMove');
        combat.navigate(1);
        break;
        
      case 'Enter':
      case ' ':
        this.fight(ACTIONS[combat.selected]);
        break;
        
      case '1':
      case '2':
      case '3':
        this.fight(ACTIONS[key - 1]);
        break;
        
      case 'e':
        this.inventory.menu.openTab(0);
        this.openInventory();
        break;
        
      case 'Escape':
        this.openMainMenu();
        break;
    }
  }
  fight(action) {
    const {combat} = this.toggle;
    this.audio.play('menuSelect');
    combat.act(action);
    if (!combat.isOver) return;
    
    this.toggle.combat = null;
    this.toggle.gameState = 'game';
    if (this.player.isDead) return;
    this.toggle.startFlash(true);
    this.combatVisuals.wonFight();
  }
  openMainMenu() {
    this.toggle.gameState = 'mainMenu';
    this.toggle.pause = true;
    this.toggle.currentMenu = this.mainMenu;
    this.mainMenu.message = '';
  }
  openInventory() {
    this.toggle.gameState = 'inventory';
    this.toggle.currentMenu = this.inventory.menu;
    this.inventory.menu.message = '';
  }
  pickUpItem() {
    const item = this.groundItems.take(this.glob);
    if (!item) return;
    
    this.inventory.add(item);
    this.audio.play('pickup');
    this.combatVisuals.pickedUp();
  }
  handleFreeCamInput(key) {
    this.handleBasics(key, this.FCglob);
    switch (key) {
          
      case 'v':
        this.toggle.freeCam = false;
        break;
          
      // UNREGISTERED KEYPRESS
      default:
        // console.log('error in keydown 'game' event listener');
        break;    
    }
  }
  handleGameInput(key) {
    this.handleBasics(key, this.glob, this.colMap);
    if (this.player.objectEquipped && !this.toggle.reloading) {
      this.handleGun(key);
    }
    switch (key) {
      
        
      ////// ESCAPE
      case 'Escape':
        this.openMainMenu();
        break;
        
      case 'e':
        this.inventory.menu.openTab(0);
        this.openInventory();
        break;
        
      case 'f':
        this.pickUpItem();
        break;
          
      ////// FREECAM
      case 'v':
        this.toggle.freeCam = true;
        this.FCglob.update(this.glob);
        break;
          
          
      // UNREGISTERED KEYPRESS
      default:
        // console.log('error in keydown 'game' event listener');
        break;    
    }
  }
  handleGun(key) {
    switch(key) {
      case 'F':
        this.fireGun();
        break;
        
      case 'V':
        this.openVats();
        break;
        
      case 'E':
        if (this.player.objectEquipped.eject()) {
          this.combatVisuals.eject();
        } else {
          this.combatVisuals.click();
        }
        break;
        
      case 'R':
        this.player.objectEquipped.reload();
        break;
    }
  }
  // shoots the nearest target if none is given
  fireGun(target) {
    const gun = this.player.objectEquipped;
    const noise = gun.getNoise(); // before the shot, which can break the silencer
    const hadSilencer = gun.silencer !== null;
    if (gun.fire()) {
      this.audio.playCasing(this.floors.get(this.glob.toString()));
      const newListeners = this.entityHandler.makeNoise(this.glob, noise);
      const hit = this.entityHandler.shoot(this.glob, gun, target);
      if (hit) this.toggle.startFlash(hit.health <= 0);
      // the ones that just got shot dead don't count
      const alerted = newListeners.filter(entity => entity.health > 0);
      if (alerted.length) this.audio.playZombieHeard(alerted.length);
      if (hadSilencer && !gun.silencer) this.combatVisuals.silencerBroke();
    } else if (gun.jammed) {
      this.combatVisuals.jammed();
    } else {
      this.combatVisuals.click();
    }
  }
  openVats() {
    const gun = this.player.objectEquipped;
    if (!gun.hasVats) return this.combatVisuals.noVats();
    
    const targets = this.entityHandler.getTargets(this.glob, gun);
    if (!targets.length) return this.combatVisuals.noTargets();
    
    this.vats.start(targets);
    this.toggle.gameState = 'vats';
  }
  // returns true if the trigger was pulled, that takes a turn
  handleVatsInput(key) {
    switch (key) {
      case 'w':
      case 'a':
      case 'ArrowUp':
      case 'ArrowLeft':
        this.audio.play('menuMove');
        this.vats.cycle(-1);
        break;
        
      case 's':
      case 'd':
      case 'ArrowDown':
      case 'ArrowRight':
        this.audio.play('menuMove');
        this.vats.cycle(1);
        break;
        
      case 'F':
      case 'Enter':
      case ' ':
        this.toggle.gameState = 'game';
        this.fireGun(this.vats.target);
        return true;
        
      case 'V':
      case 'Escape':
        this.toggle.gameState = 'game';
        break;
    }
    return false;
  }
  handleControlsInput(key) {
    ////// CONTROLS SCREEN, only option is going back
    switch(key) {
      case 'Enter':
      case ' ':
        this.audio.play('menuSelect');
        this.toggle.gameState = 'mainMenu';
        break;
        
      case 'Escape':
      case 'e':
        this.toggle.gameState = 'mainMenu';
        break;
    }
  }
  handleMenuInput(key) {
    ////// IN MENU
    const menu = this.toggle.currentMenu;
    // typing a name, letters like w and e shouldn't do anything else
    if (menu.isTextField && key !== 'Escape') {
      menu.type(key);
      return;
    }
    switch(key) {
      // MOVE UP IN MENU
      case 'w':
      case 'ArrowUp':
        menu.navigate(-1);
        break;
              
      // MOVE DOWN IN MENU
      case 's':
      case 'ArrowDown':
        menu.navigate(1);
        break;
              
      // SWITCH TABS, only the inventory has them
      case 'a':
      case 'ArrowLeft':
        menu.switchTab?.(-1);
        break;
              
      case 'd':
      case 'ArrowRight':
        menu.switchTab?.(1);
        break;
              
      // SELECT
      case 'Enter':
      case ' ':
        menu.select();
        break;
          
      // ESCAPE
      case 'Escape':
      case 'e':
        if (menu.parent) {
          menu.parent.message = '';
          this.toggle.currentMenu = menu.parent;
          break;
        }
        if (this.toggle.gameState === 'inventory sub-menu') {
          this.openInventory();
        } else {
          this.toggle.gameState = 'game';
        }
        this.toggle.pause = false;
        break;
          
          
      // UNREGISTERED KEYPRESS
      default:
        // console.log('error in keydown 'menu' event listener');
        break;
    }    
  }
  handleBasics(key, glob, colMap) {
    this.handleMovement(key, glob, colMap);
    switch (key) {
      // DEBUG MODE
      case '1':
        this.toggle.debug = !this.toggle.debug;
        break;
        
      // case: '2' freecam is handled in handleFreeCamInput() and handleGameInput()
        
      // PAUSE DA GAME
      case '3':
        this.toggle.pause = !this.toggle.pause;
        break;
        
      // 100 blocks each move
      case '4':
        this.toggle.superSpeed = !this.toggle.superSpeed;
        break;
      
      default:
        // go to original function, check for the non basic keypresses
        break;    
    }
  }
  // super speed skips over walls, but not over the world border
  tryStep(glob, step, colMap) {
    const isInWorld = glob.clone().add(step).distMax(new Vector()) <= this.WORLDMAPSIZE;
    return isInWorld && glob.tryMove(step, colMap);
  }
  handleMovement(key, glob, colMap) {
    const moveSpeed = this.toggle.superSpeed ? 100 : 1;
    let moved = false;
    switch (key) {
      //////// MOVEMENT
      
      // MOVE UP
      case 'w':
      case 'ArrowUp':
        moved = this.tryStep(glob, new Vector(0, moveSpeed), colMap);
        break;
          
      // MOVE LEFT
      case 'a':
      case 'ArrowLeft':
        moved = this.tryStep(glob, new Vector(-moveSpeed, 0), colMap);
        break;
          
      // MOVE DOWN
      case 's':
      case 'ArrowDown':
        moved = this.tryStep(glob, new Vector(0, -moveSpeed), colMap);
        break;
          
      // MOVE RIGHT
      case 'd':
      case 'ArrowRight':
        moved = this.tryStep(glob, new Vector(moveSpeed, 0), colMap);
        break;
          
      default:
        // go back to handleBasics() check toggles etc
        break;
    }
    if (moved && !this.toggle.freeCam) {
      this.audio.playFootstep(this.floors.get(glob.toString()));
      this.usePortal(glob);
    }
  }
  // only stepping onto a portal uses it, so you don't go straight back from the other side
  usePortal(glob) {
    if (!this.portals.has(glob)) return;
    const exit = this.portals.getExit(glob);
    if (!exit) return this.combatVisuals.noExit();
    
    glob.update(exit);
    this.audio.play('teleport');
    this.combatVisuals.teleported();
  }
}