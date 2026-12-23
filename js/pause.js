'use strict';
let paused = false, triggerUsed = false;
const pauseBtn = document.createElement('button');
pauseBtn.className = 'icon-btn';
pauseBtn.textContent = 'II';
pauseBtn.style.cssText = 'position:fixed;top:16px;right:112px;z-index:2100;display:none';
const pauseScreen = document.createElement('div');
pauseScreen.className = 'modal-overlay';
pauseScreen.innerHTML = '<div style="color:#fff;font:900 32px system-ui;text-align:center">PAUSED<br><span style="font-size:14px">Tap to resume</span></div>';
document.body.append(pauseScreen, pauseBtn);
document.getElementById('playerCountTop').style.right = '160px';
function setPaused(on){
  paused = on; isFiring = false;
  if(window.keys) window.keys = {};
  pauseScreen.style.display = on ? 'flex' : 'none';
  pauseBtn.style.display = gameActive ? 'flex' : 'none';
  if(on) document.exitPointerLock?.();
}
function togglePause(){ if(gameActive) setPaused(!paused); }
pauseBtn.addEventListener('click', togglePause);
pauseScreen.addEventListener('click', ()=>setPaused(false));
for(const el of [pauseBtn, pauseScreen]) el.addEventListener('mousedown', e=>e.stopPropagation());
window.addEventListener('keydown', e=>{ if(e.code==='KeyP') togglePause(); });
document.addEventListener('pointerlockchange', ()=>{ if(!document.pointerLockElement && gameActive) setPaused(true); });
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && gameActive) setPaused(true); });
// The button appears once a match starts.
setInterval(()=>{ pauseBtn.style.display = gameActive ? 'flex' : 'none'; }, 300);
