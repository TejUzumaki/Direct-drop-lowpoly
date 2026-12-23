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
  zonePhaseTimer = 40; zonePhase = 0; zoneShrinking = false; zoneNext = null;
  createZoneVisual();
}
function updateZone(dt){
  if(gameMode !== 'br' || gamePhase !== 'playing') return;
  if(!zoneNext && zoneRadius > 12){
    const r=Math.max(10, zoneRadius*0.55), a=Math.random()*Math.PI*2, d=Math.random()*(zoneRadius-r)*0.7;
    zoneNext={ r, x:THREE.MathUtils.clamp(zoneCenter.x+Math.cos(a)*d, r, WORLD_SIZE-r),
                  z:THREE.MathUtils.clamp(zoneCenter.z+Math.sin(a)*d, r, WORLD_SIZE-r) };
  }
  if(zoneShrinking){
    const step=zoneShrinkSpeed*dt, f=Math.min(1, step/Math.max(0.001, zoneRadius-zoneNext.r));
    zoneCenter.x+=(zoneNext.x-zoneCenter.x)*f; zoneCenter.z+=(zoneNext.z-zoneCenter.z)*f;
    zoneRadius=Math.max(zoneNext.r, zoneRadius-step);
    if(zoneRadius<=zoneNext.r+0.01){
      zoneShrinking=false; zoneNext=null; zonePhase++;
      zonePhaseTimer=Math.max(18, 40-zonePhase*5); dom.zoneTimer.classList.remove('shrinking');
    }
  } else {
    zonePhaseTimer-=dt;
    if(zonePhaseTimer<=0 && zoneNext){
      zoneShrinking=true; dom.zoneTimer.classList.add('shrinking');
      zoneShrinkSpeed=(zoneRadius-zoneNext.r)/25; sfxZoneShrink(); announceWave('ZONE SHRINKING','#ffffff');
    }
  }
  const k=zoneRadius/zoneMesh.geometry.parameters.radiusTop;
  zoneMesh.scale.set(k,1,k); zoneMesh.position.set(zoneCenter.x,30,zoneCenter.z);
  dom.zoneTimerVal.textContent = zoneShrinking ? 'MOVE!' : Math.ceil(zonePhaseTimer);
}
function distFromZoneEdge(x,z){ return zoneRadius - Math.hypot(x-zoneCenter.x, z-zoneCenter.z); }

