'use strict';
/* ============================================================
   MAIN UPDATE LOOP
============================================================ */
function updateGame(dt){
  const cappedDt = Math.min(dt, 0.06);

  if(gamePhase === 'lobby'){
    playerPos.y = LOBBY_HEIGHT + 1.7;
    playerVelY = 0; isGrounded = true;
    camera.position.copy(playerPos);
    camera.rotation.set(cameraPitch, cameraYaw, 0);
    camera.updateProjectionMatrix();
    drawMinimap();
    renderer.render(scene, camera);
    return;
  }

  if(gamePhase === 'dropping'){
    let ix=joyX, iy=joyY; if(!isMobile){ const pc=window.getPCInput(); ix=pc.x; iy=pc.y; }
    const fw = new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw));
    const rt = new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));
    const dir = new THREE.Vector3().addScaledVector(rt,ix).addScaledVector(fw,-iy); if(dir.length()>1) dir.normalize();
    const dropSpd = 26 * cappedDt;
    const res = checkCollisions(playerPos.x + dir.x*dropSpd, playerPos.z + dir.z*dropSpd, PLAYER_RADIUS, playerPos.y-1.7);
    playerPos.x = res.x; playerPos.z = res.z;

    playerVelY -= GRAVITY * 0.4 * cappedDt;
    playerVelY = Math.max(playerVelY, -12);
    playerPos.y += playerVelY * cappedDt;

    const gh = standHeight(playerPos.x, playerPos.z, playerPos.y-1.7);
    if(playerPos.y <= gh + 1.7){
      playerPos.y = gh + 1.7; playerVelY = 0; isGrounded = true;
      gamePhase = 'playing';
      announceWave('GOOD LUCK!', '#ffffff');
    }

    camera.position.copy(playerPos);
    camera.rotation.set(cameraPitch, cameraYaw, 0);
    camera.updateProjectionMatrix();
    drawMinimap();
    renderer.render(scene, camera);
    return;
  }

  let ix=joyX, iy=joyY; if(!isMobile){ const pc=window.getPCInput(); ix=pc.x; iy=pc.y; }

  const fw = new THREE.Vector3(-Math.sin(cameraYaw),0,-Math.cos(cameraYaw));
  const rt = new THREE.Vector3(Math.cos(cameraYaw),0,-Math.sin(cameraYaw));
  const dir = new THREE.Vector3().addScaledVector(rt,ix).addScaledVector(fw,-iy); if(dir.length()>1) dir.normalize();
  const moving = dir.length() > 0.1;

  const spd = (isCrouching ? 4.5 : isSprinting ? 13 : 8.5) * cappedDt;
  if(isSprinting && !moving) { isSprinting = false; dom.sprintBtn.classList.remove('active'); }
  const res = checkCollisions(playerPos.x + dir.x*spd, playerPos.z + dir.z*spd, PLAYER_RADIUS, playerPos.y-(isCrouching?1.0:1.7));
  playerPos.x = res.x; playerPos.z = res.z;

  playerVel.set(dir.x*spd/(cappedDt||1),0,dir.z*spd/(cappedDt||1));
  playerVelY -= GRAVITY * cappedDt;
  playerPos.y += playerVelY * cappedDt;
  const gh = standHeight(playerPos.x, playerPos.z, playerPos.y-(isCrouching?1.0:1.7));
  const targetH = gh + (isCrouching ? 1.0 : 1.7);
  if(playerPos.y <= targetH){ playerPos.y = targetH; playerVelY = 0; isGrounded = true; } else { isGrounded = false; }
  if(playerPos.y < gh + 0.3){ playerPos.y = gh + 0.3; playerVelY = Math.max(0, playerVelY); }
  playerPos.x = clampToWorld(playerPos.x); playerPos.z = clampToWorld(playerPos.z);

  if(moving && isGrounded) {
    footstepTimer -= cappedDt;
    if(footstepTimer <= 0) {
      sfxFootstep();
      footstepTimer = isSprinting ? 0.28 : 0.45;
    }
  }

  if(screenShake>0) screenShake = Math.max(0, screenShake - cappedDt*8);
  const shakeX=(Math.random()-0.5)*screenShake*0.3, shakeY=(Math.random()-0.5)*screenShake*0.3;
  camera.position.set(playerPos.x+shakeX, playerPos.y+shakeY, playerPos.z);
  camera.rotation.set(cameraPitch, cameraYaw, 0);

  if(isADS) targetFov = 45; else if(isSprinting) targetFov = 85; else targetFov = 75;
  camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, 0.15); camera.updateProjectionMatrix();

  if(isSprinting){
    weaponGroup.position.y = THREE.MathUtils.lerp(weaponGroup.position.y, -0.28, 0.1);
    weaponGroup.rotation.x = THREE.MathUtils.lerp(weaponGroup.rotation.x, 0.25, 0.1);
  } else {
    weaponGroup.position.y = THREE.MathUtils.lerp(weaponGroup.position.y, -0.16, 0.1);
    weaponGroup.rotation.x = THREE.MathUtils.lerp(weaponGroup.rotation.x, 0, 0.1);
  }

  if(gameMode === 'br'){
    const edgeDist = distFromZoneEdge(playerPos.x, playerPos.z);
    if(edgeDist < 0){ health -= 5*cappedDt; dom.zoneDamageOverlay.style.opacity = 0.7; } 
    else {
      dom.zoneDamageOverlay.style.opacity = 0;
      if(performance.now() - lastDamageTime > 8000 && health < MAX_HEALTH) {
        health = Math.min(MAX_HEALTH, health + 2 * cappedDt);
      }
    }
  }

  const rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2(0,0), camera);
  const allEnemyMeshes = [];
  enemies.forEach(e => { if(!e.isDead) e.mesh.traverse(c => { if(c.isMesh) allEnemyMeshes.push(c); }); });
  const hoverHits = rc.intersectObjects(allEnemyMeshes, false);
  crosshairOnEnemy = hoverHits.length > 0 && visible(camera.position, hoverHits[0].point);
  dom.crosshair.style.setProperty('--ch-color', crosshairOnEnemy ? '#ff4444' : '#fff');

  if(isMobile && isADS && !crosshairOnEnemy){
    let closestDist=0.08, closestWorld=null;
    enemies.forEach(e=>{
      if(e.isDead) return;
      const wp = e.mesh.position.clone(); wp.y += 1.0*e.etype.scale;
      const sp = wp.clone().project(camera);
      if(sp.z>0 && sp.z<1){ const screenDist=Math.hypot(sp.x,sp.y); if(screenDist<closestDist && visible(camera.position, wp)){ closestDist=screenDist; closestWorld=wp; } }
    });
    if(closestWorld){
      const targetDir = new THREE.Vector3().subVectors(closestWorld, camera.position).normalize();
      const targetYaw = Math.atan2(-targetDir.x, -targetDir.z);
      const targetPitch = Math.asin(THREE.MathUtils.clamp(targetDir.y,-1,1));
      cameraYaw += Math.atan2(Math.sin(targetYaw-cameraYaw), Math.cos(targetYaw-cameraYaw))*0.035;
      cameraPitch = THREE.MathUtils.lerp(cameraPitch, targetPitch, 0.035);
    }
  }

  const wpn = WEAPONS[currentWeaponKey], stAmmo = ammoState[currentWeaponKey];
  if(!isFiring) triggerUsed = false;
  const wantsFire = isFiring && !isSprinting && (wpn.auto || !triggerUsed);
  if(wantsFire && fireTimer<=0 && !isReloading && stAmmo.mag>0 && gameActive){
    stAmmo.mag--; fireTimer=wpn.fireDelay; triggerUsed=true;
    weaponGroup.position.z=-0.18;
    if(muzzleFlash){ muzzleFlash.material.opacity=1; setTimeout(()=>{ if(muzzleFlash) muzzleFlash.material.opacity=0; },60); }
    if(muzzleLight){ muzzleLight.intensity = 3; setTimeout(()=>{ if(muzzleLight) muzzleLight.intensity = 0; },60); }
    sfxGunshot(currentWeaponKey);
    screenShake = Math.min(screenShake + (wpn.pellets?1.0:0.6), 3.5);
    cameraPitch = Math.min(1.42, cameraPitch + wpn.kick*(isADS?0.6:1));
    cameraYaw += (Math.random()-0.5)*wpn.kick*0.5;
    bloom = Math.min(2.8, bloom+0.25);

    const pelletCount = wpn.pellets || 1;
    let anyHit=false, anyHeadshot=false;
    for(let p=0;p<pelletCount;p++){
      const shootRc = new THREE.Raycaster();
      const acc=wpn.spread*2*bloom*(moving?1.5:1)*(isADS?0.5:1)*(isGrounded?1:2);
      const sx=(Math.random()-0.5)*acc, sy=(Math.random()-0.5)*acc;
      shootRc.setFromCamera(new THREE.Vector2(sx,sy), camera);
      let hits2 = shootRc.intersectObjects(allEnemyMeshes, false);
      const ray = shootRc.ray, reach = hits2.length ? hits2[0].distance : 200;
      const wall = rayDist(ray.origin, ray.direction, reach);
      if(wall < reach) hits2 = [];
      
      const tracerStart = new THREE.Vector3();
      camera.getWorldPosition(tracerStart);
      tracerStart.add(new THREE.Vector3(0.2, -0.16, -0.32).applyQuaternion(camera.quaternion));
      const tracerEnd = hits2.length > 0 ? hits2[0].point : shootRc.ray.origin.clone().add(shootRc.ray.direction.clone().multiplyScalar(wall));
      spawnTracer(tracerStart, tracerEnd);

      if(hits2.length>0){
        const hitObj = hits2[0].object;
        const hitPoint = hits2[0].point;
        let targetEnemy = null;
        for(const e of enemies){ if(e.isDead) continue; let found=false; e.mesh.traverse(c=>{ if(c===hitObj) found=true; }); if(found){ targetEnemy=e; break; } }
        if(targetEnemy){
          anyHit = true;
          const isHead = hitObj.userData?.part==='head';
          if(isHead) anyHeadshot = true;
          const dmg = isHead ? wpn.dmgHead : wpn.dmgBody;
          targetEnemy.health -= dmg;
          damageDealt += dmg;
          score += Math.floor(dmg*0.5);
          targetEnemy.retaliateTimer = 5;
          spawnDamageNumber(hitPoint, dmg, isHead, false);
          if(targetEnemy.health<=0 && !targetEnemy.isDead) killEnemy(targetEnemy);
        }
      }
    }
    if(anyHit){
      dom.hitMarker.style.opacity=1; dom.hitMarker.style.color = anyHeadshot?'#ff0000':'#fff';
      if(anyHeadshot) sfxHeadshot(); else sfxHit();
      setTimeout(()=>dom.hitMarker.style.opacity=0, 140);
    }
  }
  weaponGroup.position.z = THREE.MathUtils.lerp(weaponGroup.position.z, -0.32, 0.12);
  fireTimer -= cappedDt;
  bloom = Math.max(1, bloom - cappedDt*3);
  if(stAmmo.mag===0 && stAmmo.reserve>0 && !isReloading) doReload();

  if(isReloading){
    reloadTimer -= cappedDt;
    if(reloadTimer<=0){ const need=wpn.mag-stAmmo.mag; const give=Math.min(need, stAmmo.reserve); stAmmo.mag+=give; stAmmo.reserve-=give; isReloading=false; }
  }

  updateEnemies(cappedDt);
  updateProjectiles(cappedDt);
  updatePickups(cappedDt);
  updateLootMenu();
  updateZone(cappedDt);
  updateDamageNumbers(cappedDt);
  updateTracers(cappedDt);
  updateCompass();
  checkWinLoss();

  dom.lowHpVignette.style.opacity = health < 30 ? (0.5 + Math.sin(performance.now()*0.006)*0.15) : 0;
  dom.healthFill.style.width = `${Math.max(0,health)}%`;
  dom.healthText.textContent = `${Math.ceil(Math.max(0,health))} HP`;
  dom.armorFill.style.width = `${armor}%`;
  dom.ammoCount.textContent = stAmmo.mag;
  dom.ammoReserve.textContent = `/ ${stAmmo.reserve}`;
  
  if (stAmmo.mag <= wpn.mag * 0.25) {
    dom.ammoCount.style.color = '#ff4444';
  } else {
    dom.ammoCount.style.color = '#fff';
  }

  document.getElementById('killCount').textContent = kills;
  document.getElementById('scoreDisplay').textContent = score;
  dom.dmgDisplay.textContent = damageDealt;
  dom.crosshair.style.setProperty('--spread', (bloom*6+(moving?5:0))+'px');
  if(gameMode==='br') dom.playerCountVal.textContent = enemies.filter(e=>!e.isDead).length + 1;

  drawMinimap();
  renderer.render(scene, camera);
}

