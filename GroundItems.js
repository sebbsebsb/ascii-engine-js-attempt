// items lying on the map, one per tile at most
export default class GroundItems {
  constructor() {
    this.map = new Map(); // 'x,y' -> InventoryItem
  }
  get(loc) {
    return this.map.get(loc.toString());
  }
  place(loc, item) {
    this.map.set(loc.toString(), item);
  }
  // removes and returns the item, or undefined if there is none
  take(loc) {
    const item = this.get(loc);
    this.map.delete(loc.toString());
    return item;
  }
}
