'use strict';

/* ============================================================
   AUDIO
============================================================ */
let audioCtx = null, soundEnabled = true;
function initAudio(){ if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)(); if(audioCtx.state==='suspended') audioCtx.resume(); }
function playSound(f,d,vol=0.3,n=0){
  if(!audioCtx||!soundEnabled) return;
  const t=audioCtx.currentTime,g=audioCtx.createGain();
  g.connect(audioCtx.destination); g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(0.001,t+d);
  if(n>0){ const s=audioCtx.sampleRate,b=audioCtx.createBuffer(1,Math.floor(s*d),s),o=b.getChannelData(0);
    for(let i=0;i<o.length;i++) o[i]=(Math.random()*2-1)*n;
    const ns=audioCtx.createBufferSource(); ns.buffer=b; ns.connect(g); ns.start(t); }
  if(f>0){ const o=audioCtx.createOscillator(); o.type='sawtooth'; o.frequency.setValueAtTime(f,t); o.connect(g); o.start(t); o.stop(t+d); }
}
function sfxGunshot(weaponKey){
  const profiles = {
    pistol:  ()=>{ playSound(220,0.09,0.4,0.5); },
    smg:     ()=>{ playSound(180,0.06,0.35,0.6); },
    rifle:   ()=>{ playSound(150,0.12,0.5,0.7); playSound(60,0.08,0.4,0); },
    shotgun: ()=>{ playSound(100,0.22,0.55,0.9); playSound(50,0.18,0.4,0); },
    sniper:  ()=>{ playSound(90,0.35,0.6,0.6); playSound(40,0.3,0.4,0); }
  };
  (profiles[weaponKey]||profiles.rifle)();
}
function sfxEnemyFire(dist){ 
  const vol = Math.max(0.05, 0.3 - (dist / 150));
  playSound(200, 0.1, vol, 0.5); 
}
function sfxHit(){ playSound(800,0.04,0.2,0.3); }
function sfxHeadshot(){ playSound(400,0.05,0.35,0.5); playSound(1200,0.04,0.2,0); }
function sfxReload(){ playSound(600,0.03,0.15,0); setTimeout(()=>playSound(800,0.03,0.15,0),200); }
function sfxPlayerHurt(){ playSound(80,0.15,0.4,0.3); }
function sfxDeath(){ playSound(50,0.4,0.6,0.5); playSound(30,0.5,0.5,0); }
function sfxJump(){ playSound(0,0.08,0.15,0.8); }
function sfxPickup(){ playSound(1000,0.06,0.2,0); playSound(1500,0.05,0.15,0); }
function sfxZoneShrink(){ playSound(200,1.0,0.2,0.15); }
function sfxVictory(){ [0,150,300,450].forEach((d,i)=>setTimeout(()=>playSound(440+i*110,0.4,0.3,0),d)); }
function sfxFootstep(){ playSound(60,0.04,0.12,0.2); }

