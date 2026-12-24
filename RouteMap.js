import Vector from './Vector.js';

const RANGE = 150; // tiles in every direction from the goal
const SIZE = RANGE * 2 + 1;
const UNKNOWN = -1;
const DIRECTIONS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, y]) => new Vector(x, y));

// the way around the walls to one goal, from everywhere near it. it spreads out from the goal
// and counts the steps, so any number of zombies can share one. it only spreads as far as needed
export default class RouteMap {
  constructor(goal, colMap) {
    this.goal = goal.clone();
    this.colMap = colMap;
    this.steps = new Int32Array(SIZE * SIZE).fill(UNKNOWN); // from each tile to the goal
    this.queue = []; // tiles to spread out from, nearest first
    this.queueIndex = 0;
    if (!colMap.has(goal.toString())) {
      this.steps[this.getIndex(goal)] = 0;
      this.queue.push(this.goal);
    }
  }
  // the next tile to step on, null if it's too far away, there is no way, or it's already there
  getNextTile(loc) {
    const steps = this.getSteps(loc);
    if (steps === null || steps === 0) return null;
    
    // straight toward the goal first, so the way looks natural
    const toward = loc.getDirection(this.goal);
    for (const direction of [toward, ...DIRECTIONS]) {
      const next = loc.clone().add(direction);
      if (this.isInRange(next) && this.steps[this.getIndex(next)] === steps - 1
        && loc.clone().tryMove(direction, this.colMap)) return next;
    }
    return null;
  }
  // how many steps it is to the goal, null if it's too far away or there is no way
  getSteps(loc) {
    if (!this.isInRange(loc)) return null;
    
    const index = this.getIndex(loc);
    while (this.steps[index] === UNKNOWN && this.queueIndex < this.queue.length) this.spread();
    return this.steps[index] === UNKNOWN ? null : this.steps[index];
  }
  spread() {
    const tile = this.queue[this.queueIndex++];
    const steps = this.steps[this.getIndex(tile)] + 1;
    for (const direction of DIRECTIONS) {
      const next = tile.clone().add(direction);
      if (!this.isInRange(next)) continue;
      const index = this.getIndex(next);
      // looking up walls is the slow part, so it comes last
      if (this.steps[index] !== UNKNOWN || !tile.clone().tryMove(direction, this.colMap)) continue;
      this.steps[index] = steps;
      this.queue.push(next);
    }
  }
  isInRange(loc) {
    return loc.distMax(this.goal) <= RANGE;
  }
  getIndex(tile) {
    return (tile.y - this.goal.y + RANGE) * SIZE + tile.x - this.goal.x + RANGE;
  }
}

const lastMaps = new WeakMap(); // the last route map of each collision map

// everyone who asks for the same goal gets the same route map
export function getRouteMap(goal, colMap) {
  const last = lastMaps.get(colMap);
  if (last?.wallCount === colMap.size && last.routeMap.goal.equals(goal)) return last.routeMap;
  
  const routeMap = new RouteMap(goal, colMap);
  lastMaps.set(colMap, {routeMap, wallCount: colMap.size});
  return routeMap;
}
