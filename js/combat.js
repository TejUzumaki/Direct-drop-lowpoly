'use strict';
function killEnemy(e){
  e.isDead = true; e.deathTimer = 0.6;
  e.nameTag.style.display='none';
  kills++; waveEnemiesAlive--; score += e.score;
  sfxDeath();
  addKillFeed(`YOU ➤ ${e.name}`);
  if(Math.random() < 0.55){
    const dropRoll = Math.random();
    if(dropRoll < 0.35) spawnPickup(e.mesh.position.clone(), 'health');
    else if(dropRoll < 0.6) spawnPickup(e.mesh.position.clone(), 'armor');
    else if(dropRoll < 0.8) spawnPickup(e.mesh.position.clone(), 'ammo');
    else spawnLootCrateWeapon(e.mesh.position.clone());
  }
}

function updateEnemies(dt){
  for(let i=enemies.length-1;i>=0;i--){
    const e = enemies[i];
    if(e.isDead){
      e.deathTimer -= dt;
      e.mesh.rotation.z = THREE.MathUtils.lerp(e.mesh.rotation.z, Math.PI/2, 0.1);
      e.mesh.position.y -= dt*0.5;
      if(e.deathTimer<=0){ scene.remove(e.mesh); e.nameTag.remove(); enemies.splice(i,1); }
      continue;
    }

    if (gameMode === 'br' && distFromZoneEdge(e.mesh.position.x, e.mesh.position.z) < 0) {
      e.health -= 8 * dt;
      if (e.health <= 0 && !e.isDead) { killEnemy(e); continue; }
    }

    if(e.retaliateTimer > 0){
      e.retaliateTimer -= dt;
      e.target = 'player';
    } else {
      updateEnemyTarget(e);
    }

    const epos = e.mesh.position;
    let targetPos = null;
    let isCombatTarget = false;

    if(e.target === 'player'){ targetPos = playerPos.clone(); isCombatTarget = true; }
    else if(e.target && e.target.mesh && !e.target.isDead){ targetPos = e.target.mesh.position.clone(); isCombatTarget = true; }

    if(!targetPos){
      if(!e.wanderTarget || e.mesh.position.distanceTo(e.wanderTarget) < 5){
        const ang = Math.random()*Math.PI*2;
        const dist = 10 + Math.random()*20;
        e.wanderTarget = new THREE.Vector3(
          clampToWorld(epos.x + Math.cos(ang)*dist), 0,
          clampToWorld(epos.z + Math.sin(ang)*dist)
        );
        if(gameMode === 'br'){
          const d = Math.hypot(e.wanderTarget.x - zoneCenter.x, e.wanderTarget.z - zoneCenter.z);
          if(d > zoneRadius * 0.7){
            e.wanderTarget.x = zoneCenter.x + (Math.random()-0.5)*zoneRadius*0.5;
            e.wanderTarget.z = zoneCenter.z + (Math.random()-0.5)*zoneRadius*0.5;
          }
        }
      }
      targetPos = e.wanderTarget.clone();
    }

    if(gameMode==='br' && distFromZoneEdge(epos.x, epos.z) < 0) targetPos = zoneCenter;

    if(targetPos){
      e.mesh.rotation.y = Math.atan2(targetPos.x-epos.x, targetPos.z-epos.z);
      const dist = epos.distanceTo(targetPos);
      const stopDist = isCombatTarget ? 12 : 3;
      const moveSpeed = isCombatTarget ? e.speed : e.speed * 0.4;
      if(dist > stopDist){
        const eDir = new THREE.Vector3(targetPos.x-epos.x,0,targetPos.z-epos.z).normalize();
        const newX = epos.x + eDir.x*moveSpeed*dt, newZ = epos.z + eDir.z*moveSpeed*dt;
        const col = checkCollisions(newX,newZ,0.35); epos.x=col.x; epos.z=col.z;
        epos.y = getGroundHeight(epos.x, epos.z);
        e.walkTime += dt*(isCombatTarget?10:6);
        if(e.limbs.lLeg) e.limbs.lLeg.rotation.x = Math.sin(e.walkTime)*0.55;
        if(e.limbs.rLeg) e.limbs.rLeg.rotation.x = Math.sin(e.walkTime+Math.PI)*0.55;
      } else {
        epos.y = getGroundHeight(epos.x, epos.z);
        if(e.limbs.lLeg) e.limbs.lLeg.rotation.x *= 0.9;
        if(e.limbs.rLeg) e.limbs.rLeg.rotation.x *= 0.9;
      }
      if(isCombatTarget && dist < 35){
        e.fireTimer -= dt;
        if(e.fireTimer<=0){
          e.fireTimer = e.etype.fireRate*(0.7+Math.random()*0.6);
          fireEnemyProjectile(e, targetPos);
          if(e.limbs.rArm) e.limbs.rArm.rotation.x = -Math.PI/1.8;
          setTimeout(()=>{ if(e.limbs && e.limbs.rArm) e.limbs.rArm.rotation.x = -Math.PI/2.5; }, 120);
        }
      }
    }

    const nameVec = epos.clone(); nameVec.y += 2.4*e.etype.scale; nameVec.project(camera);
    const distToPlayer = epos.distanceTo(playerPos);
    if(nameVec.z>0 && nameVec.z<1 && distToPlayer<60){
      e.nameTag.style.display='block';
      e.nameTag.style.left=(nameVec.x*0.5+0.5)*innerWidth+'px';
      e.nameTag.style.top=(-nameVec.y*0.5+0.5)*innerHeight+'px';
    } else { e.nameTag.style.display='none'; }
  }
}

function updateProjectiles(dt){
  for(let i=enemyProjectiles.length-1;i>=0;i--){
    const p = enemyProjectiles[i];
    p.mesh.position.addScaledVector(p.velocity, dt);
    p.life -= dt;

    if(p.mesh.position.distanceTo(camera.position) < 0.9){
      let dmg = p.dmg;
      if(armor > 0){ const absorbed = Math.min(armor, dmg*0.6); armor -= absorbed; dmg -= absorbed; }
      health -= dmg;
      lastDamageTime = performance.now();
      showPlayerDamagePopup(dmg);
      const dmgPos = new THREE.Vector3(playerPos.x, playerPos.y-0.3, playerPos.z);
      spawnDamageNumber(dmgPos, Math.floor(dmg), false, true);
      sfxPlayerHurt(); screenShake = Math.min(screenShake+2.5, 5);
      dom.damageOverlay.style.opacity = 0.9; setTimeout(()=>dom.damageOverlay.style.opacity=0, 180);
      scene.remove(p.mesh); enemyProjectiles.splice(i,1);
      continue;
    }

    let consumed = false;
    for(const e of enemies){
      if(e === p.shooter || e.isDead) continue;
      if(p.mesh.position.distanceTo(e.mesh.position) < 0.7){
        e.health -= p.dmg*0.7;
        scene.remove(p.mesh); enemyProjectiles.splice(i,1); consumed = true;
        if(e.health<=0 && !e.isDead){
          e.isDead = true; e.deathTimer = 0.6; e.nameTag.style.display='none';
        }
        break;
      }
    }
    if(consumed) continue;
    if(p.life<=0){ scene.remove(p.mesh); enemyProjectiles.splice(i,1); }
  }
}

function updatePickups(dt){
  for(let i=pickups.length-1;i>=0;i--){
    const pk = pickups[i];
    if(pk.life < 9999) pk.life -= dt;
    pk.mesh.position.y += Math.sin(performance.now()*0.004 + pk.mesh.userData.bobOffset)*dt*0.8;
    pk.mesh.rotation.y += dt*2;
    if(pk.type !== 'weapon' && pk.mesh.position.distanceTo(playerPos) < 1.8){
      if(pk.type==='health') health = Math.min(MAX_HEALTH, health+30);
      else if(pk.type==='armor') armor = Math.min(MAX_ARMOR, armor+50);
      else if(pk.type==='ammo') ammoState[currentWeaponKey].reserve = Math.min(WEAPONS[currentWeaponKey].reserveMax, ammoState[currentWeaponKey].reserve+20);
      sfxPickup(); scene.remove(pk.mesh); pickups.splice(i,1);
    } else if(pk.life <= 0){ scene.remove(pk.mesh); pickups.splice(i,1); }
  }
}

function checkWinLoss(){
  if(!gameActive || gamePhase !== 'playing') return;
  if(health <= 0){ endGame(false); return; }

  if(gameMode === 'br'){
    const alive = enemies.filter(e=>!e.isDead).length;
    if(alive === 0){ endGame(true); return; }
  } else {
    if(waveEnemiesAlive <= 0){
      wave++;
      const count = Math.min(3+wave*2, 16);
      for(let i=0;i<count;i++) spawnEnemy();
      waveEnemiesAlive = count;
      document.getElementById('waveNum').textContent = wave;
      announceWave('WAVE ' + wave, '#ffffff');
      if(wave>1){ ammoState[currentWeaponKey].reserve += 15; health = Math.min(MAX_HEALTH, health+10); }
    }
  }
}

