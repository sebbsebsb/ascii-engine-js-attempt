import { txt } from './utils.js';

const MAX_VISIBLE = 15; // longer lists scroll

// options can be text or objects with a toString()
export default class Menu {
  constructor(titleOrFn, optionsOrFn, onSelect, audio, parent = null) {
      this.titleFn = typeof titleOrFn === 'function' ? titleOrFn : () => titleOrFn; // this allows it to call a function instead
      this.optionsFn = typeof optionsOrFn === 'function' ? optionsOrFn : () => optionsOrFn; // this allows it to call a function instead
      this.selected = 0;
      this.onSelect = onSelect; // callback or action handler, can return a message to show
      this.message = '';
      this.audio = audio;
      this.parent = parent; // the menu that escape goes back to
  }
  
  get options() {
    return this.optionsFn();
  }
  get title() {
    return this.titleFn();
  }

  navigate(dir) {
    this.audio.play('menuMove');
    this.message = '';
    this.selected += dir;
    if (this.selected < 0) this.selected = this.options.length - 1;
    if (this.selected >= this.options.length) this.selected = 0;
  }

  // what goes above the options
  renderHeader(SIZE) {
    return txt(this.title, '\u2550', SIZE);
  }

  render(SIZE) {
    // the list may have gotten shorter since the last time
    const options = this.options;
    this.selected = Math.max(0, Math.min(this.selected, options.length - 1));
    
    // the part of the list around the selected option
    const lastStart = Math.max(0, options.length - MAX_VISIBLE);
    const start = Math.max(0, Math.min(this.selected - Math.floor(MAX_VISIBLE / 2), lastStart));
    const end = Math.min(start + MAX_VISIBLE, options.length);
    
    let output = '';
    output += this.renderHeader(SIZE);
    
    if (start > 0) output += txt('...', ' ', SIZE);
    for (let i = start; i < end; i++) {
      const char = (i === this.selected) ? '\u2550' : ' '; // if it's selected put thingies around it
      output += txt(String(options[i]), char, SIZE);
    }
    if (end < options.length) output += txt('...', ' ', SIZE);
    if (this.message) {
      output += txt('', ' ', SIZE);
      output += txt(this.message, ' ', SIZE);
    }
    return output;
  }

  select() {
    this.audio.play('menuSelect');
    const action = this.options[this.selected];
    if (this.onSelect) this.message = this.onSelect(action) || '';
  }
}