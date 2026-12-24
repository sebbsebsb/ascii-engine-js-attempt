import InventoryItem from './InventoryItem.js';

// heals you once, like a bandage or a med kit
export default class Healing extends InventoryItem {
  constructor(invArr, {player}, name, percent) {
    super(invArr, player);
    this.name = name; // 18 characters at most
    this.percent = percent; // how much of your full health it gives back
  }
  toString() {
    return `${this.name} +${this.percent}% HP`;
  }
  getShortName() {
    return this.name;
  }
  // uses it up, unless you don't need it
  select() {
    const healed = this.player.heal(this.percent);
    if (!healed) return 'YOU ARE NOT HURT';
    
    this.invArr.splice(this.invArr.indexOf(this), 1);
    return `HEALED ${healed} HP, NOW ${this.player.health}/${this.player.maxHealth}`;
  }
}
