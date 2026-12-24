import Vector from './Vector.js';

// what all entity types have in common, see Cow.js and Zombie.js
export default class Entity {
  constructor(maxHealth, loc, colMap, glob, damage, health) {
    this.maxHealth = maxHealth;
    this.health = health ?? maxHealth;
    this.loc = loc;
    this.state = 'idle';
    this.colMap = colMap;
    this.glob = glob; // where the player is
    this.damage = damage;
    this.reach = 0; // how many tiles away it can hurt the player
  }
  randomMove() {
    const v = Vector.getRand();
    this.loc.tryMove(v, this.colMap);
  }
  moveTowardLoc(location) {
    const {x, y} = this.loc.getDirection(location);
    // slide along walls when the straight way is blocked
    return this.loc.tryMove(new Vector(x, y), this.colMap)
      || (x !== 0 && this.loc.tryMove(new Vector(x, 0), this.colMap))
      || (y !== 0 && this.loc.tryMove(new Vector(0, y), this.colMap));
  }
  canReach(location) {
    return this.loc.distMax(location) <= this.reach && !this.loc.isDiagonalBlocked(location, this.colMap);
  }
  // how it fights when it's on your tile, one of FIGHT_STYLES. without one it just hurts you every turn
  get fightStyle() {
    return null;
  }
  // if it's out to hurt you
  get isEnemy() {
    return false;
  }
  // only matters for types that come after you
  canSeePlayer() {
    return false;
  }
  // remembers where you are if it sees you, returns if it does
  lookForPlayer() {
    return false;
  }
  // if it saw you and didn't give up yet
  get isAfterYou() {
    return false;
  }
  // if it's already after you or a noise
  get isAlert() {
    return false;
  }
  // if it's on its way to a noise that was within range tiles of location
  isComingToNoise(location, range) {
    return false;
  }
  // called when there is a loud noise, returns true if it heard it.
  // does nothing unless the entity type cares
  hear(location, loudness) {
    return false;
  }
  // shown when aiming at it, each type has its own
  get name() {
    return 'UNKNOWN';
  }
  render() {
    return '??';
  }
  decideMove() {
    this.randomMove();
  }
  hurt(amount) {
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      // entitiy is dead idk1
    }
  }
}