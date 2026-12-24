import Menu from "./Menu.js";
import Bullets from "./Bullets.js";

export default class Inventory{
  constructor(invArr, audio) {
    this.invArr = invArr;
    this.audio = audio;
    this.menu = new Menu('INVENTORY', () => this.getAvailableItems(), this.handleOptionSelect.bind(this), this.audio);
  }
  handleOptionSelect(option) {
    if (option) return option.select();
  }
  // adds a picked up item, loose bullets join the stack you already have
  add(item) {
    const stack = item instanceof Bullets && this.invArr.find(other => other instanceof Bullets && other.type === item.type);
    if (stack) {
      stack.amount += item.amount;
    } else {
      item.addTo(this.invArr);
      if (item.mag) item.mag.addTo(this.invArr); // a gun brings its mag
    }
  }
  getAvailableItems() {
    return this.invArr.filter(item => {
      // Check if the item is not used in any gun's mag
      return !this.invArr.some(gun => gun.mag === item);
    });
  }
}