import Entity from "./Entity.js";
import { getRouteMap } from "./RouteMap.js";
import { FIGHT_STYLES } from "./fightStyles.js";

const SIGHT_RANGE = 10; // average of the x and y distance, like gun range
const SIGHT_MEMORY = 100; // turns before it gives up looking for where it last saw you

export default class Zombie extends Entity {
  constructor(maxHealth, loc, colMap, glob, damage, health) {
    super(maxHealth, loc, colMap, glob, damage, health);
    this.investigating = null; // {loc, turnsLeft, isNoise, sawYou} of where it last saw you or heard a noise
    this.routeMap = null; // the ways to the noise, shared with everyone who heard it
  }
  get name() {
    return 'ZOMBIE';
  }
  // how well it hears, 2 is from twice as far away as a normal zombie
  get hearing() {
    return 1;
  }
  get noiseMemory() {
    return 100; // turns before it gives up looking for a noise
  }
  get isEnemy() {
    return true;
  }
  // how it fights when it's on your tile, the other zombie types can have their own
  get fightStyle() {
    return FIGHT_STYLES.wildDog;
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
  
  hear(location, loudness) {
    if (this.loc.distMax(location) > loudness * this.hearing) return false;
    
    this.investigating = {loc: location.clone(), turnsLeft: this.noiseMemory, isNoise: true, sawYou: this.isAfterYou};
    this.routeMap = null;
    return true;
  }
  
  isComingToNoise(location, range) {
    return this.investigating !== null && this.investigating.isNoise && this.investigating.loc.distMax(location) <= range;
  }
  
  // walls block sight, but not hearing
  canSeePlayer() {
    return this.glob.distAvg(this.loc) < SIGHT_RANGE && this.loc.canSee(this.glob, this.colMap);
  }
  lookForPlayer() {
    if (!this.canSeePlayer()) return false;
    
    this.investigating = {loc: this.glob.clone(), turnsLeft: SIGHT_MEMORY, isNoise: false, sawYou: true};
    this.routeMap = null;
    return true;
  }
  get isAfterYou() {
    return this.investigating !== null && this.investigating.sawYou;
  }
  
  // AI
  decideMove() {
    if (this.lookForPlayer()) {
      this.state = 'chasing';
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
  // noises have a real way around the walls. without one a random step now and then has to do
  investigate() {
    if (this.followRoute()) return;
    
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
  // returns false if it's too far away to know the way, or there is none
  followRoute() {
    const {loc, isNoise} = this.investigating;
    if (!isNoise) return false;
    this.routeMap ??= getRouteMap(loc, this.colMap);
    if (this.routeMap.getSteps(this.loc) === null) return false;
    
    // stops now and then, so he is as fast as before
    if (Math.random() >= 0.25) this.loc.update(this.routeMap.getNextTile(this.loc) ?? loc);
    if (this.loc.equals(loc)) {
      this.investigating = null;
      this.routeMap = null;
    }
    return true;
  }
  
  
}