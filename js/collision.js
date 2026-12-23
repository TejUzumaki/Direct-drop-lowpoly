'use strict';
/* ============================================================
   COLLISION
============================================================ */
function checkCollisions(px, pz, rad=PLAYER_RADIUS, feet=getGroundHeight(px,pz)){
  let nx=px, nz=pz;
  for(const c of colliders){
    if(feet >= c.maxY-0.25) continue;
    if(nx>c.minX && nx<c.maxX && nz>c.minZ && nz<c.maxZ){
      const d=[nx-c.minX, c.maxX-nx, nz-c.minZ, c.maxZ-nz], k=d.indexOf(Math.min(...d));
      if(k===0) nx=c.minX-rad; else if(k===1) nx=c.maxX+rad; else if(k===2) nz=c.minZ-rad; else nz=c.maxZ+rad;
      continue;
    }
    const cx = Math.max(c.minX, Math.min(nx, c.maxX));
    const cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
    const dist = Math.hypot(nx-cx, nz-cz);
    if(dist < rad && dist > 0.001){ const push=(rad-dist)/dist; nx += (nx-cx)*push; nz += (nz-cz)*push; }
  }
  return { x: clampToWorld(nx), z: clampToWorld(nz) };
}

