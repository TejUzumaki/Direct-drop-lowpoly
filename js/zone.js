'use strict';
/* ============================================================
   ZONE
============================================================ */
const matZoneWall = new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.1, side:THREE.DoubleSide });
function createZoneVisual(){
  if(zoneMesh) scene.remove(zoneMesh);
  const geo = new THREE.CylinderGeometry(zoneRadius, zoneRadius, 60, 48, 1, true);
  zoneMesh = new THREE.Mesh(geo, matZoneWall);
  zoneMesh.position.set(zoneCenter.x, 30, zoneCenter.z);
  scene.add(zoneMesh);
  lastRenderedZoneRadius = zoneRadius;
}
function initZone(){
  zoneCenter.set(WORLD_SIZE/2, 0, WORLD_SIZE/2);
  zoneRadius = WORLD_SIZE*0.7; zoneTargetRadius = zoneRadius;
  zonePhaseTimer = 40; zonePhase = 0; zoneShrinking = false;
  createZoneVisual();
}
function updateZone(dt){
  if(gameMode !== 'br' || gamePhase !== 'playing') return;
  if(zoneShrinking){
    zoneRadius = Math.max(zoneTargetRadius, zoneRadius - zoneShrinkSpeed*dt);
    if(Math.abs(zoneRadius - lastRenderedZoneRadius) > 1) createZoneVisual();
    zoneMesh.position.set(zoneCenter.x, 30, zoneCenter.z);
    if(zoneRadius <= zoneTargetRadius + 0.01){
      zoneShrinking = false; zonePhase++;
      zonePhaseTimer = Math.max(18, 40 - zonePhase*5);
      dom.zoneTimer.classList.remove('shrinking');
    }
  } else {
    zonePhaseTimer -= dt;
    if(zonePhaseTimer <= 0 && zoneRadius > 12){
      zoneShrinking = true; dom.zoneTimer.classList.add('shrinking');
      const newCx = zoneCenter.x + (Math.random()-0.5)*zoneRadius*0.4;
      const newCz = zoneCenter.z + (Math.random()-0.5)*zoneRadius*0.4;
      zoneCenter.x = THREE.MathUtils.clamp(newCx, zoneRadius*0.3, WORLD_SIZE-zoneRadius*0.3);
      zoneCenter.z = THREE.MathUtils.clamp(newCz, zoneRadius*0.3, WORLD_SIZE-zoneRadius*0.3);
      zoneTargetRadius = Math.max(10, zoneRadius*0.55);
      zoneShrinkSpeed = (zoneRadius - zoneTargetRadius) / 25;
      sfxZoneShrink(); announceWave('ZONE SHRINKING', '#ffffff');
    }
  }
  dom.zoneTimerVal.textContent = zoneShrinking ? 'MOVE!' : Math.ceil(zonePhaseTimer);
}
function distFromZoneEdge(x,z){ return zoneRadius - Math.hypot(x-zoneCenter.x, z-zoneCenter.z); }

