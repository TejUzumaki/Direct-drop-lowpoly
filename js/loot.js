'use strict';
function spawnPickup(pos, type){
  const geoType = type==='health' ? new THREE.BoxGeometry(0.4,0.4,0.4) : type==='armor' ? new THREE.BoxGeometry(0.4,0.4,0.4) : new THREE.BoxGeometry(0.35,0.2,0.35);
  const color = type==='health' ? 0xff4444 : type==='armor' ? 0xffffff : 0xffaa00;
  const emissive = type==='health' ? 0x330000 : type==='armor' ? 0x111111 : 0x332200;
  const mesh = new THREE.Mesh(geoType, new THREE.MeshStandardMaterial({ color, flatShading:true, emissive }));
  mesh.position.copy(pos); mesh.position.y += 1.0; mesh.userData = { type, bobOffset: Math.random()*Math.PI*2 };
  scene.add(mesh); pickups.push({ mesh, type, life:25 });
}
function spawnLootCrateWeapon(pos){
  const weaponKey = WEAPON_KEYS[Math.floor(Math.random()*WEAPON_KEYS.length)];
  const grp = new THREE.Group();
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.8,0.8,0.8), new THREE.MeshStandardMaterial({ color:0xcccc44, flatShading:true, emissive:0x222200 }));
  grp.add(mesh);
  const beamGeo = new THREE.CylinderGeometry(0.5, 0.1, 15, 6, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.15, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 7.5;
  grp.add(beam);
  
  grp.position.copy(pos); grp.userData = { type:'weapon', weaponKey, bobOffset: Math.random()*Math.PI*2 };
  scene.add(grp); pickups.push({ mesh: grp, type:'weapon', weaponKey, life:9999 });
}

let nearbyCrate = null;
function updateLootMenu() {
  let closest = null, closestDist = 3.0;
  for(const pk of pickups) {
    if(pk.type === 'weapon') {
      const d = pk.mesh.position.distanceTo(playerPos);
      if(d < closestDist) { closestDist = d; closest = pk; }
    }
  }
  nearbyCrate = closest;

  if(nearbyCrate) {
    dom.lootMenu.style.display = 'block';
    const wName = WEAPONS[nearbyCrate.weaponKey].name;
    if(dom.lootItems.dataset.w !== wName) {
      dom.lootItems.innerHTML = '';
      const btn = document.createElement('button');
      btn.className = 'loot-item-btn';
      btn.textContent = 'TAKE ' + wName;
      btn.onclick = () => {
        const w = WEAPONS[nearbyCrate.weaponKey];
        if(!ownedWeapons.includes(nearbyCrate.weaponKey)) {
          ownedWeapons.push(nearbyCrate.weaponKey);
          ownedWeapons.sort((a,b) => WEAPON_KEYS.indexOf(a) - WEAPON_KEYS.indexOf(b));
        }
        ammoState[nearbyCrate.weaponKey].reserve = Math.min(w.reserveMax, ammoState[nearbyCrate.weaponKey].reserve + w.mag*2);
        switchWeapon(nearbyCrate.weaponKey);
        announceWave(w.name + ' ACQUIRED', '#ffffff');
        sfxPickup();
        scene.remove(nearbyCrate.mesh);
        pickups.splice(pickups.indexOf(nearbyCrate), 1);
        nearbyCrate = null;
        dom.lootItems.dataset.w = '';
        dom.lootMenu.style.display = 'none';
      };
      dom.lootItems.appendChild(btn);
      dom.lootItems.dataset.w = wName;
    }
  } else {
    dom.lootMenu.style.display = 'none';
  }
}

