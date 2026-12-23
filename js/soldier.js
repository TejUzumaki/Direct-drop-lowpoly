'use strict';
const FACE = Math.PI;   // use 0 if soldiers walk backwards
let soldierGLTF=null;
const waiting=[], tints={};

function dressSoldier({grp,s,faction}){
  const model=ADDONS.clone(soldierGLTF.scene);
  grp.children.forEach(c=>{ if(c.name!=='gun') c.visible=false; });  // boxes stay as hitboxes
  const gun=grp.getObjectByName('gun');
  if(gun) gun.position.set(.2*s,1.15*s,.3*s);
  model.scale.setScalar(s); model.rotation.y=FACE;
  const mixer=new THREE.AnimationMixer(model), acts={};
  soldierGLTF.animations.forEach(a=>acts[a.name]=mixer.clipAction(a));
  let now='Idle', last=performance.now(), hooked=false;
  const prev=grp.position.clone(); acts.Idle.play();
  model.traverse(o=>{
    if(!o.isMesh) return;
    o.raycast=()=>{};
    const key=faction+o.material.name;
    if(!tints[key]){ tints[key]=o.material.clone(); tints[key].color.set(faction===0?0xff9a8a:0x8ab4ff); }
    o.material=tints[key];
    if(hooked) return;
    hooked=true;
    o.onBeforeRender=()=>{
      const t=performance.now(), dt=(t-last)/1000;
      if(dt<.001) return;
      const speed=prev.distanceTo(grp.position)/dt;
      last=t; prev.copy(grp.position);
      const next=speed>3.5?'Run':speed>.3?'Walk':'Idle';
      if(next!==now){ acts[now].fadeOut(.2); acts[next].reset().fadeIn(.2).play(); now=next; }
      mixer.update(Math.min(dt,.1));
    };
  });
  grp.add(model);
}

const boxModel=createEnemyModel;
createEnemyModel=function(etype,faction){
  const job={grp:boxModel(etype,faction), s:etype.scale, faction};
  if(soldierGLTF) dressSoldier(job); else waiting.push(job);
  return job.grp;
};

new ADDONS.GLTFLoader().load('assets/models/Soldier.glb',
  g=>{ soldierGLTF=g; waiting.splice(0).forEach(dressSoldier); },
  undefined,
  e=>console.warn('Soldier model failed, using box bots',e));

// Muzzle flash becomes a soft glow
const glow=canvasTex(64,(u,v)=>[255,220,140,Math.max(0,1-Math.hypot(u-.5,v-.5)*2)*255]);
const baseWeapon=buildWeaponMesh;
buildWeaponMesh=function(group,key){
  baseWeapon(group,key);
  muzzleFlash.geometry=new THREE.PlaneGeometry(.3,.3);
  Object.assign(muzzleFlash.material,{map:glow,blending:THREE.AdditiveBlending,depthWrite:false});
};
