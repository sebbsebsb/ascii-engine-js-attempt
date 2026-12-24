import InventoryItem from './InventoryItem.js';

const NOISE_LEFT = 0.25; // the part of a gun's loudness that is left with a silencer on it

// makes a gun quieter, and breaks after some shots
export default class Silencer extends InventoryItem {
  constructor(invArr, {player}, maxShots, shotsLeft) {
    super(invArr, player);
    this.maxShots = maxShots;
    this.shotsLeft = shotsLeft ?? maxShots;
  }
  muffle(loudness) {
    return Math.round(loudness * NOISE_LEFT);
  }
  // wears out by one shot, returns false if that broke it. then it leaves the inventory
  use() {
    this.shotsLeft--;
    if (this.shotsLeft > 0) return true;
    
    this.invArr.splice(this.invArr.indexOf(this), 1);
    return false;
  }
  toString() {
    return `SILENCER ${this.shotsLeft}/${this.maxShots}`;
  }
  // puts it on the gun you hold
  select() {
    const gun = this.player.objectEquipped;
    if (!gun) return 'EQUIP A GUN FIRST';
    gun.silencer = this;
    return `SILENCER IS ON THE ${gun.name}`;
  }
}
