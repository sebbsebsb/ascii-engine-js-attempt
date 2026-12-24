import TabMenu from "./TabMenu.js";
import Bullets from "./Bullets.js";
import Gun from "./Gun.js";
import Healing from "./Healing.js";
import Mag from "./Mag.js";
import MeleeWeapon from "./MeleeWeapon.js";
import Silencer from "./Silencer.js";

const TABS = [
  {name: 'ALL', filter: () => true},
  {name: 'RANGED', filter: item => item instanceof Gun},
  {name: 'MELEE', filter: item => item instanceof MeleeWeapon},
  {name: 'MAGS', filter: item => item instanceof Mag},
  {name: 'BULLETS', filter: item => item instanceof Bullets},
  {name: 'MODS', filter: item => item instanceof Silencer},
  {name: 'MEDS', filter: item => item instanceof Healing}
];

export default class Inventory{
  constructor(invArr, audio) {
    this.invArr = invArr;
    this.audio = audio;
    this.menu = new TabMenu('INVENTORY', TABS, () => this.getAvailableItems(), this.handleOptionSelect.bind(this), this.audio);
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
      // Check if the item is not on any gun
      return !this.invArr.some(gun => gun.mag === item || gun.silencer === item);
    });
  }
}