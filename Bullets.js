import InventoryItem from './InventoryItem.js';

// a stack of loose bullets, loaded into mags one at a time
export default class Bullets extends InventoryItem {
  constructor(invArr, {player}, type, amount) {
    super(invArr, player);
    this.type = type;
    this.amount = amount;
  }
  // takes one bullet, the stack leaves the inventory when it runs out
  takeOne() {
    this.amount--;
    if (this.amount < 1) this.invArr.splice(this.invArr.indexOf(this), 1);
  }
  toString() {
    return `${this.type} BULLETS x${this.amount}`;
  }
  select() {
    return 'SELECT A MAG TO LOAD THESE';
  }
}
