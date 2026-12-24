import { txt } from './utils.js';

const MAX_LENGTH = 30;

// a menu where you type a name instead of picking an option
export default class NameInput {
  constructor(title, defaultName, onSubmit, audio, parent) {
    this.title = title;
    this.defaultName = defaultName;
    this.onSubmit = onSubmit;
    this.audio = audio;
    this.parent = parent; // the menu that escape goes back to
    this.isTextField = true; // sends every key except escape to type()
    this.name = '';
  }
  type(key) {
    if (key === 'Enter') {
      this.audio.play('menuSelect');
      this.onSubmit(this.name.trim());
    } else if (key === 'Backspace') {
      this.name = this.name.slice(0, -1);
    } else if (key.length === 1 && this.name.length < MAX_LENGTH) { // longer ones are keys like Shift
      this.name += key.toUpperCase();
    }
  }
  render(SIZE) {
    return txt(this.title, '\u2550', SIZE)
      + txt('', ' ', SIZE)
      + txt(this.name + '_', ' ', SIZE)
      + txt('', ' ', SIZE)
      + txt(this.name.trim() ? '' : `LEAVE EMPTY FOR "${this.defaultName}"`, ' ', SIZE)
      + txt('ENTER: SAVE     ESC: BACK', ' ', SIZE);
  }
}
