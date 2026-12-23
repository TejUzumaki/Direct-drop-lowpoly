'use strict';
/* ============================================================
   UI HELPERS
============================================================ */
function addKillFeed(text){
  const el = document.createElement('div'); el.className='kf-entry'; el.textContent=text;
  dom.killFeed.appendChild(el); setTimeout(()=>el.remove(), 4000);
}
function announceWave(text, color){
  dom.waveAnnounce.textContent = text; dom.waveAnnounce.style.color = color || '#fff';
  dom.waveAnnounce.style.opacity = 1; setTimeout(()=>dom.waveAnnounce.style.opacity=0, 1800);
}
