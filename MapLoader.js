export default class MapLoader {
  constructor(builder, spawner, WORLDMAPSIZE) {
    this.builder = builder;
    this.spawner = spawner;
    this.WORLDMAPSIZE = WORLDMAPSIZE;
  }
  
  // both files are exported by the macro in MapImporter.xlsm
  async load(wallsURL, spawnsURL) {
    const [walls, spawns] = await Promise.all([this.readCSV(wallsURL), this.readCSV(spawnsURL)]);
    walls.forEach(({x, y}) => this.builder.bd(x, y));
    spawns.forEach(({x, y, type, number}) => this.spawner.spawn(x, y, type, number));
    this.builder.fillFloorGaps(spawns);
    console.log('map loaded');
  }
  
  // reads lines of x,y or x,y,type,number and converts spreadsheet cells to world coords
  async readCSV(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`could not load ${url}`);
    const text = await response.text();
    
    return text.split(/\r\n|\r|\n/)
      .map(line => {
        const [column, row, type, number] = line.split(',');
        return {
          x: parseInt(column, 10) - this.WORLDMAPSIZE - 1,
          y: -1 * parseInt(row, 10) + this.WORLDMAPSIZE + 1,
          type,
          number
        };
      })
      .filter(({x, y}) => !isNaN(x) && !isNaN(y)); // header and empty lines
  }
}
