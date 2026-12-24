import ToughZombie from './ToughZombie.js';

// a tough zombie that hears gunshots from very far away
export default class HunterZombie extends ToughZombie {
  get name() {
    return 'HUNTER ZOMBIE';
  }
  get hearing() {
    return 4;
  }
  // coming from that far away takes longer than a normal zombie would bother
  get noiseMemory() {
    return 3000;
  }
}
