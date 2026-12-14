const express=require("express"),http=require("http"),{Server}=require("socket.io"),path=require("path");
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(path.join(__dirname,"public")));
const rooms=new Map(),clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
const spawns=[{x:-24,z:0,yaw:-Math.PI/2},{x:24,z:0,yaw:Math.PI/2}],code=()=>Math.random().toString(36).slice(2,6).toUpperCase();
const abilities=[
 {id:"vitality",name:"VITALITY",description:"+30 maximum HP this round"},
 {id:"power",name:"HIGH CALIBER",description:"+10 damage per hit this round"},
 {id:"swift",name:"QUICK FEET",description:"Move 15% faster this round"},
 {id:"magazine",name:"EXTENDED MAG",description:"Start with +10 reserve ammo"},
 {id:"rapidfire",name:"RAPID FIRE",description:"Fire 35% faster while holding FIRE this round"}
];
const debuffs=[{id:"knifeonly",name:"KNIFE LOCK",description:"Your opponent can only use their knife this round."},{id:"heavy",name:"HEAVY LEGS",description:"Your opponent moves 20% slower this round."},{id:"ammotax",name:"AMMO TAX",description:"Your opponent starts with 15 fewer reserve bullets."}];
const chestSpots=[[-16,-15],[-10,-15],[-4,-15],[4,-15],[10,-15],[16,-15],[-16,15],[-10,15],[-4,15],[4,15],[10,15],[16,15],[-12,-4],[12,-4],[-12,4],[12,4],[0,-12],[0,12]];
function resetChests(r){
 const spots=[...chestSpots];
 for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]];}
 r.chests=spots.slice(0,8).map((p,i)=>({id:"chest"+i,x:p[0],z:p[1],opened:false}));
}
const view=r=>[...r.players.values()].map(p=>({id:p.id,x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch,hp:p.hp,maxHp:p.maxHp||200,damageBonus:p.damageBonus||0,speedBonus:p.speedBonus||0,extraAmmo:p.extraAmmo||0,fireRateBonus:p.fireRateBonus||0,debuff:p.debuff||null}));
function spawn(p,i){Object.assign(p,spawns[i],{hp:200,maxHp:200,damageBonus:0,speedBonus:0,extraAmmo:0,fireRateBonus:0,pitch:0,ability:null,debuff:null});}
function start(r,c){r.round++;r.status="choosing";resetChests(r);r.last=new Map();r.choices=new Map();r.picked=new Set();r.debuffPicked=new Set();[...r.players.values()].forEach((p,i)=>{spawn(p,i);const shuffled=[...abilities];
  // Fisher-Yates shuffle: independently randomize the full ability pool for each player each round.
  for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]];}
  r.choices.set(p.id,shuffled.slice(0,3));io.to(p.id).emit("abilityDraft",{round:r.round,choices:r.choices.get(p.id)});});}
function beginRound(r,c){r.status="playing";io.to(c).emit("roundStart",{round:r.round,players:view(r),chests:r.chests});}
function raySphere(o,d,c,rad){let x=o.x-c.x,y=o.y-c.y,z=o.z-c.z,b=x*d.x+y*d.y+z*d.z,k=x*x+y*y+z*z-rad*rad,q=b*b-k;if(q<0)return null;let t=-b-Math.sqrt(q);return t>0?t:null;}
io.on("connection",s=>{
 s.on("createRoom",(_,cb)=>{let c;do{c=code()}while(rooms.has(c));rooms.set(c,{players:new Map(),wins:new Map(),round:0,status:"waiting",last:new Map(),timer:null});join(c,cb);});
 s.on("joinRoom",(raw,cb)=>{let c=String(raw||"").trim().toUpperCase(),r=rooms.get(c);if(!r)return cb?.({ok:false,message:"Room not found"});if(r.players.size>=2)return cb?.({ok:false,message:"Room full"});join(c,cb);});
 function join(c,cb){let r=rooms.get(c);if(r.players.size>=2)return cb?.({ok:false,message:"Room full"});let p={id:s.id,x:0,z:0,yaw:0,pitch:0,hp:200};spawn(p,r.players.size);r.players.set(s.id,p);r.wins.set(s.id,0);s.join(c);s.data.room=c;cb?.({ok:true,code:c,players:view(r),wins:Object.fromEntries(r.wins),round:r.round});io.to(c).emit("roomState",{players:view(r),wins:Object.fromEntries(r.wins)});if(r.players.size===2)start(r,c);}
 s.on("chooseAbility",(d,ack)=>{
  const r=rooms.get(s.data.room),p=r?.players.get(s.id);
  if(!r||!p){ack?.({ok:false,message:"Room not found. Please rejoin."});return;}
  if(r.status!=="choosing"){ack?.({ok:false,message:"Ability selection is no longer active."});return;}
  if(r.picked.has(s.id)){ack?.({ok:true,alreadyPicked:true});return;}
  const a=(r.choices.get(s.id)||[]).find(x=>x.id===d?.ability);
  if(!a){ack?.({ok:false,message:"That ability is not available. Please choose one of the displayed cards."});return;}
  p.ability=a.id;
  if(a.id==="vitality"){p.maxHp=230;p.hp=230;}
  else if(a.id==="power"){p.damageBonus=10;}
  else if(a.id==="swift"){p.speedBonus=.15;}
  else if(a.id==="magazine"){p.extraAmmo=10;}
  else if(a.id==="rapidfire"){p.fireRateBonus=.35;}
  r.picked.add(s.id);
  ack?.({ok:true,picked:true});
  io.to(s.data.room).emit("abilityProgress",{picked:r.picked.size,total:r.players.size});
  if(r.picked.size>=r.players.size && r.players.size===2){
   r.status="debuffChoosing";
   for(const id of r.players.keys())io.to(id).emit("debuffDraft",{round:r.round,choices:debuffs});
  }
 });
 s.on("chooseDebuff",(d,ack)=>{
  const r=rooms.get(s.data.room),p=r?.players.get(s.id);
  if(!r||!p){ack?.({ok:false,message:"Room not found. Please rejoin."});return;}
  if(r.status!=="debuffChoosing"){ack?.({ok:false,message:"Debuff selection is not active."});return;}
  if(r.debuffPicked.has(s.id)){ack?.({ok:true,alreadyPicked:true});return;}
  const debuff=debuffs.find(x=>x.id===d?.debuff);
  const opponent=[...r.players.values()].find(x=>x.id!==s.id);
  if(!debuff||!opponent){ack?.({ok:false,message:"Invalid debuff. Please select again."});return;}
  opponent.debuff=debuff.id;
  if(debuff.id==="heavy")opponent.speedBonus=-.20;
  else if(debuff.id==="ammotax")opponent.extraAmmo=-15;
  r.debuffPicked.add(s.id);
  ack?.({ok:true,picked:true});
  io.to(s.data.room).emit("debuffProgress",{picked:r.debuffPicked.size,total:r.players.size});
  if(r.debuffPicked.size>=r.players.size && r.players.size===2){
   beginRound(r,s.data.room);
  }
 });
 s.on("openChest",d=>{
  const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);
  if(!p||r.status!=="playing"||!d?.id)return;
  const chest=r.chests?.find(x=>x.id===d.id);
  if(!chest||chest.opened)return;
  if(Math.hypot(p.x-chest.x,p.z-chest.z)>2.6)return;
  chest.opened=true;
  const pirateToken=Math.random()<0.1;
  if(pirateToken){
   const opponent=[...r.players.values()].find(x=>x.id!==s.id);
   if(opponent)r.wins.set(opponent.id,Math.max(0,(r.wins.get(opponent.id)||0)-1));
  }
  io.to(c).emit("chestOpened",{id:chest.id,openerId:s.id,pirateToken,wins:Object.fromEntries(r.wins)});
  if(pirateToken)io.to(s.id).emit("pirateToken",{});
  io.to(c).emit("scoreUpdate",{wins:Object.fromEntries(r.wins)});
 });
 s.on("knifeAttack",()=>{
   const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);
   if(!p||r.status!=="playing")return;
   const now=Date.now();if(!r.knifeLast)r.knifeLast=new Map();
   if(now-(r.knifeLast.get(s.id)||0)<480)return;r.knifeLast.set(s.id,now);
   const t=[...r.players.values()].find(q=>q.id!==s.id);if(!t||t.hp<=0)return;
   const dx=t.x-p.x,dz=t.z-p.z,dist=Math.hypot(dx,dz);
   const facingX=-Math.sin(p.yaw),facingZ=-Math.cos(p.yaw);
   const facing=(dx*facingX+dz*facingZ)/(dist||1);
   if(dist<=2.25&&facing>.32){
    const damage=55+(p.damageBonus||0);t.hp=Math.max(0,t.hp-damage);
    io.to(c).emit("damage",{targetId:t.id,hp:t.hp,shooterId:s.id,damage,headshot:false,melee:true});
    io.to(c).emit("knifeHit",{attackerId:s.id,targetId:t.id,hit:true});
    if(t.hp===0){r.wins.set(s.id,(r.wins.get(s.id)||0)+1);let matchWinner=r.wins.get(s.id)>=5;r.status=matchWinner?"matchOver":"roundOver";io.to(c).emit("roundOver",{winnerId:s.id,wins:Object.fromEntries(r.wins),matchWinner});if(!matchWinner){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.has(c)&&r.players.size===2)start(r,c)},2600);}}
   }else{io.to(s.id).emit("knifeHit",{attackerId:s.id,targetId:null,hit:false});}
  });
 s.on("move",d=>{let r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!p||r.status!=="playing"||!d)return;p.x=clamp(d.x,-26,26);p.z=clamp(d.z,-19,19);p.yaw=clamp(d.yaw,-1000,1000);p.pitch=clamp(d.pitch,-1.4,1.4);s.to(s.data.room).emit("playerMoved",{id:p.id,x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch});});
 s.on("shoot",(aim={})=>{
  const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);
  if(!p||r.status!=="playing"||p.debuff==="knifeonly")return;
  const now=Date.now(),cooldown=p.fireRateBonus?72:110;
  if(now-(r.last.get(s.id)||0)<cooldown)return;
  r.last.set(s.id,now);
  // Use the exact yaw/pitch attached to this shot instead of relying on a
  // separate movement packet arriving immediately before it.
  if(Number.isFinite(aim.yaw))p.yaw=aim.yaw;
  if(Number.isFinite(aim.pitch))p.pitch=clamp(aim.pitch,-1.4,1.4);
  if(Number.isFinite(aim.x))p.x=clamp(aim.x,-26,26);
  if(Number.isFinite(aim.z))p.z=clamp(aim.z,-19,19);
  const d={x:-Math.sin(p.yaw)*Math.cos(p.pitch),y:Math.sin(p.pitch),z:-Math.cos(p.yaw)*Math.cos(p.pitch)};
  const o={x:p.x,y:1.58,z:p.z};
  const t=[...r.players.values()].find(q=>q.id!==s.id);
  let hit=false,headshot=false,impact=null;
  if(t&&t.hp>0){
   const bodyDist=raySphere(o,d,{x:t.x,y:1.12,z:t.z},.88);
   const headDist=raySphere(o,d,{x:t.x,y:1.84,z:t.z},.34);
   headshot=headDist!==null&&(bodyDist===null||headDist<=bodyDist);
   const dist=headshot?headDist:bodyDist;
   if(dist!==null&&dist<65){
    const damage=(headshot?80:30)+(p.damageBonus||0);
    t.hp=Math.max(0,t.hp-damage);hit=true;
    impact={x:t.x,y:headshot?1.84:1.18,z:t.z};
    io.to(c).emit("damage",{targetId:t.id,hp:t.hp,shooterId:s.id,damage,headshot});
    if(t.hp===0){
     r.wins.set(s.id,(r.wins.get(s.id)||0)+1);
     const matchWinner=r.wins.get(s.id)>=5;
     r.status=matchWinner?"matchOver":"roundOver";
     io.to(c).emit("roundOver",{winnerId:s.id,wins:Object.fromEntries(r.wins),matchWinner});
     if(!matchWinner){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.has(c)&&r.players.size===2)start(r,c)},2600);}
    }
   }
  }
  io.to(c).emit("shotFired",{shooterId:s.id,origin:o,dir:d,hit,targetId:hit&&t?t.id:null,impact});
 });
 s.on("disconnect",()=>{let c=s.data.room,r=rooms.get(c);if(!r)return;r.players.delete(s.id);r.wins.delete(s.id);io.to(c).emit("opponentLeft");if(!r.players.size){clearTimeout(r.timer);rooms.delete(c)}else r.status="waiting";});
});
server.listen(process.env.PORT||3000,()=>console.log("ARENA FPS running on port "+(process.env.PORT||3000)));