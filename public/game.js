import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const socket=io(),$=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
window.addEventListener("error",e=>{console.error("ARENA runtime error:",e.error||e.message);const box=$("lobbyStatus")||$("status");if(box)box.textContent="Game error: "+(e.message||"unknown error")+". Please reload and check the browser console.";});
window.addEventListener("unhandledrejection",e=>{console.error("ARENA async error:",e.reason);const box=$("lobbyStatus")||$("status");if(box)box.textContent="Game loading error. Check your internet connection and reload.";});
window.addEventListener("resize",()=>{if(renderer&&camera){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia("(pointer:coarse)").matches?1.0:1.6));}});


let bloodParticles=[],solidBoxes=[],shootableMeshes=[];let activeWeapon='rifle',knife,knifeSwing=0,lastKnife=0,fireHoldTimer=null,fireRateBonus=0;let scene,camera,renderer,clock,enemy,gun,muzzle,room="",me="",foe="",playing=false,over=false,yaw=0,pitch=0,pos=new THREE.Vector3(-24,0,0),velocity=new THREE.Vector2(),remote={x:24,z:0,yaw:Math.PI/2,hp:200},remoteTarget={x:24,z:0,yaw:Math.PI/2},keys={},stick=new THREE.Vector2(),lastMove=0,eyeHeight=1.62,ammo=30,reserve=120,reloading=false,vy=0,grounded=true,touchLook=null,recoil=0,recoilPitch=0,recoilYaw=0,recoilShot=0,lastRifleShot=0,crouched=false,walkTime=0,gunBaseY=-.32,gunBaseZ=-.62,groundY=0,maxHp=200,damageBonus=0,speedBonus=0,selectedAbility=null,forcedKnife=false,chestMeshes=[],nearChest=null,roundTimer=180,roundTimerInterval=null;
function material(c,r=.8,m=0){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
function addBox(x,y,z,sx,sy,sz,mat){let o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);shootableMeshes.push(o);if(y-sy/2<2.2&&y+sy/2>.05)solidBoxes.push({minX:x-sx/2,maxX:x+sx/2,minZ:z-sz/2,maxZ:z+sz/2,bottom:y-sy/2,top:y+sy/2});}
function canvasTexture(base,accent,rx=1,ry=1){
 // Procedural dusty ground: irregular mineral grain and soft wind-swept variation,
 // deliberately avoiding the obvious tiled grid pattern of the earlier version.
 const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
 x.fillStyle=base;x.fillRect(0,0,512,512);
 for(let i=0;i<17000;i++){
  const px=Math.random()*512,py=Math.random()*512,a=.018+Math.random()*.075;
  x.fillStyle=Math.random()>.5?`rgba(255,245,220,${a})`:`rgba(65,48,29,${a*.9})`;
  const s=.4+Math.random()*2.8;x.beginPath();x.ellipse(px,py,s,s*(.45+Math.random()),Math.random()*Math.PI,0,Math.PI*2);x.fill();
 }
 // Subtle wind-shaped sediment streaks.
 for(let i=0;i<95;i++){
  const px=Math.random()*512,py=Math.random()*512;
  x.strokeStyle=`rgba(91,68,43,${.025+Math.random()*.045})`;x.lineWidth=.5+Math.random()*1.4;
  x.beginPath();x.moveTo(px,py);x.bezierCurveTo(px+20,py-5,px+35,py+5,px+65+Math.random()*45,py-2+Math.random()*8);x.stroke();
 }
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function detailedSurfaceTexture(base, grout, rx=1, ry=1, kind="stone"){
 const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
 x.fillStyle=base;x.fillRect(0,0,512,512);
 // Layered mottling gives plaster/stone a weathered, non-plastic surface.
 for(let i=0;i<26000;i++){
  const px=Math.random()*512,py=Math.random()*512,r=.5+Math.random()*5;
  const dark=Math.random()>.48;
  x.fillStyle=dark?`rgba(55,42,29,${.025+Math.random()*.10})`:`rgba(255,239,204,${.025+Math.random()*.12})`;
  x.beginPath();x.ellipse(px,py,r,r*(.45+Math.random()),Math.random()*Math.PI,0,Math.PI*2);x.fill();
 }
 if(kind==="stone"){
  // Uneven block joints with chipped edges and occasional hairline cracks.
  x.strokeStyle=grout;x.lineWidth=2;
  for(let row=0;row<8;row++){
   const yy=row*68+Math.random()*8;x.beginPath();x.moveTo(0,yy);x.lineTo(512,yy+Math.random()*5-2);x.stroke();
   for(let col=0;col<5;col++){
    const xx=col*112+(row%2)*54+Math.random()*18;
    x.beginPath();x.moveTo(xx,yy-2);x.lineTo(xx+Math.random()*3-1,yy+65);x.stroke();
   }
  }
  for(let i=0;i<75;i++){
   const px=Math.random()*512,py=Math.random()*512;
   x.strokeStyle=`rgba(65,47,31,${.12+Math.random()*.16})`;x.lineWidth=.6+Math.random();
   x.beginPath();x.moveTo(px,py);x.lineTo(px+3+Math.random()*13,py+4+Math.random()*14);x.lineTo(px+Math.random()*20,py+18+Math.random()*18);x.stroke();
  }
 }else if(kind==="wood"){
  for(let i=0;i<42;i++){
   const yy=Math.random()*512;x.strokeStyle=`rgba(36,22,12,${.08+Math.random()*.15})`;x.lineWidth=.5+Math.random()*2;
   x.beginPath();x.moveTo(0,yy);x.bezierCurveTo(160,yy-5,330,yy+6,512,yy+Math.random()*5);x.stroke();
  }
  for(let i=0;i<90;i++){const px=Math.random()*512,py=Math.random()*512;x.strokeStyle="rgba(25,16,9,.18)";x.beginPath();x.ellipse(px,py,2+Math.random()*7,1+Math.random()*2,0,0,Math.PI*2);x.stroke();}
 }
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function tileFloorTexture(){
 const c=document.createElement("canvas");c.width=c.height=512;const x=c.getContext("2d");
 x.fillStyle="#77736a";x.fillRect(0,0,512,512);
 const size=64;
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const ox=col*size+(row%2)*0;
  const shade=105+Math.floor(Math.random()*28);
  x.fillStyle=`rgb(${shade},${shade-2},${shade-7})`;
  x.fillRect(ox+2,row*size+2,size-4,size-4);
  for(let i=0;i<95;i++){const px=ox+Math.random()*size,py=row*size+Math.random()*size;x.fillStyle=Math.random()>.5?"rgba(235,228,211,.07)":"rgba(25,24,22,.08)";x.fillRect(px,py,1+Math.random()*3,1+Math.random()*2);}
  x.strokeStyle="rgba(30,28,25,.45)";x.lineWidth=3;x.strokeRect(ox+1,row*size+1,size-2,size-2);
 }
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(5,4);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function addCylinder(x,y,z,rt,rb,h,mat,seg=12){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);shootableMeshes.push(o);const r=Math.max(rt,rb);solidBoxes.push({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,bottom:y-h/2,top:y+h/2});return o;}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xc9b99b);scene.fog=new THREE.Fog(0xc9b99b,78,175);
 camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.05,260);
 const mobileDevice=matchMedia("(pointer:coarse)").matches;
 renderer=new THREE.WebGLRenderer({antialias:!mobileDevice,powerPreference:"high-performance",stencil:false,depth:true});
 renderer.setSize(innerWidth,innerHeight);
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobileDevice?1.0:1.6));document.body.appendChild(renderer.domElement);renderer.domElement.style.position="fixed";renderer.domElement.style.inset="0";renderer.domElement.style.zIndex="0";renderer.shadowMap.enabled=!mobileDevice;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new THREE.HemisphereLight(0xffe8cf,0x55505a,1.25));
 const sun=new THREE.DirectionalLight(0xffdfb5,3.0);sun.position.set(-13,24,11);sun.castShadow=!mobileDevice;if(!mobileDevice)sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-36;sun.shadow.camera.right=36;sun.shadow.camera.top=30;sun.shadow.camera.bottom=-30;scene.add(sun);
 const fill=new THREE.DirectionalLight(0xd4dded,.8);fill.position.set(12,8,-10);scene.add(fill);
 const sandstone=material(0xc6b18c,.98),sandLight=material(0xd8c7a5,.96),sandDark=material(0x927c5e,.98),wood=material(0x755638,.92),woodEdge=material(0x4b3826,.9),metal=material(0x454b49,.72,.35),paint=material(0xa95d45,.9),cloth=material(0x8c8065,.98);
 const stoneTex=detailedSurfaceTexture("#c6b18c","rgba(91,70,47,.20)",1.4,1.2,"stone");
 const lightStoneTex=detailedSurfaceTexture("#d8c7a5","rgba(112,88,59,.18)",1.4,1.2,"stone");
 const darkStoneTex=detailedSurfaceTexture("#927c5e","rgba(48,36,25,.24)",1.2,1,"stone");
 const woodTex=detailedSurfaceTexture("#755638","rgba(38,25,14,.15)",1.1,1.1,"wood");
 sandstone.map=stoneTex;sandstone.bumpMap=stoneTex;sandstone.bumpScale=.075;sandstone.roughness=.96;
 sandLight.map=lightStoneTex;sandLight.bumpMap=lightStoneTex;sandLight.bumpScale=.06;sandLight.roughness=.96;
 sandDark.map=darkStoneTex;sandDark.bumpMap=darkStoneTex;sandDark.bumpScale=.08;sandDark.roughness=.98;
 wood.map=woodTex;wood.bumpMap=woodTex;wood.bumpScale=.055;wood.roughness=.9;
 const sandTex=canvasTexture("#b6a17e","#c5b28e",7,5);
 const tileTex=tileFloorTexture();
 const floorMat=new THREE.MeshStandardMaterial({color:0xb5a995,map:tileTex,roughness:.94,bumpMap:sandTex,bumpScale:.035});

 const floor=new THREE.Mesh(new THREE.PlaneGeometry(56,42),floorMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 // NEW ARENA LAYOUT: a clear, symmetrical three-lane desert battleground.
 // Players enter from opposite ends; all three routes lead into the central fight zone.
 const wall=(x,z,w,h,d=0.65,y=h/2,mat=sandstone)=>addBox(x,y,z,w,h,d,mat);
 // Outer perimeter, with the two long sides kept open enough for readable flank routes.
 wall(-27.6,0,.8,5,41);wall(27.6,0,.8,5,41);
 wall(0,-20.6,55.2,5,.8);wall(0,20.6,55.2,5,.8);

 // Spawn-end markers and low protective side cover. The center approach stays open.
 for(const side of [-1,1]){
   const sx=side*22.3;
   addBox(sx,1.45,-7.6,3.2,2.9,1.0,sandLight);
   addBox(sx,1.45,7.6,3.2,2.9,1.0,sandLight);
   addBox(side*18.1,1.05,-13.0,2.5,2.1,2.0,wood);
   addBox(side*18.1,1.05,13.0,2.5,2.1,2.0,wood);
   wall(side*15.0,-9.8,5.2,1.5,.72,.75,sandDark);
   wall(side*15.0,9.8,5.2,1.5,.72,.75,sandDark);
 }

 // Matching sandstone gatehouse silhouettes frame both ends without blocking the spawn-to-mid route.
 for(const side of [-1,1]){
   wall(side*19.1,-17.1,7.0,4.6,1.0,2.3,sandstone);
   wall(side*19.1,17.1,7.0,4.6,1.0,2.3,sandstone);
   addBox(side*19.1,4.68,-17.1,7.2,.25,1.18,sandDark);
   addBox(side*19.1,4.68,17.1,7.2,.25,1.18,sandDark);
   for(const z of [-17.1,17.1]){
     addBox(side*19.1,5.05,z,1.05,.5,1.25,sandLight);
   }
 }

 // Central landmark: raised square platform, low surrounding walls and a stone obelisk.
 addBox(0,.28,0,7.2,.56,7.2,sandDark);
 addBox(0,.62,0,6.6,.18,6.6,sandLight);
 addBox(0,1.45,0,1.25,1.65,1.25,sandstone);
 addBox(0,2.35,0,1.55,.22,1.55,sandDark);
 const centerCap=new THREE.Mesh(new THREE.ConeGeometry(.78,1.05,4),sandLight);
 centerCap.position.set(0,2.95,0);centerCap.rotation.y=Math.PI/4;centerCap.castShadow=true;scene.add(centerCap);

 // Mid-lane cover: low staggered barricades leave clear firing gaps and routes around them.
 for(const [x,z,rot,len] of [
   [-6.8,0,0,3.6],[6.8,0,0,3.6],
   [-10.2,-4.8,Math.PI/2,3.0],[10.2,4.8,Math.PI/2,3.0],
   [-10.2,4.8,Math.PI/2,3.0],[10.2,-4.8,Math.PI/2,3.0]
 ]){
   const sx=rot===0?len:.72,sz=rot===0?.72:len;
   addBox(x,.7,z,sx,1.4,sz,sandstone);
   addBox(x,1.43,z,sx+.12,.12,sz+.12,sandLight);
 }

 // Upper and lower flank lanes: mirrored crates, barrels and broken low walls.
 for(const side of [-1,1]){
   for(const z of [-13.8,13.8]){
     addBox(side*8.4,.62,z,3.0,1.24,1.0,sandDark);
     addBox(side*8.4,1.28,z,3.15,.12,1.12,sandLight);
     addBox(side*13.2,1.0,z,1.55,2.0,1.45,wood);
     addCylinder(side*5.0,.62,z,.43,.43,1.24,metal,16);
   }
 }

 // Matching side buildings add height and a strong desert-fortress identity.
 for(const side of [-1,1]){
   wall(side*12.8,-7.6,4.6,4.8,4.8,2.4,side<0?sandstone:sandLight);
   wall(side*12.8,7.6,4.6,4.8,4.8,2.4,side<0?sandLight:sandstone);
   addBox(side*12.8,4.86,-7.6,5.0,.22,5.0,sandDark);
   addBox(side*12.8,4.86,7.6,5.0,.22,5.0,sandDark);
   // Recessed dark window panels and pale trim.
   for(const z of [-7.6,7.6]){
     addBox(side*12.8,2.7,z-2.46,.8,1.1,.12,sandDark);
     addBox(side*12.8,2.7,z-2.54,.48,.82,.05,wood);
     addBox(side*12.8,3.3,z-2.58,.92,.1,.08,sandLight);
   }
 }

 // Short timber awnings and lamps around the mid approaches.
 for(const side of [-1,1]){
   for(const z of [-10.2,10.2]){
     addBox(side*5.0,3.0,z,3.8,.16,.2,woodEdge);
     for(let k=-1;k<=1;k++)addBox(side*(5.0+k*1.55),2.8,z,.14,.55,.16,wood);
     const lamp=new THREE.Group();
     const mount=new THREE.Mesh(new THREE.BoxGeometry(.16,.42,.12),woodEdge);mount.position.set(0,-.05,0);lamp.add(mount);
     const glow=new THREE.Mesh(new THREE.BoxGeometry(.22,.28,.2),new THREE.MeshStandardMaterial({color:0xffd27a,emissive:0xffa52f,emissiveIntensity:1.6,roughness:.35}));
     glow.position.set(0,-.32,-.03);lamp.add(glow);lamp.position.set(side*5.0,3.15,z);scene.add(lamp);
     const light=new THREE.PointLight(0xffc66e,1.0,6,2);light.position.set(side*5.0,2.95,z-.25);scene.add(light);
   }
 }

 // Visible ground markings identify the three routes and the central combat area.
 const markMat=new THREE.MeshBasicMaterial({color:0x9c6545,transparent:true,opacity:.48,side:THREE.DoubleSide});
 for(const z of [-13.8,0,13.8]){
   const stripe=new THREE.Mesh(new THREE.PlaneGeometry(1.1,26),markMat);
   stripe.rotation.x=-Math.PI/2;stripe.position.set(0,.018,z);scene.add(stripe);
 }
 const centerRing=new THREE.Mesh(new THREE.RingGeometry(4.9,5.12,64),new THREE.MeshBasicMaterial({color:0xd0a56d,transparent:true,opacity:.8,side:THREE.DoubleSide}));
 centerRing.rotation.x=-Math.PI/2;centerRing.position.y=.025;scene.add(centerRing);
 // Warm desert lighting is configured above.
 // Painted site markings.
 const siteMark=new THREE.Mesh(new THREE.PlaneGeometry(1.3,1.3),new THREE.MeshBasicMaterial({color:0xb95f43,side:THREE.DoubleSide}));siteMark.rotation.x=-Math.PI/2;siteMark.position.set(-9,.025,-6);scene.add(siteMark);
 makeEnemy();makeGun();makeKnife();clock=new THREE.Clock();
 addEventListener("resize",resize);addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="KeyR")reload();if(e.code==="Space")jump();if(e.code==="KeyC")toggleCrouch();if(e.code==="KeyE")tryOpenChest();if(e.code==="KeyQ"||e.code==="Digit2")toggleWeapon();if(e.code==="Digit1")setWeapon("rifle")});addEventListener("keyup",e=>keys[e.code]=false);
 renderer.domElement.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches)renderer.domElement.requestPointerLock?.()});renderer.domElement.addEventListener("mousedown",e=>{if(e.button===0){e.preventDefault();startFiring()}});
 addEventListener("mouseup",e=>{if(e.button===0)stopFiring()});
 addEventListener("blur",stopFiring);
 document.addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.3,1.3)}});
 // Dedicated right-side touch-look zone. Keeping this separate from the buttons
 // allows a second finger to move the joystick while the first aims the camera.
 const lookArea=$("lookArea");
 if(lookArea){
  lookArea.addEventListener("pointerdown",e=>{
   if(e.pointerType!=="touch")return;
   e.preventDefault();touchLook={id:e.pointerId,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,startTime:performance.now()};
   lookArea.setPointerCapture?.(e.pointerId);
  });
  lookArea.addEventListener("pointermove",e=>{
   if(!touchLook||e.pointerId!==touchLook.id)return;
   e.preventDefault();const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;
   yaw-=dx*.0065;pitch=clamp(pitch-dy*.0065,-1.2,1.2);
   touchLook.x=e.clientX;touchLook.y=e.clientY;
  });
  const endLook=e=>{if(touchLook&&(!e||e.pointerId===touchLook.id)){const t=touchLook;if(e&&nearChest&&performance.now()-t.startTime<230&&Math.hypot(e.clientX-t.startX,e.clientY-t.startY)<14)tryOpenChest();touchLook=null;}};
  lookArea.addEventListener("pointerup",endLook);lookArea.addEventListener("pointercancel",endLook);lookArea.addEventListener("lostpointercapture",endLook);
 }
 animate();
}
function makeCapsule(radius,length,mat){
 const group=new THREE.Group();
 const body=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,12),mat);
 body.castShadow=true;body.receiveShadow=true;group.add(body);
 for(const y of [-length/2,length/2]){
  const cap=new THREE.Mesh(new THREE.SphereGeometry(radius,12,10),mat);
  cap.position.y=y;cap.castShadow=true;cap.receiveShadow=true;group.add(cap);
 }
 return group;
}
function makeEnemy(){
 // Tung Tung Tung Sahur-inspired wooden log mascot, based on the user's reference image.
 enemy=new THREE.Group();
 const wood=material(0xb96b27,.72),woodLight=material(0xd18a3d,.68),woodDark=material(0x75401f,.82),white=material(0xfff5e8,.28),iris=material(0x8b3e18,.3),pupil=material(0x160d09,.18),mustache=material(0x4a2415,.9);
 const torso=new THREE.Mesh(new THREE.CylinderGeometry(.34,.39,1.08,18),wood);torso.position.y=1.05;torso.castShadow=true;torso.receiveShadow=true;enemy.add(torso);
 const head=new THREE.Mesh(new THREE.CylinderGeometry(.31,.34,.68,20),woodLight);head.position.set(0,1.88,0);head.castShadow=true;enemy.add(head);
 const crown=new THREE.Mesh(new THREE.SphereGeometry(.31,20,12,0,Math.PI*2,0,Math.PI/2),woodLight);crown.position.y=2.22;enemy.add(crown);
 for(let x of [-.19,.19]){const grain=new THREE.Mesh(new THREE.BoxGeometry(.025,.72,.012),woodDark);grain.position.set(x,1.12,-.365);grain.rotation.z=x*.35;enemy.add(grain);}
 for(const x of [-.125,.125]){
  const eye=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),white);eye.scale.set(1,.98,.55);eye.position.set(x,1.98,-.292);enemy.add(eye);
  const irisMesh=new THREE.Mesh(new THREE.SphereGeometry(.061,14,10),iris);irisMesh.scale.z=.55;irisMesh.position.set(x,1.975,-.35);enemy.add(irisMesh);
  const pupilMesh=new THREE.Mesh(new THREE.SphereGeometry(.032,12,10),pupil);pupilMesh.scale.z=.5;pupilMesh.position.set(x,1.975,-.378);enemy.add(pupilMesh);
  const glint=new THREE.Mesh(new THREE.SphereGeometry(.014,8,6),white);glint.position.set(x-.018,2.005,-.388);enemy.add(glint);
  const brow=new THREE.Mesh(new THREE.BoxGeometry(.18,.035,.035),woodDark);brow.position.set(x,2.105,-.315);brow.rotation.z=x>0?-.12:.12;enemy.add(brow);
 }
 const nose=new THREE.Mesh(new THREE.SphereGeometry(.055,12,10),wood);nose.position.set(0,1.86,-.34);enemy.add(nose);
 for(const side of [-1,1]){const lobe=new THREE.Mesh(new THREE.SphereGeometry(.105,14,10),mustache);lobe.scale.set(1,.48,.42);lobe.position.set(side*.085,1.81,-.355);lobe.rotation.z=side*.18;enemy.add(lobe);}
 const smile=new THREE.Mesh(new THREE.TorusGeometry(.075,.012,6,16,Math.PI),woodDark);smile.position.set(0,1.765,-.374);smile.rotation.z=Math.PI;enemy.add(smile);
 for(const side of [-1,1]){
  const arm=new THREE.Mesh(new THREE.CylinderGeometry(.085,.105,.62,12),woodLight);arm.position.set(side*.43,1.18,-.015);arm.rotation.z=side*.42;enemy.add(arm);
  const hand=new THREE.Mesh(new THREE.SphereGeometry(.105,12,10),wood);hand.position.set(side*.49,.91,-.12);enemy.add(hand);
  const leg=new THREE.Mesh(new THREE.CylinderGeometry(.105,.12,.62,12),wood);leg.position.set(side*.19,.38,.015);leg.rotation.z=side*.10;enemy.add(leg);
  const foot=new THREE.Mesh(new THREE.SphereGeometry(.14,12,8),woodLight);foot.scale.set(1.35,.55,1.8);foot.position.set(side*.2,.095,-.09);enemy.add(foot);
 }
 const club=new THREE.Group();
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.055,.085,1.12,12),woodDark);shaft.position.y=.56;club.add(shaft);
 const clubHead=new THREE.Mesh(new THREE.CylinderGeometry(.12,.075,.34,12),woodLight);clubHead.position.y=1.19;club.add(clubHead);
 const band=new THREE.Mesh(new THREE.TorusGeometry(.083,.018,6,12),wood);band.position.y=.29;club.add(band);
 club.position.set(-.42,.63,-.42);club.rotation.z=-.48;club.rotation.x=-.18;enemy.add(club);
 scene.add(enemy);
}
function makeGun(){
 gun=new THREE.Group();const black=material(0x171d22,.32,.72),steel=material(0x65727a,.27,.85),poly=material(0x343c3d,.78),rubber=material(0x111719,.95),glass=new THREE.MeshStandardMaterial({color:0x244f5a,metalness:.7,roughness:.12});
 const receiver=new THREE.Mesh(new THREE.BoxGeometry(.22,.22,.62),black);gun.add(receiver);const upper=new THREE.Mesh(new THREE.BoxGeometry(.19,.08,.72),steel);upper.position.set(0,.13,-.18);gun.add(upper);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,.7,16),steel);barrel.rotation.x=Math.PI/2;barrel.position.z=-.63;gun.add(barrel);const brake=new THREE.Mesh(new THREE.CylinderGeometry(.075,.06,.13,12),black);brake.rotation.x=Math.PI/2;brake.position.z=-.99;gun.add(brake);
 const handguard=new THREE.Mesh(new THREE.BoxGeometry(.19,.17,.48),poly);handguard.position.z=-.43;gun.add(handguard);
 for(let z of [-.58,-.42,-.26]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.23,.025,.035),steel);rail.position.set(0,.105,z);gun.add(rail);}
 const stock=new THREE.Mesh(new THREE.BoxGeometry(.18,.19,.37),poly);stock.position.z=.47;gun.add(stock);const butt=new THREE.Mesh(new THREE.BoxGeometry(.2,.22,.08),rubber);butt.position.z=.67;gun.add(butt);
 const grip=new THREE.Mesh(new THREE.BoxGeometry(.13,.27,.16),rubber);grip.position.set(0,-.2,.12);grip.rotation.x=-.16;gun.add(grip);const magazine=new THREE.Mesh(new THREE.BoxGeometry(.14,.31,.19),black);magazine.position.set(0,-.27,-.08);magazine.rotation.x=-.12;gun.add(magazine);
 const optic=new THREE.Group();const base=new THREE.Mesh(new THREE.BoxGeometry(.12,.06,.2),black);optic.add(base);const tube=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.16,16),black);tube.rotation.x=Math.PI/2;optic.add(tube);const lens=new THREE.Mesh(new THREE.CircleGeometry(.055,16),glass);lens.position.z=-.082;optic.add(lens);optic.position.set(0,.23,-.2);gun.add(optic);
 const sight=new THREE.Mesh(new THREE.BoxGeometry(.045,.12,.05),black);sight.position.set(0,.2,-.78);gun.add(sight);
 const sleeve=material(0x344b48,.9),glove=material(0x20282a,.9);for(const side of [-1,1]){const arm=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.62,12),sleeve);arm.position.set(side*.24,-.27,-.12);arm.rotation.z=side*.65;gun.add(arm);const hand=new THREE.Mesh(new THREE.SphereGeometry(.115,12,10),glove);hand.position.set(side*.16,-.17,-.45);gun.add(hand);}
 muzzle=new THREE.Mesh(new THREE.SphereGeometry(.09,10,8),new THREE.MeshBasicMaterial({color:0xffd27a}));muzzle.position.z=-1.08;muzzle.visible=false;gun.add(muzzle);gun.position.set(.34,-.32,-.62);camera.add(gun);scene.add(camera);
}
function makeKnife(){
 knife=new THREE.Group();
 const grip=material(0x202a2d,.72,.18),guard=material(0x8b9697,.34,.78),bladeMat=new THREE.MeshStandardMaterial({color:0xc8d1d2,metalness:.88,roughness:.2});
 const handle=new THREE.Mesh(new THREE.CylinderGeometry(.045,.052,.34,10),grip);handle.rotation.x=Math.PI/2;handle.position.z=.16;knife.add(handle);
 for(let i=0;i<4;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.052,.009,6,12),guard);ring.rotation.x=Math.PI/2;ring.position.z=.04+i*.075;knife.add(ring);}
 const cross=new THREE.Mesh(new THREE.BoxGeometry(.22,.055,.07),guard);cross.position.z=-.02;knife.add(cross);
 const blade=new THREE.Mesh(new THREE.BoxGeometry(.095,.045,.62),bladeMat);blade.position.z=-.37;knife.add(blade);
 const tip=new THREE.Mesh(new THREE.ConeGeometry(.067,.19,4),bladeMat);tip.rotation.x=-Math.PI/2;tip.position.z=-.77;knife.add(tip);
 const edge=new THREE.Mesh(new THREE.BoxGeometry(.012,.012,.52),new THREE.MeshBasicMaterial({color:0xf2ffff}));edge.position.set(.049,.026,-.38);knife.add(edge);
 knife.position.set(.43,-.34,-.58);knife.rotation.set(-.12,-.12,-.12);camera.add(knife);knife.visible=false;
}
function setWeapon(kind){
 if(!playing||over)return;
 if(forcedKnife&&kind!=="knife"){toast("KNIFE LOCKED BY OPPONENT");return;}
 const wasFiring=fireHoldTimer!==null;stopFiring();activeWeapon=kind==="knife"?"knife":"rifle";if(wasFiring)startFiring();
 if(gun)gun.visible=activeWeapon==="rifle";
 if(knife)knife.visible=activeWeapon==="knife";
 $("am").parentElement.querySelector("small").textContent=activeWeapon==="knife"?"TACTICAL KNIFE":"ASSAULT RIFLE";
 toast(activeWeapon==="knife"?"KNIFE EQUIPPED":"RIFLE EQUIPPED");
}
function toggleWeapon(){setWeapon(activeWeapon==="rifle"?"knife":"rifle")}
function knifeAttack(){
 if(!playing||over||activeWeapon!=="knife")return;
 const now=performance.now();if(now-lastKnife<520)return;lastKnife=now;
 knifeSwing=.0;knife.rotation.set(-.12,-.12,-.12);knife.userData.swinging=true;
 socket.emit("knifeAttack");
}
function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function jump(){if(grounded&&playing&&!over&&!crouched){vy=7.2;grounded=false}}
function toggleCrouch(){
 if(!playing||over)return;
 crouched=!crouched;
 const b=$("crouchM");if(b){b.classList.toggle("active",crouched);b.innerHTML=crouched?"<span aria-hidden=\"true\">⌃</span>":"<span aria-hidden=\"true\">⌄</span>";b.setAttribute("aria-label",crouched?"Stand":"Crouch");}
}
function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;updateAmmo()},1200)}
function updateAmmo(){$("am").textContent=ammo;$("res").textContent=reserve}
function bulletTracer(origin, direction, length=34, color=0xffc66e){
 // Bright, short-lived tracer so every shot is visible to both players.
 const dir=direction.clone().normalize(),end=origin.clone().addScaledVector(dir,length),mid=origin.clone().add(end).multiplyScalar(.5);
 const core=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,length,6),new THREE.MeshBasicMaterial({color:0xfff4c4}));
 core.position.copy(mid);core.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(core);
 const glow=new THREE.Mesh(new THREE.CylinderGeometry(.038,.038,length,6),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.42,depthWrite:false}));
 glow.position.copy(mid);glow.quaternion.copy(core.quaternion);scene.add(glow);
 const flash=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:0xffe6a0}));flash.position.copy(end);scene.add(flash);
 setTimeout(()=>{for(const o of [core,glow,flash]){scene.remove(o);o.geometry.dispose();o.material.dispose()}},115);
}
function bulletImpact(origin,direction){
 if(!scene||!camera)return;
 const ray=new THREE.Raycaster(origin.clone(),direction.clone().normalize(),0,34);
 const hits=ray.intersectObjects(shootableMeshes,false);
 if(!hits.length)return;
 const hit=hits[0],point=hit.point.clone(),normal=hit.face?hit.face.normal.clone().transformDirection(hit.object.matrixWorld):new THREE.Vector3(0,1,0);
 // Small dark scorch mark on the struck surface.
 const mark=new THREE.Mesh(new THREE.CircleGeometry(.075+Math.random()*.035,12),new THREE.MeshBasicMaterial({color:0x241d17,transparent:true,opacity:.78,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));
 mark.position.copy(point).addScaledVector(normal,.012);mark.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),normal);scene.add(mark);
 // Brief orange sparks and dusty stone chips burst away from the impact.
 const sparks=[];
 for(let i=0;i<7;i++){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.018+Math.random()*.018,5,4),new THREE.MeshBasicMaterial({color:i%2?0xffb34f:0xffe2a0}));
  mesh.position.copy(point).addScaledVector(normal,.025);scene.add(mesh);
  const velocity=normal.clone().multiplyScalar(.8+Math.random()*1.8).add(new THREE.Vector3((Math.random()-.5)*2,(Math.random()-.5)*2,(Math.random()-.5)*2));
  sparks.push({mesh,velocity});
 }
 const start=performance.now();
 function animateImpact(){
  const elapsed=(performance.now()-start)/360;
  if(elapsed>=1){for(const s of sparks){scene.remove(s.mesh);s.mesh.geometry.dispose();s.mesh.material.dispose()}return;}
  for(const s of sparks){s.mesh.position.addScaledVector(s.velocity,.018);s.mesh.scale.setScalar(1-elapsed);}
  requestAnimationFrame(animateImpact);
 }
 requestAnimationFrame(animateImpact);
 setTimeout(()=>{scene.remove(mark);mark.geometry.dispose();mark.material.dispose()},9000);
}
function startFiring(){
 if(fireHoldTimer!==null)return;
 shoot();
 fireHoldTimer=setInterval(()=>shoot(),activeWeapon==="knife"?520:(fireRateBonus?80:125));
}
function stopFiring(){
 if(fireHoldTimer!==null){clearInterval(fireHoldTimer);fireHoldTimer=null;}
}
function applyRifleRecoil(){
 const now=performance.now();
 if(now-lastRifleShot>360)recoilShot=0;
 recoilShot++;
 lastRifleShot=now;
 // Original tactical-FPS spray: a rising vertical climb with a gentle alternating horizontal weave.
 const vertical=[.014,.016,.018,.020,.021,.022,.023,.024,.024,.025,.026,.026,.027,.027,.028,.028];
 const horizontal=[0,.002,-.003,.004,-.005,.006,-.006,.005,-.004,.003,-.003,.004,-.004,.003,-.002,.002];
 const i=Math.min(recoilShot-1,vertical.length-1);
 const stanceScale=crouched?.56:1;
 const airScale=grounded?1:1.22;
 recoilPitch=Math.min(.42,recoilPitch+vertical[i]*stanceScale*airScale);
 recoilYaw=clamp(recoilYaw+horizontal[i]*stanceScale,-.105,.105);
 recoil=Math.min(1.8,recoil+.9);
}
function shoot(){
 if(activeWeapon==="knife"){knifeAttack();return;}
 if(!playing||over||reloading||!foe)return;
 if(!ammo){reload();return}
 ammo--;updateAmmo();applyRifleRecoil();
 const shotYaw=yaw+recoilYaw,shotPitch=clamp(pitch+recoilPitch,-1.3,1.3);
 socket.emit("shoot",{x:pos.x,z:pos.z,yaw:shotYaw,pitch:shotPitch});
 muzzle.visible=true;muzzle.scale.setScalar(1.1+Math.random()*.8);muzzle.material.color.setHex(Math.random()>.5?0xffd27a:0xfff0b0);
 setTimeout(()=>{if(muzzle)muzzle.visible=false},105);
 const d=new THREE.Vector3(-Math.sin(shotYaw)*Math.cos(shotPitch),Math.sin(shotPitch),-Math.cos(shotYaw)*Math.cos(shotPitch));
 const o=new THREE.Vector3();camera.getWorldPosition(o);bulletTracer(o,d,34,0xffa64d);bulletImpact(o,d);
}
function health(id,h){if(id===me){$("hpv").textContent=h;$("hp").style.width=(h/maxHp*100)+"%"}else{$("ehpv").textContent=h;$("ehp").style.width=(h/(remote.maxHp||200)*100)+"%";remote.hp=h}}
function toast(t){$("toast").textContent=t;setTimeout(()=>{if($("toast").textContent===t)$("toast").textContent=""},1900)}
let shotFeedbackTimer=null;
function damageFlash(){
 const el=$("damageFlash");if(!el)return;
 el.classList.remove("flash");void el.offsetWidth;el.classList.add("flash");
}
function shotFeedback(didHit){
 const marker=$("hit"),reticle=$("cross");
 reticle.classList.toggle("confirmed",!!didHit);
 marker.textContent=didHit?"HIT":"";
 marker.classList.toggle("miss",false);
 marker.classList.toggle("hide",!didHit);
 if(shotFeedbackTimer)clearTimeout(shotFeedbackTimer);
 shotFeedbackTimer=setTimeout(()=>{reticle.classList.remove("confirmed");marker.classList.add("hide");},didHit?420:90);
}
function enter(d){
 room=d.code;me=socket.id;playing=false;over=false;foe=null;
 $("menu").classList.add("hide");$("hud").classList.add("hide");$("lobby").classList.remove("hide");
 $("lobbyCode").textContent=room;
 $("lobbyStatus").textContent=(d.players&&d.players.length>=2)?"Opponent found! Starting match...":"Waiting for another player to join...";
 $("room").textContent="ROOM "+room;
}
$("copyCode").onclick=async()=>{
 try{await navigator.clipboard.writeText(room);$("copyCode").textContent="COPIED!";setTimeout(()=>$("copyCode").textContent="COPY ROOM CODE",1400);}
 catch(e){$("lobbyStatus").textContent="Your room code is "+room+" — copy it manually.";}
};
function bloodBurst(point){
 if(!scene||!point)return;
 const count=9;
 for(let i=0;i<count;i++){
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(.035+Math.random()*.035,6,5),new THREE.MeshBasicMaterial({color:i%3===0?0x8d1018:0xc51f2b,transparent:true,opacity:.9,depthWrite:false}));
  mesh.position.set(point.x+(Math.random()-.5)*.28,point.y+(Math.random()-.5)*.35,point.z+(Math.random()-.5)*.22);
  scene.add(mesh);
  bloodParticles.push({mesh,vx:(Math.random()-.5)*2.8,vy:1+Math.random()*2.6,vz:(Math.random()-.5)*2.8,life:.42+Math.random()*.2,max:.62});
 }
 if(bloodParticles.length>90){const excess=bloodParticles.splice(0,bloodParticles.length-90);for(const p of excess){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();}}
}
function updateBlood(dt){
 for(let i=bloodParticles.length-1;i>=0;i--){
  const p=bloodParticles[i];p.life-=dt;p.vy-=7*dt;p.mesh.position.x+=p.vx*dt;p.mesh.position.y+=p.vy*dt;p.mesh.position.z+=p.vz*dt;p.mesh.material.opacity=Math.max(0,p.life/p.max);
  if(p.life<=0){scene.remove(p.mesh);p.mesh.geometry.dispose();p.mesh.material.dispose();bloodParticles.splice(i,1);}
 }
}
function animate(){requestAnimationFrame(animate);if(!renderer)return;let dt=Math.min(clock.getDelta(),.04);if(playing&&!over)move(dt);
 recoil=Math.max(0,recoil-dt*2.8);recoilPitch=Math.max(0,recoilPitch-dt*(crouched?1.05:.72));recoilYaw=THREE.MathUtils.damp(recoilYaw,0,crouched?5.8:3.8,dt);if(performance.now()-lastRifleShot>700)recoilShot=0;updateBlood(dt);
 if(gun){gun.rotation.x=THREE.MathUtils.damp(gun.rotation.x,recoil*.12,18,dt);gun.position.y=gunBaseY+Math.sin(walkTime)*Math.min(.018,velocity.length()*.002);gun.position.z=gunBaseZ+recoil*.045;}
 if(knife){if(knife.userData.swinging){knifeSwing=Math.min(1,knifeSwing+dt*5.2);knife.rotation.z=-Math.sin(knifeSwing*Math.PI)*1.05;knife.rotation.x=-.12-Math.sin(knifeSwing*Math.PI)*.9;if(knifeSwing>=1){knife.userData.swinging=false;knife.rotation.set(-.12,-.12,-.12);}}knife.position.y=-.34+Math.sin(walkTime)*Math.min(.012,velocity.length()*.0015);}
 camera.position.set(pos.x,eyeHeight,pos.z);camera.rotation.order="YXZ";camera.rotation.y=yaw;camera.rotation.x=clamp(pitch,-1.3,1.3);const cross=$("cross");if(cross){const recoilX=-Math.tan(recoilYaw)*innerWidth*.5;const recoilY=-Math.tan(recoilPitch)*innerHeight*.5;cross.style.transform=`translate(-50%,-50%) translate(${recoilX.toFixed(1)}px,${recoilY.toFixed(1)}px)`;cross.style.scale=String(1+Math.min(.45,recoil*.16));}if(enemy&&enemy.visible){enemy.position.x=THREE.MathUtils.damp(enemy.position.x,remoteTarget.x,14,dt);enemy.position.z=THREE.MathUtils.damp(enemy.position.z,remoteTarget.z,14,dt);enemy.rotation.y=THREE.MathUtils.damp(enemy.rotation.y,remoteTarget.yaw,14,dt)}updateChestProximity();renderer.render(scene,camera)}
function overlapsSolid(x,z,feet){
 const r=.38,head=feet+1.8;
 return solidBoxes.find(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ&&head>b.bottom+.02&&feet<b.top-.04);
}
function move(dt){
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-stick.y;
 let s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;
 let inputLen=Math.hypot(f,s);if(inputLen>1){f/=inputLen;s/=inputLen}
 const sprint=!crouched&&!!(keys.ShiftLeft||keys.ShiftRight),maxSpeed=(crouched?3.35:(sprint?8.2:5.7))*(1+speedBonus);
 const accel=grounded?24:10,drag=grounded?19:2.5;
 const targetX=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*maxSpeed;
 const targetZ=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*maxSpeed;
 if(inputLen>.01){velocity.x=THREE.MathUtils.damp(velocity.x,targetX,accel,dt);velocity.y=THREE.MathUtils.damp(velocity.y,targetZ,accel,dt);}
 else {velocity.x=THREE.MathUtils.damp(velocity.x,0,drag,dt);velocity.y=THREE.MathUtils.damp(velocity.y,0,drag,dt);}
 // Resolve X and Z separately so the player slides along solid crates and barriers.
 const nx=clamp(pos.x+velocity.x*dt,-26.2,26.2),nz=clamp(pos.z+velocity.y*dt,-19.2,19.2);
 if(!overlapsSolid(nx,pos.z,groundY)){pos.x=nx;}else velocity.x=0;
 if(!overlapsSolid(pos.x,nz,groundY)){pos.z=nz;}else velocity.y=0;
 const oldGround=groundY;vy-=19*dt;groundY+=vy*dt;
 if(groundY<0){groundY=0;vy=0;grounded=true;}
 else grounded=false;
 // Land on top of crates/barriers when descending; jumping lets the player climb onto them.
 if(vy<=0){let landing=0;for(const b of solidBoxes){if(pos.x+.32>b.minX&&pos.x-.32<b.maxX&&pos.z+.32>b.minZ&&pos.z-.32<b.maxZ&&oldGround>=b.top-.12&&groundY<=b.top){landing=Math.max(landing,b.top);}}if(landing>groundY){groundY=landing;vy=0;grounded=true;}}
 eyeHeight=THREE.MathUtils.damp(eyeHeight,groundY+(crouched?1.08:1.62),16,dt);
 if(inputLen>.01)walkTime+=dt*(sprint?13:9);else walkTime*=Math.max(0,1-dt*8);
 const now=performance.now();if(now-lastMove>40){socket.emit("move",{x:pos.x,z:pos.z,yaw:yaw+recoilYaw,pitch:clamp(pitch+recoilPitch,-1.3,1.3)});lastMove=now;}
}
function showAbilityChoices(d){
 playing=false;over=false;selectedAbility=null;
 $("lobby").classList.add("hide");$("menu").classList.add("hide");
 $("debuffPanel").classList.add("hide");
 const panel=$("abilityPanel"),choices=$("abilityChoices");choices.innerHTML="";
 $("abilityRound").textContent="ROUND "+d.round;
 const visuals={vitality:{icon:"✚",type:"SURVIVAL",boost:"+30 HP",detail:"Raise your maximum health to 230 for this round.",tone:"mint"},power:{icon:"⌁",type:"WEAPON",boost:"+10 DMG",detail:"Add 10 damage to every bullet that hits.",tone:"amber"},swift:{icon:"➤",type:"MOBILITY",boost:"+15%",detail:"Move 15% faster to outmaneuver your rival.",tone:"blue"},magazine:{icon:"▤",type:"SUPPORT",boost:"+10 AMMO",detail:"Start this round with 10 extra reserve bullets.",tone:"violet"},rapidfire:{icon:"»",type:"WEAPON",boost:"+35% FIRE RATE",detail:"Shoot faster while holding FIRE. More bullets per second this round.",tone:"amber"}};
 d.choices.forEach((a,i)=>{const v=visuals[a.id]||{icon:"✦",type:"TACTICAL",boost:"UPGRADE",detail:a.description,tone:"mint"};const b=document.createElement("button");b.className="abilityCard tone-"+v.tone;b.innerHTML=`<span class="abilityIndex">0${i+1} / ROUND UPGRADE</span><span class="abilityArt" aria-hidden="true">${v.icon}</span><span class="abilityType">${v.type}</span><strong>${a.name}</strong><span class="abilityBoost">${v.boost}</span><span class="abilityDescription">${v.detail}</span><span class="abilitySelect">SELECT ABILITY</span>`;b.onclick=()=>{if(selectedAbility)return;selectedAbility=a.id;choices.querySelectorAll("button").forEach(x=>x.disabled=true);b.classList.add("chosen");b.querySelector(".abilitySelect").textContent="SELECTED ✓";$("abilityStatus").textContent="Ability sent. Waiting for opponent...";socket.emit("chooseAbility",{ability:a.id},result=>{if(!result?.ok){$("abilityStatus").textContent=result?.message||"Could not submit ability. Please try again.";choices.querySelectorAll("button").forEach(x=>x.disabled=false);selectedAbility=null;b.classList.remove("chosen");b.querySelector(".abilitySelect").textContent="SELECT ABILITY";}});};choices.appendChild(b);});
 panel.classList.remove("hide");
}
function showDebuffChoices(d){
 if(!d||!Array.isArray(d.choices)||!$("debuffPanel")||!$("debuffChoices"))return;
 playing=false;over=false;$("lobby").classList.add("hide");$("menu").classList.add("hide");$("abilityPanel").classList.add("hide");const panel=$("debuffPanel"),choices=$("debuffChoices");choices.innerHTML="";
 $("debuffRound").textContent="ROUND "+d.round;$("debuffStatus").textContent="Choose one debuff for your opponent.";
 const visuals={knifeonly:{icon:"⚔",type:"WEAPON RESTRICTION",boost:"KNIFE ONLY",detail:"Your opponent cannot use their rifle for this entire round.",tone:"amber"},heavy:{icon:"⛓",type:"MOBILITY",boost:"−20% SPEED",detail:"Your opponent moves 20% slower for this round.",tone:"blue"},ammotax:{icon:"▤",type:"AMMO",boost:"−15 AMMO",detail:"Your opponent starts with 15 fewer reserve bullets.",tone:"violet"}};
 d.choices.forEach((a,i)=>{const v=visuals[a.id],b=document.createElement("button");b.className="abilityCard tone-"+v.tone;b.innerHTML=`<span class="abilityIndex">0${i+1} / ENEMY DEBUFF</span><span class="abilityArt" aria-hidden="true">${v.icon}</span><span class="abilityType">${v.type}</span><strong>${a.name}</strong><span class="abilityBoost">${v.boost}</span><span class="abilityDescription">${v.detail}</span><span class="abilitySelect">SELECT DEBUFF</span>`;b.onclick=()=>{if(b.disabled)return;choices.querySelectorAll("button").forEach(x=>x.disabled=true);b.classList.add("chosen");b.querySelector(".abilitySelect").textContent="SELECTED ✓";$("debuffStatus").textContent="Debuff locked. Waiting for opponent...";socket.emit("chooseDebuff",{debuff:a.id},result=>{if(!result?.ok){$("debuffStatus").textContent=result?.message||"Could not submit debuff. Please try again.";choices.querySelectorAll("button").forEach(x=>x.disabled=false);b.classList.remove("chosen");b.querySelector(".abilitySelect").textContent="SELECT DEBUFF";}});};choices.appendChild(b);});
 $("abilityPanel").classList.add("hide");panel.classList.remove("hide");
}
function clearPirateChests(){
 for(const c of chestMeshes){scene.remove(c.group);c.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 chestMeshes=[];nearChest=null;$("chestPrompt").classList.add("hide");$("openChestM").classList.add("hide");
}
function buildPirateChests(list=[]){
 clearPirateChests();
 const woodChest=material(0x563018,.82),woodPanel=material(0x754522,.78),darkWood=material(0x2b190e,.9),gold=material(0xe0b64f,.3,.72),goldDark=material(0x9c6b22,.38,.68);
 for(const data of list){
  const group=new THREE.Group();group.position.set(data.x,0,data.z);
  // Solid lower chest body.
  const body=new THREE.Mesh(new THREE.BoxGeometry(1.18,.68,.82),woodChest);
  body.position.y=.48;body.castShadow=true;body.receiveShadow=true;group.add(body);
  // Raised front and side wooden panels give the chest real thickness and depth.
  for(const x of [-.38,-.13,.13,.38]){
   const plank=new THREE.Mesh(new THREE.BoxGeometry(.22,.54,.035),woodPanel);
   plank.position.set(x,.49,.428);plank.castShadow=true;group.add(plank);
  }
  for(const side of [-1,1]){
   for(const z of [-.22,0,.22]){
    const plank=new THREE.Mesh(new THREE.BoxGeometry(.035,.52,.2),woodPanel);
    plank.position.set(side*.598,.49,z);plank.castShadow=true;group.add(plank);
   }
  }
  // Curved lid: half-cylinder with solid end caps, oriented across chest width.
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,1.2,16,1,false,0,Math.PI),woodPanel);
  lid.rotation.z=Math.PI/2;lid.rotation.x=Math.PI;lid.position.set(0,.84,0);lid.castShadow=true;lid.receiveShadow=true;group.add(lid);
  const endA=new THREE.Mesh(new THREE.CircleGeometry(.43,16,0,Math.PI),woodChest);
  endA.position.set(-.605,.84,0);endA.rotation.y=-Math.PI/2;endA.castShadow=true;group.add(endA);
  const endB=endA.clone();endB.position.x=.605;endB.rotation.y=Math.PI/2;group.add(endB);
  // Gold cross-bands wrap over the front, lid and rear.
  for(const x of [-.43,.43]){
   const band=new THREE.Mesh(new THREE.BoxGeometry(.105,.94,.91),gold);
   band.position.set(x,.73,0);band.castShadow=true;group.add(band);
   const lidBand=new THREE.Mesh(new THREE.BoxGeometry(.105,.14,1.0),gold);
   lidBand.position.set(x,1.20,0);group.add(lidBand);
   for(const z of [-.46,.46]){
    const rivet=new THREE.Mesh(new THREE.SphereGeometry(.045,8,6),goldDark);
    rivet.position.set(x,.56,z);group.add(rivet);
   }
  }
  const frontRim=new THREE.Mesh(new THREE.BoxGeometry(1.22,.09,.07),gold);frontRim.position.set(0,.82,.44);group.add(frontRim);
  const lockPlate=new THREE.Mesh(new THREE.BoxGeometry(.24,.28,.065),gold);lockPlate.position.set(0,.65,.48);group.add(lockPlate);
  const keyhole=new THREE.Mesh(new THREE.CircleGeometry(.045,12),darkWood);keyhole.position.set(0,.67,.518);group.add(keyhole);
  for(const x of [-.42,.42]){
   const hinge=new THREE.Mesh(new THREE.BoxGeometry(.14,.16,.07),goldDark);hinge.position.set(x,1.05,-.39);group.add(hinge);
  }
  const shadow=new THREE.Mesh(new THREE.CircleGeometry(.82,24),new THREE.MeshBasicMaterial({color:0x21160e,transparent:true,opacity:.26}));
  shadow.rotation.x=-Math.PI/2;shadow.position.y=.018;group.add(shadow);
  scene.add(group);chestMeshes.push({id:data.id,x:data.x,z:data.z,group,opened:false});
 }
}
function tryOpenChest(){
 if(!playing||!nearChest)return;
 socket.emit("openChest",{id:nearChest.id});
 $("chestPrompt").textContent="OPENING CHEST...";
 $("openChestM").disabled=true;
}
function updateChestProximity(){
 if(!playing||!chestMeshes.length){nearChest=null;$("chestPrompt").classList.add("hide");$("openChestM").classList.add("hide");return;}
 let nearest=null,dist=999;
 for(const c of chestMeshes){if(c.opened)continue;const d=Math.hypot(pos.x-c.x,pos.z-c.z);if(d<dist){dist=d;nearest=c;}}
 nearChest=dist<=2.6?nearest:null;
 const show=!!nearChest;
 $("chestPrompt").classList.toggle("hide",!show);
 $("chestPrompt").textContent=show?(matchMedia("(pointer:coarse)").matches?"TAP TO OPEN PIRATE CHEST":"PRESS E TO OPEN PIRATE CHEST"):"";
 $("openChestM").classList.toggle("hide",!show);if(!show)$("openChestM").disabled=false;
}
function startScoreTimer(){
 if(roundTimerInterval)clearInterval(roundTimerInterval);
 roundTimer=180;
 const paint=()=>{const m=Math.floor(roundTimer/60),s=roundTimer%60;$("matchTimer").textContent=m+":"+String(s).padStart(2,"0");};
 paint();roundTimerInterval=setInterval(()=>{if(!playing||over)return;roundTimer=Math.max(0,roundTimer-1);paint();},1000);
}
function roundStart(d){
 // The Three.js scene must exist before any world objects (including chests) are added.
 // Previously buildPirateChests() ran first and called scene.add() while scene was null,
 // crashing the first round and leaving the browser on a blank screen.
 try{if(!renderer)build();}catch(err){console.error("ARENA scene startup failed:",err);$("lobby").classList.remove("hide");$("lobbyStatus").textContent="Game graphics could not start. Enable WebGL / hardware acceleration and reload.";return;}
 buildPirateChests(d.chests||[]);startScoreTimer();$("abilityPanel").classList.add("hide");$("debuffPanel").classList.add("hide");$("lobby").classList.add("hide");$("hud").classList.remove("hide");playing=true;over=false;crouched=false;if($("crouchM")){$("crouchM").classList.remove("active");$("crouchM").innerHTML="<span aria-hidden=\"true\">⌄</span>";$("crouchM").setAttribute("aria-label","Crouch");}
 let a=d.players.find(p=>p.id===me),b=d.players.find(p=>p.id!==me);
 if(a){pos.set(a.x,0,a.z);groundY=0;velocity.set(0,0);vy=0;grounded=true;yaw=a.yaw;eyeHeight=1.62;maxHp=a.maxHp||200;damageBonus=a.damageBonus||0;speedBonus=a.speedBonus||0;fireRateBonus=a.fireRateBonus||0;forcedKnife=a.debuff==="knifeonly";health(me,maxHp);}
 if(b){foe=b.id;Object.assign(remote,b);Object.assign(remoteTarget,{x:b.x,z:b.z,yaw:b.yaw});health(b.id,b.hp);if(enemy){enemy.position.set(b.x,0,b.z);enemy.visible=true;}}
 $("round").textContent="ROUND "+d.round;$("state").textContent="FIGHT!";ammo=30;reserve=Math.max(0,120+(a?.extraAmmo||0));activeWeapon=forcedKnife?"knife":"rifle";if(gun)gun.visible=!forcedKnife;if(knife)knife.visible=forcedKnife;$("am").parentElement.querySelector("small").textContent=forcedKnife?"TACTICAL KNIFE":"ASSAULT RIFLE";updateAmmo();toast(forcedKnife?"DEBUFF: KNIFE ONLY!":"ROUND "+d.round+" — FIGHT!");
}
function requestMobileImmersion(){
 if(!matchMedia("(pointer:coarse)").matches)return;
 const root=document.documentElement;
 if(!document.fullscreenElement&&root.requestFullscreen){root.requestFullscreen().then(()=>{try{screen.orientation?.lock?.("landscape").catch(()=>{});}catch(_){}}).catch(()=>{});}
}
$("create").onclick=()=>{requestMobileImmersion();socket.emit("createRoom",{},r=>r.ok?enter(r):$("status").textContent=r.message);};
$("join").onclick=()=>{requestMobileImmersion();socket.emit("joinRoom",$("code").value,r=>r.ok?enter(r):$("status").textContent=r.message);};
socket.on("roomState",d=>{let b=d.players.find(p=>p.id!==me);if(b){foe=b.id;Object.assign(remote,b)}let w=d.wins||{};$("wins").textContent=w[me]||0;$("ewins").textContent=b?(w[b.id]||0):0;if(!$("lobby").classList.contains("hide"))$("lobbyStatus").textContent=b?"Opponent found! Starting match...":"Waiting for another player to join..."});
socket.on("abilityDraft",showAbilityChoices);socket.on("abilityProgress",d=>{if($("abilityPanel")&&!$("abilityPanel").classList.contains("hide")&&selectedAbility){$("abilityStatus").textContent=d.picked===d.total?"Both abilities locked. Loading debuffs...":"Ability locked ("+d.picked+"/"+d.total+"). Waiting for opponent...";}});socket.on("debuffDraft",showDebuffChoices);socket.on("debuffProgress",d=>{if($("debuffPanel")&&!$("debuffPanel").classList.contains("hide"))$("debuffStatus").textContent=d.picked>=d.total?"Both debuffs locked. Starting round...":"Debuff locked ("+d.picked+"/"+d.total+"). Waiting for opponent...";});socket.on("roundStart",d=>{ $("menu").classList.add("hide");$("lobby").classList.add("hide");$("abilityPanel").classList.add("hide");$("debuffPanel").classList.add("hide");roundStart(d);});socket.on("chestOpened",d=>{const c=chestMeshes.find(x=>x.id===d.id);if(c){c.opened=true;c.group.visible=false;}if(d.openerId===me)toast("CHEST OPENED");$("openChestM").disabled=false;});socket.on("pirateToken",()=>toast("🏴‍☠️ PIRATE TOKEN! OPPONENT LOSES 1 ROUND!"));socket.on("scoreUpdate",d=>{if(d.wins){$("wins").textContent=d.wins[me]||0;$("ewins").textContent=d.wins[foe]||0;}});socket.on("opponentLeft",()=>{playing=false;over=false;foe=null;$("hud").classList.add("hide");$("lobby").classList.remove("hide");$("lobbyStatus").textContent="Your opponent left. Waiting for another player to join...";});socket.on("playerMoved",p=>{if(p.id===foe){remoteTarget.x=p.x;remoteTarget.z=p.z;remoteTarget.yaw=p.yaw;remote.pitch=p.pitch;}});
socket.on("damage",d=>{health(d.targetId,d.hp);if(d.shooterId===me){shotFeedback(true);if(d.headshot)toast("HEADSHOT! -"+d.damage)}if(d.targetId===me){damageFlash();toast("-"+d.damage+" HP")}});
socket.on("knifeHit",d=>{if(d.attackerId===me){if(d.hit){shotFeedback(true);toast("KNIFE HIT - 55 DAMAGE")}else toast("OUT OF RANGE")}});socket.on("shotFired",d=>{if(d.shooterId===me){shotFeedback(!!d.hit);if(d.hit&&foe){const p=remoteTarget||remote;bloodBurst({x:p.x,y:1.25,z:p.z});}return;}const o=new THREE.Vector3(d.origin.x,d.origin.y,d.origin.z),v=new THREE.Vector3(d.dir.x,d.dir.y,d.dir.z);bulletTracer(o,v,34,0xff8b45);bulletImpact(o,v)});
socket.on("roundOver",d=>{playing=false;over=true;if(roundTimerInterval){clearInterval(roundTimerInterval);roundTimerInterval=null;}$("wins").textContent=d.wins[me]||0;$("ewins").textContent=d.wins[foe]||0;let won=d.winnerId===me;toast(d.matchWinner?(won?"MATCH WON!":"MATCH LOST"):(won?"ROUND WON!":"ROUND LOST"));$("state").textContent=d.matchWinner?(won?"VICTORY":"DEFEAT"):"NEXT ROUND"});
socket.on("opponentLeft",()=>{playing=false;over=true;if(enemy)enemy.visible=false;foe="";$("state").textContent="OPPONENT LEFT";toast("Opponent disconnected")});
const fireButton=$("fire");
fireButton.addEventListener("pointerdown",e=>{e.preventDefault();fireButton.setPointerCapture?.(e.pointerId);startFiring()});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])fireButton.addEventListener(ev,stopFiring);
addEventListener("pointerup",stopFiring);addEventListener("pointercancel",stopFiring);$("jump").addEventListener("pointerdown",e=>{e.preventDefault();jump()});if($("crouchM"))$("crouchM").addEventListener("pointerdown",e=>{e.preventDefault();toggleCrouch()});$("reloadM").addEventListener("pointerdown",e=>{e.preventDefault();reload()});$("openChestM").addEventListener("pointerdown",e=>{e.preventDefault();e.stopPropagation();tryOpenChest()});$("chestPrompt").addEventListener("pointerdown",e=>{if(e.pointerType==="touch"){e.preventDefault();tryOpenChest()}});const knifeButton=$("knifeM");knifeButton.addEventListener("pointerdown",e=>{e.preventDefault();toggleWeapon()});const sprintButton=$("sprintM");sprintButton.addEventListener("pointerdown",e=>{e.preventDefault();keys.ShiftLeft=true;sprintButton.classList.add("active")});for(const ev of ["pointerup","pointercancel","lostpointercapture"])sprintButton.addEventListener(ev,()=>{keys.ShiftLeft=false;sprintButton.classList.remove("active")});


// V5.19 mobile control customization: drag controls, resize, persist layout.
const controlSettings={arranging:false,scale:Number(localStorage.getItem("arenaControlScale")||1)};
const controlEls=["stick","fire","jump","reloadM","sprintM","crouchM","knifeM","openChestM"];
function applyControlPrefs(){
 document.documentElement.style.setProperty("--mobile-control-scale",String(controlSettings.scale));
 for(const id of controlEls){const el=$(id);if(!el)continue;const saved=localStorage.getItem("arenaPos_"+id);if(saved){try{const p=JSON.parse(saved);el.style.position="fixed";el.style.left=p.x+"px";el.style.top=p.y+"px";el.style.right="auto";el.style.bottom="auto";}catch(_){}}}
}
function saveControlPos(el){const r=el.getBoundingClientRect();localStorage.setItem("arenaPos_"+el.id,JSON.stringify({x:Math.round(r.left),y:Math.round(r.top)}));}
function setArrangeMode(on){
 controlSettings.arranging=on;document.body.classList.toggle("arrange-controls",on);
 const b=$("arrangeControls");if(b)b.textContent=on?"DONE ARRANGING":"ARRANGE BUTTONS";
}
applyControlPrefs();
const settingsButton=$("mobileSettings");
if(settingsButton){const toggleSettings=e=>{if(e){e.preventDefault();e.stopPropagation();}$("mobileSettingsPanel").classList.toggle("hide");};settingsButton.addEventListener("pointerdown",e=>{if(e.pointerType==="touch")toggleSettings(e);});settingsButton.addEventListener("click",e=>{if(!e.pointerType)toggleSettings(e);});}
$("closeMobileSettings")?.addEventListener("click",()=>{$("mobileSettingsPanel").classList.add("hide");setArrangeMode(false);});
$("arrangeControls")?.addEventListener("click",()=>setArrangeMode(!controlSettings.arranging));
$("controlSize")?.addEventListener("input",e=>{controlSettings.scale=Number(e.target.value);localStorage.setItem("arenaControlScale",String(controlSettings.scale));applyControlPrefs();});
$("resetControls")?.addEventListener("click",()=>{for(const id of controlEls){localStorage.removeItem("arenaPos_"+id);const el=$(id);if(el){el.style.position="";el.style.left="";el.style.top="";el.style.right="";el.style.bottom="";}}localStorage.removeItem("arenaControlScale");controlSettings.scale=1;$("controlSize").value="1";applyControlPrefs();setArrangeMode(false);});
for(const id of controlEls){const el=$(id);if(!el)continue;let drag=null;
 el.addEventListener("pointerdown",e=>{if(!controlSettings.arranging||e.pointerType!=="touch")return;e.preventDefault();e.stopImmediatePropagation();const r=el.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};el.setPointerCapture?.(e.pointerId);},{capture:true});
 el.addEventListener("pointermove",e=>{if(!drag||!controlSettings.arranging)return;e.preventDefault();const x=clamp(e.clientX-drag.dx,0,innerWidth-el.offsetWidth),y=clamp(e.clientY-drag.dy,0,innerHeight-el.offsetHeight);el.style.position="fixed";el.style.left=x+"px";el.style.top=y+"px";el.style.right="auto";el.style.bottom="auto";});
 const finish=()=>{if(drag){saveControlPos(el);drag=null;}};el.addEventListener("pointerup",finish);el.addEventListener("pointercancel",finish);
}
let st=$("stick"),nub=$("nub"),sid=null;st.addEventListener("pointerdown",e=>{sid=e.pointerId;st.setPointerCapture(sid);stickAt(e)});st.addEventListener("pointermove",e=>{if(e.pointerId===sid)stickAt(e)});function stickAt(e){let r=st.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.hypot(x,y),m=36;if(l>m){x=x/l*m;y=y/l*m}stick.set(x/m,y/m);nub.style.transform=`translate(${x}px,${y}px)`}function reset(){sid=null;stick.set(0,0);nub.style.transform="translate(0,0)"}st.addEventListener("pointerup",reset);st.addEventListener("pointercancel",reset);
