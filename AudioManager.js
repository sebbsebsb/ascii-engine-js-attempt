import { getRand } from './utils.js';

const FOOTSTEP_COOLDOWN = 200; // ms between footstep sounds, so holding a key doesn't spam them
const ZOMBIE_HEARD_DELAY = 600; // ms after the shot, so the gunshot doesn't drown it out
const HORDE_SIZE = 10; // this many zombies hearing you at once have their own sound
const CASING_DELAY = 400; // ms between a shot and its casing hitting the floor

const isPlaying = sound => !sound.paused && !sound.ended;

export default class AudioManager {
  constructor() {
    // by floor type, 'ground' is everything without a floor. every floor needs both kinds
    this.floorSounds = {
      ground: {
        footsteps: [
          new Audio('./Sounds/footstepSound1.mp3'),
          new Audio('./Sounds/footstepSound2.mp3'),
          new Audio('./Sounds/footstepSound3.mp3'),
          new Audio('./Sounds/footstepSound4.mp3'),
          new Audio('./Sounds/footstepSound5.mp3')
        ],
        casings: [
          new Audio('./Sounds/groundCasing1.mp3'),
          new Audio('./Sounds/groundCasing2.mp3')
        ],
        casingVolume: 1 // these are quiet recordings
      },
      wood: {
        footsteps: [ // from Minetest, see CREDITS.txt
          new Audio('./Sounds/woodFootstep1.ogg'),
          new Audio('./Sounds/woodFootstep2.ogg')
        ],
        casings: [ // real casings, see CREDITS.txt
          new Audio('./Sounds/woodCasing1.wav'),
          new Audio('./Sounds/woodCasing2.wav'),
          new Audio('./Sounds/woodCasing3.wav'),
          new Audio('./Sounds/woodCasing4.wav'),
          new Audio('./Sounds/woodCasing5.wav')
        ],
        casingVolume: 0.7
      }
    };
    for (const {footsteps, casings, casingVolume} of Object.values(this.floorSounds)) {
      footsteps.forEach(sound => sound.volume = 0.3);
      casings.forEach(sound => sound.volume = casingVolume);
    }
    this.lastFootstep = -Infinity; // when the last footstep played
    
    this.gunshotSounds9mm = [
      new Audio('./Sounds/gunshotSound9mm1.mp3'),
      new Audio('./Sounds/gunshotSound9mm2.mp3'),
      new Audio('./Sounds/gunshotSound9mm3.mp3'),
      new Audio('./Sounds/gunshotSound9mm4.mp3'),
    ];
    
    this.reloadSounds9mm = [
      new Audio('./Sounds/ejectSound9mm1.mp3'),
      new Audio('./Sounds/ejectSound9mm2.mp3')
    ];
    this.reloadSounds9mm.forEach(sound => sound.volume = 0.5);
    
    this.ejectSounds9mm = [
      new Audio('./Sounds/ejectSound9mm3.mp3'),
      new Audio('./Sounds/ejectSound9mm4.mp3'),
    ];
    this.ejectSounds9mm.forEach(sound => sound.volume = 0.5);
    
    this.clickSound9mm = new Audio('./Sounds/click9mm1.mp3');
    this.clickSound9mm.volume = 0.3;
    
    this.menuSelect = new Audio('./Sounds/click4.mp3');
    this.menuSelect.volume = 1;
    
    this.menuMove = new Audio('./Sounds/click5.mp3');
    this.menuMove.volume = 0.4;
    
    this.zombieHeard = new Audio('./Sounds/ZombieHeardthat.mp3');
    this.zombieHeard.volume = 0.5;
    this.hordeHeard = new Audio('./Sounds/ZombieHeardthat2.mp3');
    this.hordeHeard.volume = 0.5;
    this.zombieSeesSounds = [
      new Audio('./Sounds/zombieSeesYou.mp3'),
      new Audio('./Sounds/zombieSeesYou2.mp3')
    ];
    this.zombieSeesSounds.forEach(sound => sound.volume = 0.5);
    
    this.pickupSounds = [
      new Audio('./Sounds/item1.mp3'),
      new Audio('./Sounds/item2.mp3')
    ];
    this.pickupSounds.forEach(sound => sound.volume = 0.4);
    
    this.teleport = new Audio('./Sounds/tonehi.wav');
    this.teleport.volume = 0.3;
    
  }
  
  play(soundName) {
    switch (soundName) {
      case 'menuSelect':
        this.menuSelect.currentTime = 0;
        this.menuSelect.play();
        break;
      
      case 'menuMove':
        this.menuMove.currentTime = 0;
        this.menuMove.play();
        break;
        
      case 'pickup':
        this.playPickup();
        break;
        
      case 'teleport':
        this.teleport.currentTime = 0;
        this.teleport.play();
        break;
        
      default:
        console.warn(`unknown sound: ${soundName}`);
        break;
    }
  }
  playPickup() {
    const sound = this.pickupSounds[getRand(0, this.pickupSounds.length - 1)];
    sound.currentTime = 0;
    sound.play();
  }
  playFootstep(floor) {
    const now = performance.now();
    if (now - this.lastFootstep < FOOTSTEP_COOLDOWN) return;
    this.lastFootstep = now;
    
    this.playFloorSound(floor, 'footsteps');
  }
  // the casing of a shot hits the floor a moment later
  playCasing(floor) {
    setTimeout(() => this.playFloorSound(floor, 'casings'), CASING_DELAY);
  }
  // count is how many zombies heard you that weren't already after you.
  // these are long, so more shots don't start them over. the horde matters more,
  // so it cuts off the normal one and not the other way around
  playZombieHeard(count) {
    setTimeout(() => {
      if (isPlaying(this.hordeHeard)) return;
      if (count >= HORDE_SIZE) {
        this.zombieHeard.pause();
        this.zombieHeard.currentTime = 0;
        this.hordeHeard.play();
      } else if (!isPlaying(this.zombieHeard)) {
        this.zombieHeard.play();
      }
    }, ZOMBIE_HEARD_DELAY);
  }
  // when a zombie that wasn't after you sees you, one at a time
  playZombieSees() {
    if (this.zombieSeesSounds.some(isPlaying)) return;
    this.zombieSeesSounds[getRand(0, this.zombieSeesSounds.length - 1)].play();
  }
  playFloorSound(floor, kind) {
    const sounds = (this.floorSounds[floor] ?? this.floorSounds.ground)[kind];
    const sound = sounds[getRand(0, sounds.length - 1)];
    sound.currentTime = 0;
    sound.play();
  }
  playGunshot(gunType, isSilenced) {
    const volume = isSilenced ? 0.1 : 0.5;
    switch (gunType) {
      case '9mm':
        this.play9mmGunshot(1, volume);
        break;
      case '.308':
        this.play9mmGunshot(0.6, volume); // the same sound but deeper, until it has its own
        break;
      case '.50':
        this.play9mmGunshot(0.8, volume); // same here
        break;
      
      default:
        console.warn('unknown gun type');
        break;
    }
  }
  playEject(gunType) {
    switch (gunType) {
      case '9mm':
      case '.308': // these have no sounds of their own yet
      case '.50':
        this.play9mmEject();
        break;
      
      default:
        console.warn('unknown gun type');
        break;
    }
  }
  playClick(gunType) {
    switch (gunType) {
      case '9mm':
      case '.308': // these have no sounds of their own yet
      case '.50':
        this.play9mmClick();
        break;
      
      default:
        console.warn('unknown gun type');
        break;
    }
  }
  playReload(gunType) {
    switch (gunType) {
      case '9mm':
      case '.308': // these have no sounds of their own yet
      case '.50':
        this.play9mmReload();
        break;
        
      default:
        console.warn('unknown gun type');
        break;
    }
  }
  play9mmGunshot(speed, volume) {
    const index = getRand(0, this.gunshotSounds9mm.length - 1);
    const sound = this.gunshotSounds9mm[index];
    sound.preservesPitch = false;
    sound.playbackRate = speed;
    sound.volume = volume;
    sound.currentTime = 0;
    sound.play();
  }
  play9mmEject() {
    this.ejectSounds9mm.forEach(sound => sound.currentTime = 0);
    
    this.ejectSounds9mm[0].play();
    setTimeout(() => {
      this.ejectSounds9mm[1].play();
    }, 200); // 100ms flash
  }
  play9mmClick() {
    this.clickSound9mm.currentTime = 0;
    this.clickSound9mm.play();
  }
  play9mmReload() {
    const index = getRand(0, this.reloadSounds9mm.length - 1);
    const sound = this.reloadSounds9mm[index];
    sound.currentTime = 0;
    sound.play();
  }
}