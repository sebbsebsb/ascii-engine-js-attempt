export default class Player{
  constructor(maxHealth, objectEquipped = null, health = maxHealth) {
    this.maxHealth = maxHealth;
    this.objectEquipped = objectEquipped;
    this.health = health;
  }
  get isDead() {
    return this.health < 1;
  }
  equip(object) {
    this.objectEquipped = object;
  }
  unequip() {
    this.objectEquipped = null;
  }
  // gives back a part of the full health, returns how much that was
  heal(percent) {
    if (this.isDead) return 0;
    const before = this.health;
    this.health = Math.min(this.maxHealth, before + Math.round(this.maxHealth * percent / 100));
    return this.health - before;
  }
  hurt(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      // game over or something
    }
  }
}