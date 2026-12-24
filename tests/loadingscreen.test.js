import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import LoadingScreen from '../LoadingScreen.js';

const FOLDER = new URL('../LoadingScreens/', import.meta.url);

test('every art file exists and has the size the page is made for', async () => {
  assert.equal((await readdir(FOLDER)).filter(name => /^load\d+\.txt$/.test(name)).length, 20);
  for (let i = 1; i <= 20; i++) {
    const lines = (await readFile(new URL(`load${i}.txt`, FOLDER), 'utf8')).split('\n');
    assert.equal(lines.length, 30);
    assert.ok(lines.every(line => line.length <= 120));
  }
});

test('missing art does not stop the game', async t => {
  t.mock.method(console, 'error', () => {});
  for (const fetch of [async () => ({ok: false}), async () => { throw new Error('offline'); }]) {
    globalThis.fetch = fetch;
    assert.equal(await new LoadingScreen({}).getArt(), 'LOADING');
  }
});
