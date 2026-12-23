'use strict';
/* ============================================================
   CONTROLS
============================================================ */
let joyX=0, joyY=0, jCenter=null, jTouchId=null, lookTouchId=null, lookLastX=0, lookLastY=0;
let fireLookId = null, fireLookX = 0, fireLookY = 0;

function doJump(){ if(isGrounded && gameActive && gamePhase==='playing'){ playerVelY=9; isGrounded=false; isCrouching=false; sfxJump(); } }
function doReload(){
  const st = ammoState[currentWeaponKey], w = WEAPONS[currentWeaponKey];
  if(st.mag < w.mag && st.reserve > 0 && !isReloading && gameActive){ isReloading=true; reloadTimer=w.reloadTime; sfxReload(); }
}
function toggleADS(){
  if(isSprinting) return;
  isADS = !isADS; targetFov = isADS ? 45 : 75;
}
function toggleSprint() {
  isSprinting = !isSprinting;
  if(isSprinting) {
    dom.sprintBtn.classList.add('active');
    if(isADS){ isADS=false; targetFov=75; }
  } else {
    dom.sprintBtn.classList.remove('active');
  }
}

function initControls(){
  const jArea = document.getElementById('joystickArea'), jKnob = document.getElementById('joystickKnob');
  jArea.addEventListener('touchstart', e=>{ e.preventDefault(); const t=e.changedTouches[0]; jTouchId=t.identifier; const r=document.getElementById('joystickBase').getBoundingClientRect(); jCenter={x:r.left+r.width/2,y:r.top+r.height/2}; }, {passive:false});
  jArea.addEventListener('touchmove', e=>{ e.preventDefault(); for(const t of e.changedTouches) if(t.identifier===jTouchId && jCenter){ let dx=t.clientX-jCenter.x, dy=t.clientY-jCenter.y; const d=Math.hypot(dx,dy); if(d>45){dx=dx/d*45; dy=dy/d*45;} joyX=dx/45; joyY=dy/45; jKnob.style.transform=`translate(${dx}px,${dy}px)`; } }, {passive:false});
  const resetJoy = e=>{ for(const t of e.changedTouches) if(t.identifier===jTouchId){ jTouchId=null; joyX=0; joyY=0; jKnob.style.transform='translate(0,0)'; jCenter=null; } };
  jArea.addEventListener('touchend', resetJoy); jArea.addEventListener('touchcancel', resetJoy);

  const lArea = document.getElementById('lookArea');
  lArea.addEventListener('touchstart', e=>{ e.preventDefault(); for(const t of e.changedTouches) if(!lookTouchId && (t.target===lArea || t.target.tagName==='CANVAS')) { lookTouchId=t.identifier; lookLastX=t.clientX; lookLastY=t.clientY; } }, {passive:false});
  lArea.addEventListener('touchmove', e=>{ e.preventDefault(); for(const t of e.changedTouches) if(t.identifier===lookTouchId){ const sens = isADS ? 0.0025 : 0.0045; cameraYaw -= (t.clientX-lookLastX)*sens; cameraPitch -= (t.clientY-lookLastY)*sens; cameraPitch=Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, cameraPitch)); lookLastX=t.clientX; lookLastY=t.clientY; } }, {passive:false});
  const resetLook = e=>{ for(const t of e.changedTouches) if(t.identifier===lookTouchId) lookTouchId=null; };
  lArea.addEventListener('touchend', resetLook); lArea.addEventListener('touchcancel', resetLook);

  const fireBtn = document.getElementById('fireBtn');
  fireBtn.addEventListener('touchstart', e => {
    e.preventDefault();
    if(fireLookId === null) {
      const t = e.changedTouches[0];
      fireLookId = t.identifier;
      fireLookX = t.clientX;
      fireLookY = t.clientY;
      isFiring = true;
    }
  }, {passive: false});
  fireBtn.addEventListener('touchmove', e => {
    e.preventDefault();
    for(const t of e.changedTouches) {
      if(t.identifier === fireLookId) {
        const sens = isADS ? 0.0025 : 0.005;
        cameraYaw -= (t.clientX - fireLookX) * sens;
        cameraPitch -= (t.clientY - fireLookY) * sens;
        cameraPitch = Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, cameraPitch));
        fireLookX = t.clientX;
        fireLookY = t.clientY;
      }
    }
  }, {passive: false});
  const fireEnd = e => {
    for(const t of e.changedTouches) {
      if(t.identifier === fireLookId) {
        fireLookId = null;
        isFiring = false;
      }
    }
  };
  fireBtn.addEventListener('touchend', fireEnd);
  fireBtn.addEventListener('touchcancel', fireEnd);

  const bindBtn = (id, start, end) => { const el=document.getElementById(id); el.addEventListener('touchstart', e=>{ e.preventDefault(); start(); }); if(end) el.addEventListener('touchend', e=>{ e.preventDefault(); end(); }); };
  bindBtn('jumpBtn', doJump);
  bindBtn('crouchBtn', ()=>isCrouching=!isCrouching);
  bindBtn('reloadBtn', doReload);
  bindBtn('scopeBtn', toggleADS);
  bindBtn('sprintBtn', toggleSprint);
  bindBtn('switchBtn', () => {
    const idx = ownedWeapons.indexOf(currentWeaponKey);
    const nextIdx = (idx + 1) % ownedWeapons.length;
    switchWeapon(ownedWeapons[nextIdx]);
  });

  window.addEventListener('keydown', e=>{
    if(e.code==='KeyR') doReload();
    if(e.code==='KeyE' && nearbyCrate) document.querySelector('.loot-item-btn')?.click();
    if(e.code==='Space' && gameActive && gamePhase==='lobby') dropFromLobby();
    if(e.code==='Space'){ e.preventDefault(); doJump(); }
    if(e.code==='KeyC') isCrouching = !isCrouching;
    if(e.code==='KeyF') toggleADS();
    if(e.code==='ShiftLeft' && !e.repeat){ isSprinting=true; if(isADS){ isADS=false; targetFov=75; } }
    if(e.code==='Digit1' && ownedWeapons.includes('pistol')) switchWeapon('pistol');
    if(e.code==='Digit2' && ownedWeapons.includes('smg')) switchWeapon('smg');
    if(e.code==='Digit3' && ownedWeapons.includes('rifle')) switchWeapon('rifle');
    if(e.code==='Digit4' && ownedWeapons.includes('shotgun')) switchWeapon('shotgun');
    if(e.code==='Digit5' && ownedWeapons.includes('sniper')) switchWeapon('sniper');
  });
  window.addEventListener('keyup', e=>{
    if(e.code==='ShiftLeft') isSprinting=false;
  });
  window.addEventListener('mousedown', e=>{ if(!gameActive) return; if(!isMobile && !e.target.closest('button')) document.body.requestPointerLock()?.catch(()=>{}); if(gamePhase==='playing'){ if(e.button===0) isFiring=true; if(e.button===2) toggleADS(); } });
  window.addEventListener('mouseup', e=>{ if(e.button===0) isFiring=false; });
  window.addEventListener('contextmenu', e=>{ if(gameActive) e.preventDefault(); });
  window.addEventListener('mousemove', e=>{ if(document.pointerLockElement){ const sens = isADS ? 0.0012 : 0.002; cameraYaw -= e.movementX*sens; cameraPitch -= e.movementY*sens; cameraPitch=Math.max(-Math.PI/2.2, Math.min(Math.PI/2.2, cameraPitch)); } });

  window.getPCInput = () => {
    let x=0,y=0;
    if(window.keys){ if(window.keys['KeyW']) y=-1; if(window.keys['KeyS']) y=1; if(window.keys['KeyA']) x=-1; if(window.keys['KeyD']) x=1; if(x&&y){ x*=0.707; y*=0.707; } }
    return {x,y};
  };
  window.keys = {};
  window.addEventListener('keydown', e=>window.keys[e.code]=true);
  window.addEventListener('keyup', e=>window.keys[e.code]=false);
}

