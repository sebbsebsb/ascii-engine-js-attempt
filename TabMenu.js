import Menu from './Menu.js';
import { txt } from './utils.js';

// a menu with tabs that each show a part of the options.
// tabs are {name, filter}, filter gets an option and says if it belongs in the tab
export default class TabMenu extends Menu {
  constructor(title, tabs, optionsFn, onSelect, audio) {
    super(title, () => optionsFn().filter(this.tab.filter), onSelect, audio);
    this.tabs = tabs;
    this.tabIndex = 0;
  }
  get tab() {
    return this.tabs[this.tabIndex];
  }
  // goes around at the first and last tab
  switchTab(dir) {
    this.audio.play('menuMove');
    this.openTab((this.tabIndex + dir + this.tabs.length) % this.tabs.length);
  }
  openTab(index) {
    if (index === this.tabIndex) return;
    this.tabIndex = index;
    this.selected = 0;
    this.message = '';
  }
  renderHeader(SIZE) {
    const names = this.tabs.map(tab => tab === this.tab ? `[${tab.name}]` : ` ${tab.name} `);
    return super.renderHeader(SIZE)
      + txt(names.join('  '), ' ', SIZE)
      + txt('', ' ', SIZE)
      + (this.options.length ? '' : txt('NOTHING HERE', ' ', SIZE));
  }
}
