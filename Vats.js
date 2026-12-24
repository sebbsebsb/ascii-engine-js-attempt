// picks which target to shoot, the game is frozen while you choose
export default class Vats {
  constructor() {
    this.targets = [];
    this.index = 0;
  }
  // targets are sorted from nearest to furthest
  start(targets) {
    this.targets = targets;
    this.index = 0;
  }
  get target() {
    return this.targets[this.index];
  }
  cycle(step) {
    const count = this.targets.length;
    this.index = (this.index + step + count) % count;
  }
}
