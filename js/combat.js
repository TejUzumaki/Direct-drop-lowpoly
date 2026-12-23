'use strict';
function killEnemy(e, byPlayer=true, killer='ZONE'){
  if(!byPlayer){
    e.isDead = true; e.deathTimer = 0.6; e.nameTag.style.display='none';
    addKillFeed(`${killer} ➤ ${e.name}`); return;
  }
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
      if (e.health <= 0 && !e.isDead) { killEnemy(e, false); continue; }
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
      const lift = e.target==='player' ? 0 : (e.target ? e.target.etype.scale : 0);
      const aim = {x:targetPos.x, y:targetPos.y+lift, z:targetPos.z};
      const sees = isCombatTarget && visible({x:epos.x, y:epos.y+1.5*e.etype.scale, z:epos.z}, aim);
      const stopDist = sees ? 14 : 3;
      const goal = (isCombatTarget && e.health < e.maxHp*0.35 && coverPoint(epos, targetPos)) || targetPos;
      const moveSpeed = isCombatTarget ? e.speed : e.speed * 0.4;
      e.turnT = (e.turnT||0) - dt;
      const strafing = sees && goal===targetPos && dist <= stopDist;
      if(strafing && e.turnT<=0){ e.turnT = 0.8+Math.random(); e.side = Math.random()<0.5 ? -1 : 1; }
      if(dist > stopDist || goal!==targetPos || strafing){
        const eDir = new THREE.Vector3(goal.x-epos.x,0,goal.z-epos.z).normalize();
        if(strafing) eDir.set(eDir.z*e.side*0.6, 0, -eDir.x*e.side*0.6);
        else if(e.avoidT>0){ e.avoidT -= dt; eDir.set(eDir.z*e.side, 0, -eDir.x*e.side); }
        const newX = epos.x + eDir.x*moveSpeed*dt, newZ = epos.z + eDir.z*moveSpeed*dt;
        const col = checkCollisions(newX,newZ,0.35);
        if(!strafing && !(e.avoidT>0) && Math.hypot(col.x-epos.x, col.z-epos.z) < moveSpeed*dt*0.5){ e.avoidT=0.8; e.side=Math.random()<0.5?-1:1; }
        epos.x=col.x; epos.z=col.z;
        epos.y = getGroundHeight(epos.x, epos.z);
        e.walkTime += dt*(isCombatTarget?10:6);
        if(e.limbs.lLeg) e.limbs.lLeg.rotation.x = Math.sin(e.walkTime)*0.55;
        if(e.limbs.rLeg) e.limbs.rLeg.rotation.x = Math.sin(e.walkTime+Math.PI)*0.55;
      } else {
        epos.y = getGroundHeight(epos.x, epos.z);
        if(e.limbs.lLeg) e.limbs.lLeg.rotation.x *= 0.9;
        if(e.limbs.rLeg) e.limbs.rLeg.rotation.x *= 0.9;
      }
      e.seen = sees ? (e.seen||0)+dt : 0;
      if(sees && dist < 50 && e.seen > BOT.reaction){
        e.fireTimer -= dt;
        if(e.fireTimer<=0){
          e.fireTimer = e.etype.fireRate*BOT.fireGap*(0.7+Math.random()*0.6);
          fireEnemyProjectile(e, new THREE.Vector3(aim.x, aim.y, aim.z));
          if(e.limbs.rArm) e.limbs.rArm.rotation.x = -Math.PI/1.8;
          setTimeout(()=>{ if(e.limbs && e.limbs.rArm) e.limbs.rArm.rotation.x = -Math.PI/2.5; }, 120);
        }
      }
    }

    const nameVec = epos.clone(); nameVec.y += 2.4*e.etype.scale; nameVec.project(camera);
    const distToPlayer = epos.distanceTo(playerPos);
    if(nameVec.z>0 && nameVec.z<1 && distToPlayer<60 && visible(camera.position, {x:epos.x, y:epos.y+1.6*e.etype.scale, z:epos.z})){
      e.nameTag.style.display='block';
      e.nameTag.style.left=(nameVec.x*0.5+0.5)*innerWidth+'px';
      e.nameTag.style.top=(-nameVec.y*0.5+0.5)*innerHeight+'px';
    } else { e.nameTag.style.display='none'; }
  }
}

function updateProjectiles(dt){
  for(let i=enemyProjectiles.length-1;i>=0;i--){
    const p = enemyProjectiles[i];
    const from = p.mesh.position.clone();
    p.mesh.position.addScaledVector(p.velocity, dt);
    const to = p.mesh.position;
    p.life -= dt;

    const wallAt = blockAlong(from, to);
    if(segDist(camera.position, from, to, wallAt) < 0.9){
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
      if(segDist({x:e.mesh.position.x, y:e.mesh.position.y+e.etype.scale, z:e.mesh.position.z}, from, to, wallAt) < 0.8){
        e.health -= p.dmg*0.7;
        scene.remove(p.mesh); enemyProjectiles.splice(i,1); consumed = true;
        if(e.health<=0 && !e.isDead) killEnemy(e, false, p.shooter.name);
        break;
      }
    }
    if(consumed) continue;
    if(p.life<=0 || wallAt<1){ scene.remove(p.mesh); enemyProjectiles.splice(i,1); }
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
    if(enemies.every(e=>e.isDead)){
      wave++;
      const count = Math.min(3+wave*2, 30);
      for(let i=0;i<count;i++){ const n=spawnEnemy(); n.health=n.maxHp=n.maxHp*(1+Math.max(0,wave-6)*0.1); }
      waveEnemiesAlive = count;
      document.getElementById('waveNum').textContent = wave;
      announceWave('WAVE ' + wave, '#ffffff');
      if(wave>1){ ammoState[currentWeaponKey].reserve += 15; health = Math.min(MAX_HEALTH, health+10); }
    }
  }
}

