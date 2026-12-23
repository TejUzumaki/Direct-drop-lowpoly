'use strict';
function drawMinimap(){
  const c = dom.minimap, ctx = c.getContext('2d'), w=c.width, h=c.height, scale=w/WORLD_SIZE;
  ctx.clearRect(0,0,w,h);
  // Dark Military Green Background
  ctx.fillStyle = '#1e2a14';
  ctx.fillRect(0,0,w,h);

  if(gameMode === 'br'){
    ctx.strokeStyle = zoneShrinking ? '#ff4444' : '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(zoneCenter.x*scale, zoneCenter.z*scale, Math.max(2,zoneRadius*scale), 0, Math.PI*2); ctx.stroke();
  }

  if(gameMode==='br' && zoneNext){ ctx.setLineDash([3,3]); ctx.strokeStyle='#66ccff'; ctx.beginPath(); ctx.arc(zoneNext.x*scale, zoneNext.z*scale, zoneNext.r*scale, 0, Math.PI*2); ctx.stroke(); ctx.setLineDash([]); }
  // Draw colliders as darker green
  ctx.fillStyle = '#3a4a2c';
  for(const col of colliders) if(col.maxY>5) ctx.fillRect(col.minX*scale, col.minZ*scale, Math.max((col.maxX-col.minX)*scale,1.5), Math.max((col.maxZ-col.minZ)*scale,1.5));

  // Draw enemies with distinct faction colors
  for(const e of enemies){
    if(e.isDead) continue;
    if(e.mesh.position.distanceTo(playerPos)>40 && performance.now()-e.lastFireTime>2000) continue;
    ctx.fillStyle = e.faction===0 ? '#ff4444' : '#4488ff'; // Red vs Blue
    ctx.save();
    ctx.translate(e.mesh.position.x*scale, e.mesh.position.z*scale);
    ctx.rotate(-e.mesh.rotation.y + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -3); ctx.lineTo(2, 2); ctx.lineTo(-2, 2); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Draw player as white triangle
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(playerPos.x*scale, playerPos.z*scale);
  ctx.rotate(-cameraYaw);
  ctx.beginPath();
  ctx.moveTo(0, -4); ctx.lineTo(3, 3); ctx.lineTo(-3, 3); ctx.closePath();
  ctx.fill();
  ctx.restore();
  
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(0,0,w,h);
}

function updateCompass() {
  let deg = (-cameraYaw * 180 / Math.PI) % 360;
  if (deg < 0) deg += 360;
  let dir = 'N';
  if (deg >= 22.5 && deg < 67.5) dir = 'NE';
  else if (deg >= 67.5 && deg < 112.5) dir = 'E';
  else if (deg >= 112.5 && deg < 157.5) dir = 'SE';
  else if (deg >= 157.5 && deg < 202.5) dir = 'S';
  else if (deg >= 202.5 && deg < 247.5) dir = 'SW';
  else if (deg >= 247.5 && deg < 292.5) dir = 'W';
  else if (deg >= 292.5 && deg < 337.5) dir = 'NW';
  dom.compass.textContent = dir;
}

