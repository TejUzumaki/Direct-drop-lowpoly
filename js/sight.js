'use strict';
// Distance to the first solid thing along a ray (unit direction d).
function rayDist(o, d, max){
  let best = max;
  for(const c of colliders){
    let near = 0, far = best;
    for(const [p,v,lo,hi] of [[o.x,d.x,c.minX,c.maxX],[o.y,d.y,-10,c.maxY],[o.z,d.z,c.minZ,c.maxZ]]){
      if(Math.abs(v) < 1e-8){ if(p<lo || p>hi){ near = Infinity; break; } continue; }
      const a=(lo-p)/v, b=(hi-p)/v;
      near = Math.max(near, Math.min(a,b)); far = Math.min(far, Math.max(a,b));
    }
    if(near <= far && near < best) best = near;
  }
  for(let t=1; t<best; t+=1) if(o.y+d.y*t < getGroundHeight(o.x+d.x*t, o.z+d.z*t)) return t;
  return best;
}
function visible(a, b){
  const x=b.x-a.x, y=b.y-a.y, z=b.z-a.z, len=Math.hypot(x,y,z) || 1;
  return rayDist(a, {x:x/len, y:y/len, z:z/len}, len) >= len-0.05;
}
// Fraction (0..1) of the segment a->b travelled before hitting cover.
function blockAlong(a, b){
  const x=b.x-a.x, y=b.y-a.y, z=b.z-a.z, len=Math.hypot(x,y,z) || 1;
  return rayDist(a, {x:x/len, y:y/len, z:z/len}, len)/len;
}
function segDist(p, a, b, limit){
  const x=b.x-a.x, y=b.y-a.y, z=b.z-a.z;
  const t=Math.max(0, Math.min(limit, ((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z || 1)));
  return Math.hypot(p.x-a.x-x*t, p.y-a.y-y*t, p.z-a.z-z*t);
}
// Ground, or the top of a low object you are above.
function standHeight(x, z, feet){
  const ground = getGroundHeight(x,z);
  let h = ground;
  for(const c of colliders)
    if(x>c.minX && x<c.maxX && z>c.minZ && z<c.maxZ && c.maxY-ground<=2.2 && c.maxY<=feet+0.3) h = Math.max(h, c.maxY);
  return h;
}
// A spot behind the nearest tall object, away from the threat.
function coverPoint(from, threat){
  let best=null, bestD=15;
  for(const c of colliders){
    const x=(c.minX+c.maxX)/2, z=(c.minZ+c.maxZ)/2, w=(c.maxX-c.minX)/2;
    const d=Math.hypot(x-from.x, z-from.z);
    if(w>6 || d>=bestD || c.maxY-getGroundHeight(x,z)<1.8) continue;
    const l=Math.hypot(x-threat.x, z-threat.z) || 1;
    bestD=d; best={x:x+(x-threat.x)/l*(w+1.2), y:from.y, z:z+(z-threat.z)/l*(w+1.2)};
  }
  return best;
}
