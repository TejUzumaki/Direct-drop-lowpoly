'use strict';
/* ============================================================
   FULLSCREEN & MUTE LOGIC
============================================================ */
dom.muteBtn.addEventListener('click', ()=>{
  soundEnabled = !soundEnabled;
  dom.muteBtn.innerHTML = `<svg><use href="#i-${soundEnabled ? 'unmute' : 'mute'}"></use></svg>`;
});

dom.fullscreenBtn.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(err => {
      console.error(`Error attempting to enable fullscreen mode: ${err.message} (${err.name})`);
    });
  } else {
    document.exitFullscreen();
  }
});

document.addEventListener('fullscreenchange', () => {
  dom.fullscreenBtn.innerHTML = `<svg><use href="#i-${document.fullscreenElement ? 'exit-fullscreen' : 'fullscreen'}"></use></svg>`;
});

