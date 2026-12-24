const ALERT_RANGE = 15; // tiles between you and a noise to be warned about who is coming to it

export default class EntityHandler{
  constructor(entitiesArray, items, glob, player, combatVisuals, colMap) {
    this.entitiesArray = entitiesArray || [];
    this.items = items;
    this.glob = glob;
    this.player = player;
    this.combatVisuals = combatVisuals;
    this.colMap = colMap;
    this.spottedBy = 0; // how many saw you in the last turn that weren't after you yet
  }
  // updates all entities, returns who is on your tile now and wants to fight, or null
  update() {
    let attacker = null;
    this.spottedBy = 0;
    for (let i = this.entitiesArray.length - 1; i >= 0; i--) {
      const entity = this.entitiesArray[i];
      if (entity.health <= 0) {
        // dead entity, remove from the array
        this.items.set(entity.loc.toString(), 'XX');
        this.entitiesArray.splice(i, 1);
      } else {
        const wasAfterYou = entity.isAfterYou;
        // whoever is about to fight you doesn't wander off
        if (!entity.fightStyle || !entity.canReach(this.glob)) entity.decideMove();
        if (entity.lookForPlayer() && !wasAfterYou) this.spottedBy++;
        if (!entity.canReach(this.glob)) continue;
        if (entity.fightStyle) {
          attacker = entity; // one at a time, the others have to wait for the next turn
        } else {
          this.player.hurt(entity.damage);
          this.combatVisuals.injured();
        }
      }
    }
    return attacker;
  }
  // loudness is how many tiles away a normal zombie hears it.
  // returns who heard it and wasn't already alert
  makeNoise(loc, loudness) {
    return this.entitiesArray.filter(entity => {
      const wasAlert = entity.isAlert;
      return entity.health > 0 && entity.hear(loc, loudness) && !wasAlert;
    });
  }
  // how many can see you right now
  countWatching() {
    return this.entitiesArray.filter(entity => entity.health > 0 && entity.canSeePlayer()).length;
  }
  // everyone on their way to a noise close to loc, nearest first
  getIncoming(loc) {
    return this.entitiesArray
      .filter(entity => entity.health > 0 && entity.isComingToNoise(loc, ALERT_RANGE))
      .sort((a, b) => loc.distMax(a.loc) - loc.distMax(b.loc));
  }
  // gets nearest entity to target
  getNearestEntity(target) {
    let nearest = null;
    let minDist = Infinity;
    for (const entity of this.entitiesArray) {
      const dist = target.loc.distAvg(entity.loc);
      if (dist < minDist) {
        minDist = dist;
        nearest = entity;
      }
    }
    return nearest;
  }
  // everything the gun can hit from here, nearest first. walls stop bullets
  getTargets(glob, gun) {
    return this.entitiesArray
      .filter(entity => entity.health > 0
        && glob.distAvg(entity.loc) <= gun.range
        && glob.canSee(entity.loc, this.colMap))
      .sort((a, b) => glob.distAvg(a.loc) - glob.distAvg(b.loc));
  }
  // shoots the target, or the nearest one if none is given. returns the entity if it got hit
  shoot(glob, gun, target = this.getTargets(glob, gun)[0]) {
    if (!target) {
      this.combatVisuals.shootEntityVisuals();
      return null;
    }
    if (!gun.isAccurateShot()) {
      this.combatVisuals.missEntityVisuals(target);
      return null;
    }
    target.hurt(gun.damage);
    this.combatVisuals.shootEntityVisuals(target);
    return target;
  }
}
