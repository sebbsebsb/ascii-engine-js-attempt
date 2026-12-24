import { getRand } from './utils.js';

const SCREEN_COUNT = 20; // files in the LoadingScreens folder: load1.txt, load2.txt etc
const MIN_TIME = 1500; // ms, or it would be gone before you can see it

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// ascii art that covers the page while the game loads
export default class LoadingScreen {
  constructor(element) {
    this.element = element;
  }
  async show() {
    this.element.textContent = await this.getArt();
    this.shownAt = performance.now();
    await wait(50); // lets the browser draw it before the heavy work starts
  }
  async hide() {
    await wait(MIN_TIME - (performance.now() - this.shownAt));
    this.element.textContent = '';
  }
  // missing art should never stop the game from starting
  async getArt() {
    try {
      const response = await fetch(`./LoadingScreens/load${getRand(1, SCREEN_COUNT)}.txt`);
      if (response.ok) return await response.text();
    } catch (error) {
      console.error(error);
    }
    return 'LOADING';
  }
}
