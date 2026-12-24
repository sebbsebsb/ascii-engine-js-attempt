import InventoryItem from './InventoryItem.js';

// all numbers are from Adventure 1. blocks is how often you can block in one fight, blockDamage is
// how much damage a block takes off, and healing is the health you get when you block an attack
export const HANDS = {name: 'HANDS', minDamage: 3, maxDamage: 6, blocks: 5, blockDamage: 3, healing: 0};
export const MELEE_WEAPONS = {
  brick: {name: 'BRICK', minDamage: 3, maxDamage: 8, blocks: 6, blockDamage: 4, healing: 0},
  scissors: {name: 'SCISSORS', minDamage: 2, maxDamage: 15, blocks: 2, blockDamage: 20, healing: 7},
  knife: {name: 'KNIFE', minDamage: 10, maxDamage: 12, blocks: 6, blockDamage: 10, healing: 4}
};

// what you fight with when a zombie is on you. you can have one ready and still hold a gun
export default class MeleeWeapon extends InventoryItem {
  constructor(invArr, {player}, type, equipped = false) {
    super(invArr, player);
    this.type = type; // key in MELEE_WEAPONS
    this.stats = MELEE_WEAPONS[type];
    if (!this.stats) throw new Error(`unknown melee weapon: ${type}`);
    if (equipped) this.player.melee = this;
  }
  get equipped() {
    return this.player.melee === this;
  }
  toString() {
    const {name, minDamage, maxDamage, blocks, blockDamage, healing} = this.stats;
    return `${name} DAM:${minDamage}-${maxDamage} BLOCKS:${blocks}x${blockDamage}${healing ? ` HEAL:${healing}` : ''}${this.equipped ? ' (EQUIPPED)' : ''}`;
  }
  getShortName() {
    return this.stats.name;
  }
  select() {
    this.player.melee = this.equipped ? null : this;
    return `${this.stats.name} ${this.equipped ? 'EQUIPPED' : 'UNEQUIPPED'}`;
  }
}
