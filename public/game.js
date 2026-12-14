import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

const socket = io();
const menu = document.getElementById("menu"), hud = document.getElementById("hud");
const statusEl = document.getElementById("status");
let roomCode="", myId="", opponentId="", started=false, gameOver=false;
let scene,camera,renderer,clock,player,enemy,gun,aimPoint=new THREE.Vector3(0,0,0);
let keys={}, yaw=0, moveVec=new THREE.Vector2(), touchLook=null, lastMove=0;
const raycaster=new THREE.Raycaster(), floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
const remote={x:4,z:0,yaw:-Math.PI/2,hp:100};
const mats={};

function material(color,roughness=.8,metalness=0){return new THREE.MeshStandardMaterial({color,roughness,metalness});}
function buildArena(){
 scene=new THREE.Scene(); scene.background=new THREE.Color(0x9bb5c2); scene.fog=new THREE.Fog(0x9bb5c2,28,75);
 camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,150);
 renderer=new THREE.WebGLRenderer({antialias:true}); renderer.setSize(innerWidth,innerHeight); renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.outputColorSpace=THREE.SRGBColorSpace; document.body.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xddeeff,0x53606a,2));
 const sun=new THREE.DirectionalLight(0xfff0d8,3);sun.position.set(-8,18,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(32,24),material(0x596b69));ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
 const grid=new THREE.GridHelper(32,32,0x82918a,0x71817a);grid.position.y=.012;scene.add(grid);
 const wallMat=material(0x394b55), crateMat=material(0x88765b);
 function box(x,y,z,sx,sy,sz,mat){const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);return m;}
 box(0,1,-12,32,2,.5,wallMat);box(0,1,12,32,2,.5,wallMat);box(-16,1,0,.5,2,24,wallMat);box(16,1,0,.5,2,24,wallMat);
 [[-7,-5],[0,-6],[7,-5],[-9,4],[0,5],[9,4],[-3,0],[4,1]].forEach(([x,z],i)=>box(x,.8,z,1.8,1.6,1.8,crateMat));
 const platform= new THREE.Mesh(new THREE.CylinderGeometry(2.8,2.8,.22,48),material(0x455e62));platform.position.y=.11;platform.receiveShadow=true;scene.add(platform);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(2.8,.06,8,64),material(0x64d9cb, .4,.3));ring.rotation.x=Math.PI/2;ring.position.y=.24;scene.add(ring);
 player=makeCharacter(0x4bd7c4);enemy=makeCharacter(0xff6b6b);
 player.position.set(-4,0,0);enemy.position.set(4,0,0);scene.add(player,enemy);
 clock=new THREE.Clock();window.addEventListener("resize",resize);window.addEventListener("keydown",e=>keys[e.code]=true);window.addEventListener("keyup",e=>keys[e.code]=false);
 renderer.domElement.addEventListener("pointerdown",onAim);renderer.domElement.addEventListener("pointermove",onAim);
 animate();
}
function makeCharacter(color){
 const root=new THREE.Group(), bodyMat=material(color,.55), dark=material(0x202a30,.4,.3), skin=material(0xc99b78);
 const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.65,5,10),bodyMat);body.position.y=1.05;body.castShadow=true;root.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,16,12),skin);head.position.y=1.85;head.castShadow=true;root.add(head);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.55,.65,.25),dark);pack.position.set(0,1.1,.42);root.add(pack);
 const legs=new THREE.Mesh(new THREE.BoxGeometry(.55,.55,.38),dark);legs.position.y=.35;root.add(legs);
 const weapon=new THREE.Group();const barrel=new THREE.Mesh(new THREE.BoxGeometry(.16,.16,.95),dark);barrel.position.set(.38,1.35,-.38);weapon.add(barrel);
 const stock=new THREE.Mesh(new THREE.BoxGeometry(.18,.2,.35),material(0x111a20));stock.position.set(.38,1.35,.22);weapon.add(stock);root.add(weapon);root.userData.weapon=weapon;
 return root;
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
function onAim(e){
 if(e.pointerType==="touch"){if(e.clientX>innerWidth*.45) touchLook={x:e.clientX,y:e.clientY};return;}
 const rect=renderer.domElement.getBoundingClientRect();const p=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
 raycaster.setFromCamera(p,camera);const hit=new THREE.Vector3();if(raycaster.ray.intersectPlane(floorPlane,hit))aimPoint.copy(hit);
 if(e.type==="pointerdown"&&e.button===0) shoot();
}
function shoot(){
 if(!started||gameOver||!opponentId)return;
 const from=player.position.clone();from.y=1.3;const to=enemy.position.clone();to.y=1.1;
 const direction=to.sub(from).normalize();const forward=new THREE.Vector3(0,0,-1).applyQuaternion(player.quaternion);
 if(forward.dot(direction)>.65) socket.emit("shoot",opponentId);
 muzzleFlash();
}
function muzzleFlash(){const light=new THREE.PointLight(0xffc66d,3,3);light.position.copy(player.position);light.y=1.4;scene.add(light);setTimeout(()=>scene.remove(light),70);}
function animate(){
 requestAnimationFrame(animate);if(!scene)return;const dt=Math.min(clock.getDelta(),.05);
 if(started&&!gameOver) updatePlayer(dt);
 if(enemy){enemy.position.x=THREE.MathUtils.damp(enemy.position.x,remote.x,9,dt);enemy.position.z=THREE.MathUtils.damp(enemy.position.z,remote.z,9,dt);enemy.rotation.y=remote.yaw;}
 if(player){const target=new THREE.Vector3(player.position.x+Math.sin(yaw)*7,5.2,player.position.z+Math.cos(yaw)*7);camera.position.lerp(target,.12);camera.lookAt(player.position.x,1.2,player.position.z);}
 renderer.render(scene,camera);
}
function updatePlayer(dt){
 let x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+moveVec.x,z=(keys.KeyS?1:0)-(keys.KeyW?1:0)+moveVec.y;
 const len=Math.hypot(x,z);if(len>1){x/=len;z/=len;}
 const speed=keys.ShiftLeft?8:5.2;
 // Camera-relative movement
 const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)), right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 player.position.addScaledVector(right,x*speed*dt);player.position.addScaledVector(forward,-z*speed*dt);
 player.position.x=THREE.MathUtils.clamp(player.position.x,-14.5,14.5);player.position.z=THREE.MathUtils.clamp(player.position.z,-10.5,10.5);
 const dir=new THREE.Vector3(enemy.position.x-player.position.x,0,enemy.position.z-player.position.z);
 if(dir.lengthSq()>.01){player.rotation.y=Math.atan2(dir.x,dir.z);}
 const now=performance.now();if(now-lastMove>50){socket.emit("move",{x:player.position.x,z:player.position.z,yaw:player.rotation.y});lastMove=now;}
}
function setHealth(id,hp){if(id===myId){document.getElementById("myHp").textContent=hp;document.getElementById("myHealth").style.width=hp+"%";}else{remote.hp=hp;document.getElementById("enemyHp").textContent=hp;document.getElementById("enemyHealth").style.width=hp+"%";}}
function setStatus(t){document.getElementById("toast").textContent=t;setTimeout(()=>{if(document.getElementById("toast").textContent===t)document.getElementById("toast").textContent="";},2300);}
function enter(data){roomCode=data.code;myId=socket.id;const others=data.players.filter(p=>p.id!==myId);if(others[0]){opponentId=others[0].id;Object.assign(remote,others[0]);}
 menu.classList.add("hidden");hud.classList.remove("hidden");document.getElementById("roomLabel").textContent="ROOM "+roomCode;buildArena();document.getElementById("state").textContent=opponentId?"FIGHT!":"WAITING FOR PLAYER 2";}
document.getElementById("create").onclick=()=>{statusEl.textContent="Creating room...";socket.emit("createRoom",{},r=>{if(r.ok)enter(r);else statusEl.textContent=r.message;});};
document.getElementById("join").onclick=()=>{const code=document.getElementById("roomCode").value;socket.emit("joinRoom",code,r=>{if(r.ok)enter(r);else statusEl.textContent=r.message;});};
socket.on("roomUpdate",d=>{const other=d.players.find(p=>p.id!==myId);if(other){opponentId=other.id;Object.assign(remote,other);}document.getElementById("state").textContent=d.count===2?"FIGHT!":"WAITING FOR PLAYER 2";});
socket.on("matchStart",()=>{started=true;gameOver=false;document.getElementById("state").textContent="FIGHT!";setStatus("MATCH START");});
socket.on("playerMoved",p=>{if(p.id===opponentId)Object.assign(remote,p);});
socket.on("playerHit",d=>setHealth(d.targetId,d.hp));
socket.on("roundOver",d=>{gameOver=true;setStatus(d.winnerId===myId?"YOU WIN!":"YOU WERE ELIMINATED");document.getElementById("state").textContent=d.winnerId===myId?"ROUND WON":"ROUND LOST";});
socket.on("roundReset",d=>{gameOver=false;started=true;for(const p of d.players){if(p.id===myId){player.position.set(p.x,0,p.z);setHealth(myId,100);}else{Object.assign(remote,p);setHealth(p.id,100);}}setStatus("NEXT ROUND");});
socket.on("opponentLeft",()=>{started=false;opponentId="";document.getElementById("state").textContent="OPPONENT LEFT";setStatus("Opponent disconnected");});
/* Touch joystick */
const stick=document.getElementById("stick"),nub=document.getElementById("nub");let stickId=null;
stick.addEventListener("pointerdown",e=>{stickId=e.pointerId;stick.setPointerCapture(stickId);moveStick(e);});
stick.addEventListener("pointermove",e=>{if(e.pointerId===stickId)moveStick(e);});
function moveStick(e){const r=stick.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const l=Math.hypot(dx,dy),max=36;if(l>max){dx=dx/l*max;dy=dy/l*max;}nub.style.transform=`translate(${dx}px,${dy}px)`;moveVec.set(dx/max,dy/max);}
function resetStick(){stickId=null;moveVec.set(0,0);nub.style.transform="translate(0,0)";}
stick.addEventListener("pointerup",resetStick);stick.addEventListener("pointercancel",resetStick);
document.getElementById("fire").addEventListener("pointerdown",e=>{e.preventDefault();shoot();});
window.addEventListener("pointerup",()=>{touchLook=null;});
window.addEventListener("pointermove",e=>{if(touchLook&&e.pointerType==="touch"){yaw+=(e.clientX-touchLook.x)*.008;touchLook={x:e.clientX,y:e.clientY};}});
