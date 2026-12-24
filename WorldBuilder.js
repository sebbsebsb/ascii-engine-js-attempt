import Vector from './Vector.js';
import { getRand } from './utils.js';

// what each floor looks like. new floors also need a number in Spawner.js,
// and footstep and casing sounds in AudioManager.js
export const FLOOR_TILES = {
    wood: '\u2500\u2500'
};

//////////////////////////////////////////////////BUILD FUNCTIONS

export default class WorldBuilder {
    // floors says which type of floor a tile has, tiles without one are normal ground
    constructor(world, colMap, WORLDMAPSIZE, floors = new Map()) {
        this.world = world;
        this.colMap = colMap;
        this.WORLDMAPSIZE = WORLDMAPSIZE;
        this.floors = floors;
    }
    // build one block with collision
    bd(xOrVec, y) {
        const key = this.getKey(xOrVec, y);
        this.world.set(key, '\u2588\u2588');
        this.colMap.set(key, true);
    }
    // a floor you can walk on
    buildFloor(xOrVec, y, type) {
        const key = this.getKey(xOrVec, y);
        this.world.set(key, FLOOR_TILES[type]);
        this.floors.set(key, type);
    }
    // a cell in the map spreadsheet is either a floor or something standing on it,
    // so this puts a floor under things that have floor on at least 2 sides
    fillFloorGaps(tiles) {
        for (const {x, y} of tiles) {
            if (this.floors.has(this.getKey(x, y))) continue;
            const sides = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]
                .map(([sideX, sideY]) => this.floors.get(this.getKey(sideX, sideY)))
                .filter(Boolean);
            if (sides.length >= 2) this.buildFloor(x, y, sides[0]);
        }
    }
    // clears one block and collision
    bdClr(xOrVec, y) {
        const key = this.getKey(xOrVec, y);
        this.world.delete(key);
        this.colMap.delete(key);
    }
    // build THE WHOLE THING BRO
    bld(vec1, vec2) {
      const smallVec = vec1.clone();
      const bigVec = vec2.clone();
      smallVec.minMax(bigVec);
      console.log(smallVec.toString(), bigVec.toString());
      
      for ( let y = smallVec.y; y <= bigVec.y; y++) {
        for (let x = smallVec.x; x <= bigVec.x; x++) {
          this.bd(x, y);
        }
      }
    }
    // walls around the whole map, where the red cells are in the map spreadsheet
    buildBorder() {
        const edge = this.WORLDMAPSIZE + 1;
        for (let i = -edge; i <= edge; i++) {
            this.bd(i, edge);
            this.bd(i, -edge);
            this.bd(edge, i);
            this.bd(-edge, i);
        }
    }
    populate() {
        // this randomly populates grass and periods sparsely, walls are built over them later
        for (let i = -this.WORLDMAPSIZE; i <= this.WORLDMAPSIZE; i++) {
            for (let o = -this.WORLDMAPSIZE; o <= this.WORLDMAPSIZE; o++) {
                let char = getRand(1,40);
                if (char === 1) {
                    char = '. ';
                } else if (char === 2) {
                    char = ' .'
                } else if (getRand(1, 30) === 1) {
                    char = '\u2591\u2591'; // grass
                } else {
                    char = '  ';
                }
                
                
                this.world.set(`${i},${o}`, char);
            }
        }
    }
    // gets a map key from either a vector or an x y coord
    getKey(xOrVec, y) {
        if (xOrVec instanceof Vector) {
            y = xOrVec.y;
            xOrVec = xOrVec.x;
        }
        return `${xOrVec},${y}`;
    }
}

