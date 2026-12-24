// teleports between tiles. portals with the same number belong together
export default class Portals {
  constructor() {
    this.map = new Map(); // tile -> number
    this.groups = new Map(); // number -> all tiles with that number
  }
  place(loc, number) {
    const key = loc.toString();
    this.map.set(key, number);
    if (!this.groups.has(number)) this.groups.set(number, []);
    this.groups.get(number).push(loc.clone());
  }
  has(loc) {
    return this.map.has(loc.toString());
  }
  // the other portal with the same number, or the next one if there are more than 2.
  // null if there is no portal here, or nothing to link it to
  getExit(loc) {
    const group = this.groups.get(this.map.get(loc.toString())) ?? [];
    if (group.length < 2) return null;
    return group[(group.findIndex(tile => tile.equals(loc)) + 1) % group.length];
  }
}
