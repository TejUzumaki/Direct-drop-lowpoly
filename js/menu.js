'use strict';
/* ============================================================
   MENU SCENE (3D LOBBY)
============================================================ */
function initMenuScene() {
  if(menuGroup) scene.remove(menuGroup);
  menuGroup = new THREE.Group();
  menuGroup.position.set(WORLD_SIZE/2, 0, WORLD_SIZE/2);
  scene.add(menuGroup);

  // Raised Platform to avoid z-fighting with green terrain
  const platGeo = new THREE.CylinderGeometry(25, 28, 3, 32);
  const platform = new THREE.Mesh(platGeo, new THREE.MeshStandardMaterial({color:0x222222, flatShading:true, roughness:0.9}));
  platform.position.y = 1.5;
  menuGroup.add(platform);

  // Sandbags
  const bagMat = new THREE.MeshStandardMaterial({color:0x4a4a4a, flatShading:true, roughness:0.9});
  for(let i=0; i<10; i++) {
    const ang = (i/10)*Math.PI*2;
    const bag = new THREE.Mesh(new THREE.BoxGeometry(2, 1, 1.2), bagMat);
    bag.position.set(Math.cos(ang)*6, 3.5, Math.sin(ang)*6);
    bag.lookAt(0, 3.5, 0);
    menuGroup.add(bag);
  }

  // Player Avatar
  const playerAvatar = createEnemyModel(ENEMY_TYPES.SOLDIER, 1); // Blue faction
  playerAvatar.position.set(0, 3, 0);
  playerAvatar.rotation.y = Math.PI / 4;
  menuGroup.add(playerAvatar);

  // Enemy Avatars
  for(let i=0; i<4; i++) {
    const enemy = createEnemyModel(ENEMY_TYPES.SOLDIER, 0); // Red faction
    const ang = (i / 4) * Math.PI * 2 + 0.4;
    enemy.position.set(Math.cos(ang)*10, 3, Math.sin(ang)*10);
    enemy.lookAt(0, 4, 0);
    menuGroup.add(enemy);
  }

  // Floating Weapons
  for(let i=0; i<5; i++) {
    const wKey = WEAPON_KEYS[i];
    const wGroup = new THREE.Group();
    const scale = wKey==='sniper'?1.35 : wKey==='shotgun'?1.1 : wKey==='pistol'?0.6 : 1.0;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.05,0.09,0.45*scale), new THREE.MeshStandardMaterial({ color:0x1a1a1a, flatShading:true }));
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.025,0.025,0.35*scale), new THREE.MeshStandardMaterial({ color:0x333333, flatShading:true }));
    barrel.position.set(0, 0.02, -0.32*scale);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.04,0.12,0.08), new THREE.MeshStandardMaterial({ color:0x2a1f0f, flatShading:true }));
    grip.position.set(0, -0.08, 0.05);
    wGroup.add(body, barrel, grip);
    wGroup.scale.set(3, 3, 3);
    const ang = (i / 5) * Math.PI * 2;
    wGroup.position.set(Math.cos(ang)*4, 6, Math.sin(ang)*4);
    wGroup.rotation.y = -ang + Math.PI/2;
    wGroup.userData.floatOffset = Math.random()*Math.PI*2;
    menuGroup.add(wGroup);
  }
  
  camera.position.set(0, 8, 15);
}

/* ============================================================
   LOBBY PLATFORM (In-Game)
============================================================ */
function createLobbyPlatform(){
  if(lobbyPlatform) scene.remove(lobbyPlatform);
  lobbyPlatform = new THREE.Group();
  const platGeo = new THREE.CylinderGeometry(18, 20, 2, 8);
  const platform = new THREE.Mesh(platGeo, new THREE.MeshStandardMaterial({ color:0x3a3a3a, flatShading:true, roughness:0.9 }));
  lobbyPlatform.add(platform);
  for(let i=0;i<6;i++){
    const ang=(i/6)*Math.PI*2;
    const crate=new THREE.Mesh(new THREE.BoxGeometry(1.2,1.2,1.2), new THREE.MeshStandardMaterial({color:0x8b5a2b,flatShading:true}));
    crate.position.set(Math.cos(ang)*12, 1.5, Math.sin(ang)*12); crate.rotation.y=Math.random()*Math.PI;
    lobbyPlatform.add(crate);
  }
  const marker = new THREE.Mesh(new THREE.CylinderGeometry(1,1.5,0.2,6), new THREE.MeshStandardMaterial({color:0xffffff,emissive:0x444444,flatShading:true}));
  marker.position.y=1.1; lobbyPlatform.add(marker);
  lobbyPlatform.position.set(WORLD_SIZE/2, LOBBY_HEIGHT, WORLD_SIZE/2);
  scene.add(lobbyPlatform);
}

