'use strict';
/* ============================================================
   COLLISION
============================================================ */
function checkCollisions(px, pz, rad=PLAYER_RADIUS){
  let nx=px, nz=pz;
  for(const c of colliders){
    const cx = Math.max(c.minX, Math.min(nx, c.maxX));
    const cz = Math.max(c.minZ, Math.min(nz, c.maxZ));
    const dist = Math.hypot(nx-cx, nz-cz);
    if(dist < rad && dist > 0.001){ const push=(rad-dist)/dist; nx += (nx-cx)*push; nz += (nz-cz)*push; }
  }
  return { x: clampToWorld(nx), z: clampToWorld(nz) };
}

