'use strict';
/* ============================================================
   CONFIG
============================================================ */
const WORLD_SIZE = 320, GRAVITY = 28, MAX_HEALTH = 100, MAX_ARMOR = 100;
const isMobile = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const PLAYER_RADIUS = 0.4;
const LOBBY_HEIGHT = 54;

const ENEMY_TYPES = {
  SCOUT:   { health:60,  speed:6,   scale:0.85, score:100, fireRate:1.8 },
  SOLDIER: { health:100, speed:4,   scale:1.0,  score:150, fireRate:1.4 },
  HEAVY:   { health:180, speed:2.5, scale:1.3,  score:300, fireRate:1.0 }
};

const WEAPONS = {
  pistol:  { name:'PISTOL',        dmgBody:20, dmgHead:50, mag:12, reserveMax:60,  fireDelay:0.22, spread:0.010, bulletSpeed:55, auto:false, reloadTime:1.2 },
  smg:     { name:'SMG',           dmgBody:16, dmgHead:36, mag:25, reserveMax:150, fireDelay:0.09, spread:0.020, bulletSpeed:55, auto:true,  reloadTime:1.5 },
  rifle:   { name:'ASSAULT RIFLE', dmgBody:30, dmgHead:70, mag:30, reserveMax:120, fireDelay:0.11, spread:0.014, bulletSpeed:60, auto:true,  reloadTime:1.7 },
  shotgun: { name:'SHOTGUN',       dmgBody:16, dmgHead:24, mag:6,  reserveMax:36,  fireDelay:0.65, spread:0.09,  bulletSpeed:50, auto:false, reloadTime:2.1, pellets:8 },
  sniper:  { name:'SNIPER',        dmgBody:60, dmgHead:110,mag:5,  reserveMax:30,  fireDelay:1.05, spread:0.002, bulletSpeed:90, auto:false, reloadTime:2.3 }
};
const WEAPON_KEYS = Object.keys(WEAPONS);
const BOT_NAMES = ['RAVEN','GHOST','VIPER','TANGO','WOLF','ECHO','FOXTROT','SHADE','HAWK','REAPER','SPECTRE','TITAN','BLAZE','FROST','KILO','NOVA'];

let gameMode = 'br';


for(const [k,v] of Object.entries({pistol:.012,smg:.008,rifle:.014,shotgun:.05,sniper:.07})) WEAPONS[k].kick=v;
Object.assign(WEAPONS.rifle,{dmgBody:22,dmgHead:48});
Object.assign(WEAPONS.smg,{dmgBody:18,fireDelay:.08});
Object.assign(WEAPONS.sniper,{dmgBody:90,dmgHead:150});

// Raise reaction, inaccuracy or fireGap to make bots easier
const BOT={reaction:1.0, inaccuracy:0.12, fireGap:1.4};
