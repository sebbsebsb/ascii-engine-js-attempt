import ToughZombie from './ToughZombie.js';

// a tough zombie that hears gunshots from anywhere on the map
export default class HunterZombie extends ToughZombie {
  get name() {
    return 'HUNTER ZOMBIE';
  }
  get isDangerous() {
    return true;
  }
  get hearingRange() {
    return Infinity;
  }
  // crossing the whole map takes longer than a normal zombie would bother
  get noiseMemory() {
    return 3000;
  }
}
