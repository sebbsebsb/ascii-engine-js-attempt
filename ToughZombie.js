import Zombie from './Zombie.js';

// a normal zombie with bad ears, it's also spawned with more health
export default class ToughZombie extends Zombie {
  get name() {
    return 'TOUGH ZOMBIE';
  }
  get hearing() {
    return 0.5;
  }
}
