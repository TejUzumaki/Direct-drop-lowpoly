'use strict';
/* ============================================================
   THREE STATE
============================================================ */
let scene, camera, renderer;
let playerPos = new THREE.Vector3(WORLD_SIZE/2, 1.7, WORLD_SIZE/2), playerVelY=0, isGrounded=true, isCrouching=false;
let cameraYaw=0, cameraPitch=0, health=MAX_HEALTH, armor=0;
let currentWeaponKey='rifle', ammoState={}, ownedWeapons=['rifle'];
let isReloading=false, reloadTimer=0, isFiring=false, fireTimer=0;
let kills=0, wave=0, waveEnemiesAlive=0, gameActive=false, score=0, damageDealt=0, isADS=false, targetFov=75;
let isSprinting=false;
let gamePhase = 'menu';
let weaponGroup, muzzleFlash, muzzleLight;
let lobbyPlatform = null;
let menuGroup = null;
const enemies=[], colliders=[], enemyProjectiles=[], pickups=[], damageNumbers=[], tracers=[];
let screenShake=0, crosshairOnEnemy=false;
let footstepTimer = 0, lastDamageTime = 0;

let zoneCenter = new THREE.Vector3(WORLD_SIZE/2, 0, WORLD_SIZE/2);
let zoneRadius = WORLD_SIZE*0.7, zoneTargetRadius = zoneRadius, zonePhaseTimer=40, zonePhase=0;
let zoneShrinking=false, zoneShrinkSpeed=0, zoneMesh=null, lastRenderedZoneRadius=-1;

const dom = {
  healthFill: document.getElementById('healthFill'), healthText: document.getElementById('healthText'),
  armorFill: document.getElementById('armorFill'),
  ammoCount: document.getElementById('ammoCount'), ammoReserve: document.getElementById('ammoReserve'),
  weaponNameTag: document.getElementById('weaponNameTag'),
  crosshair: document.getElementById('crosshair'), waveAnnounce: document.getElementById('waveAnnounce'),
  minimap: document.getElementById('minimap'), deathStats: document.getElementById('deathStats'),
  hitMarker: document.getElementById('hitMarker'), damageOverlay: document.getElementById('damageOverlay'),
  zoneDamageOverlay: document.getElementById('zoneDamageOverlay'), lowHpVignette: document.getElementById('lowHpVignette'),
  killFeed: document.getElementById('killFeed'),
  zoneTimer: document.getElementById('zoneTimer'), zoneTimerVal: document.getElementById('zoneTimerVal'),
  playerCountVal: document.getElementById('playerCountVal'),
  dmgDisplay: document.getElementById('dmgDisplay'),
  damageNumbers: document.getElementById('damageNumbers'),
  nameTags: document.getElementById('nameTags'),
  lootMenu: document.getElementById('lootMenu'),
  lootItems: document.getElementById('lootItems'),
  sprintBtn: document.getElementById('sprintBtn'),
  compass: document.getElementById('compass'),
  muteBtn: document.getElementById('muteBtn'),
  fullscreenBtn: document.getElementById('fullscreenBtn')
};


let bloom=1, zoneNext=null;
const playerVel=new THREE.Vector3();
const bulletGeo=new THREE.SphereGeometry(0.14,6,6), bulletMat=new THREE.MeshBasicMaterial({color:0xff5500});
