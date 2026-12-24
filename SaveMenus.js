import Menu from './Menu.js';
import NameInput from './NameInput.js';

const NEW_SAVE = 'NEW SAVE';

// the menus for saving, loading and deleting, opened from the main menu.
// the open functions return a message if there is nothing to open
export default class SaveMenus {
  constructor({storage, toggle, mainMenu, audio}) {
    this.storage = storage;
    this.toggle = toggle;
    this.mainMenu = mainMenu;
    this.audio = audio;
  }
  
  openSave() {
    const problem = this.storage.getSaveProblem();
    if (problem) return problem;
    
    const list = this.openMenu('SAVE GAME', [NEW_SAVE, ...this.storage.list()], this.mainMenu, choice => {
      if (choice === NEW_SAVE) {
        this.openNaming(list);
      } else {
        this.confirm(`OVERWRITE "${choice.name}"?`, list, () => this.storage.save(choice.name, choice.key));
      }
    });
  }
  openLoad() {
    const saves = this.storage.list();
    if (!saves.length) return 'NO SAVES FOUND';
    
    this.openMenu('LOAD GAME', saves, this.mainMenu, save => this.finish(this.storage.load(save.key)));
  }
  openDelete() {
    const saves = this.storage.list();
    if (!saves.length) return 'NO SAVES FOUND';
    
    const list = this.openMenu('DELETE A SAVE', saves, this.mainMenu, save => {
      this.confirm(`DELETE "${save.name}" FOREVER?`, list, () => this.storage.delete(save.key));
    });
  }
  
  openNaming(parent) {
    const defaultName = this.storage.getDefaultName();
    const onSubmit = name => this.finish(this.storage.save(name || defaultName));
    this.toggle.currentMenu = new NameInput('NAME YOUR SAVE', defaultName, onSubmit, this.audio, parent);
  }
  // NO comes first, so pressing enter twice doesn't destroy anything
  confirm(question, parent, action) {
    this.openMenu(question, ['NO', 'YES'], parent, answer => {
      if (answer === 'YES') this.finish(action());
      else this.toggle.currentMenu = parent;
    });
  }
  openMenu(title, options, parent, onSelect) {
    const menu = new Menu(title, options, onSelect, this.audio, parent);
    this.toggle.currentMenu = menu;
    return menu;
  }
  // back to the main menu to show how it went
  finish(message) {
    this.toggle.currentMenu = this.mainMenu;
    this.mainMenu.message = message;
  }
}
