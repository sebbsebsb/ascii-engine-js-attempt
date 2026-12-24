import test from 'node:test';
import assert from 'node:assert/strict';
import Menu from '../Menu.js';
import { txt } from '../utils.js';
import { fakeAudio } from './helpers.js';

test('txt lines are always the same width', () => {
  for (const text of ['', 'ODD', 'EVEN', 'x'.repeat(49), 'x'.repeat(50)]) {
    assert.equal(txt(text, '-', 25).length, 52, `"${text}"`); // space + 50 + newline
  }
});

test('navigating wraps around both ends', () => {
  const menu = new Menu('T', ['A', 'B', 'C'], null, fakeAudio());
  menu.navigate(-1);
  assert.equal(menu.selected, 2);
  menu.navigate(1);
  assert.equal(menu.selected, 0);
});

test('shows the message returned by an option until you move', () => {
  const menu = new Menu('T', ['A', 'B'], action => `${action} DONE`, fakeAudio());
  menu.select();
  assert.match(menu.render(25), /A DONE/);
  menu.navigate(1);
  assert.doesNotMatch(menu.render(25), /DONE/);
});
