import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
const socket=window.__arenaSocket||io(),$=id=>document.getElementById(id),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mobilePerformance=matchMedia("(pointer:coarse)").matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);let mobileScale=1,mobileFrameSamples=0,mobileFrameCost=0,mobileQualityCheck=0;
let qualitySun=null,graphicsPreset=localStorage.getItem("arenaGraphicsQuality")||"auto";let bloodParticles=[],solidBoxes=[],shootableMeshes=[],chestMeshes=[],nearChest=null;let activeWeapon='rifle',knife,knifeSwing=0,lastKnife=0,fireHoldTimer=null,fireRateBonus=0;let scene,camera,renderer,clock,enemy,gun,muzzle,room="",me="",foe="",playing=false,over=false,yaw=0,pitch=0,pos=new THREE.Vector3(-9,0,0),velocity=new THREE.Vector2(),remote={x:9,z:0,yaw:-Math.PI/2,hp:200},remoteTarget={x:9,y:0,z:0,yaw:-Math.PI/2},keys={},stick=new THREE.Vector2(),lastMove=0,eyeHeight=1.62,ammo=30,reserve=120,reloading=false,vy=0,grounded=true,touchLook=null,recoil=0,recoilPitch=0,recoilYaw=0,recoilShot=0,lastRifleShot=0,crouched=false,walkTime=0,gunBaseY=-.32,gunBaseZ=-.62,groundY=0,maxHp=200,damageBonus=0,speedBonus=0,selectedAbility=null,selectedDebuff=null,activeDebuff=null;
function material(c,r=.8,m=0){return new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m})}
function addBox(x,y,z,sx,sy,sz,mat){let o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;scene.add(o);shootableMeshes.push(o);if(y-sy/2<2.2&&y+sy/2>.05)solidBoxes.push({minX:x-sx/2,maxX:x+sx/2,minZ:z-sz/2,maxZ:z+sz/2,bottom:y-sy/2,top:y+sy/2});}
function canvasTexture(base,accent,rx=1,ry=1){
 // Procedural dusty ground: irregular mineral grain and soft wind-swept variation,
 // deliberately avoiding the obvious tiled grid pattern of the earlier version.
 const c=document.createElement("canvas");c.width=c.height=1024;const x=c.getContext("2d");x.scale(2,2);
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
 const c=document.createElement("canvas");c.width=c.height=1024;const x=c.getContext("2d");x.scale(2,2);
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
function deriveNormalMap(sourceTexture,strength=2.2){
 const source=sourceTexture?.image;if(!source||!source.width||!source.height)return null;
 const w=source.width,h=source.height,canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(source,0,0,w,h);
 const src=ctx.getImageData(0,0,w,h),out=ctx.createImageData(w,h),d=src.data,o=out.data;
 const lum=(x,y)=>{const i=(Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x)))*4;return (d[i]*.299+d[i+1]*.587+d[i+2]*.114)/255;};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const dx=(lum(x+1,y)-lum(x-1,y))*strength,dy=(lum(x,y+1)-lum(x,y-1))*strength;
  let nx=-dx,ny=-dy,nz=1,len=Math.hypot(nx,ny,nz);nx/=len;ny/=len;nz/=len;
  const i=(y*w+x)*4;o[i]=(nx*.5+.5)*255;o[i+1]=(ny*.5+.5)*255;o[i+2]=(nz*.5+.5)*255;o[i+3]=255;
 }
 ctx.putImageData(out,0,0);
 const tex=new THREE.CanvasTexture(canvas);tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
 tex.repeat.copy(sourceTexture.repeat);tex.anisotropy=sourceTexture.anisotropy||4;
 return tex;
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
function addUltraEnvironmentDetail(){
 // Small, non-colliding environmental detail: scattered limestone, chipped masonry,
 // dust clumps and worn ground fragments. Instancing keeps the draw-call cost low.
 const stoneMat=new THREE.MeshStandardMaterial({color:0x9b8b70,roughness:1,metalness:0});
 const stoneGeo=new THREE.IcosahedronGeometry(.12,1);
 const stones=new THREE.InstancedMesh(stoneGeo,stoneMat,260);const dummy=new THREE.Object3D();let n=0;
 for(let i=0;i<260;i++){
  const x=(Math.random()-.5)*51,z=(Math.random()-.5)*37;
  if(Math.abs(x)<8&&Math.abs(z)<7)continue;
  const scale=.35+Math.random()*1.35;dummy.position.set(x,.035+Math.random()*.025,z);dummy.rotation.set(Math.random()*2,Math.random()*Math.PI,Math.random()*2);dummy.scale.set(scale,.35*scale,.7*scale);dummy.updateMatrix();stones.setMatrixAt(n++,dummy.matrix);
 }
 stones.count=n;stones.instanceMatrix.needsUpdate=true;stones.receiveShadow=true;stones.castShadow=true;scene.add(stones);
 const rubbleGeo=new THREE.BoxGeometry(.22,.09,.13),rubbleMat=new THREE.MeshStandardMaterial({color:0xb7a17c,roughness:.98});
 const rubble=new THREE.InstancedMesh(rubbleGeo,rubbleMat,100);let r=0;
 for(const [cx,cz] of [[-15,-8],[-16,8],[15,-8],[16,8],[-5,15],[6,-15]])for(let i=0;i<17;i++){
  const x=cx+(Math.random()-.5)*5,z=cz+(Math.random()-.5)*3;dummy.position.set(x,.055,z);dummy.rotation.set(0,Math.random()*Math.PI,0);dummy.scale.set(.4+Math.random()*1.5,.5+Math.random(),.5+Math.random()*1.2);dummy.updateMatrix();rubble.setMatrixAt(r++,dummy.matrix);
 }
 rubble.count=r;rubble.instanceMatrix.needsUpdate=true;rubble.castShadow=true;rubble.receiveShadow=true;scene.add(rubble);
 // Fine masonry seams and worn parapet coping add scale to the existing architecture.
 const seamMat=new THREE.MeshStandardMaterial({color:0x88765d,roughness:1});
 for(const [x,z,w] of [[-12,-8.05,5],[12,-7.45,5],[-7,6.55,7],[8,6.55,8]]){
  for(let j=0;j<Math.floor(w/.72);j++){
   const seam=new THREE.Mesh(new THREE.BoxGeometry(.018,.025,.035),seamMat);seam.position.set(x-w/2+.36+j*.72,4.18,z-.02);scene.add(seam);
  }
 }
 // Weathered timber grain strips on the visible crate faces.
 const grainMat=new THREE.MeshStandardMaterial({color:0x493522,roughness:1});
 for(const [x,z,w,h,d] of [[-6,-4,1.65,1.25,1.4],[-5.7,-2.8,1.2,1.05,1.1],[1.5,-5.4,1.5,1.25,1.35],[7.7,3.7,1.5,1.15,1.35],[-9,5.4,1.4,1.05,1.25],[3.4,6.3,1.3,1.15,1.25]]){
  for(let j=0;j<3;j++){const line=new THREE.Mesh(new THREE.BoxGeometry(w*.72,.018,.018),grainMat);line.position.set(x,h*(.25+j*.23),z-d/2-.055);scene.add(line);}
 }
}
function build(){
 scene=new THREE.Scene();scene.background=new THREE.Color(0xc9b99b);scene.fog=new THREE.Fog(0xc9b99b,78,175);
 camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.05,260);
 renderer=new THREE.WebGLRenderer({antialias:!mobilePerformance||graphicsPreset==="ultra",powerPreference:"high-performance",precision:"highp",stencil:false});renderer.setSize(innerWidth,innerHeight);mobileScale=mobilePerformance?Math.min(devicePixelRatio,.96):Math.min(devicePixelRatio,1.6);renderer.setPixelRatio(mobileScale);document.body.appendChild(renderer.domElement);renderer.domElement.style.position="fixed";renderer.domElement.style.inset="0";renderer.domElement.style.zIndex="0";renderer.shadowMap.enabled=!mobilePerformance;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=mobilePerformance?1.04:1.08;renderer.useLegacyLights=false;renderer.sortObjects=true;
 scene.add(new THREE.HemisphereLight(0xffedda,0x514b46,mobilePerformance?1.18:1.05));
 const ambientFill=new THREE.AmbientLight(0xffffff,mobilePerformance?.12:.16);scene.add(ambientFill);
 qualitySun=new THREE.DirectionalLight(0xffe2bd,mobilePerformance?2.65:2.85);qualitySun.position.set(-16,28,13);qualitySun.castShadow=!mobilePerformance;qualitySun.shadow.bias=-0.00012;qualitySun.shadow.normalBias=.025;qualitySun.shadow.radius=3;if(!mobilePerformance){qualitySun.shadow.mapSize.set(2048,2048);qualitySun.shadow.camera.left=-28;qualitySun.shadow.camera.right=28;qualitySun.shadow.camera.top=24;qualitySun.shadow.camera.bottom=-24;}scene.add(qualitySun);
 const fill=new THREE.DirectionalLight(0xc9d8e8,mobilePerformance?.48:.58);fill.position.set(12,8,-10);scene.add(fill);const skyFill=new THREE.DirectionalLight(0xffe8cc,.22);skyFill.position.set(0,12,18);scene.add(skyFill);applyGraphicsQuality(graphicsPreset);
 const sandstone=material(0xc6b18c,.98),sandLight=material(0xd8c7a5,.96),sandDark=material(0x927c5e,.98),wood=material(0x755638,.92),woodEdge=material(0x4b3826,.9),metal=material(0x454b49,.72,.35),paint=material(0xa95d45,.9),cloth=material(0x8c8065,.98);
 const stoneTex=detailedSurfaceTexture("#c6b18c","rgba(91,70,47,.20)",1.4,1.2,"stone");
 const lightStoneTex=detailedSurfaceTexture("#d8c7a5","rgba(112,88,59,.18)",1.4,1.2,"stone");
 const darkStoneTex=detailedSurfaceTexture("#927c5e","rgba(48,36,25,.24)",1.2,1,"stone");
 const woodTex=detailedSurfaceTexture("#755638","rgba(38,25,14,.15)",1.1,1.1,"wood");
 sandstone.map=stoneTex;sandstone.bumpMap=stoneTex;sandstone.bumpScale=.075;sandstone.roughness=.96;
 sandLight.map=lightStoneTex;sandLight.bumpMap=lightStoneTex;sandLight.bumpScale=.06;sandLight.roughness=.96;
 sandDark.map=darkStoneTex;sandDark.bumpMap=darkStoneTex;sandDark.bumpScale=.08;sandDark.roughness=.98;
 wood.map=woodTex;wood.bumpMap=mobilePerformance?null:woodTex;wood.bumpScale=mobilePerformance?0:.055;wood.roughness=.9;
 if(mobilePerformance){for(const m of [sandstone,sandLight,sandDark]){m.bumpMap=null;m.bumpScale=0;}}
 const sandTex=canvasTexture("#b6a17e","#c5b28e",7,5);
 const tileTex=tileFloorTexture();
 // Mild anisotropic filtering sharpens ground and wall textures at grazing angles
 // without raising render resolution or enabling expensive mobile shadows.
 const textureAnisotropy=Math.min(graphicsPreset==="ultra"?16:8,renderer.capabilities.getMaxAnisotropy());
 for(const tex of [stoneTex,lightStoneTex,darkStoneTex,woodTex,sandTex,tileTex])tex.anisotropy=textureAnisotropy;
 const floorMat=new THREE.MeshStandardMaterial({color:0xb5a995,map:tileTex,roughness:.94,bumpMap:mobilePerformance?null:sandTex,bumpScale:mobilePerformance?0:.055});
 // BODYCAM-STYLE STONE FORTRESS MAP: long vaulted tunnel, arch choke points,
 // connected side chambers, raised galleries and sloped approaches.
 const floorMat=new THREE.MeshStandardMaterial({color:0xb6a88f,map:tileTex,roughness:.98,bumpMap:mobilePerformance?null:sandTex,bumpScale:mobilePerformance?0:.09});
 if(!mobilePerformance){floorMat.normalMap=deriveNormalMap(tileTex,2.0);floorMat.normalScale.set(.48,.48);}
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(58,50),floorMat);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
 const stoneBlock=material(0xb9a27e,.98),stoneTrim=material(0xd0bd98,.96),stoneShadow=material(0x77634a,1),oldStone=material(0x9b896b,.99),archStone=material(0xc5b18d,.98);
 for(const m of [stoneBlock,stoneTrim,stoneShadow,oldStone,archStone]){
  m.map=detailedSurfaceTexture("#b9a27e","rgba(63,47,31,.26)",2.4,1.8,"stone");
  if(!mobilePerformance){
   m.bumpMap=m.map;m.bumpScale=.075;
   m.normalMap=deriveNormalMap(m.map,3.1);
   m.normalScale.set(.72,.72);
  }
  m.roughness=.98;
 }
 const boundary=(x,y,z,w,h,d,mat=stoneBlock)=>addBox(x,y,z,w,h,d,mat);
 // Outer shell and long interior passage.
 boundary(-28,4.5,0,.8,9,50,stoneBlock);boundary(28,4.5,0,.8,9,50,stoneBlock);
 boundary(0,4.5,-24,56,9,.8,stoneBlock);boundary(0,4.5,24,56,9,.8,stoneBlock);
 // Central vaulted corridor walls and ceiling.
 for(const zc of [-19,-6.5,6.5,19]){
  const len=6;
  boundary(-8.8,4.1,zc,.85,8.2,len,stoneBlock);
  boundary(8.8,4.1,zc,.85,8.2,len,stoneBlock);
 }
 boundary(0,8.25,0,18,1,43,stoneTrim);
 // Broad side chambers give the fight multiple routes instead of a box arena.
 boundary(-26,3.9,-1,1,7.8,28,oldStone);boundary(26,3.9,1,1,7.8,28,oldStone);
 boundary(-17.5,7.8,-1,17,.7,28,stoneTrim);boundary(17.5,7.8,1,17,.7,28,stoneTrim);
 // Openings from the side chambers into the central hall.
 for(const z of [-13,0,13]){
  boundary(-13,2.1,z,.5,4.2,4.8,stoneTrim);boundary(13,2.1,z,.5,4.2,4.8,stoneTrim);
 }
 // Two monumental arch frames. Curved rings are decorative; the side piers and lintels
 // keep the opening readable and the passage collision-safe.
 const makeArch=(z,x,r=3.0)=>{
  const ring=new THREE.Mesh(new THREE.TorusGeometry(r,.42,12,40,Math.PI),archStone);
  ring.rotation.y=Math.PI/2;ring.position.set(x,2.95,z);ring.castShadow=true;ring.receiveShadow=true;scene.add(ring);
  const inner=new THREE.Mesh(new THREE.TorusGeometry(r-.42,.12,8,40,Math.PI),stoneShadow);
  inner.rotation.y=Math.PI/2;inner.position.set(x+(x<0?-.05:.05),2.95,z);scene.add(inner);
  boundary(x,1.8,z-r-.35,.9,3.6,.8,stoneTrim);boundary(x,1.8,z+r+.35,.9,3.6,.8,stoneTrim);
  for(let i=0;i<=16;i++){
   const ang=Math.PI*i/16,zz=z+Math.cos(ang)*r,y=2.95+Math.sin(ang)*r;
   const block=new THREE.Mesh(new THREE.BoxGeometry(.72,.48,.72),stoneTrim);
   block.position.set(x,y,zz);block.rotation.x=ang-Math.PI/2;block.castShadow=true;block.receiveShadow=true;scene.add(block);
  }
 };
 for(const z of [-13,0,13]){makeArch(z,-8.8);makeArch(z,8.8);}
 // Deep tunnel recesses and narrow side doors.
 for(const z of [-18,-3,15]){
  for(const x of [-8.25,8.25]){
   boundary(x,2.15,z,.18,4.3,2.8,stoneShadow);
   boundary(x,4.45,z,.32,.22,3.1,stoneTrim);
   boundary(x,1.1,z,.3,.18,3.1,stoneTrim);
  }
 }
 // Sloped raised route on the left gallery and stepped route on the right.
 const addRamp=(x,z,length,width,height,mat)=>{
  const ramp=new THREE.Mesh(new THREE.BoxGeometry(width,.42,length),mat);
  ramp.position.set(x,height/2,z);ramp.rotation.x=0;ramp.rotation.z=Math.atan2(height,length)*(z<0?-1:1);
  ramp.castShadow=true;ramp.receiveShadow=true;scene.add(ramp);shootableMeshes.push(ramp);
  solidBoxes.push({minX:x-width/2,maxX:x+width/2,minZ:z-length/2,maxZ:z+length/2,bottom:0,top:height});
 };
 addRamp(-18,-9,9,5,2.8,stoneTrim);
 addRamp(18,9,9,5,2.8,stoneTrim);
 for(let i=0;i<7;i++){
  addBox(-21+i*.0,.22+i*.34,-14+i*1.15,3.8,.44+i*.68,1.25,stoneTrim);
  addBox(21-i*.0,.22+i*.34,14-i*1.15,3.8,.44+i*.68,1.25,stoneTrim);
 }
 // Upper galleries, crenellated parapets and overlooks into the main passage.
 addBox(-18,3.05,0,6.2,.55,25,stoneTrim);addBox(18,3.05,0,6.2,.55,25,stoneTrim);
 for(const x of [-20.5,-15.5,15.5,20.5]){
  addBox(x,3.75,0,.35,.85,25,stoneBlock);
  for(const z of [-10,-5,0,5,10])addBox(x,4.35,z,.55,.35,.7,stoneTrim);
 }
 // Low cover, broken masonry, crates and barrels in each chamber.
 const crate=(x,z,w=1.5,h=1.2,d=1.35)=>{
  addBox(x,h/2,z,w,h,d,wood);addBox(x,h+.035,z,w+.06,.07,d+.06,woodEdge);
  for(let k=-1;k<=1;k++)addBox(x+k*w*.3,h*.5,z-d/2-.03,.07,h*.8,.05,woodEdge);
 };
 for(const [x,z] of [[-17,-8],[-21,3],[-15,10],[17,8],[21,-3],[15,-10]])crate(x,z);
 for(const [x,z,w,h,d] of [[-4,-18,4,1.25,1.2],[4,18,4,1.25,1.2],[-4,2,3.4,1.05,1.0],[4,-2,3.4,1.05,1.0]]){
  addBox(x,h/2,z,w,h,d,oldStone);addBox(x,h+.04,z,w+.1,.08,d+.1,stoneTrim);
 }
 for(const [x,z] of [[-22,-12],[-15,13],[22,12],[15,-13],[-5,0],[5,0]]){
  addCylinder(x,.62,z,.42,.42,1.24,metal,16);
  addCylinder(x,.12,z,.45,.45,.12,stoneShadow,16);addCylinder(x,1.23,z,.45,.45,.12,stoneShadow,16);
 }
 // Ceiling ribs, timber braces and inset wall lamps.
 for(let z=-20;z<=20;z+=4){
  addBox(0,7.65,z,18,.22,.38,woodEdge);
  addBox(-8.1,6.1,z,.28,3.4,.28,wood);
  addBox(8.1,6.1,z,.28,3.4,.28,wood);
 }
 for(const [x,z] of [[-8.15,-16],[8.15,-4],[-8.15,8],[8.15,18]]){
  const lamp=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.28,.42,.24),woodEdge);lamp.add(body);
  const glow=new THREE.Mesh(new THREE.BoxGeometry(.18,.22,.16),new THREE.MeshStandardMaterial({color:0xffd58b,emissive:0xffa43b,emissiveIntensity:2.2}));
  glow.position.y=-.12;lamp.add(glow);lamp.position.set(x,4.4,z);scene.add(lamp);
  if(!mobilePerformance){const light=new THREE.PointLight(0xffbd72,1.4,9,2);light.position.set(x*.97,4.2,z);scene.add(light);}
 }
 // Weathered floor seams, scattered chipped stones and debris.
 for(let i=0;i<160;i++){
  const x=(Math.random()-.5)*48,z=(Math.random()-.5)*42;
  const chip=new THREE.Mesh(new THREE.IcosahedronGeometry(.08+Math.random()*.16,0),oldStone);
  chip.position.set(x,.045,z);chip.rotation.set(Math.random(),Math.random()*3,Math.random());chip.scale.y=.35;chip.receiveShadow=true;scene.add(chip);
 }
 // Camera/bodycam visual treatment: warm interior tone and deeper architectural contrast.
 scene.background=new THREE.Color(0x9c8c73);scene.fog=new THREE.Fog(0x9c8c73,58,118);
 makeEnemy(localStorage.getItem("arenaEquipped")||"tung");makeGun();makeKnife();clock=new THREE.Clock();
 addEventListener("resize",resize);addEventListener("keydown",e=>{keys[e.code]=true;if(e.code==="Space")jump();if(e.code==="KeyE")tryOpenChest();if(e.code==="KeyC")toggleCrouch();if(e.code==="KeyG")utilityButtonAction();if(e.code==="KeyQ"||e.code==="Digit2")toggleWeapon();if(e.code==="Digit1")setWeapon("rifle")});addEventListener("keyup",e=>keys[e.code]=false);
 renderer.domElement.addEventListener("click",()=>{if(!matchMedia("(pointer:coarse)").matches)renderer.domElement.requestPointerLock?.()});renderer.domElement.addEventListener("mousedown",e=>{if(e.button===0){e.preventDefault();startFiring()}});
 addEventListener("mouseup",e=>{if(e.button===0)stopFiring()});
 addEventListener("blur",stopFiring);
 document.addEventListener("mousemove",e=>{if(document.pointerLockElement===renderer.domElement){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0022,-1.3,1.3)}});
 // Mobile camera look: listen at document level so HUD/canvas stacking cannot swallow the swipe.
 // Track the look pointer separately from the left joystick and action buttons.
 let lookPointerId=null;
 // Only exclude actual interactive controls, not the entire mobile HUD wrapper.
 // Camera look is available across the whole gameplay view, including the left half
 // and lower play area; the joystick and action buttons keep their own touch input.
 const isControlTarget=t=>!!(t&&t.closest&&t.closest("#stick,#mobile button,#abilityPanel,#lobby,#menu,#settingsPanel,button,input"));
 document.addEventListener("pointerdown",e=>{
  if(!matchMedia("(pointer:coarse)").matches||e.pointerType!=="touch"||!playing)return;
  if(isControlTarget(e.target))return;
  lookPointerId=e.pointerId;touchLook={x:e.clientX,y:e.clientY};
  try{e.target.setPointerCapture?.(e.pointerId)}catch(_){ }
  e.preventDefault();
 },{capture:true});
 document.addEventListener("pointermove",e=>{
  if(lookPointerId!==e.pointerId||e.pointerType!=="touch"||!touchLook)return;
  const dx=e.clientX-touchLook.x,dy=e.clientY-touchLook.y;
  yaw-=dx*.0072;pitch=clamp(pitch-dy*.0072,-1.2,1.2);
  touchLook={x:e.clientX,y:e.clientY};e.preventDefault();
 },{capture:true});
 const endLook=e=>{if(lookPointerId===e.pointerId){lookPointerId=null;touchLook=null}};
 document.addEventListener("pointerup",endLook,{capture:true});
 document.addEventListener("pointercancel",endLook,{capture:true});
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
function makeEnemy(characterId="tung"){
 if(enemy){scene.remove(enemy);enemy.traverse(o=>{if(o.geometry)o.geometry.dispose();});}
 enemy=new THREE.Group();
 const mat=(c,r=.82,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const add=(geo,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;enemy.add(o);return o;};
 const skin=mat(0xc98e68),darkSkin=mat(0x9d674e),black=mat(0x171515),white=mat(0xf6eee1),eye=mat(0x201714),jacket=mat(0x202b38),shirt=mat(0xe9e4d9),gold=mat(0xb58b43,.4,.65),hair=mat(0x29221d),hairLight=mat(0xd7c19a),red=mat(0x9d2525),wood=mat(0xb96b27),woodLight=mat(0xd18a3d),woodDark=mat(0x75401f);
 if(characterId==="tung"){
  const torso=add(new THREE.CylinderGeometry(.34,.39,1.08,18),wood,0,1.05,0);const head=add(new THREE.CylinderGeometry(.31,.34,.68,20),woodLight,0,1.88,0);add(new THREE.SphereGeometry(.31,20,12,0,Math.PI*2,0,Math.PI/2),woodLight,0,2.22,0);
  for(let x of [-.19,.19]){add(new THREE.BoxGeometry(.025,.72,.012),woodDark,x,1.12,-.365).rotation.z=x*.35;add(new THREE.SphereGeometry(.105,16,12),white,x,1.98,-.292,1,.98,.55);add(new THREE.SphereGeometry(.061,14,10),mat(0x8b3e18),x,1.975,-.35,1,1,.55);add(new THREE.SphereGeometry(.032,12,10),eye,x,1.975,-.378,1,1,.5);}
  for(const side of [-1,1]){add(new THREE.CylinderGeometry(.085,.105,.62,12),woodLight,side*.43,1.18,-.015).rotation.z=side*.42;add(new THREE.SphereGeometry(.105,12,10),wood,side*.49,.91,-.12);add(new THREE.CylinderGeometry(.105,.12,.62,12),wood,side*.19,.38,.015).rotation.z=side*.1;add(new THREE.SphereGeometry(.14,12,8),woodLight,side*.2,.095,-.09,1.35,.55,1.8);}
 }else{
  const isModi=characterId==="modi",isTrump=characterId==="trump",isBallerina=characterId==="ballerina";
  const coat=isModi?mat(0x263d32):isTrump?mat(0x202b43):isBallerina?mat(0xe6a8c5):mat(0x24262b);
  const hairMat=isModi?mat(0xeeeeea):isTrump?hairLight:isBallerina?mat(0x3a2018):mat(0x211c1b);
  const shirtMat=isBallerina?mat(0xfff0f5):shirt;
  add(new THREE.CylinderGeometry(.38,.43,1.02,18),coat,0,1.05,0);
  add(new THREE.BoxGeometry(.22,.9,.035),shirtMat,0,1.08,-.39);
  if(!isBallerina){const tie=add(new THREE.BoxGeometry(.105,.57,.045),isTrump?red:isModi?mat(0xb38b55):mat(0x7c1e27),0,1.12,-.425);tie.rotation.z=.02;}
  add(new THREE.CylinderGeometry(.12,.13,.22,12),skin,0,1.66,0);
  add(new THREE.SphereGeometry(.34,24,18),skin,0,2.02,-.015,1,.98,.9);
  // Face features are real 3D meshes, not emoji or flat icons.
  for(const x of [-.13,.13]){add(new THREE.SphereGeometry(.045,12,8),white,x,2.07,-.307,1,.8,.5);add(new THREE.SphereGeometry(.022,10,8),eye,x,2.065,-.337,1,1,.45);add(new THREE.BoxGeometry(.12,.025,.035),hairMat,x,2.145,-.30,1,1,1);}
  add(new THREE.SphereGeometry(.055,10,8),darkSkin,0,1.99,-.34,.8,1,.75);
  add(new THREE.BoxGeometry(.17,.025,.025),darkSkin,0,1.91,-.326);
  if(isModi){add(new THREE.SphereGeometry(.26,18,12),hairMat,0,1.83,-.02,1,.58,.88);add(new THREE.SphereGeometry(.36,18,10),hairMat,0,2.25,.005,1,.28,.92);}
  else if(isTrump){add(new THREE.SphereGeometry(.35,20,12),hairMat,0,2.25,.005,1,.36,1);add(new THREE.SphereGeometry(.19,14,10),hairMat,.2,2.19,-.12,1,.55,1);}
  else if(isBallerina){add(new THREE.SphereGeometry(.13,14,10),hairMat,0,2.38,.02);add(new THREE.SphereGeometry(.10,12,8),hairMat,-.23,2.2,0);add(new THREE.SphereGeometry(.10,12,8),hairMat,.23,2.2,0);add(new THREE.SphereGeometry(.43,16,10),mat(0xf3c4d7),0,.91,0,1,.3,1);}
  else{add(new THREE.SphereGeometry(.35,18,10),hairMat,0,2.24,.01,1,.34,1);add(new THREE.SphereGeometry(.22,16,10),hairMat,0,1.83,-.03,1,.45,.9);}
  for(const side of [-1,1]){add(new THREE.CylinderGeometry(.085,.105,.62,12),coat,side*.43,1.18,-.015).rotation.z=side*.42;add(new THREE.SphereGeometry(.105,12,10),skin,side*.49,.91,-.12);add(new THREE.CylinderGeometry(.105,.12,.62,12),mat(0x262626),side*.19,.38,.015).rotation.z=side*.1;add(new THREE.SphereGeometry(.14,12,8),mat(0x171717),side*.2,.095,-.09,1.35,.55,1.8);}
  if(characterId==="modi"||characterId==="trump"||characterId==="epstein"){
   const portraits={
    modi:"https://upload.wikimedia.org/wikipedia/commons/c/c4/Official_Photograph_of_Prime_Minister_Narendra_Modi_Portrait.png",
    trump:"https://upload.wikimedia.org/wikipedia/commons/5/52/President-Donald-Trump-Official-Presidential-Portrait.png",
    epstein:"https://upload.wikimedia.org/wikipedia/commons/0/0e/Federal_Bureau_of_Prisons_Photograph_of_Jeffrey_Epstein.png"
   };
   const portraitTexture=new THREE.TextureLoader().load(portraits[characterId]);portraitTexture.colorSpace=THREE.SRGBColorSpace;
   const portrait=new THREE.Mesh(new THREE.PlaneGeometry(.48,.57),new THREE.MeshBasicMaterial({map:portraitTexture,side:THREE.DoubleSide}));
   portrait.position.set(0,2.02,-.337);portrait.rotation.y=Math.PI;portrait.renderOrder=3;enemy.add(portrait);
  }
  if(isModi){for(let i=0;i<5;i++)add(new THREE.SphereGeometry(.035,8,6),mat(0xeeeeea),-.14+i*.07,1.82,-.31);}
 }
 enemy.userData.character=characterId;scene.add(enemy);
}
function setEnemyCharacter(characterId){
 const valid=["tung","ballerina","modi","epstein","trump"].includes(String(characterId).toLowerCase())?String(characterId).toLowerCase():"tung";
 if(enemy?.userData.character===valid)return;
 const oldPos=enemy?.position.clone()||new THREE.Vector3();
 const oldRot=enemy?.rotation.y||0;
 const wasVisible=enemy?.visible??true;
 makeEnemy(valid);
 enemy.position.copy(oldPos);enemy.rotation.y=oldRot;enemy.visible=wasVisible;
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
 if(activeDebuff==="knifeOnly"&&kind!=="knife"){toast("KNIFE ONLY — DEBUFF ACTIVE");return;}
 const wasFiring=fireHoldTimer!==null;stopFiring();activeWeapon=kind==="knife"?"knife":"rifle";if(wasFiring)startFiring();
 updateHeldItemVisibility();
 $("am").parentElement.querySelector("small").textContent=activeWeapon==="knife"?"TACTICAL KNIFE":"ASSAULT RIFLE";
 toast(activeWeapon==="knife"?"KNIFE EQUIPPED":"RIFLE EQUIPPED");
}
function toggleWeapon(){setWeapon(activeWeapon==="rifle"?"knife":"rifle")}
function updateHeldItemVisibility(){
 if(gun)gun.visible=!utilityEquipped&&activeWeapon==="rifle";
 if(knife)knife.visible=!utilityEquipped&&activeWeapon==="knife";
 if(utilityMesh)utilityMesh.visible=utilityEquipped;
}
function knifeAttack(){
 if(!playing||over||activeWeapon!=="knife")return;
 const now=performance.now();if(now-lastKnife<520)return;lastKnife=now;
 knifeSwing=.0;knife.rotation.set(-.12,-.12,-.12);knife.userData.swinging=true;
 socket.emit("knifeAttack");
}
let utilityKind="grenade",utilityEquipped=false,utilityMesh=null,lastUtility=0;
function makeUtilityMesh(kind){
 if(utilityMesh&&camera)camera.remove(utilityMesh);
 const group=new THREE.Group();
 if(kind==="grenade"){
  const body=new THREE.Mesh(new THREE.SphereGeometry(.105,16,12),new THREE.MeshStandardMaterial({color:0x315b39,roughness:.72}));
  const cap=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.055,10),new THREE.MeshStandardMaterial({color:0x8b8b83,metalness:.55,roughness:.4}));
  cap.position.y=.105;group.add(body,cap);
 }else{
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.22,16),new THREE.MeshStandardMaterial({color:0xb8c3c9,metalness:.45,roughness:.38}));
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,.035,12),new THREE.MeshStandardMaterial({color:0x30383e,metalness:.5}));
  top.position.y=.125;group.add(body,top);
 }
 group.position.set(.42,-.34,-.72);group.rotation.set(-.2,.25,.12);camera.add(group);utilityMesh=group;
}
function equipUtility(){
 if(!playing||over)return;
 utilityEquipped=true;
 makeUtilityMesh(utilityKind);
 updateHeldItemVisibility();
 $("utilityM").textContent=utilityKind==="grenade"?"NADE ✓":"SMOKE ✓";
 $("utilityM").classList.toggle("smoke",utilityKind==="smoke");
 toast(utilityKind==="grenade"?"FRAG GRENADE EQUIPPED — PRESS FIRE TO THROW":"SMOKE EQUIPPED — PRESS FIRE TO THROW");
}
function utilityButtonAction(){
 if(!playing||over)return;
 if(utilityEquipped)utilityKind=utilityKind==="grenade"?"smoke":"grenade";
 equipUtility();
}
function throwEquippedUtility(){
 if(!utilityEquipped)return false;
 const now=performance.now();if(now-lastUtility<700)return true;lastUtility=now;
 const dir=new THREE.Vector3(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
 socket.emit("throwUtility",{kind:utilityKind,dir:{x:dir.x,y:dir.y,z:dir.z}});
 if(utilityMesh){camera.remove(utilityMesh);utilityMesh=null;}
 utilityEquipped=false;
 utilityKind=utilityKind==="grenade"?"smoke":"grenade";
 $("utilityM").textContent=utilityKind==="grenade"?"NADE":"SMOKE";
 $("utilityM").classList.toggle("smoke",utilityKind==="smoke");
 updateHeldItemVisibility();
 toast(utilityKind==="smoke"?"SMOKE READY TO EQUIP":"FRAG READY TO EQUIP");
 return true;
}
function showUtilityEffect(d){
 if(!scene||!d||!Number.isFinite(d.x)||!Number.isFinite(d.z))return;
 const center=new THREE.Vector3(d.x,Number(d.y)||.5,d.z);
 const group=new THREE.Group();group.position.copy(center);scene.add(group);
 const isSmoke=d.kind==="smoke";
 const particles=[];
 const disposeGroup=()=>{
  scene.remove(group);
  group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});
 };
 if(isSmoke){
  // Large tactical smoke screen: dense overlapping puffs form a broad, tall opaque-looking wall.
  const puffGeo=new THREE.SphereGeometry(1,14,10);
  for(let i=0;i<105;i++){
   const shade=[0x87939b,0xa6afb5,0xc1c7ca,0x737f88][i%4];
   const mat=new THREE.MeshStandardMaterial({color:shade,transparent:true,opacity:0,roughness:1,depthWrite:false});
   const puff=new THREE.Mesh(puffGeo,mat);
   const angle=Math.random()*Math.PI*2;
   const radial=Math.sqrt(Math.random())*3.5;
   const vertical=(Math.random()-.5)*2.3;
   puff.position.set(Math.cos(angle)*radial,vertical,Math.sin(angle)*radial);
   const size=.95+Math.random()*1.45;
   puff.scale.set(size,size*(.85+Math.random()*.5),size);
   group.add(puff);
   particles.push({mesh:puff,mat,angle,radial,vertical,size,phase:Math.random()*.18});
  }
  // A second layer near ground level thickens the screen where players aim.
  for(let i=0;i<24;i++){
   const mat=new THREE.MeshStandardMaterial({color:0x6f7b83,transparent:true,opacity:0,roughness:1,depthWrite:false});
   const puff=new THREE.Mesh(puffGeo,mat);
   const angle=Math.random()*Math.PI*2,radial=Math.random()*4.5;
   puff.position.set(Math.cos(angle)*radial,-.45+Math.random()*.45,Math.sin(angle)*radial);
   const size=1.2+Math.random()*1.4;puff.scale.set(size,.7*size,size);
   group.add(puff);particles.push({mesh:puff,mat,angle,radial,vertical:puff.position.y,size,phase:Math.random()*.15});
  }
  const started=performance.now(),duration=12500;
  const tick=()=>{
   if(!group.parent)return;
   const elapsed=performance.now()-started,p=Math.min(1,elapsed/duration);
   const build=Math.min(1,elapsed/1450);
   const fade=p<.72?1:Math.max(0,1-(p-.72)/.28);
   for(const item of particles){
    const q=Math.max(0,Math.min(1,(build-item.phase)/.82));
    const spread=1+q*1.25;
    item.mesh.position.x=Math.cos(item.angle+q*.12)*item.radial*spread;
    item.mesh.position.z=Math.sin(item.angle+q*.12)*item.radial*spread;
    item.mesh.position.y=item.vertical+q*(item.phase<.1?.85:.35)+Math.sin(elapsed*.0012+item.phase*20)*.10;
    const grow=item.size*(.82+q*.52);
    item.mesh.scale.set(grow,grow*(item.phase<.1?1.05:.9),grow);
    item.mat.opacity=(item.phase<.1?.43:.38)*q*fade;
   }
   if(p>=1){disposeGroup();return;}
   requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
 }else{
  // Large fireball with a hot core, rolling orange shell, shockwave and flying embers.
  const addSphere=(radius,color,opacity)=>{
   const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
   const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,22,16),mat);group.add(mesh);return {mesh,mat};
  };
  const core=addSphere(.9,0xfff4bf,1);
  const fire=addSphere(1.65,0xff7a18,.95);
  const outer=addSphere(2.15,0xb92d0b,.78);
  const smoke=addSphere(2.45,0x43352e,.36);
  const ringMat=new THREE.MeshBasicMaterial({color:0xffc16b,transparent:true,opacity:.95,side:THREE.DoubleSide,depthWrite:false});
  const ring=new THREE.Mesh(new THREE.RingGeometry(.65,1.05,48),ringMat);ring.rotation.x=-Math.PI/2;ring.position.y=-.25;group.add(ring);
  const sparksGeo=new THREE.SphereGeometry(.075,7,6);
  for(let i=0;i<42;i++){
   const mat=new THREE.MeshBasicMaterial({color:i%3===0?0xfff0ad:(i%3===1?0xffa02c:0xff4b12),transparent:true,opacity:1});
   const spark=new THREE.Mesh(sparksGeo,mat);
   const a=Math.random()*Math.PI*2,up=.5+Math.random()*2.2,speed=2.5+Math.random()*7;
   group.add(spark);particles.push({mesh:spark,mat,vx:Math.cos(a)*speed,vy:up,vz:Math.sin(a)*speed});
  }
  const started=performance.now(),duration=1500;
  const tick=()=>{
   if(!group.parent)return;
   const elapsed=performance.now()-started,p=Math.min(1,elapsed/duration),t=elapsed/1000;
   const pulse=1+Math.sin(elapsed*.035)*.07;
   core.mesh.scale.setScalar((.9+p*3.0)*pulse);core.mat.opacity=Math.max(0,1-p*1.9);
   fire.mesh.scale.setScalar(1+p*3.3);fire.mat.opacity=Math.max(0,.95-p*1.25);
   outer.mesh.scale.setScalar(1+p*3.8);outer.mat.opacity=Math.max(0,.78-p*1.0);
   smoke.mesh.scale.set(1+p*4.4,1+p*3.3,1+p*4.4);smoke.mat.opacity=Math.max(0,.36-p*.42);
   ring.scale.setScalar(1+p*11);ringMat.opacity=Math.max(0,.95-p);
   for(const item of particles){
    item.mesh.position.x=item.vx*t;
    item.mesh.position.y=item.vy*t-4.2*t*t;
    item.mesh.position.z=item.vz*t;
    item.mat.opacity=1-p;
   }
   if(p>=1){disposeGroup();return;}
   requestAnimationFrame(tick);
  };requestAnimationFrame(tick);
 }
}function resize(){if(!camera)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function jump(){if(activeDebuff==="noJump"){toast("NO JUMP — DEBUFF ACTIVE");return;}if(grounded&&playing&&!over&&!crouched){vy=7.2;grounded=false}}
function toggleCrouch(){
 if(!playing||over)return;
 crouched=!crouched;
 const b=$("crouchM");if(b){b.classList.toggle("active",crouched);b.textContent=crouched?"STAND":"CROUCH";}
}
function reload(){if(reloading||ammo===30||reserve<=0)return;reloading=true;setTimeout(()=>{let n=Math.min(30-ammo,reserve);ammo+=n;reserve-=n;reloading=false;updateAmmo()},1200)}
function updateAmmo(){$("am").textContent=ammo;$("res").textContent=reserve}
function bulletTracer(origin, direction, length=34, color=0xffc66e){
 // Bright, short-lived tracer so every shot is visible to both players.
 const dir=direction.clone().normalize(),end=origin.clone().addScaledVector(dir,length),mid=origin.clone().add(end).multiplyScalar(.5);
 const core=new THREE.Mesh(new THREE.CylinderGeometry(.012,.012,length,mobilePerformance?4:6),new THREE.MeshBasicMaterial({color:0xfff4c4}));
 core.position.copy(mid);core.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);scene.add(core);
 if(mobilePerformance){setTimeout(()=>{scene.remove(core);core.geometry.dispose();core.material.dispose()},75);return;}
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
 for(let i=0;i<(mobilePerformance?3:7);i++){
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
 setTimeout(()=>{scene.remove(mark);mark.geometry.dispose();mark.material.dispose()},mobilePerformance?1800:9000);
}
function startFiring(){
 if(fireHoldTimer!==null)return;
 if(utilityEquipped){throwEquippedUtility();return;}
 shoot();
 fireHoldTimer=setInterval(()=>shoot(),activeWeapon==="knife"?520:(fireRateBonus?80:125)*(activeDebuff==="slowTrigger"?1.25:1));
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
 ammo--;updateAmmo();socket.emit("move",{x:pos.x,y:groundY,z:pos.z,yaw:yaw+recoilYaw,pitch:clamp(pitch+recoilPitch,-1.3,1.3)});socket.emit("shoot");
 applyRifleRecoil();
 muzzle.visible=true;muzzle.scale.setScalar(1.1+Math.random()*.8);muzzle.material.color.setHex(Math.random()>.5?0xffd27a:0xfff0b0);
 setTimeout(()=>{if(muzzle)muzzle.visible=false},105);
 const shotYaw=yaw+recoilYaw,shotPitch=clamp(pitch+recoilPitch,-1.3,1.3);const d=new THREE.Vector3(-Math.sin(shotYaw)*Math.cos(shotPitch),Math.sin(shotPitch),-Math.cos(shotYaw)*Math.cos(shotPitch));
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
 marker.textContent=didHit?"✕":"";
 marker.classList.toggle("miss",false);
 marker.classList.toggle("hide",!didHit);
 if(shotFeedbackTimer)clearTimeout(shotFeedbackTimer);
 shotFeedbackTimer=setTimeout(()=>{reticle.classList.remove("confirmed");marker.classList.add("hide");},didHit?420:90);
}
function enter(d){
 room=d.code;me=socket.id;playing=false;over=false;foe=null;const selectedCharacter=localStorage.getItem("arenaEquipped")||"tung";socket.emit("setCharacter",{character:selectedCharacter});
 $("menu").classList.add("hide");$("hud").classList.add("hide");$("lobby").classList.remove("hide");
 $("lobbyCode").textContent=room;
 $("lobbyStatus").textContent=(d.players&&d.players.length>=2)?"Opponent found! Starting match...":"Waiting for another player to join...";
 $("room").textContent="ROOM "+room;
}
window.__arenaEnter=enter;
$("copyCode").onclick=async()=>{
 let copied=false;
 try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(room);copied=true;}}catch(e){}
 if(!copied){
  const field=document.createElement("textarea");field.value=room;field.setAttribute("readonly","");field.style.position="fixed";field.style.opacity="0";field.style.left="-9999px";document.body.appendChild(field);field.select();
  try{copied=document.execCommand("copy");}catch(e){}field.remove();
 }
 if(copied){$("copyCode").textContent="COPIED!";$("lobbyStatus").textContent="Room code "+room+" copied. Share it with your friend.";setTimeout(()=>$("copyCode").textContent="COPY ROOM CODE",1600);}
 else{$("lobbyStatus").textContent="Copy failed. Your room code is: "+room+" (select the code above and copy it).";}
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
function applyGraphicsQuality(preset){
 graphicsPreset=preset||"auto";localStorage.setItem("arenaGraphicsQuality",graphicsPreset);
 if(!renderer)return;
 const dpr=Math.min(window.devicePixelRatio||1,2);
 const profiles={
  auto:{scale:mobilePerformance?Math.min(dpr,.96):Math.min(dpr,1.6),shadows:!mobilePerformance,shadowSize:1024,exposure:mobilePerformance?1.08:1.08,adaptive:mobilePerformance},
  performance:{scale:Math.min(dpr,.72),shadows:false,shadowSize:512,exposure:1.04,adaptive:false},
  balanced:{scale:Math.min(dpr,1.0),shadows:false,shadowSize:1024,exposure:1.06,adaptive:false},
  high:{scale:Math.min(dpr,1.4),shadows:true,shadowSize:2048,exposure:1.04,adaptive:false},
  ultra:{scale:Math.min(dpr,2.0),shadows:true,shadowSize:4096,exposure:1.0,adaptive:false}
 };
 const q=profiles[graphicsPreset]||profiles.auto;
 mobileScale=q.scale;
 renderer.setPixelRatio(mobileScale);renderer.setSize(innerWidth,innerHeight,false);
 renderer.shadowMap.enabled=q.shadows;
 if(qualitySun){qualitySun.castShadow=q.shadows;qualitySun.shadow.mapSize.set(q.shadowSize,q.shadowSize);qualitySun.shadow.camera.left=graphicsPreset==="ultra"?-24:-28;qualitySun.shadow.camera.right=graphicsPreset==="ultra"?24:28;qualitySun.shadow.camera.top=graphicsPreset==="ultra"?21:24;qualitySun.shadow.camera.bottom=graphicsPreset==="ultra"?-21:-24;qualitySun.shadow.camera.near=.5;qualitySun.shadow.camera.far=75;qualitySun.shadow.camera.updateProjectionMatrix();qualitySun.shadow.needsUpdate=true;}
 renderer.toneMappingExposure=q.exposure;
 scene?.traverse?.(o=>{const mats=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);for(const m of mats){for(const key of ["map","normalMap","roughnessMap","bumpMap"]){const t=m[key];if(t&&"anisotropy" in t)t.anisotropy=graphicsPreset==="ultra"?Math.min(renderer.capabilities.getMaxAnisotropy(),16):graphicsPreset==="high"?Math.min(renderer.capabilities.getMaxAnisotropy(),4):1;}}});
 if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;
}
window.addEventListener("arenaGraphicsQuality",e=>applyGraphicsQuality(e.detail));
function animate(){requestAnimationFrame(animate);if(!renderer)return;const rawDt=clock.getDelta();let dt=Math.min(rawDt,.05);if(mobilePerformance&&graphicsPreset==="auto"){mobileFrameCost+=rawDt;mobileFrameSamples++;if(performance.now()-mobileQualityCheck>1800&&mobileFrameSamples>20){const avg=mobileFrameCost/mobileFrameSamples;let next=mobileScale;if(avg>.022)next=Math.max(.60,mobileScale-.08);else if(avg<.017)next=Math.min(Math.min(devicePixelRatio,1.0),mobileScale+.035);if(Math.abs(next-mobileScale)>.015){mobileScale=next;renderer.setPixelRatio(mobileScale);renderer.setSize(innerWidth,innerHeight,false)}mobileFrameCost=0;mobileFrameSamples=0;mobileQualityCheck=performance.now();}}if(playing&&!over)move(dt);
 recoil=Math.max(0,recoil-dt*2.8);recoilPitch=Math.max(0,recoilPitch-dt*(crouched?1.05:.72));recoilYaw=THREE.MathUtils.damp(recoilYaw,0,crouched?5.8:3.8,dt);if(performance.now()-lastRifleShot>700)recoilShot=0;updateBlood(dt);updateChestProximity();
 if(gun){gun.rotation.x=THREE.MathUtils.damp(gun.rotation.x,recoil*.12,18,dt);gun.position.y=gunBaseY+Math.sin(walkTime)*Math.min(.018,velocity.length()*.002);gun.position.z=gunBaseZ+recoil*.045;}
 if(knife){if(knife.userData.swinging){knifeSwing=Math.min(1,knifeSwing+dt*5.2);knife.rotation.z=-Math.sin(knifeSwing*Math.PI)*1.05;knife.rotation.x=-.12-Math.sin(knifeSwing*Math.PI)*.9;if(knifeSwing>=1){knife.userData.swinging=false;knife.rotation.set(-.12,-.12,-.12);}}knife.position.y=-.34+Math.sin(walkTime)*Math.min(.012,velocity.length()*.0015);}
 camera.position.set(pos.x,eyeHeight,pos.z);camera.rotation.order="YXZ";camera.rotation.y=yaw+recoilYaw;camera.rotation.x=clamp(pitch+recoilPitch,-1.3,1.3);if(enemy&&enemy.visible){enemy.position.x=THREE.MathUtils.damp(enemy.position.x,remoteTarget.x,14,dt);enemy.position.y=THREE.MathUtils.damp(enemy.position.y,remoteTarget.y||0,14,dt);enemy.position.z=THREE.MathUtils.damp(enemy.position.z,remoteTarget.z,14,dt);enemy.rotation.y=THREE.MathUtils.damp(enemy.rotation.y,remoteTarget.yaw,14,dt)}renderer.render(scene,camera);}
function overlapsSolid(x,z,feet){
 const r=.38,head=feet+1.8;
 return solidBoxes.find(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ&&head>b.bottom+.02&&feet<b.top-.04);
}
function move(dt){
 let f=(keys.KeyW?1:0)-(keys.KeyS?1:0)-stick.y;
 let s=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x;
 let inputLen=Math.hypot(f,s);if(inputLen>1){f/=inputLen;s/=inputLen}
 const sprint=!crouched&&!!(keys.ShiftLeft||keys.ShiftRight),maxSpeed=(crouched?3.35:(sprint?9.0:6.5))*(1+speedBonus)*(activeDebuff==="heavyLegs"?.8:1);
 const accel=grounded?32:12,drag=grounded?23:3.2;
 const targetX=(-Math.sin(yaw)*f+Math.cos(yaw)*s)*maxSpeed;
 const targetZ=(-Math.cos(yaw)*f-Math.sin(yaw)*s)*maxSpeed;
 if(inputLen>.01){velocity.x=THREE.MathUtils.damp(velocity.x,targetX,accel,dt);velocity.y=THREE.MathUtils.damp(velocity.y,targetZ,accel,dt);}
 else {velocity.x=THREE.MathUtils.damp(velocity.x,0,drag,dt);velocity.y=THREE.MathUtils.damp(velocity.y,0,drag,dt);}
 // Resolve X and Z separately so the player slides along solid crates and barriers.
 const nx=clamp(pos.x+velocity.x*dt,-34.2,34.2),nz=clamp(pos.z+velocity.y*dt,-25.2,25.2);
 const tryStep=(tx,tz)=>{
   if(!overlapsSolid(tx,tz,groundY))return true;
   // Automatically climb individual stair blocks and low ledges instead of treating
   // every stair as a vertical wall. Taller obstacles still require jumping/stairs.
   let rise=groundY;
   for(const b of solidBoxes){
     if(tx+.32>b.minX&&tx-.32<b.maxX&&tz+.32>b.minZ&&tz-.32<b.maxZ&&
        b.top>groundY+.03&&b.top<=groundY+.58&&groundY>=b.bottom-.08){
       rise=Math.max(rise,b.top);
     }
   }
   if(rise>groundY&&rise<=groundY+.58&&!overlapsSolid(tx,tz,rise)){
     groundY=rise;vy=0;grounded=true;return true;
   }
   return false;
 };
 if(tryStep(nx,pos.z)){pos.x=nx;}else velocity.x=0;
 if(tryStep(pos.x,nz)){pos.z=nz;}else velocity.y=0;
 const oldGround=groundY;vy-=19*dt;groundY+=vy*dt;
 if(groundY<0){groundY=0;vy=0;grounded=true;}
 else grounded=false;
 // Land on top of crates/barriers when descending; jumping lets the player climb onto them.
 if(vy<=0){let landing=0;for(const b of solidBoxes){if(pos.x+.32>b.minX&&pos.x-.32<b.maxX&&pos.z+.32>b.minZ&&pos.z-.32<b.maxZ&&oldGround>=b.top-.12&&groundY<=b.top){landing=Math.max(landing,b.top);}}if(landing>groundY){groundY=landing;vy=0;grounded=true;}}
 eyeHeight=THREE.MathUtils.damp(eyeHeight,groundY+(crouched?1.08:1.62),16,dt);
 if(inputLen>.01)walkTime+=dt*(sprint?13:9);else walkTime*=Math.max(0,1-dt*8);
 const now=performance.now();if(now-lastMove>(mobilePerformance?33:40)){socket.emit("move",{x:pos.x,y:groundY,z:pos.z,yaw:yaw+recoilYaw,pitch:clamp(pitch+recoilPitch,-1.3,1.3)});lastMove=now;}
}
function showAbilityChoices(d){
 $("abilityPanel").querySelector("h1").innerHTML="CHOOSE <b>ABILITY</b>";playing=false;over=false;selectedAbility=null;selectedDebuff=null;const panel=$("abilityPanel"),choices=$("abilityChoices");choices.innerHTML="";
 $("abilityRound").textContent="ROUND "+d.round;
 const visuals={vitality:{icon:"✚",type:"SURVIVAL",boost:"+30 HP",detail:"Raise your maximum health to 230 for this round.",tone:"mint"},power:{icon:"⌁",type:"WEAPON",boost:"+10 DMG",detail:"Add 10 damage to every bullet that hits.",tone:"amber"},swift:{icon:"➤",type:"MOBILITY",boost:"+15%",detail:"Move 15% faster to outmaneuver your rival.",tone:"blue"},magazine:{icon:"▤",type:"SUPPORT",boost:"+10 AMMO",detail:"Start this round with 10 extra reserve bullets.",tone:"violet"},rapidfire:{icon:"»",type:"WEAPON",boost:"+35% FIRE RATE",detail:"Shoot faster while holding FIRE. More bullets per second this round.",tone:"amber"}};
 d.choices.forEach((a,i)=>{const v=visuals[a.id]||{icon:"✦",type:"TACTICAL",boost:"UPGRADE",detail:a.description,tone:"mint"};const b=document.createElement("button");b.className="abilityCard tone-"+v.tone;b.innerHTML=`<span class="abilityIndex">0${i+1} / ROUND UPGRADE</span><span class="abilityArt" aria-hidden="true">${v.icon}</span><span class="abilityType">${v.type}</span><strong>${a.name}</strong><span class="abilityBoost">${v.boost}</span><span class="abilityDescription">${v.detail}</span><span class="abilitySelect">SELECT ABILITY</span>`;b.onclick=()=>{if(selectedAbility)return;selectedAbility=a.id;choices.querySelectorAll("button").forEach(x=>x.disabled=true);b.classList.add("chosen");b.querySelector(".abilitySelect").textContent="SELECTED ✓";$("abilityStatus").textContent="Loadout locked. Waiting for opponent...";socket.emit("chooseAbility",{ability:a.id});};choices.appendChild(b);});
 panel.classList.remove("hide");
}
function showDebuffChoices(d){
 playing=false;over=false;selectedDebuff=null;const panel=$("abilityPanel"),choices=$("abilityChoices");choices.innerHTML="";$("abilityPanel").querySelector("h1").innerHTML="CHOOSE <b>DEBUFF</b>";$("abilityRound").textContent="ROUND "+d.round+" / PICK A DEBUFF FOR YOUR OPPONENT";$("abilityStatus").textContent="Choose one disadvantage to apply to your opponent this round.";
 const visuals={knifeOnly:["🔪","WEAPON LOCK","KNIFE ONLY"],heavyLegs:["⚓","MOBILITY","-20% SPEED"],ammoTax:["▤","AMMO","-15 AMMO"],fragile:["♡","SURVIVAL","-30 HP"],weakShots:["⌁","WEAPON","-10 DAMAGE"],slowTrigger:["◷","WEAPON","-25% FIRE RATE"],shortRange:["⇢","RANGE","35M RANGE"],noJump:["⬇","MOVEMENT","NO JUMP"],bluntKnife:["⚔","MELEE","-20 DAMAGE"]};
 d.choices.forEach((a,i)=>{const v=visuals[a.id]||["✦","TACTICAL","DEBUFF"];const b=document.createElement("button");b.className="abilityCard tone-amber";b.innerHTML=`<span class="abilityIndex">0${i+1} / OPPONENT DEBUFF</span><span class="abilityArt" aria-hidden="true">${v[0]}</span><span class="abilityType">${v[1]}</span><strong>${a.name}</strong><span class="abilityBoost">${v[2]}</span><span class="abilityDescription">${a.description}</span><span class="abilitySelect">SELECT DEBUFF</span>`;b.onclick=()=>{if(selectedDebuff)return;selectedDebuff=a.id;choices.querySelectorAll("button").forEach(x=>x.disabled=true);b.classList.add("chosen");b.querySelector(".abilitySelect").textContent="SELECTED ✓";$("abilityStatus").textContent="Debuff locked. Waiting for opponent...";socket.emit("chooseDebuff",{debuff:a.id});};choices.appendChild(b);});panel.classList.remove("hide");
}
function clearPirateChests(){
 for(const c of chestMeshes){if(scene)scene.remove(c.group);c.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();}});}
 chestMeshes=[];nearChest=null;$("chestPrompt")?.classList.add("hide");$("openChestM")?.classList.add("hide");
}
function buildPirateChests(list=[]){
 clearPirateChests();
 const wood=material(0x6b3f1d,.72),gold=material(0xd9a441,.38,.65),dark=material(0x24170e,.9);
 for(const data of list){
  const group=new THREE.Group();group.position.set(data.x,0,data.z);
  const base=new THREE.Mesh(new THREE.BoxGeometry(1.05,.62,.72),wood);base.position.y=.43;base.castShadow=true;base.receiveShadow=true;group.add(base);
  const lid=new THREE.Mesh(new THREE.BoxGeometry(1.1,.18,.78),wood);lid.position.set(0,.82,0);lid.castShadow=true;group.add(lid);
  const band=new THREE.Mesh(new THREE.BoxGeometry(1.12,.12,.80),gold);band.position.y=.56;group.add(band);
  const lock=new THREE.Mesh(new THREE.BoxGeometry(.16,.22,.06),gold);lock.position.set(0,.53,.4);group.add(lock);
  for(const x of [-.38,.38]){const trim=new THREE.Mesh(new THREE.BoxGeometry(.08,.64,.82),gold);trim.position.set(x,.44,0);group.add(trim);}
  const keyhole=new THREE.Mesh(new THREE.BoxGeometry(.045,.11,.025),dark);keyhole.position.set(0,.52,.44);group.add(keyhole);
  const glow=new THREE.PointLight(0xffc45a,.35,3);glow.position.y=1.1;group.add(glow);
  scene.add(group);chestMeshes.push({id:data.id,x:data.x,z:data.z,group,opened:false});
 }
}
function tryOpenChest(){if(!playing||!nearChest)return;socket.emit("openChest",{id:nearChest.id});$("chestPrompt").textContent="OPENING CHEST...";const b=$("openChestM");if(b)b.disabled=true;}
function updateChestProximity(){
 const prompt=$("chestPrompt"),button=$("openChestM");if(!prompt||!button)return;
 if(!playing||!chestMeshes.length){nearChest=null;prompt.classList.add("hide");button.classList.add("hide");return;}
 let nearest=null,dist=999;for(const c of chestMeshes){if(c.opened)continue;const d=Math.hypot(pos.x-c.x,pos.z-c.z);if(d<dist){dist=d;nearest=c;}}
 nearChest=dist<=3.2?nearest:null;const show=!!nearChest;prompt.classList.toggle("hide",!show);prompt.textContent=show?"PRESS E / TAP OPEN CHEST":"";button.classList.toggle("hide",!show);if(!show)button.disabled=false;
}
function roundStart(d){
 $("abilityPanel").querySelector("h1").innerHTML="CHOOSE <b>ABILITY</b>";
 if(!renderer)build();buildPirateChests(d.chests||[]);
 $("abilityPanel").classList.add("hide");$("lobby").classList.add("hide");$("hud").classList.remove("hide");playing=true;over=false;crouched=false;$("crouchM").classList.remove("active");$("crouchM").textContent="CROUCH";
 let a=d.players.find(p=>p.id===me),b=d.players.find(p=>p.id!==me);
 if(a){
   pos.set(a.x,0,a.z);
   // Spawn safety: never start inside a crate, stair, wall or raised platform.
   if(overlapsSolid(pos.x,pos.z,0)){
     const candidates=[[a.x,a.z+3],[a.x,a.z-3],[a.x+3,a.z],[a.x-3,a.z],[a.x+4,a.z+4],[a.x-4,a.z-4]];
     const safe=candidates.find(([sx,sz])=>!overlapsSolid(sx,sz,0));
     if(safe)pos.set(safe[0],0,safe[1]);
   }
   groundY=0;velocity.set(0,0);vy=0;grounded=true;yaw=a.yaw;eyeHeight=1.62;maxHp=a.maxHp||200;damageBonus=a.damageBonus||0;speedBonus=a.speedBonus||0;fireRateBonus=a.fireRateBonus||0;activeDebuff=a.debuff||null;if(activeDebuff==="fragile")maxHp=170;health(me,maxHp);}
 if(b){foe=b.id;Object.assign(remote,b);Object.assign(remoteTarget,{x:b.x,y:b.y||0,z:b.z,yaw:b.yaw});health(b.id,b.hp);if(enemy){setEnemyCharacter(b.character||"tung");enemy.position.set(b.x,b.y||0,b.z);enemy.visible=true;}}
 $("round").textContent="ROUND "+d.round;$("state").textContent="FIGHT!";ammo=30;reserve=Math.max(0,120+(a?.extraAmmo||0)-(activeDebuff==="ammoTax"?15:0));activeWeapon=activeDebuff==="knifeOnly"?"knife":"rifle";if(gun)gun.visible=activeWeapon==="rifle";if(knife)knife.visible=activeWeapon==="knife";$("am").parentElement.querySelector("small").textContent=activeWeapon==="knife"?"TACTICAL KNIFE":"ASSAULT RIFLE";updateAmmo();toast(activeDebuff?"OPPONENT DEBUFF: "+activeDebuff.replace(/[A-Z]/g,m=>" "+m).toUpperCase():"ROUND "+d.round+" — FIGHT!");
}
function updateAppViewport(){const h=window.visualViewport?.height||window.innerHeight;document.documentElement.style.setProperty("--app-height",`${Math.round(h)}px`);}
updateAppViewport();window.addEventListener("resize",updateAppViewport);window.visualViewport?.addEventListener("resize",updateAppViewport);
async function requestMobileLandscape(){
 if(!matchMedia("(pointer:coarse)").matches)return;
 // Browsers that support orientation locking generally require a user gesture and fullscreen.
 try{if(!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen({navigationUI:"hide"});}catch(e){}
 try{await screen.orientation?.lock?.("landscape");}catch(e){}
}
function setRoomActionBusy(busy,message){
 const createButton=$("create"),joinButton=$("join");
 createButton.disabled=busy;joinButton.disabled=busy;
 createButton.textContent=busy?"CONNECTING...":"CREATE ROOM";
 $("status").textContent=message;
}
socket.on("connect",()=>{if($("status"))$("status").textContent="Connected. Create a room or join with a code.";});
socket.on("connect_error",err=>{setRoomActionBusy(false,"Connection failed: "+(err?.message||"Server unavailable")+". Refresh and try again.");});
function requestRoomAction(eventName,payload){
 setRoomActionBusy(true,"Connecting to the game server...");
 requestMobileLandscape();
 if(!socket.connected)socket.connect();
 const send=()=>{
  setRoomActionBusy(true,"Creating your room...");
  socket.timeout(10000).emit(eventName,payload,(err,r)=>{
   if(err){setRoomActionBusy(false,"The server did not respond. The game server may be waking up; wait a few seconds and try again.");return;}
   if(!r?.ok){setRoomActionBusy(false,r?.message||"Could not create room. Please try again.");return;}
   setRoomActionBusy(false,"Room created.");
   enter(r);
  });
 };
 if(socket.connected){send();return;}
 let finished=false;
 const onConnect=()=>{if(finished)return;finished=true;socket.off("connect_error",onError);send();};
 const onError=()=>{if(finished)return;finished=true;socket.off("connect",onConnect);setRoomActionBusy(false,"Could not connect to the server. Check that Render is Live, then try again.");};
 socket.once("connect",onConnect);socket.once("connect_error",onError);
 setTimeout(()=>{if(finished)return;finished=true;socket.off("connect",onConnect);socket.off("connect_error",onError);setRoomActionBusy(false,"Connection timed out. The server may be asleep or unavailable; try again in a moment.");},12000);
}

socket.on("roomState",d=>{let b=d.players.find(p=>p.id!==me);if(b){foe=b.id;Object.assign(remote,b);if(enemy)setEnemyCharacter(b.character||"tung")}let w=d.wins||{};$("wins").textContent=w[me]||0;$("ewins").textContent=b?(w[b.id]||0):0;if(!$("lobby").classList.contains("hide"))$("lobbyStatus").textContent=b?"Opponent found! Starting match...":"Waiting for another player to join..."});
socket.on("abilityDraft",showAbilityChoices);socket.on("debuffDraft",showDebuffChoices);socket.on("roundStart",roundStart);socket.on("chestOpened",d=>{const c=chestMeshes.find(x=>x.id===d.id);if(c){c.opened=true;c.group.visible=false;}if(d.openerId===me&&!d.pirateToken)toast("CHEST OPENED — NO TOKEN");const b=$("openChestM");if(b)b.disabled=false;});socket.on("pirateToken",()=>toast("🏴‍☠️ PIRATE TOKEN! OPPONENT LOSES 1 ROUND!"));socket.on("scoreUpdate",d=>{if(d.wins){$("wins").textContent=d.wins[me]||0;$("ewins").textContent=d.wins[foe]||0;}});socket.on("opponentLeft",()=>{playing=false;over=false;foe=null;$("hud").classList.add("hide");$("lobby").classList.remove("hide");$("lobbyStatus").textContent="Your opponent left. Waiting for another player to join...";});socket.on("playerMoved",p=>{if(p.id===foe){remoteTarget.x=p.x;remoteTarget.y=p.y||0;remoteTarget.z=p.z;remoteTarget.yaw=p.yaw;remote.pitch=p.pitch;}});
socket.on("damage",d=>{health(d.targetId,d.hp);if(d.shooterId===me){
  shotFeedback(true);
  if(d.headshot)toast("✦ HEADSHOT  -"+d.damage+" HP");
  else if(d.hp===0)toast("ELIMINATION  -"+d.damage+" HP");
  else toast("HIT CONFIRMED  -"+d.damage+" HP");
 }if(d.targetId===me){damageFlash();toast("TAKEN: -"+d.damage+" HP")}});
socket.on("knifeHit",d=>{if(d.attackerId===me){if(d.hit){shotFeedback(true);toast("KNIFE HIT - 55 DAMAGE")}else toast("OUT OF RANGE")}});socket.on("shotFired",d=>{if(d.shooterId===me){shotFeedback(!!d.hit);if(d.hit&&foe){const p=remoteTarget||remote;bloodBurst({x:p.x,y:1.25,z:p.z});}return;}const o=new THREE.Vector3(d.origin.x,d.origin.y,d.origin.z),v=new THREE.Vector3(d.dir.x,d.dir.y,d.dir.z);bulletTracer(o,v,34,0xff8b45);bulletImpact(o,v)});
socket.on("gameCoinsAwarded",d=>{
 const amount=Math.max(0,Number(d?.amount)||0);
 if(!amount)return;
 const balance=Number(localStorage.getItem("arenaCoins")||0)+amount;
 localStorage.setItem("arenaCoins",String(balance));
 const coinEl=document.getElementById("coinBalance");if(coinEl)coinEl.textContent=balance;
 toast("+"+amount+" COINS — GAME REWARD!");
});
socket.on("roundOver",d=>{playing=false;over=true;$("wins").textContent=d.wins[me]||0;$("ewins").textContent=d.wins[foe]||0;let won=d.winnerId===me;toast(d.matchWinner?(won?"MATCH WON!":"MATCH LOST"):(won?"ROUND WON!":"ROUND LOST"));$("state").textContent=d.matchWinner?(won?"VICTORY":"DEFEAT"):"NEXT ROUND"});
socket.on("opponentLeft",()=>{playing=false;over=true;if(enemy)enemy.visible=false;foe="";$("state").textContent="OPPONENT LEFT";toast("Opponent disconnected")});
const fireButton=$("fire");
fireButton.addEventListener("pointerdown",e=>{e.preventDefault();fireButton.setPointerCapture?.(e.pointerId);startFiring()});
for(const ev of ["pointerup","pointercancel","lostpointercapture"])fireButton.addEventListener(ev,stopFiring);
$("jump").addEventListener("pointerdown",e=>{e.preventDefault();jump()});$("openChestM").addEventListener("pointerdown",e=>{e.preventDefault();tryOpenChest()});$("crouchM").addEventListener("pointerdown",e=>{e.preventDefault();toggleCrouch()});const knifeButton=$("knifeM");knifeButton.addEventListener("pointerdown",e=>{e.preventDefault();toggleWeapon()});
$("utilityM").addEventListener("pointerdown",e=>{e.preventDefault();utilityButtonAction()});
socket.on("utilityEffect",d=>showUtilityEffect(d));
let st=$("stick"),nub=$("nub"),sid=null;st.addEventListener("pointerdown",e=>{sid=e.pointerId;st.setPointerCapture(sid);stickAt(e)});st.addEventListener("pointermove",e=>{if(e.pointerId===sid)stickAt(e)});function stickAt(e){let r=st.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,l=Math.hypot(x,y),m=36;if(l>m){x=x/l*m;y=y/l*m}stick.set(x/m,y/m);nub.style.transform=`translate(${x}px,${y}px)`}function reset(){sid=null;stick.set(0,0);nub.style.transform="translate(0,0)"}st.addEventListener("pointerup",reset);st.addEventListener("pointercancel",reset);

socket.on("draftWaiting",d=>{
 $("lobby").classList.add("hide");$("abilityPanel").classList.remove("hide");
 $("abilityPanel").querySelector("h1").textContent="WAITING FOR OPPONENT";
 $("abilityChoices").innerHTML="";$("abilityStatus").textContent=d?.message||"Your opponent is choosing.";
});
if(window.__arenaPendingRoom){
 const pending=window.__arenaPendingRoom;window.__arenaPendingRoom=null;
 window.__arenaEnter(pending);socket.emit("resumeRoom");
}
