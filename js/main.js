'use strict';
/* ============================================================
   BOOT
============================================================ */
initThree();
generateWorld();
createWeapon();
initControls();
loadLayout();
initMenuScene();
requestAnimationFrame(loop);

document.querySelectorAll('.mode-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.mode-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    gameMode = btn.dataset.mode;
  });
});

document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('respawnBtn').addEventListener('click', startGame);
document.getElementById('dropBtn').addEventListener('click', dropFromLobby);

// Back to Menu Logic
document.getElementById('backToMenuBtn').addEventListener('click', () => {
  document.getElementById('deathScreen').style.display = 'none';
  document.getElementById('startScreen').style.display = 'flex';
});

document.addEventListener('click', initAudio, {once:true});
document.addEventListener('touchstart', initAudio, {once:true});
