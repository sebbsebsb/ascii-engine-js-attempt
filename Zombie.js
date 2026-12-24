import Entity from "./Entity.js";

const SIGHT_RANGE = 10; // average of the x and y distance, like gun range
const SIGHT_MEMORY = 100; // turns before it gives up looking for where it last saw you

export default class Zombie extends Entity {
  constructor(maxHealth, loc, colMap, glob, damage, health) {
    super(maxHealth, loc, colMap, glob, damage, health);
    this.reach = 1;
    this.investigating = null; // {loc, turnsLeft} of where it last saw you or heard a noise
  }
  get name() {
    return 'ZOMBIE';
  }
  get hearingRange() {
    return 40; // tiles
  }
  get noiseMemory() {
    return 100; // turns before it gives up looking for a noise
  }
  get isAlert() {
    return this.investigating !== null;
  }
  render() {
    switch (this.state) {
      case 'idle': return 'zz';
      case 'chasing': return '!!';
      case 'investigating': return '??';
      default: return '??';
    }
  }
  
  hear(location) {
    if (this.loc.distMax(location) > this.hearingRange) return false;
    
    this.investigating = {loc: location.clone(), turnsLeft: this.noiseMemory};
    return true;
  }
  
  // walls block sight, but not hearing
  canSeePlayer() {
    return this.glob.distAvg(this.loc) < SIGHT_RANGE && this.loc.canSee(this.glob, this.colMap);
  }
  
  // AI
  decideMove() {
    if (this.canSeePlayer()) {
      this.state = 'chasing';
      this.investigating = {loc: this.glob.clone(), turnsLeft: SIGHT_MEMORY};
      switch (Math.ceil(Math.random() * 2)) {
        case 1:
          this.randomMove();
          this.state = 'idle';
          break;
        case 2:
          this.moveTowardLoc(this.glob);
          break;
        default:
          console.log('default in decideMove() Zombie');
          break;
      }
    } else if (this.investigating) { // he lost you or heard a gunshot
      this.state = 'investigating';
      this.investigate();
    } else {
      this.state = 'idle';
      this.randomMove();
    }
  }
  // walks to the exact spot, from next to it he might not see around the corner.
  // a random step now and then gets him around walls
  investigate() {
    if (Math.random() < 0.25) {
      this.randomMove();
    } else {
      this.moveTowardLoc(this.investigating.loc);
    }
    
    this.investigating.turnsLeft--;
    if (this.loc.equals(this.investigating.loc) || this.investigating.turnsLeft < 1) {
      this.investigating = null;
    }
  }
  
  
}