'use strict';
/* ============================================================
   TERRAIN
============================================================ */
function getGroundHeight(wx,wz){
  const lx=wx-WORLD_SIZE/2, lz=wz-WORLD_SIZE/2, d=Math.sqrt(lx*lx+lz*lz);
  if(d<=22) return 0;
  return Math.max(-3, Math.min(5, Math.sin(lx*0.1)*Math.cos(lz*0.1)*1.5 + Math.sin(lx*0.05)*2));
}
function clampToWorld(v){ return Math.max(1, Math.min(WORLD_SIZE-1, v)); }

function initThree(){
  scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0a0a); scene.fog = new THREE.FogExp2(0x0a0a0a, 0.0035);
  camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, 0.1, 700); camera.rotation.order='YXZ';
  renderer = new THREE.WebGLRenderer({ antialias:false, powerPreference:'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(innerWidth,innerHeight);
  document.body.prepend(renderer.domElement);
  scene.add(new THREE.AmbientLight(0xffffff,0.6));
  const dir = new THREE.DirectionalLight(0xffffff,1.1); dir.position.set(100,220,60); scene.add(dir);
  scene.add(new THREE.HemisphereLight(0x333333,0x111111,0.4));
  window.addEventListener('resize', ()=>{ camera.aspect=innerWidth/innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth,innerHeight); });
}

/* ============================================================
   VEGETATION & MATERIALS
============================================================ */
const sharedMats = {
  rockA: new THREE.MeshStandardMaterial({ color:0x808890, flatShading:true, roughness:0.9 }),
  rockB: new THREE.MeshStandardMaterial({ color:0x6a7882, flatShading:true, roughness:0.9 }),
  rockC: new THREE.MeshStandardMaterial({ color:0x9a8a7a, flatShading:true, roughness:0.9 }),
  rockD: new THREE.MeshStandardMaterial({ color:0x5a5a5a, flatShading:true, roughness:0.9 }),
  trunk: new THREE.MeshStandardMaterial({ color:0x5d4037, flatShading:true }),
  leaf:  new THREE.MeshStandardMaterial({ color:0x4B7333, flatShading:true }),
  leaf2: new THREE.MeshStandardMaterial({ color:0x2e5e22, flatShading:true }),
  bush:  new THREE.MeshStandardMaterial({ color:0x3a6b2a, flatShading:true }),
  grass: new THREE.MeshStandardMaterial({ color:0x5a8a3c, flatShading:true })
};

function addVegetation(cx, cz, gh, radius){
  const vegCount = 2 + Math.floor(Math.random()*4);
  for(let v=0; v<vegCount; v++){
    const angle = Math.random()*Math.PI*2;
    const dist = radius + 0.5 + Math.random()*3;
    const vx = cx + Math.cos(angle)*dist;
    const vz = cz + Math.sin(angle)*dist;
    const vgh = getGroundHeight(vx, vz);
    const vegType = Math.random();
    if(vegType < 0.4){
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4+Math.random()*0.4,0), sharedMats.bush);
      bush.position.set(vx, vgh+0.3, vz); bush.scale.y = 0.7;
      bush.rotation.y = Math.random()*Math.PI;
      scene.add(bush);
    } else if(vegType < 0.7){
      const trunkH = 1.5+Math.random()*1.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.15,trunkH,5), sharedMats.trunk);
      trunk.position.set(vx, vgh+trunkH/2, vz); scene.add(trunk);
      const leaves = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8+Math.random()*0.5,0), Math.random()>0.5?sharedMats.leaf:sharedMats.leaf2);
      leaves.position.set(vx, vgh+trunkH+0.3, vz); scene.add(leaves);
      colliders.push({ minX:vx-0.3, maxX:vx+0.3, minZ:vz-0.3, maxZ:vz+0.3, maxY:vgh+trunkH+1 });
    } else {
      const grass = new THREE.Mesh(new THREE.ConeGeometry(0.3,0.5,4), sharedMats.grass);
      grass.position.set(vx, vgh+0.25, vz); grass.rotation.y = Math.random()*Math.PI;
      scene.add(grass);
    }
  }
}

/* ============================================================
   WORLD GENERATION (Overhauled)
============================================================ */
function generateWorld(){
  const planeGeo = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, 100, 100); planeGeo.rotateX(-Math.PI/2);
  const posAttr = planeGeo.attributes.position;
  for(let i=0;i<posAttr.count;i++) posAttr.setY(i, getGroundHeight(posAttr.getX(i)+WORLD_SIZE/2, posAttr.getZ(i)+WORLD_SIZE/2));
  planeGeo.computeVertexNormals();
  const ground = new THREE.Mesh(planeGeo, new THREE.MeshStandardMaterial({ color:0x5a8a3c, flatShading:true, roughness:0.85 }));
  ground.position.set(WORLD_SIZE/2, 0, WORLD_SIZE/2); ground.name='ground'; scene.add(ground);

  // Mountain Ranges
  for(let i=0; i<3; i++) {
    const cx = 50 + Math.random() * (WORLD_SIZE - 100);
    const cz = 50 + Math.random() * (WORLD_SIZE - 100);
    if (Math.abs(cx - WORLD_SIZE/2) < 60 && Math.abs(cz - WORLD_SIZE/2) < 60) continue;
    
    const peaks = 4 + Math.floor(Math.random() * 4);
    for(let p=0; p<peaks; p++) {
      const px = cx + (Math.random() - 0.5) * 40;
      const pz = cz + (Math.random() - 0.5) * 40;
      const pSize = 10 + Math.random() * 15;
      const rockMat = [sharedMats.rockA, sharedMats.rockB, sharedMats.rockD][Math.floor(Math.random()*3)];
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(pSize, 1), rockMat);
      rock.position.set(px, getGroundHeight(px, pz) + pSize * 0.4, pz);
      rock.rotation.set(Math.random(), Math.random(), Math.random());
      rock.scale.y = 0.8 + Math.random() * 0.3;
      scene.add(rock);
      colliders.push({ minX: px - pSize*0.8, maxX: px + pSize*0.8, minZ: pz - pSize*0.8, maxZ: pz + pSize*0.8, maxY: getGroundHeight(px, pz) + pSize });
      addVegetation(px, pz, getGroundHeight(px, pz), pSize * 0.8);
    }
  }

  // Boulders, Rock Formations & Forests
  for(let i=0;i<120;i++){
    const cx=15+Math.random()*(WORLD_SIZE-30), cz=15+Math.random()*(WORLD_SIZE-30);
    if(Math.abs(cx-WORLD_SIZE/2)<20 && Math.abs(cz-WORLD_SIZE/2)<20) continue;
    const gh = getGroundHeight(cx,cz);
    const roll = Math.random();

    if(roll < 0.25){
      const size = 2+Math.random()*4;
      const rockMat = [sharedMats.rockA, sharedMats.rockB, sharedMats.rockC, sharedMats.rockD][Math.floor(Math.random()*4)];
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(size,0), rockMat);
      rock.position.set(cx, gh+size*0.35, cz);
      rock.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
      rock.scale.y = 0.7+Math.random()*0.4;
      scene.add(rock);
      colliders.push({ minX:cx-size*0.8, maxX:cx+size*0.8, minZ:cz-size*0.8, maxZ:cz+size*0.8, maxY:gh+size });
      addVegetation(cx, cz, gh, size);
    } else if(roll < 0.5){
      const clusterSize = 2+Math.floor(Math.random()*3);
      for(let r=0;r<clusterSize;r++){
        const rx=cx+(Math.random()-0.5)*6, rz=cz+(Math.random()-0.5)*6, rSize=1+Math.random()*2.5;
        const rgh=getGroundHeight(rx,rz);
        const rockMat = [sharedMats.rockA, sharedMats.rockB, sharedMats.rockC, sharedMats.rockD][Math.floor(Math.random()*4)];
        const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rSize,0), rockMat);
        rock.position.set(rx, rgh+rSize*0.3, rz);
        rock.rotation.set(Math.random()*Math.PI, Math.random()*Math.PI, Math.random()*Math.PI);
        rock.scale.y = 0.6+Math.random()*0.5;
        scene.add(rock);
        colliders.push({ minX:rx-rSize*0.8, maxX:rx+rSize*0.8, minZ:rz-rSize*0.8, maxZ:rz+rSize*0.8, maxY:rgh+rSize });
      }
      addVegetation(cx, cz, gh, 4);
    } else if(roll < 0.7) {
      // Rock Arch
      const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3,0), sharedMats.rockA);
      r1.position.set(cx-2.5, gh+3, cz); r1.rotation.z = 0.2; scene.add(r1);
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(3,0), sharedMats.rockB);
      r2.position.set(cx+2.5, gh+3, cz); r2.rotation.z = -0.2; scene.add(r2);
      const r3 = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 3), sharedMats.rockC);
      r3.position.set(cx, gh+7, cz); r3.rotation.z = 0.1; scene.add(r3);
      colliders.push({ minX:cx-4, maxX:cx+4, minZ:cz-1.5, maxZ:cz+1.5, maxY:gh+8 });
      addVegetation(cx, cz, gh, 5);
    } else if(roll < 0.85) {
      // Pine Tree
      const trunkH = 2 + Math.random()*3;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, trunkH, 6), sharedMats.trunk);
      trunk.position.set(cx, gh+trunkH/2, cz); scene.add(trunk);
      const leafH = 4 + Math.random()*3;
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(1.5, leafH, 6), sharedMats.leaf2);
      leaves.position.set(cx, gh+trunkH+leafH/2, cz); scene.add(leaves);
      colliders.push({ minX:cx-0.4, maxX:cx+0.4, minZ:cz-0.4, maxZ:cz+0.4, maxY:gh+trunkH });
    } else {
      // Fallen Log
      const logLen = 2 + Math.random()*3;
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, logLen, 6), sharedMats.trunk);
      log.position.set(cx, gh+0.4, cz);
      log.rotation.z = Math.PI/2;
      log.rotation.y = Math.random()*Math.PI*2;
      scene.add(log);
      colliders.push({ minX:cx-logLen/2, maxX:cx+logLen/2, minZ:cz-0.4, maxZ:cz+0.4, maxY:gh+1 });
    }
  }

  // Scattered small rocks and crates
  for(let i=0;i<160;i++){
    const cx=5+Math.random()*(WORLD_SIZE-10), cz=5+Math.random()*(WORLD_SIZE-10), gh=getGroundHeight(cx,cz);
    if(Math.random()<0.5){
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.6,0.6), new THREE.MeshStandardMaterial({color:0x8b5a2b,flatShading:true}));
      crate.position.set(cx, gh+0.3, cz); scene.add(crate);
      colliders.push({ minX:cx-0.4, maxX:cx+0.4, minZ:cz-0.4, maxZ:cz+0.4, maxY:gh+0.6 });
    } else {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5,0), sharedMats.rockA);
      rock.position.set(cx, gh+0.2, cz); rock.rotation.set(Math.random()*3,Math.random()*3,Math.random()*3);
      scene.add(rock);
      colliders.push({ minX:cx-0.6, maxX:cx+0.6, minZ:cz-0.6, maxZ:cz+0.6, maxY:gh+0.7 });
    }
  }

  // Walls
  const wallH = 120, wallY = 30;
  const bw = 3;
  const wallMat = new THREE.MeshStandardMaterial({color:0x4a5560, flatShading:true, roughness:0.9});
  [[WORLD_SIZE/2,-bw/2,WORLD_SIZE+bw*2,bw],[WORLD_SIZE/2,WORLD_SIZE+bw/2,WORLD_SIZE+bw*2,bw],[-bw/2,WORLD_SIZE/2,bw,WORLD_SIZE+bw*2],[WORLD_SIZE+bw/2,WORLD_SIZE/2,bw,WORLD_SIZE+bw*2]].forEach(w=>{
    const wall = new THREE.Mesh(new THREE.BoxGeometry(w[2],wallH,w[3]), wallMat);
    wall.position.set(w[0], wallY, w[1]); scene.add(wall);
    colliders.push({ minX:w[0]-w[2]/2, maxX:w[0]+w[2]/2, minZ:w[1]-w[3]/2, maxZ:w[1]+w[3]/2, maxY:wallY+wallH/2 });
  });
}

