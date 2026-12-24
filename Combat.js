import { HANDS } from './MeleeWeapon.js';
import { getRand } from './utils.js';

// you have about 150 health here instead of 20, so the attacks in fightStyles.js do this many times more
const DAMAGE_SCALE = 5;

export const ACTIONS = ['ATTACK', 'BLOCK', 'CHARGE'];

const IDLE_LINES = ['STARES AT YOU', 'LOOKS AROUND', 'SHIFTS ITS BALANCE', 'HOPES OTHERS SHOW UP', 'MOVES AROUND', 'FIDGETS', 'SNARLS'];

// a melee fight with one enemy, the rules are from Adventure 1.
// every round both sides pick to attack, block or charge without knowing what the other one does.
// an attack uses up a charge. attacking with more charges than that is stronger:
// 1 extra does double damage, 2 extra do triple damage or break the defense of an enemy that blocks
export default class Combat {
  constructor(enemy, player) {
    this.enemy = enemy;
    this.player = player;
    this.style = enemy.fightStyle;
    this.charges = 0;
    this.enemyCharges = 0;
    this.blocksUsed = 0;
    this.enemyBlockDamage = this.style.blockDamage; // 0 once its defense is broken
    this.selected = 0; // index in ACTIONS
    this.log = [`A ${enemy.name} IS ON YOU!`]; // what happened in the last round
    this.message = ''; // why you can't do what you tried
  }
  get isOver() {
    return this.player.isDead || this.enemy.health <= 0;
  }
  // you can switch in the inventory during a fight
  get weapon() {
    return this.player.melee?.stats ?? HANDS;
  }
  get blocksLeft() {
    return Math.max(0, this.weapon.blocks - this.blocksUsed);
  }
  navigate(dir) {
    this.message = '';
    this.selected = (this.selected + dir + ACTIONS.length) % ACTIONS.length;
  }
  // plays one round, returns false if you can't do that now
  act(action) {
    this.message = this.getProblem(action);
    if (this.message) return false;
    
    const enemyAction = this.chooseEnemyAction(); // before your charges change, so it can't cheat
    // some block on top of what they do
    const enemyBlocks = enemyAction === 'BLOCK' || (this.style.alwaysBlocks && this.enemyBlockDamage > 0);
    if (action === 'CHARGE') this.charges++;
    if (action === 'BLOCK') this.blocksUsed++;
    if (enemyAction === 'CHARGE') this.enemyCharges++;
    
    this.log = [];
    // both attacks land, even if one of them kills
    if (action === 'ATTACK') this.attack(enemyBlocks);
    if (enemyAction === 'ATTACK') this.enemyAttack(action === 'BLOCK');
    
    const {name} = this.enemy;
    if (action === 'BLOCK' && enemyAction !== 'ATTACK') this.log.push('YOU BLOCKED, BUT NOTHING CAME');
    if (action === 'CHARGE') this.log.push('YOU CHARGED');
    if (enemyBlocks && action !== 'ATTACK') this.log.push(`THE ${name} BLOCKED`);
    if (enemyAction === 'CHARGE') this.log.push(`THE ${name} CHARGED`);
    if (enemyAction !== 'ATTACK' && action !== 'ATTACK') {
      this.log.push(`THE ${name} ${IDLE_LINES[getRand(0, IDLE_LINES.length - 1)]}`);
    }
    return true;
  }
  getProblem(action) {
    if (action === 'ATTACK' && !this.charges) return 'YOU HAVE NO ATTACK CHARGED';
    if (action === 'BLOCK' && !this.blocksLeft) return 'YOU ARE OUT OF BLOCKS';
    return '';
  }
  // it only blocks when you could attack, and needs a charge to attack
  chooseEnemyAction() {
    const options = ['CHARGE'];
    if (this.charges) options.push('BLOCK');
    if (this.enemyCharges) options.push('ATTACK');
    return options[getRand(0, options.length - 1)];
  }
  attack(isBlocked) {
    this.charges--;
    const {minDamage, maxDamage} = this.weapon;
    const {name} = this.enemy;
    let damage = getRand(minDamage, maxDamage);
    
    if (isBlocked) {
      damage = Math.max(0, damage - this.enemyBlockDamage);
      this.log.push(this.enemyBlockDamage
        ? `THE ${name} BLOCKED YOUR ATTACK, ${damage} DAMAGE`
        : `THE ${name} HAS NO DEFENSE LEFT, ${damage} DAMAGE`);
      if (this.charges >= 2 && this.enemyBlockDamage) {
        this.charges -= 2;
        this.enemyBlockDamage = 0;
        this.log.push(`YOU BROKE ITS DEFENSE!`);
      }
    } else if (this.charges >= 2) {
      this.charges -= 2;
      damage = maxDamage * 3;
      this.log.push(`SUPER CHARGED ATTACK! ${damage} DAMAGE`);
    } else if (this.charges === 1) {
      this.charges--;
      damage = maxDamage * 2;
      this.log.push(`CHARGED ATTACK! ${damage} DAMAGE`);
    } else {
      this.log.push(`YOU ATTACKED, ${damage} DAMAGE`);
    }
    this.enemy.hurt(damage);
  }
  enemyAttack(isBlocked) {
    this.enemyCharges--;
    const {name} = this.enemy;
    const {blockDamage, healing} = this.weapon;
    let damage = getRand(this.style.minDamage, this.style.maxDamage) * DAMAGE_SCALE;
    if (isBlocked) damage = Math.max(0, damage - blockDamage);
    this.player.hurt(damage);
    this.log.push(isBlocked
      ? `YOU BLOCKED THE ${name}'S ATTACK, ${damage} DAMAGE`
      : `THE ${name} ATTACKED YOU, ${damage} DAMAGE`);
    if (isBlocked && healing && !this.player.isDead) {
      this.log.push(`YOUR ${this.weapon.name} HEALED YOU, +${this.player.healBy(healing)} HEALTH`);
    }
  }
}
