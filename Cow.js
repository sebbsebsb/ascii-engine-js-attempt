import Entity from './Entity.js';

// just wanders around, only hurts you if it steps on you
export default class Cow extends Entity {
  get name() {
    return 'COW';
  }
  render() {
    return 'oo';
  }
}
