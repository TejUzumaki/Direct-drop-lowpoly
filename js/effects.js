'use strict';
/* ============================================================
   TRACERS & DAMAGE NUMBERS
============================================================ */
function spawnTracer(start, end) {
  const geometry = new THREE.BufferGeometry().setFromPoints([start, end]);
  const material = new THREE.LineBasicMaterial({ color: 0xffff66, transparent: true, opacity: 0.8 });
  const line = new THREE.Line(geometry, material);
  scene.add(line);
  tracers.push({ mesh: line, life: 0.08 });
}
function updateTracers(dt) {
  for(let i=tracers.length-1; i>=0; i--) {
    const t = tracers[i];
    t.life -= dt;
    t.mesh.material.opacity = Math.max(0, t.life * 10);
    if(t.life <= 0) {
      scene.remove(t.mesh);
      t.mesh.geometry.dispose();
      t.mesh.material.dispose();
      tracers.splice(i, 1);
    }
  }
}

function spawnDamageNumber(worldPos, damage, isHeadshot, isPlayerDamage){
  const el = document.createElement('div');
  el.className = 'dmg-number';
  el.textContent = isHeadshot ? `${damage}!` : `${damage}`;
  el.style.color = isPlayerDamage ? '#ff4444' : isHeadshot ? '#ffff00' : '#ffffff';
  el.style.fontSize = isHeadshot ? '24px' : isPlayerDamage ? '22px' : '16px';
  dom.damageNumbers.appendChild(el);
  damageNumbers.push({ el, worldPos: worldPos.clone(), offsetY: 0, life: 1.0, maxLife: 1.0 });
}

function showPlayerDamagePopup(dmg){
  const el = document.createElement('div');
  el.className = 'player-dmg-popup';
  el.textContent = `-${Math.floor(dmg)}`;
  el.style.left = (28 + Math.random()*16) + '%';
  el.style.top = (55 + Math.random()*10) + '%';
  document.getElementById('hud').appendChild(el);
  requestAnimationFrame(()=>{ el.style.transform = 'translateY(-45px)'; el.style.opacity = '0'; });
  setTimeout(()=>el.remove(), 1000);
}

function updateDamageNumbers(dt){
  for(let i=damageNumbers.length-1; i>=0; i--){
    const dn = damageNumbers[i];
    dn.life -= dt;
    dn.offsetY += dt * 2.5;
    if(dn.life <= 0){ dn.el.remove(); damageNumbers.splice(i,1); continue; }
    const sp = dn.worldPos.clone(); sp.y += dn.offsetY;
    sp.project(camera);
    if(sp.z > 0 && sp.z < 1){
      dn.el.style.left = (sp.x*0.5+0.5)*innerWidth + 'px';
      dn.el.style.top = (-sp.y*0.5+0.5)*innerHeight + 'px';
      dn.el.style.opacity = Math.min(1, dn.life / 0.4);
      dn.el.style.display = 'block';
    } else { dn.el.style.display = 'none'; }
  }
}

