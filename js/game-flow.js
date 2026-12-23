'use strict';
/* ============================================================
   GAME LOOP
============================================================ */
let lastT = 0;
function loop(t){
  requestAnimationFrame(loop);
  const dt = Math.min((t-lastT)/1000, 0.06);
  lastT = t;
  
  if(gameActive) {
    if(!paused) updateGame(dt);
  } else {
    // Menu Scene Render
    if(menuGroup) {
      const time = t * 0.0001;
      const radius = 14;
      camera.position.set(WORLD_SIZE/2 + Math.cos(time) * radius, 8 + Math.sin(time*0.5)*2, WORLD_SIZE/2 + Math.sin(time) * radius);
      camera.lookAt(WORLD_SIZE/2, 4, WORLD_SIZE/2);
      
      // Animate floating weapons
      menuGroup.children.forEach(c => {
        if(c.userData.floatOffset !== undefined) {
          c.position.y = 6 + Math.sin(t * 0.001 + c.userData.floatOffset) * 0.5;
          c.rotation.y += dt * 0.5;
        }
      });
      renderer.render(scene, camera);
    }
  }
}

/* ============================================================
   START / END / DROP
============================================================ */
function clearScene(){
  enemies.forEach(e=>{ scene.remove(e.mesh); e.nameTag.remove(); }); enemies.length=0;
  enemyProjectiles.forEach(p=>scene.remove(p.mesh)); enemyProjectiles.length=0;
  pickups.forEach(p=>scene.remove(p.mesh)); pickups.length=0;
  tracers.forEach(t=>{ scene.remove(t.mesh); t.mesh.geometry.dispose(); t.mesh.material.dispose(); }); tracers.length=0;
  dom.nameTags.innerHTML='';
  damageNumbers.forEach(dn=>dn.el.remove()); damageNumbers.length=0;
  if(lobbyPlatform){ scene.remove(lobbyPlatform); lobbyPlatform = null; }
  if(menuGroup){ scene.remove(menuGroup); menuGroup = null; }
  waveEnemiesAlive=0;
  if(zoneMesh){ scene.remove(zoneMesh); zoneMesh.geometry.dispose(); zoneMesh=null; }
  dom.lootMenu.style.display = 'none';
}

function startGame(){
  initAudio();
  setPaused(false);
  document.getElementById('startScreen').style.display='none';
  document.getElementById('deathScreen').style.display='none';
  document.getElementById('deathScreen').classList.remove('victory');
  document.getElementById('hud').style.display='block';
  if(isMobile) document.getElementById('touchControls').style.display='block';

  clearScene();
  health=MAX_HEALTH; armor=0; ammoState={}; kills=0; wave=0; score=0; damageDealt=0;
  isReloading=false; reloadTimer=0; isFiring=false; fireTimer=0; screenShake=0;
  isSprinting=false; dom.sprintBtn.classList.remove('active');
  ownedWeapons = ['pistol']; currentWeaponKey='pistol'; initAmmoState(); switchWeapon('pistol');
  weaponGroup.visible = true;

  cameraYaw=0; cameraPitch=0;
  isADS=false; targetFov=75; isCrouching=false;

  document.getElementById('waveStat').style.display = gameMode==='survival' ? 'block' : 'none';
  dom.zoneTimer.style.display = gameMode==='br' ? 'block' : 'none';
  document.getElementById('playerCountTop').style.display = gameMode==='br' ? 'block' : 'none';

  gameActive = true;

  if(gameMode === 'br'){
    initZone();
    createLobbyPlatform();
    playerPos.set(WORLD_SIZE/2, LOBBY_HEIGHT + 1.7, WORLD_SIZE/2);
    playerVelY=0; isGrounded=true;

    const botCount = 24;
    for(let i=0;i<botCount;i++) spawnEnemy();
    for(let i=0;i<20;i++){
      const ang=Math.random()*Math.PI*2, r=Math.random()*zoneRadius*0.85;
      const x=clampToWorld(zoneCenter.x+Math.cos(ang)*r), z=clampToWorld(zoneCenter.z+Math.sin(ang)*r);
      spawnLootCrateWeapon(new THREE.Vector3(x, getGroundHeight(x,z), z));
    }

    gamePhase = 'lobby';
    document.getElementById('lobbyUI').style.display = 'flex';
    announceWave('STAGING AREA', '#ffffff');
  } else {
    wave = 1;
    createLobbyPlatform();
    playerPos.set(WORLD_SIZE/2, LOBBY_HEIGHT + 1.7, WORLD_SIZE/2);
    playerVelY=0; isGrounded=true;
    for(let i=0;i<5;i++) spawnEnemy('SCOUT');
    waveEnemiesAlive = 5;
    document.getElementById('waveNum').textContent = wave;
    gamePhase = 'lobby';
    document.getElementById('lobbyUI').style.display = 'flex';
    announceWave('STAGING AREA', '#ffffff');
  }

  lastT = performance.now();
}

function dropFromLobby(){
  document.getElementById('lobbyUI').style.display = 'none';
  gamePhase = 'dropping';
  isGrounded = false;

  const ang = Math.random()*Math.PI*2;
  const r = Math.random() * (gameMode==='br' ? zoneRadius*0.5 : 50);
  const cx = gameMode==='br' ? zoneCenter.x : WORLD_SIZE/2;
  const cz = gameMode==='br' ? zoneCenter.z : WORLD_SIZE/2;
  playerPos.x = clampToWorld(cx + Math.cos(ang)*r);
  playerPos.z = clampToWorld(cz + Math.sin(ang)*r);
  playerPos.y = 90;
  if(gameMode==='br'){ playerPos.x = zoneCenter.x; playerPos.z = zoneCenter.z; }
  playerVelY = 0;

  if(gameMode==='br') zonePhaseTimer = 40;
  announceWave('DROPPING IN', '#ffffff');
  sfxJump();
}

function endGame(victory){
  gameActive = false;
  setPaused(false);
  gamePhase = 'menu';
  document.exitPointerLock?.();
  document.getElementById('hud').style.display='none';
  document.getElementById('touchControls').style.display='none';
  document.getElementById('lobbyUI').style.display='none';
  dom.lootMenu.style.display = 'none';
  weaponGroup.visible = false;
  const ds = document.getElementById('deathScreen');
  ds.style.display='flex';
  ds.classList.toggle('victory', !!victory);
  document.getElementById('deathTitle').textContent = victory ? 'VICTORY ROYALE' : (gameMode==='br' ? 'ELIMINATED' : 'SQUAD ELIMINATED');
  const placement = victory ? 1 : (enemies.filter(e=>!e.isDead).length + 1);
  document.getElementById('deathStats').textContent = gameMode==='br'
    ? `Placement #${placement} | Kills ${kills} | Dmg ${damageDealt} | Score ${score}`
    : `Wave ${wave} | Kills ${kills} | Dmg ${damageDealt} | Score ${score}`;
  isFiring = false;
  if(victory) sfxVictory(); else sfxDeath();
  clearScene();
  initMenuScene(); // Re-init menu scene for when they return
}

