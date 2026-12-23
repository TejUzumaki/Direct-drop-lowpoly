'use strict';
/* ============================================================
   ENEMY MODEL / SPAWN
============================================================ */
function createEnemyModel(etype, faction){
  const grp = new THREE.Group(); const s = etype.scale;
  const mat = new THREE.MeshStandardMaterial({ color: faction===0?0xcc6666:0x6688cc, flatShading:true, roughness:0.7 });
  const headMat = new THREE.MeshStandardMaterial({ color:0xd8a878, flatShading:true });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.6*s,1.0*s,0.4*s), mat); body.position.y=0.9*s; body.userData={part:'body'}; body.name='body';
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.35*s,0.35*s,0.35*s), headMat); head.position.y=1.6*s; head.userData={part:'head'}; head.name='head';
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.2*s,0.55*s,0.2*s), mat); rArm.position.set(0.4*s,1.05*s,0.05); rArm.userData={part:'body'}; rArm.name='rArm';
  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.2*s,0.55*s,0.2*s), mat); lArm.position.set(-0.4*s,1.05*s,0.05); lArm.userData={part:'body'};
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.25*s,0.6*s,0.25*s), mat); rLeg.position.set(0.18*s,0.3*s,0); rLeg.userData={part:'body'}; rLeg.name='rLeg';
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.25*s,0.6*s,0.25*s), mat); lLeg.position.set(-0.18*s,0.3*s,0); lLeg.userData={part:'body'}; lLeg.name='lLeg';
  const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08,0.08,0.5), new THREE.MeshStandardMaterial({ color:0x222222, flatShading:true })); gun.position.set(0.45*s,0.85*s,0.35); gun.userData={part:'body'}; gun.name='gun';
  grp.add(body, head, rArm, lArm, rLeg, lLeg, gun);
  return grp;
}

function spawnEnemy(etypeKey){
  let etype = etypeKey ? ENEMY_TYPES[etypeKey] : null;
  if(!etype){
    const roll = Math.random();
    const lv = gameMode==='br' ? 5 : wave;
    etype = (lv>=5 && roll<0.2) ? ENEMY_TYPES.HEAVY : (lv>=3 && roll<0.65) ? ENEMY_TYPES.SOLDIER : ENEMY_TYPES.SCOUT;
  }
  const faction = Math.floor(Math.random()*2);
  const enemy = createEnemyModel(etype, faction);

  let x=WORLD_SIZE/2, z=WORLD_SIZE/2, tries=0, valid=false;
  while(tries<50 && !valid){
    if(gameMode === 'br'){
      const ang = Math.random()*Math.PI*2, r = Math.random()*zoneRadius*0.9;
      x = zoneCenter.x + Math.cos(ang)*r; z = zoneCenter.z + Math.sin(ang)*r;
    } else {
      x = 8 + Math.random()*(WORLD_SIZE-16); z = 8 + Math.random()*(WORLD_SIZE-16);
    }
    x = clampToWorld(x); z = clampToWorld(z);
    const dx = x - playerPos.x; const dz = z - playerPos.z;
    if(Math.sqrt(dx*dx + dz*dz) > 25){
      valid = true;
      const gh0 = getGroundHeight(x,z);
      for(const c of colliders){ if(x>c.minX-1 && x<c.maxX+1 && z>c.minZ-1 && z<c.maxZ+1 && c.maxY>gh0+0.3){ valid=false; break; } }
    }
    tries++;
  }

  const gh = getGroundHeight(x,z);
  enemy.position.set(x, gh, z);
  scene.add(enemy);

  const nameTag = document.createElement('div'); nameTag.className='enemy-nametag';
  nameTag.textContent = BOT_NAMES[Math.floor(Math.random()*BOT_NAMES.length)];
  dom.nameTags.appendChild(nameTag);

  const weaponKey = WEAPON_KEYS[Math.floor(Math.random()*WEAPON_KEYS.length)];
  const limbs = {};
  enemy.traverse(c => { if(c.name==='rLeg') limbs.rLeg=c; if(c.name==='lLeg') limbs.lLeg=c; if(c.name==='rArm') limbs.rArm=c; });

  const data = {
    mesh: enemy, health: etype.health, maxHp: etype.health, speed: etype.speed, etype, faction,
    nameTag, name: nameTag.textContent, walkTime: Math.random()*Math.PI*2,
    fireTimer: 0.5+Math.random()*etype.fireRate, target: null, limbs, score: etype.score, weaponKey,
    isDead: false, deathTimer: 0, retaliateTimer: 0, wanderTarget: null, lastFireTime: -10000
  };
  enemies.push(data);
  return data;
}

/* ============================================================
   ENEMY AI
============================================================ */
function updateEnemyTarget(e){
  let closestEnemy = null, closestEnemyDist = 60;
  for(const other of enemies){
    if(other === e || other.isDead || other.faction === e.faction) continue;
    const d = e.mesh.position.distanceTo(other.mesh.position);
    if(d < closestEnemyDist){ closestEnemyDist = d; closestEnemy = other; }
  }

  const distToPlayer = e.mesh.position.distanceTo(playerPos);

  if(distToPlayer < 20) {
    if(!closestEnemy || distToPlayer < closestEnemyDist) {
      e.target = 'player'; return;
    }
  }
  if(closestEnemy) { e.target = closestEnemy; return; }
  if(distToPlayer < 30) { e.target = 'player'; return; }

  e.target = (gameMode==='survival' || enemies.filter(o=>!o.isDead).length<=5) ? 'player' : null;
}

function fireEnemyProjectile(shooter, targetPos){
  const w = WEAPONS[shooter.weaponKey] || WEAPONS.rifle;
  const epos = shooter.mesh.position;
  const start = epos.clone().add(new THREE.Vector3(0, 1.1*shooter.etype.scale, 0));
  const lead = shooter.target==='player' ? targetPos.distanceTo(start)/w.bulletSpeed*0.25 : 0;
  const dir = new THREE.Vector3().subVectors(targetPos.clone().addScaledVector(playerVel, lead), start).normalize();
  const inaccuracy = BOT.inaccuracy;
  dir.x += (Math.random()-0.5)*inaccuracy; dir.y += (Math.random()-0.5)*inaccuracy; dir.z += (Math.random()-0.5)*inaccuracy;
  dir.normalize();
  const bullet = new THREE.Mesh(bulletGeo, bulletMat);
  bullet.position.copy(start); bullet.scale.set(1,1,2.2); scene.add(bullet);
  enemyProjectiles.push({ mesh: bullet, velocity: dir.multiplyScalar(w.bulletSpeed), life: 2.5, shooter, dmg: Math.floor(Math.min(w.dmgBody,40)*0.6) });
  
  const distToPlayer = epos.distanceTo(playerPos);
  if(distToPlayer < 50) sfxEnemyFire(distToPlayer);
  
  shooter.lastFireTime = performance.now();
}

