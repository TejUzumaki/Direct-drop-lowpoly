'use strict';
/* ============================================================
   WEAPON VIEWMODEL
============================================================ */
function createWeapon(){
  weaponGroup = new THREE.Group();
  buildWeaponMesh(weaponGroup, currentWeaponKey);
  weaponGroup.position.set(0.2, -0.16, -0.32);
  camera.add(weaponGroup);
  scene.add(camera);
  weaponGroup.visible = false;
}
function buildWeaponMesh(group, weaponKey){
  while(group.children.length) group.remove(group.children[0]);
  const scale = weaponKey==='sniper'?1.35 : weaponKey==='shotgun'?1.1 : weaponKey==='pistol'?0.6 : 1.0;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.05,0.09,0.45*scale), new THREE.MeshStandardMaterial({ color:0x1a1a1a, flatShading:true }));
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,0.35*scale), new THREE.MeshStandardMaterial({ color:0x333333, flatShading:true }));
  barrel.position.set(0, 0.02, -0.32*scale);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.12,0.08), new THREE.MeshStandardMaterial({ color:0x2a1f0f, flatShading:true }));
  grip.position.set(0, -0.08, 0.05);
  group.add(body, barrel, grip);
  muzzleFlash = new THREE.Mesh(new THREE.SphereGeometry(0.06,4,4), new THREE.MeshBasicMaterial({ color:0xffff00, transparent:true, opacity:0 }));
  muzzleFlash.position.set(0, 0.02, -0.32*scale - 0.18);
  group.add(muzzleFlash);
  
  muzzleLight = new THREE.PointLight(0xffaa00, 0, 8);
  muzzleLight.position.set(0, 0.02, -0.5);
  group.add(muzzleLight);
}
function switchWeapon(key){
  if(!ownedWeapons.includes(key)) return;
  currentWeaponKey = key;
  buildWeaponMesh(weaponGroup, key);
  dom.weaponNameTag.textContent = WEAPONS[key].name;
  isReloading = false;
}
function initAmmoState(){
  ammoState = {};
  for(const k of WEAPON_KEYS) ammoState[k] = { mag: WEAPONS[k].mag, reserve: Math.floor(WEAPONS[k].reserveMax*0.5) };
  ammoState[currentWeaponKey].mag = WEAPONS[currentWeaponKey].mag;
  ammoState[currentWeaponKey].reserve = WEAPONS[currentWeaponKey].reserveMax;
}

