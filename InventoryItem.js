export default class InventoryItem{
  constructor(invArr, player) {
    this.player = player;
    this.addTo(invArr);
  }
  addTo(invArr) {
    this.invArr = invArr;
    this.invArr.push(this);
  }
  // for places with little space, 18 characters at most
  getShortName() {
    return this.toString();
  }
  toString() {
    return this.name + ' InventoryItem';
  }
  select() {
    console.log(this);
  }
}