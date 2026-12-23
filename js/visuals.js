'use strict';
function canvasTex(n, fn, srgb=true){
  const c=document.createElement('canvas'); c.width=c.height=n;
  const g=c.getContext('2d'), d=g.createImageData(n,n);
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) d.data.set(fn(x/n,y/n),(y*n+x)*4);
  g.putImageData(d,0,0);
  const t=new THREE.CanvasTexture(c);
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4;
  if(srgb) t.colorSpace=THREE.SRGBColorSpace;
  return t;
}
(()=>{
const S=WORLD_SIZE, LAKE={x:95,z:215,r:24};
const HOUSES=[[70,80,0],[245,70,1],[265,210,3],[180,268,2],[55,155,1],[212,138,3]];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), C=c=>new THREE.Color(c);
const M=new THREE.Matrix4(), E=new THREE.Euler(), UP=V(0,1,0);
const mix=THREE.MathUtils.lerp, sm=THREE.MathUtils.smoothstep;
let seed=7; const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const range=(a,b)=>a+rnd()*(b-a);
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
function noise(x,y,z=0){
  const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z);
  const q=k=>mix(mix(hash(X,Y,k),hash(X+1,Y,k),u),mix(hash(X,Y+1,k),hash(X+1,Y+1,k),u),v);
  return mix(q(Z),q(Z+1),w);
}
const fbm=(x,y,z=0)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3,z*4.3)*.15;

/* trails, bare patches and meadows on a 1m grid */
const dirtMask=new Float32Array((S+1)*(S+1)), grassMask=new Uint8Array((S+1)*(S+1));
const cell=(x,z)=>Math.round(clampToWorld(z))*(S+1)+Math.round(clampToWorld(x));
function buildMasks(){
  const trails=[...HOUSES,[LAKE.x,LAKE.z]];
  for(let z=0;z<=S;z++) for(let x=0;x<=S;x++){
    const wx=x+(fbm(x*.05,z*.05)-.5)*22, wz=z+(fbm(x*.05+40,z*.05)-.5)*22;
    let d=1e9;
    for(const [bx,bz] of trails){
      const ax=S/2, az=S/2, ux=bx-ax, uz=bz-az;
      const t=Math.max(0,Math.min(1,((wx-ax)*ux+(wz-az)*uz)/(ux*ux+uz*uz)));
      d=Math.min(d,Math.hypot(wx-ax-ux*t,wz-az-uz*t));
    }
    const i=z*(S+1)+x;
    dirtMask[i]=Math.max(1-sm(d,1.6,3.8), sm(fbm(x*.045+7,z*.045+3),.6,.67));
    grassMask[i]=dirtMask[i]<.2 && fbm(x*.025+20,z*.025+9)>.52 ? 1 : 0;
  }
}

/* terrain: smooth, flat under houses, lake basin */
getGroundHeight=function(x,z){
  const lx=x-S/2, lz=z-S/2;
  let h=Math.max(-3,Math.min(5,Math.sin(lx*.1)*Math.cos(lz*.1)*1.5+Math.sin(lx*.05)*2));
  h*=sm(Math.hypot(lx,lz),22,48);
  for(const [hx,hz] of HOUSES) h*=sm(Math.hypot(x-hx,z-hz),12,22);
  const d=Math.hypot(x-LAKE.x,z-LAKE.z);
  if(d<LAKE.r*1.8) h=mix(-4,mix(0,h,sm(d,LAKE.r*1.25,LAKE.r*1.8)),sm(d,LAKE.r*.6,LAKE.r*1.2));
  return h;
};

/* walkable stairs and decks */
checkCollisions=function(px,pz,rad=PLAYER_RADIUS,feet=getGroundHeight(px,pz)){
  let nx=px,nz=pz;
  for(const c of colliders){
    if(feet>=c.maxY-(c.walk?.55:.25)) continue;
    if(nx>c.minX&&nx<c.maxX&&nz>c.minZ&&nz<c.maxZ){
      const d=[nx-c.minX,c.maxX-nx,nz-c.minZ,c.maxZ-nz],k=d.indexOf(Math.min(...d));
      if(k===0)nx=c.minX-rad; else if(k===1)nx=c.maxX+rad; else if(k===2)nz=c.minZ-rad; else nz=c.maxZ+rad;
      continue;
    }
    const cx=Math.max(c.minX,Math.min(nx,c.maxX)), cz=Math.max(c.minZ,Math.min(nz,c.maxZ));
    const dist=Math.hypot(nx-cx,nz-cz);
    if(dist<rad&&dist>.001){const push=(rad-dist)/dist; nx+=(nx-cx)*push; nz+=(nz-cz)*push;}
  }
  return {x:clampToWorld(nx),z:clampToWorld(nz)};
};
standHeight=function(x,z,feet){
  const ground=getGroundHeight(x,z); let h=ground;
  for(const c of colliders)
    if(x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ&&c.maxY<=feet+(c.walk?.55:.3)&&(c.walk||c.maxY-ground<=2.2)) h=Math.max(h,c.maxY);
  return h;
};
const solid=(x0,x1,z0,z1,top,walk)=>colliders.push({minX:x0,maxX:x1,minZ:z0,maxZ:z1,maxY:top,walk});

const I=(x,y,z,sx=1,sy=sx,sz=sx,rx=0,ry=0,rz=0,c)=>({p:V(x,y,z),q:new THREE.Quaternion().setFromEuler(E.set(rx,ry,rz,'YXZ')),s:V(sx,sy,sz),c});
function chunked(geo,mat,items){
  const cells={};
  for(const o of items)(cells[Math.floor(o.p.x/80)+','+Math.floor(o.p.z/80)]||=[]).push(o);
  for(const list of Object.values(cells)){
    const m=new THREE.InstancedMesh(geo,mat,list.length);
    list.forEach((o,i)=>{m.setMatrixAt(i,M.compose(o.p,o.q,o.s)); if(o.c)m.setColorAt(i,o.c);});
    m.computeBoundingSphere(); scene.add(m);
  }
}
/* ground clutter that wraps around the camera, so it is dense but cheap */
function carpet(geo,mat,size,items){
  const m=new THREE.InstancedMesh(geo,mat,items.length), zero=V();
  m.frustumCulled=false;
  items.forEach((o,i)=>{if(o.c)m.setColorAt(i,o.c); m.setMatrixAt(i,M.makeScale(0,0,0));});
  let lx=1e9,lz=0;
  m.onBeforeRender=(r,s,cam)=>{
    if(Math.hypot(cam.position.x-lx,cam.position.z-lz)<4) return;
    lx=cam.position.x; lz=cam.position.z;
    items.forEach((o,i)=>{
      const x=o.p.x+Math.round((lx-o.p.x)/size)*size, z=o.p.z+Math.round((lz-o.p.z)/size)*size;
      const y=getGroundHeight(x,z), off=x<1||x>S-1||z<1||z>S-1||y<-1||!grassMask[cell(x,z)];
      m.setMatrixAt(i,M.compose(V(x,y+o.p.y,z),o.q,off?zero:o.s));
    });
    m.instanceMatrix.needsUpdate=true;
  };
  scene.add(m);
}

/* demo textures */
function cv(n,draw){
  const c=document.createElement('canvas'); c.width=c.height=n; draw(c.getContext('2d'),n);
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=4; return t;
}
const lerp3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
const woodT=()=>canvasTex(256,(u,v)=>{const g=Math.sin(v*90+fbm(u*3,v*12)*14)*.5+.5;
  return [...lerp3([72,42,22],[150,101,58],g*.6+fbm(u*40,v*6)*.4),255];});
const rockT=()=>canvasTex(256,(u,v)=>{const n=fbm(u*9,v*9),m=sm(fbm(u*5+7,v*5),.48,.64),c=Math.abs(noise(u*14,v*14)-.5)<.025?.55:1;
  return [...lerp3([62,62,56],[150,143,125],n).map((q,i)=>mix(q*c,[62,96,32][i]*(.6+n),m)),255];});
const leafTex=frond=>cv(128,g=>{
  const leaf=(x,y,l,w,a)=>{g.save();g.translate(x,y);g.rotate(a);g.fillStyle=`hsl(${95+rnd()*30},55%,${24+rnd()*16}%)`;
    g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l/2,-w,l,0);g.quadraticCurveTo(l/2,w,0,0);g.fill();g.restore();};
  if(frond){g.fillStyle='#476b22';g.fillRect(62,8,4,120);
    for(let y=118;y>14;y-=10){const l=18+y*.36;leaf(64,y,l,9,-.55);leaf(64,y,l,9,Math.PI+.55);} leaf(64,20,20,7,-1.57);}
  else for(let i=0;i<9;i++) leaf(64,70,36+rnd()*24,14,i*.7);
});

function crag(sd,det){
  const g=new THREE.IcosahedronGeometry(1,det),p=g.attributes.position,col=[],v=V();
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i);
    const n=fbm(v.x*2+sd,v.y*3,v.z*2), r=1-Math.abs(noise(v.x*5+sd,v.y*9,v.z*5)*2-1), d=.7+n*.6+r**3*.14;
    v.multiplyScalar(d); p.setXYZ(i,v.x,v.y,v.z);
    const a=THREE.MathUtils.clamp((d-.7)*1.5+.25,.3,1); col.push(a,a,a);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g;
}

function addSky(){
  const data=new Uint8Array(64*64*4).map(()=>Math.random()*255), src=data.slice();
  for(let y=0;y<64;y++) for(let x=0;x<64;x++) data[(y*64+x)*4+1]=src[(((y-17)&63)*64+((x-37)&63))*4];
  const nt=new THREE.DataTexture(data,64,64);
  nt.wrapS=nt.wrapT=THREE.RepeatWrapping; nt.magFilter=nt.minFilter=THREE.LinearFilter; nt.needsUpdate=true;
  const cube=new THREE.WebGLCubeRenderTarget(768,{type:THREE.HalfFloatType}), bake=new THREE.Scene();
  bake.add(new THREE.Mesh(new THREE.SphereGeometry(100,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,
    uniforms:{a:{value:C(0x3f7fc4)},b:{value:C(0xd8e2d0)},n:{value:nt},s:{value:V(-22,28,14).normalize()}},
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform vec3 a,b,s;uniform sampler2D n;varying vec3 p;
    float N(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);vec2 q=i.xy+vec2(37.,17.)*i.z+f.xy;
      vec4 c=texture2D(n,(q+.5)/64.);return mix(c.g,c.r,f.z);}
    float D(vec3 q){float h=(q.y-1.)/1.1;if(h<0.||h>1.)return 0.;
      float v=N(q*1.3)*.5+N(q*2.9)*.25+N(q*6.1)*.15+N(q*13.)*.1;
      return clamp((v-.49-h*h*.16)*5.,0.,1.)*smoothstep(0.,.12,h);}
    void main(){vec3 v=normalize(p);vec3 c=mix(b,a,smoothstep(0.,.6,v.y));
      c+=vec3(1.,.8,.5)*pow(max(dot(v,s),0.),500.);
      if(v.y>0.){vec3 r=vec3(v.x,v.y+.12,v.z)/(v.y+.12);float al=0.,dt=1.1/48.;vec3 col=vec3(0.);
        for(int i=0;i<48;i++){vec3 q=r*(1.+dt*float(i));float m=D(q);
          if(m>0.){float sh=D(q+s*.12)+D(q+s*.3);float h=(q.y-1.)/1.1;
            vec3 k=mix(vec3(.36,.43,.56),vec3(1.25,1.12,.95),clamp(exp(-sh*1.6)*.8+h*.35,0.,1.));
            float w=m*.3*(1.-al);col+=k*w;al+=w;if(al>.97)break;}}
        c=mix(c,col/max(al,.001),al*smoothstep(0.,.16,v.y));}
      gl_FragColor=vec4(c,1.);}`})));
  new THREE.CubeCamera(1,500,cube).update(renderer,bake);
  const sky=new THREE.Mesh(new THREE.SphereGeometry(450,32,16),new THREE.ShaderMaterial({
    side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{m:{value:cube.texture},t:{value:0}},
    vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform samplerCube m;uniform float t;varying vec3 p;
    void main(){float c=cos(t*.004),s=sin(t*.004);
      gl_FragColor=textureCube(m,vec3(c*p.x-s*p.z,p.y,s*p.x+c*p.z));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
  sky.onBeforeRender=(r,s,cam)=>{sky.position.copy(cam.position);sky.updateMatrixWorld();sky.material.uniforms.t.value=performance.now()/1000;};
  sky.frustumCulled=false; sky.renderOrder=-1; scene.add(sky);
}
function addLake(){
  const h=(u,v)=>fbm(u*8,v*8);
  const nm=canvasTex(128,(u,v)=>[128+(h(u,v)-h(u+.02,v))*500,128+(h(u,v)-h(u,v+.02))*500,255,255],false);
  nm.repeat.set(5,5);
  const w=new THREE.Mesh(new THREE.CircleGeometry(LAKE.r*1.15,48).rotateX(-Math.PI/2),
    new THREE.MeshPhongMaterial({color:0x17564a,specular:0xbbddee,shininess:90,normalMap:nm,transparent:true,opacity:.85}));
  w.position.set(LAKE.x,-1.4,LAKE.z);
  w.onBeforeRender=()=>{const t=performance.now()/1000;nm.offset.set(t*.02,t*.013);};
  scene.add(w);
}

generateWorld=function(){
  scene.children.filter(o=>o.isLight).forEach(l=>scene.remove(l));
  scene.add(new THREE.HemisphereLight(0xcfe4ff,0x34401f,1.6));
  const sun=new THREE.DirectionalLight(0xffdfae,3); sun.position.set(-22,28,14); scene.add(sun);
  scene.fog=new THREE.FogExp2(0xa9bfae,.008);
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  addSky(); addLake();

  const wood=woodT(), std=o=>new THREE.MeshLambertMaterial(o);
  const woodM=std({map:wood}), barkM=std({map:wood,color:0x8a7560}), rockM=std({map:rockT(),vertexColors:true});
  const foliage=(f,o)=>std({map:leafTex(f),alphaTest:.45,side:THREE.DoubleSide,...o});
  const leafM=foliage(false), treeLeafM=foliage(false,{vertexColors:true}), fernM=foliage(true);
  const aoM=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:cv(64,g=>{
    const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(0,0,0,.6)');r.addColorStop(1,'rgba(0,0,0,0)');
    g.fillStyle=r;g.fillRect(0,0,64,64);})});
  const ao=[], card=new THREE.PlaneGeometry(1,1);
  const tint=()=>C(0xffffff).multiplyScalar(.75+rnd()*.35);

  buildMasks();
  /* ground */
  const geo=new THREE.PlaneGeometry(S,S,220,220).rotateX(-Math.PI/2), p=geo.attributes.position, col=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+S/2, z=p.getZ(i)+S/2; p.setY(i,getGroundHeight(x,z));
    const c=C(grassMask[cell(x,z)]?0x42561f:0x5b6b34).offsetHSL(0,0,(noise(x*.3,z*.3)-.5)*.05).lerp(C(0x7d5f3c),dirtMask[cell(x,z)]);
    col.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); geo.computeVertexNormals();
  const ground=new THREE.Mesh(geo,std({vertexColors:true}));
  ground.position.set(S/2,0,S/2); ground.name='ground'; scene.add(ground);

  const tones=[0xffffff,0xbfd68a,0x7fae66,0xe0c060,0xb08050,0x9ad0a0], litter=[], ferns=[];
  for(let n=0;n<4500;n++){const s=.65+rnd()*1.1;
    litter.push(I(range(0,70),.06,range(0,70),s,s,s,-1.57+rnd()*.3,rnd()*6,0,C(tones[n%6])));}
  for(let n=0;n<300;n++){const x=range(0,90),z=range(0,90),s=.7+rnd()*1.2;
    for(let i=0;i<6;i++){const a=i*1.05+rnd(); ferns.push(I(x+Math.sin(a)*s*.4,s*.3,z+Math.cos(a)*s*.4,s*.7,s*1.1,1,.95,a,0));}}
  carpet(card,leafM,70,litter);
  carpet(new THREE.PlaneGeometry(1,1,1,4),fernM,90,ferns);

  /* mountain walls and rocks */
  const ring=[];
  for(let t=-10;t<=S+10;t+=13)
    for(const [x,z] of [[t,-12],[t,S+12],[-12,t],[S+12,t]])
      ring.push(I(x,2,z,range(8,10),range(14,30),range(8,10),0,rnd()*6,0));
  chunked(crag(9,7),rockM,ring);
  solid(-3,S+3,-3,0,90); solid(-3,S+3,S,S+3,90); solid(-3,0,-3,S+3,90); solid(S,S+3,-3,S+3,90);

  const rocks=[];
  const rock=(x,z,s)=>{const y=getGroundHeight(x,z);
    rocks.push(I(x,y+s*.3,z,s,s*.7,s,0,rnd()*6,0)); ao.push(I(x,y+.04,z,s*3.4,1,s*3.4));
    if(s>.6) solid(x-s*.8,x+s*.8,z-s*.8,z+s*.8,y+s);};
  const nearHouse=(x,z,d)=>HOUSES.some(([hx,hz])=>Math.hypot(x-hx,z-hz)<d);
  const free=pad=>{let x,z;
    do{x=range(8,S-8);z=range(8,S-8);}
    while(Math.hypot(x-S/2,z-S/2)<pad||Math.hypot(x-LAKE.x,z-LAKE.z)<LAKE.r*1.35||nearHouse(x,z,14));
    return [x,z];};
  for(let i=0;i<90;i++){const a=i/90*6.283,d=LAKE.r*(1.02+rnd()*.1);
    rock(LAKE.x+Math.cos(a)*d,LAKE.z+Math.sin(a)*d,range(.8,2));}
  for(let i=0;i<160;i++){const [x,z]=free(24); rock(x,z,i<14?range(4,7):range(.5,2.5));}
  for(const [hx,hz] of HOUSES) for(let i=0;i<14;i++){const a=i/14*6.283+rnd()*.3;
    if(i%4) rock(hx+Math.cos(a)*11,hz+Math.sin(a)*11,range(.4,.9));}
  chunked(crag(4,4),rockM,rocks);

  /* the demo's fractal trees: 4 shapes, instanced */
  const limb=new THREE.CylinderGeometry(.65,1,1,7).translate(0,.5,0);
  function treeShape(k){
    const cs=1+.8*k;
    const br=[], lv=[];
    (function fork(pt,dir,len,r,d){
      br.push(limb.clone().applyMatrix4(M.compose(pt,new THREE.Quaternion().setFromUnitVectors(UP,dir),V(r,len,r))));
      const end=pt.clone().addScaledVector(dir,len);
      if(d===3){
        for(let i=0;i<14;i++){
          const s=(1+rnd())*cs*.75, o=I(end.x+(rnd()-.5)*1.4*cs,end.y+(rnd()-.3)*cs,end.z+(rnd()-.5)*1.4*cs,s,s,s,(rnd()-.5)*2.4,rnd()*6,rnd()*6);
          const g=card.clone().applyMatrix4(M.compose(o.p,o.q,o.s)), t=.75+rnd()*.35;
          g.setAttribute('color',new THREE.Float32BufferAttribute(new Array(12).fill(t),3)); lv.push(g);
        }
        return;
      }
      for(let i=0;i<3;i++){const a=i*2.1+rnd()*1.5;
        fork(end,dir.clone().add(V(Math.cos(a),rnd()*.5-.1,Math.sin(a)).multiplyScalar(.75)).normalize(),len*.72,r*.62,d+1);}
    })(V(0,-.2,0),V(rnd()*.2-.1,1,rnd()*.2-.1).normalize(),(3+rnd()*1.5)*(.75+.35*k),.8*k,0);
    return [ADDONS.mergeGeometries(br),ADDONS.mergeGeometries(lv)];
  }
  const sizes=[.4,.55,.75,1,1.25,1.5], shapes=sizes.map(treeShape), spots=sizes.map(()=>[]);
  for(let i=0;i<180;i++){const [x,z]=free(28), y=getGroundHeight(x,z);
    spots[i%6].push(I(x,y,z,1,1,1,0,rnd()*6,0)); const k=sizes[i%6], t=.8*k+.05; solid(x-t,x+t,z-t,z+t,y+5); ao.push(I(x,y+.05,z,2+4*k,1,2+4*k));}
  shapes.forEach(([b,l],k)=>{chunked(b,barkM,spots[k]); chunked(l,treeLeafM,spots[k]);});

  /* the demo's cabin, copied to every house site */
  const W=[],B=[],L=[],P=[],Q=[],G=[],Lp=[],Lf=[];
  for(const [hx,hz,turn] of HOUSES){
    const H=new THREE.Matrix4().makeRotationY(turn*Math.PI/2).setPosition(hx,0,hz)
      .multiply(new THREE.Matrix4().makeTranslation(0,0,7));
    const hq=new THREE.Quaternion().setFromRotationMatrix(H);
    const put=(list,o,up)=>{if(up)o.p.add(V(0,2,-5)); o.p.applyMatrix4(H); o.q.premultiply(hq); list.push(o);};
    const box=(x0,x1,z0,z1,top,walk)=>{const a=V(x0,0,z0).applyMatrix4(H), b=V(x1,0,z1).applyMatrix4(H);
      solid(Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z),top,walk);};

    for(const x of [-4.4,-1.5,1.5,4.4]) for(const z of [-8,-4.5,-.8]) put(W,I(x,1.5,z-5,.38,3,.38));
    for(let i=0;i<32;i++) put(W,I(-4.65+i*.3,1,-4.3,.28,.18,7.8,0,0,0,tint()),true);
    for(let r=0;r<10;r++){
      const y=1.25+r*.31, row=(x,z,l,ry=0)=>put(L,I(x,y,z,l,.33,.33,0,ry,0,tint()),true);
      row(0,-7.8,8.2); row(-4,-5.3,5,Math.PI/2); row(4,-5.3,5,Math.PI/2);
      if(r<2||r>6){row(-2.45,-2.8,3.3); row(2.45,-2.8,3.3);}
      else{row(-3.7,-2.8,.8); row(-1.15,-2.8,.7); row(3.7,-2.8,.8); row(1.15,-2.8,.7);}
      if(r>7) row(0,-2.8,1.6);
    }
    for(const x of [-4.4,-1.6,1.6,4.4]) put(B,I(x,2.4,-.7,.2,2.7,.2),true);
    for(const x of [-.8,.8]) put(B,I(x,2.35,-2.75,.16,2.5,.3),true);
    for(const x of [-2.45,2.45]) for(const [dy,w,h] of [[1.85,2,.1],[3.35,2,.1],[2.6,2,.07],[2.6,.07,1.5]])
      put(B,I(x,dy,-2.72,w,h,.12),true);
    for(const s of [-1,1]) for(let i=0;i<13;i++){const d=i*.38+.19;
      put(W,I(0,6.15-d*.48,-5.3+s*d*.9,10.2,.13,.47,s*.49,0,0,tint().multiply(C(0x9a8a70))),true);}
    for(const x of [-4,4]) for(let r=0;r<6;r++) put(L,I(x,4.4+r*.27,-5.3,4.8-r*.85,.3,.3,0,Math.PI/2),true);
    for(let x=-4.4;x<=4.5;x+=.4) if(Math.abs(x)>1.1) put(B,I(x,1.5,-.65,.09,.9,.09),true);
    for(const x of [-2.8,2.8]) put(B,I(x,1.98,-.65,3.3,.12,.16),true);
    for(const x of [-2.45,2.45]) put(G,I(x,4.6,-7.9,1.9,1.5,.05));
    for(const x of [-4.4,-1.6,1.6,4.4]) put(Lp,I(x,5.2,-5.45,1,1.35,1));
    for(let i=0;i<10;i++){
      const y=2.95-i*.29, z=-5.15+i*.47;
      put(W,I(0,y,z,2.5,.11,.47)); box(-1.25,1.25,z-.235,z+.235,y+.055,true);
      for(const x of [-1.12,1.12]) put(B,I(x,y+.5,z,.07,.95,.07));
      if(i%3===0) for(const x of [-1.45,1.45]){const h=y+.15;
        put(P,I(x,h/2,z,.24,h,.24)); put(Q,I(x,.1,z,.5,.22,.5)); put(Q,I(x,h,z,.42,.14,.42));}
    }
    for(const x of [-1.12,1.12]) put(B,I(x,2.6,-3.03,.09,.1,5,Math.atan(.29/.47)));
    for(let i=0;i<24;i++) put(Lf,I(-5+(i%12)*.9,6.1-(i>11?.3:0),-6.4,.45,.45,.45,0,rnd()*6,rnd()*6),false);

    box(-4.65,4.65,-13.2,-5.4,3.09,true);                 // deck
    box(-4.2,4.2,-12.97,-12.63,6.3);                      // back wall
    box(-4.17,-3.83,-12.8,-7.8,6.3); box(3.83,4.17,-12.8,-7.8,6.3);
    box(-4.1,-.8,-7.97,-7.63,6.3); box(.8,4.1,-7.97,-7.63,6.3); // doorway
    box(-4.45,-1.25,-5.75,-5.55,4.1); box(1.25,4.45,-5.75,-5.55,4.1); // rails
    const mid=V(0,.06,-9).applyMatrix4(H); ao.push(I(mid.x,mid.y,mid.z,14,1,14));
  }
  const cube=new THREE.BoxGeometry(1,1,1), log=new THREE.CylinderGeometry(.5,.5,1,10).rotateZ(Math.PI/2);
  const round=new THREE.CylinderGeometry(.5,.5,1,12), pale=std({color:0xb9b09a,map:rockT()});
  chunked(cube,woodM,W); chunked(cube,barkM,B); chunked(log,woodM,L); chunked(round,pale,P); chunked(cube,pale,Q);
  chunked(cube,std({color:0x302010,emissive:0xffa43c,emissiveIntensity:.7}),G);
  chunked(new THREE.SphereGeometry(.15,12,8),std({color:0x221100,emissive:0xffa030,emissiveIntensity:4}),Lp);
  chunked(card,leafM,Lf);
  chunked(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),aoM,ao);
};
})();
