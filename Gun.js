import InventoryItem from "./InventoryItem.js";
import Mag from "./Mag.js";
import Menu from "./Menu.js";
import { getRand } from "./utils.js";


export default class Gun extends InventoryItem{
  // stats are what kind of gun it is, state is what changes while playing
  constructor(
    invArr,
    {player, audio, toggle},
    {name, damage, range, accuracy, reliability, hasVats, magType, reloadTime},
    {mag = null, bulletInChamber = false, jammed = false, equipped = false} = {}
  ) {
    super(invArr, player);
    this.audio = audio;
    this.toggle = toggle;
    this.name = name; // 18 characters at most
    this.damage = damage;
    this.range = range;
    this.accuracy = accuracy; // percent chance to hit a target in range
    this.reliability = reliability; // percent chance that a shot doesn't jam the gun
    this.hasVats = hasVats; // if you can pick your target with it
    this.magType = magType;
    this.mag = mag;
    this.bulletInChamber = bulletInChamber;
    this.jammed = jammed;
    this.equipped = equipped;
    this.player = player;
    this.reloadTime = reloadTime;
    
    if (this.equipped) this.player.equip(this);
    
    this.menu = new Menu(
      () => this.getStats(), 
      () => [
        this.equipped ? 'UNEQUIP' : 'EQUIP', 
        'INSTALL MAG', 
        'EJECT MAG', 
        'EJECT BULLET'
      ], 
      this.handleOptionSelect.bind(this), 
      this.audio
    );
  }
  
  toString() {
    const chamber = this.jammed ? 'JAMMED' : `CHAMBERED:${this.bulletInChamber ? 'YES' : 'NO'}`;
    return `${this.name} ${this.magType} MAG:${this.mag ? 'YES' : 'NO'} ${chamber}`;
  }
  // title of the gun's own menu, 66 characters at most
  getStats() {
    return `${this.name} DAM:${this.damage} RAN:${this.range} ACC:${this.accuracy}% REL:${this.reliability}%${this.hasVats ? ' VATS' : ''}`;
  }
  
  // short lines for the right side panel, 18 characters at most
  getInfo() {
    const ammo = this.mag ? `MAG ${this.mag.bulletsLeft}/${this.mag.maxBullets}` : 'NO MAG';
    
    let status = 'EMPTY CHAMBER';
    if (this.toggle.reloading) status = `RELOADING (${this.toggle.reloadTicksLeft})`;
    else if (this.jammed) status = 'JAMMED: SHIFT + E';
    else if (this.bulletInChamber) status = 'BULLET IN CHAMBER';
    
    return [this.getShortName(), ammo, status];
  }
  getShortName() {
    return this.name;
  }
  
  // returns true if a shot was fired
  fire() {
    let output = false;
    if (this.mag && this.bulletInChamber && !this.jammed && !this.isReliableShot()) {
      this.jammed = true;
    }
    if (this.mag && this.bulletInChamber && !this.jammed) {
      this.bulletInChamber = false;
      this.audio.playGunshot(this.magType);
      output = true; // gun fired a shot
      
      if (this.mag.loadBullet()) {
        this.bulletInChamber = true; // gun has another bullet in the chamber
      }
    } else {
      this.audio.playClick(this.magType);
    }
    return output;
  }
  // these roll the dice for one shot
  isReliableShot() {
    return getRand(1, 100) <= this.reliability;
  }
  isAccurateShot() {
    return getRand(1, 100) <= this.accuracy;
  }
  // throws out the bullet in the chamber, which also clears a jam.
  // returns true if it got a new bullet in the chamber
  eject() {
    this.jammed = false;
    this.bulletInChamber = false;
    if (this.mag){
      if (this.mag.loadBullet()) {
        this.bulletInChamber = true;
        this.audio.playEject(this.magType);
        return true;
      }
    }
    this.audio.playClick(this.magType);
    return false;
  }
  select() {
    this.menu.message = '';
    this.toggle.currentMenu = this.menu;
    this.toggle.gameState = 'inventory sub-menu';
  }
  handleOptionSelect(option) {
    if (option === (this.equipped ? 'UNEQUIP' : 'EQUIP')) {
      this.equipUnequip();
    } else if (option === 'INSTALL MAG') {
      this.installMag();
    } else if (option === 'EJECT MAG') {
      this.mag = null;
      return 'NO MAG IN THE GUN';
    } else if (option === 'EJECT BULLET') {
      return this.eject() ? 'BULLET IN CHAMBER' : 'EMPTY CHAMBER';
    }
  }
  equipUnequip() {
    this.equipped = !this.equipped;
    if (this.equipped) {
      // you can only hold one gun
      this.invArr.forEach(item => {
        if (item instanceof Gun && item !== this) item.equipped = false;
      });
      this.player.equip(this);
    } else {
      this.player.unequip();
    }
    console.log(this.equipped);
  }
  installMag() {
    const validMags = this.getValidMags();
    
    if (validMags.length === 0) {
      console.log('no valid mags');
      return;
    }
    
    const magMenu = new Menu(
      'SELECT MAG',
      validMags,
      (selectedMag) => {
        this.reload(selectedMag);
        // this.audio.play('reload');
        this.toggle.currentMenu = this.menu;
      },
      this.audio
    );
    
    this.toggle.currentMenu = magMenu;
  }
  // spare mags with bullets that fit this gun
  getValidMags() {
    return this.invArr.filter(item =>
      item instanceof Mag && item.type === this.magType && item.bulletsLeft
      && !this.invArr.some(other => other.mag === item)
    );
  }
  // the fullest spare mag, or null if none has more bullets than the current one
  getBestMag() {
    const best = this.getValidMags().sort((a, b) => b.bulletsLeft - a.bulletsLeft)[0];
    return best && best.bulletsLeft > (this.mag?.bulletsLeft ?? 0) ? best : null;
  }
  reload(mag = this.getBestMag()) {
    if (!mag) return false;
    
    this.mag = mag;
    this.toggle.startReload(this.reloadTime, this.magType);
    return true;
  }
  
}