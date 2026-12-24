import test from 'node:test';
import assert from 'node:assert/strict';
import Menu from '../Menu.js';
import { createGame } from './helpers.js';

const OLD_SAVE_KEY = 'ascii-engine-save';

function createSaves() {
  const game = createGame();
  const type = text => game.press(...text);
  const screen = () => game.toggle.currentMenu.render(33);
  const names = () => game.storage.list().map(save => save.name).sort();
  const saveAs = name => {
    game.press('Escape');
    game.mainMenu.selected = 0;
    game.press('Enter', 'Enter');
    type(name);
    game.press('Enter', 'Escape');
  };
  const open = option => {
    game.press('Escape');
    game.mainMenu.selected = game.mainMenu.options.indexOf(option);
    game.press('Enter');
  };
  return {...game, type, screen, names, saveAs, open};
}

test('you can have more saves and pick which one to load', () => {
  const {saveAs, names, glob, open, press, screen, toggle} = createSaves();
  saveAs('first');
  glob.update({x: 7, y: 0});
  saveAs('second one');
  assert.deepEqual(names(), ['FIRST', 'SECOND ONE']);
  
  open('LOAD');
  const {options} = toggle.currentMenu;
  toggle.currentMenu.selected = options.findIndex(save => save.name === 'FIRST');
  press('Enter');
  assert.match(screen(), /MAIN MENU[^]*LOADED "FIRST"/);
  assert.equal(glob.toString(), '0,0');
});

test('typing a name does not move, close the menu or take turns', () => {
  const {open, press, type, screen, toggle, glob} = createSaves();
  open('SAVE');
  press('Enter');
  type('we as 1');
  press('Shift', 'ArrowUp', 'Backspace', 'Backspace');
  assert.match(screen(), /WE AS_/);
  assert.equal(toggle.tick, 0);
  assert.equal(glob.toString(), '0,0');
  type('x'.repeat(50));
  assert.ok(screen().split('\n').every(line => line.length <= 67));
  press('Enter');
  assert.match(screen(), new RegExp(`SAVED "WE ASX{25}"`));
});

test('without a name it gets the first free number', () => {
  const {saveAs, names} = createSaves();
  saveAs('');
  saveAs('   ');
  saveAs('save 4');
  saveAs('');
  saveAs('');
  assert.deepEqual(names(), ['SAVE 1', 'SAVE 2', 'SAVE 3', 'SAVE 4', 'SAVE 5']);
});

test('overwriting asks first and keeps the name', () => {
  const {saveAs, names, open, press, screen, glob, storage} = createSaves();
  saveAs('mine');
  const [{key}] = storage.list();
  const before = localStorage.getItem(key);
  glob.update({x: 3, y: 0});
  
  open('SAVE');
  press('s', 'Enter');
  assert.match(screen(), /OVERWRITE "MINE"\?/);
  press('Enter');
  assert.match(screen(), /SAVE GAME/);
  assert.equal(localStorage.getItem(key), before, 'NO is the first option');
  press('Enter', 's', 'Enter');
  assert.match(screen(), /SAVED "MINE"/);
  assert.deepEqual(names(), ['MINE']);
  assert.equal(JSON.parse(localStorage.getItem(key)).state.position.x, 3);
});

test('deleting asks first and only deletes that one', () => {
  const {saveAs, names, open, press, screen} = createSaves();
  open('DELETE SAVE');
  assert.match(screen(), /MAIN MENU[^]*NO SAVES FOUND/);
  press('Escape');
  saveAs('only');
  open('DELETE SAVE');
  press('Enter', 'Enter');
  assert.deepEqual(names(), ['ONLY']);
  press('Enter', 's', 'Enter');
  assert.match(screen(), /DELETED "ONLY"/);
  assert.deepEqual(names(), []);
});

test('escape goes back one menu at a time, the game stays frozen', () => {
  const {open, press, screen, toggle} = createSaves();
  open('SAVE');
  press('Enter', 'Escape');
  assert.match(screen(), /SAVE GAME/);
  press('Escape');
  assert.match(screen(), /MAIN MENU/);
  press('Escape');
  assert.equal(toggle.gameState, 'game');
  assert.equal(toggle.tick, 0);
});

test('the save from before there were multiple is in the list, and can be overwritten', () => {
  const {storage, names, glob} = createSaves();
  glob.update({x: 5, y: 5});
  localStorage.setItem(OLD_SAVE_KEY, JSON.stringify(storage.getState()));
  localStorage.setItem('something else', '1');
  assert.deepEqual(names(), ['OLD SAVE']);
  glob.update({x: 0, y: 0});
  assert.equal(storage.load(OLD_SAVE_KEY), 'LOADED "OLD SAVE"');
  assert.equal(glob.toString(), '5,5');
  storage.save('OLD SAVE', OLD_SAVE_KEY);
  assert.equal(storage.load(OLD_SAVE_KEY), 'LOADED "OLD SAVE"');
  assert.deepEqual(names(), ['OLD SAVE']);
});

test('a broken save does not break the list', t => {
  t.mock.method(console, 'error', () => {});
  const {storage, names, saveAs} = createSaves();
  localStorage.setItem('ascii-engine-save:1', '{oops');
  saveAs('good');
  assert.deepEqual(names(), ['GOOD', 'UNREADABLE SAVE']);
  assert.equal(storage.load('ascii-engine-save:1'), 'SAVE IS BROKEN');
});

test('you cannot save when dead, but you can load', () => {
  const {saveAs, player, open, screen, press} = createSaves();
  saveAs('alive');
  player.hurt(999);
  open('SAVE');
  assert.match(screen(), /CAN'T SAVE WHEN DEAD/);
  press('s', 'Enter', 'Enter');
  assert.equal(player.isDead, false);
});

test('long menus scroll and always show the selected option', () => {
  const options = Array.from({length: 40}, (_, i) => `OPTION ${i}.`);
  const menu = new Menu('LONG', options, null, {play() {}});
  for (let i = 0; i < 40; i++) {
    const text = menu.render(33);
    assert.ok(text.includes(`\u2550OPTION ${i}.\u2550`), `option ${i}`);
    assert.ok(text.split('\n').length <= 19);
    menu.navigate(1);
  }
  assert.ok(menu.render(33).includes('\u2550OPTION 0.\u2550'));
});
