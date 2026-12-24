import InventoryItem from "./InventoryItem.js";
import Bullets from "./Bullets.js";
import Menu from "./Menu.js";

export default class Mag extends InventoryItem{
  constructor(invArr, {player, audio, toggle}, type, maxBullets, bulletsLeft) {
    super(invArr, player);
    this.toggle = toggle;
    this.type = type;
    this.maxBullets = maxBullets;
    this.bulletsLeft = bulletsLeft ?? maxBullets;
    
    this.menu = new Menu(
      () => `${this} - LOOSE BULLETS: ${this.getLooseBullets()?.amount ?? 0}`,
      ['ADD BULLET', 'SCRAP MAG'],
      option => option === 'ADD BULLET' ? this.addBullet() : this.scrap(),
      audio
    );
  }
  getBullletsLeft() {
    return this.bulletsLeft;
  }
  loadBullet() {
    if (this.getBullletsLeft()) {
      this.bulletsLeft--;
      return true;
    } else {
      return false;
    }
  }
  getLooseBullets() {
    return this.invArr.find(item => item instanceof Bullets && item.type === this.type);
  }
  // moves one loose bullet into the mag, returns a message for the menu if it can't
  addBullet() {
    if (this.bulletsLeft >= this.maxBullets) return 'MAG IS FULL';
    
    const bullets = this.getLooseBullets();
    if (!bullets) return 'NO LOOSE BULLETS';
    
    bullets.takeOne();
    this.bulletsLeft++;
  }
  // destroys the mag, keeps its bullets and goes back to the inventory
  scrap() {
    this.invArr.splice(this.invArr.indexOf(this), 1);
    
    const count = this.bulletsLeft;
    const bullets = this.getLooseBullets();
    if (bullets) {
      bullets.amount += count;
    } else if (count) {
      new Bullets(this.invArr, {player: this.player}, this.type, count);
    }
    
    this.toggle.currentMenu = this.previousMenu;
    this.toggle.gameState = 'inventory';
    this.previousMenu.message = count ? `MAG SCRAPPED, GOT ${count} BULLET${count === 1 ? '' : 'S'}` : 'MAG SCRAPPED, THE MAG WAS EMPTY';
  }
  select() {
    this.menu.message = '';
    this.menu.selected = 0; // so scrap is never picked by accident
    this.previousMenu = this.toggle.currentMenu;
    this.toggle.currentMenu = this.menu;
    this.toggle.gameState = 'inventory sub-menu';
  }
  toString() {
    let output = '';
    output += `${this.type} MAG ${this.bulletsLeft}/${this.maxBullets}`;
    return output;
  }
}
