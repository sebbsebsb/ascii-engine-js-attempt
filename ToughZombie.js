import Zombie from './Zombie.js';

// the same as a normal zombie, it's just spawned with more health
export default class ToughZombie extends Zombie {
  get name() {
    return 'TOUGH ZOMBIE';
  }
}
