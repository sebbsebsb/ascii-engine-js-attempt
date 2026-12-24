// how each enemy of Adventure 1 fights, with its numbers for floor 1 on hard.
// a zombie type picks one in its fightStyle, see Zombie.js. health is not in here because
// zombies have their own, the comments say what it was.
// minDamage and maxDamage are for the 20 health you had there, see DAMAGE_SCALE in Combat.js.
// blockDamage is how much of your damage its block takes off
export const FIGHT_STYLES = {
  wildDog: {minDamage: 1, maxDamage: 3, blockDamage: 1}, // the basic one, 5 health
  largeSpider: {minDamage: 1, maxDamage: 5, blockDamage: 3}, // 10 health
  fatRat: {minDamage: 1, maxDamage: 5, blockDamage: 5}, // 8 health
  snake: {minDamage: 1, maxDamage: 6, blockDamage: 1}, // 11 health
  crawler: {minDamage: 5, maxDamage: 6, blockDamage: 1}, // 5 health
  brawler: {minDamage: 3, maxDamage: 4, blockDamage: 5}, // 10 health
  giftBird: {minDamage: 5, maxDamage: 5, blockDamage: 50}, // injured, 6 of its 40 health
  zombie: {minDamage: 5, maxDamage: 5, blockDamage: 50}, // a special enemy there, 40 health
  snappingTurtle: {minDamage: 3, maxDamage: 5, blockDamage: 50, alwaysBlocks: true} // until you break its defense, 10 health
};
