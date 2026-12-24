import Entity from './Entity.js';
import { FIGHT_STYLES } from './fightStyles.js';

// just wanders around, only fights you if you're on the same tile
export default class Cow extends Entity {
  get name() {
    return 'COW';
  }
  get fightStyle() {
    return FIGHT_STYLES.snappingTurtle;
  }
  render() {
    return 'oo';
  }
}
