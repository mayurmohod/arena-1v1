const express=require("express"),http=require("http"),{Server}=require("socket.io"),path=require("path");
const app=express(),server=http.createServer(app),io=new Server(server);
app.use(express.static(path.join(__dirname,"public")));
const rooms=new Map(),clamp=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
const spawns=[{x:-18,z:0,yaw:-Math.PI/2},{x:18,z:0,yaw:Math.PI/2}],code=()=>Math.random().toString(36).slice(2,6).toUpperCase();
const chestSpots=[[-11,-7],[-7,-7],[-3,-7],[3,-7],[7,-7],[11,-7],[-11,7],[-7,7],[-3,7],[3,7],[7,7],[11,7],[-11,-2],[-11,2],[11,-2],[11,2],[-6,0],[6,0]];
function resetChests(r){const spots=[...chestSpots];for(let i=spots.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[spots[i],spots[j]]=[spots[j],spots[i]];}r.chests=spots.slice(0,8).map((p,i)=>({id:"chest"+i,x:p[0],z:p[1],opened:false}));}
const abilities=[
 {id:"vitality",name:"VITALITY",description:"+30 maximum HP this round"},
 {id:"power",name:"HIGH CALIBER",description:"+10 damage per hit this round"},
 {id:"swift",name:"QUICK FEET",description:"Move 15% faster this round"},
 {id:"magazine",name:"EXTENDED MAG",description:"Start with +10 reserve ammo"},
 {id:"rapidfire",name:"RAPID FIRE",description:"Fire 35% faster while holding FIRE this round"}
];
const debuffs=[{id:"knifeOnly",name:"KNIFE ONLY",description:"Opponent can only use their tactical knife."},{id:"heavyLegs",name:"HEAVY LEGS",description:"Opponent moves 20% slower."},{id:"ammoTax",name:"AMMO TAX",description:"Opponent starts with 15 fewer reserve bullets."},{id:"fragile",name:"FRAGILE",description:"Opponent has 30 less maximum HP."},{id:"weakShots",name:"WEAK SHOTS",description:"Opponent rifle bullets deal 10 less damage."},{id:"slowTrigger",name:"SLOW TRIGGER",description:"Opponent rifle fires 25% slower."},{id:"shortRange",name:"SHORT RANGE",description:"Opponent rifle damage is halved beyond 35 metres."},{id:"noJump",name:"NO JUMP",description:"Opponent cannot jump this round."},{id:"bluntKnife",name:"BLUNT KNIFE",description:"Opponent knife deals 20 less damage."}];
const view=r=>[...r.players.values()].map(p=>({id:p.id,character:p.character||"tung",x:p.x,y:p.y||0,z:p.z,yaw:p.yaw,pitch:p.pitch,hp:p.hp,maxHp:p.maxHp||200,damageBonus:p.damageBonus||0,speedBonus:p.speedBonus||0,extraAmmo:p.extraAmmo||0,fireRateBonus:p.fireRateBonus||0,debuff:p.debuff||null}));
function spawn(p,i){Object.assign(p,spawns[i],{hp:200,maxHp:200,damageBonus:0,speedBonus:0,extraAmmo:0,fireRateBonus:0,pitch:0,ability:null,debuff:null});}
function start(r,c){r.round++;r.status="choosing";resetChests(r);r.choices=new Map();r.picked=new Set();[...r.players.values()].forEach((p,i)=>{spawn(p,i);const shuffled=[...abilities];
  // Fisher-Yates shuffle: independently randomize the full ability pool for each player each round.
  for(let j=shuffled.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[shuffled[j],shuffled[k]]=[shuffled[k],shuffled[j]];}
  r.choices.set(p.id,shuffled.slice(0,3));io.to(p.id).emit("abilityDraft",{round:r.round,choices:r.choices.get(p.id)});});r.debuffChoices=new Map();r.debuffPicked=new Set();}
function beginRound(r,c){r.status="playing";io.to(c).emit("roundStart",{round:r.round,players:view(r),chests:r.chests||[]});}
function raySphere(o,d,c,rad){let x=o.x-c.x,y=o.y-c.y,z=o.z-c.z,b=x*d.x+y*d.y+z*d.z,k=x*x+y*y+z*z-rad*rad,q=b*b-k;if(q<0)return null;let t=-b-Math.sqrt(q);return t>0?t:null;}
io.on("connection",s=>{
 s.on("createRoom",(d,cb)=>{
  if(s.data.room&&rooms.has(s.data.room))return cb?.({ok:false,message:"You are already in a room. Refresh to start a new room."});
  let c;do{c=code()}while(rooms.has(c));
  rooms.set(c,{players:new Map(),wins:new Map(),round:0,status:"waiting",last:new Map(),timer:null});
  join(c,cb,d?.character);
 });
 s.on("joinRoom",(raw,cb)=>{
  if(s.data.room&&rooms.has(s.data.room))return cb?.({ok:false,message:"You are already in a room. Refresh before joining another."});
  let c=String(raw?.code||raw||"").trim().toUpperCase();
  if(!/^[A-Z0-9]{4}$/.test(c))return cb?.({ok:false,message:"Enter the 4-character room code."});
  let r=rooms.get(c);if(!r)return cb?.({ok:false,message:"Room not found. Check the code and try again."});
  if(r.players.size>=2)return cb?.({ok:false,message:"Room full. Only two players can join."});
  join(c,cb,raw?.character);
 });
 function join(c,cb,requestedCharacter="tung"){let r=rooms.get(c);if(r.players.size>=2)return cb?.({ok:false,message:"Room full"});const allowed=["tung","ballerina","modi","epstein","trump"];let p={id:s.id,x:0,z:0,yaw:0,pitch:0,hp:200,character:allowed.includes(requestedCharacter)?requestedCharacter:"tung"};spawn(p,r.players.size);r.players.set(s.id,p);r.wins.set(s.id,0);s.join(c);s.data.room=c;cb?.({ok:true,code:c,players:view(r),wins:Object.fromEntries(r.wins),round:r.round});io.to(c).emit("roomState",{players:view(r),wins:Object.fromEntries(r.wins)});if(r.players.size===2)start(r,c);}
 s.on("resumeRoom",()=>{
  const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);if(!r||!p)return;
  if(r.status==="playing"){s.emit("roundStart",{round:r.round,players:view(r),chests:r.chests||[]});return;}
  if(r.status==="choosing"){
   if(r.debuffChoices?.has(s.id)&&!r.debuffPicked?.has(s.id)){s.emit("debuffDraft",{round:r.round,choices:r.debuffChoices.get(s.id)});return;}
   if(r.choices?.has(s.id)&&!r.picked?.has(s.id)){s.emit("abilityDraft",{round:r.round,choices:r.choices.get(s.id)});return;}
   s.emit("draftWaiting",{round:r.round,message:"Waiting for your opponent to finish selecting."});
  }
 });
 s.on("setCharacter",d=>{const r=rooms.get(s.data.room),p=r?.players.get(s.id);const allowed=["tung","ballerina","modi","epstein","trump"];if(!p||!allowed.includes(d?.character))return;p.character=d.character;io.to(s.data.room).emit("roomState",{players:view(r),wins:Object.fromEntries(r.wins)});});
 s.on("chooseAbility",d=>{
  const r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!r||!p||r.status!=="choosing"||r.picked.has(s.id))return;
  const a=(r.choices.get(s.id)||[]).find(x=>x.id===d?.ability);if(!a)return;
  p.ability=a.id;if(a.id==="vitality"){p.maxHp=230;p.hp=230;}else if(a.id==="power"){p.damageBonus=10;}else if(a.id==="swift"){p.speedBonus=.15;}else if(a.id==="magazine"){p.extraAmmo=10;}else if(a.id==="rapidfire"){p.fireRateBonus=.35;}
  r.picked.add(s.id);
  if(r.picked.size===2){for(const q of r.players.values()){const pool=[...debuffs];for(let j=pool.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[pool[j],pool[k]]=[pool[k],pool[j]];}r.debuffChoices.set(q.id,pool.slice(0,3));io.to(q.id).emit("debuffDraft",{round:r.round,choices:r.debuffChoices.get(q.id)});}}
 });
 s.on("chooseDebuff",d=>{const r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!r||!p||r.status!=="choosing"||r.debuffPicked.has(s.id))return;const chosen=(r.debuffChoices?.get(s.id)||[]).find(x=>x.id===d?.debuff);if(!chosen)return;const opponent=[...r.players.values()].find(x=>x.id!==s.id);if(!opponent)return;opponent.debuff=chosen.id;if(chosen.id==="fragile"){opponent.maxHp=170;opponent.hp=170;}r.debuffPicked.add(s.id);if(r.debuffPicked.size===2)beginRound(r,s.data.room);});
 s.on("openChest",d=>{
  const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);
  if(!p||r.status!=="playing"||!d?.id)return;
  const chest=r.chests?.find(x=>x.id===d.id);
  if(!chest||chest.opened)return;
  if(Math.hypot(p.x-chest.x,p.z-chest.z)>3.2)return;
  chest.opened=true;
  const pirateToken=Math.random()<0.1;
  if(pirateToken){const opponent=[...r.players.values()].find(x=>x.id!==s.id);if(opponent)r.wins.set(opponent.id,(r.wins.get(opponent.id)||0)-1);}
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
    const damage=Math.max(5,55+(p.damageBonus||0)-(p.debuff==="bluntKnife"?20:0));t.hp=Math.max(0,t.hp-damage);
    io.to(c).emit("damage",{targetId:t.id,hp:t.hp,shooterId:s.id,damage,headshot:false,melee:true});
    io.to(c).emit("knifeHit",{attackerId:s.id,targetId:t.id,hit:true});
    if(t.hp===0){r.wins.set(s.id,(r.wins.get(s.id)||0)+1);let matchWinner=r.wins.get(s.id)>=5;r.status=matchWinner?"matchOver":"roundOver";io.to(c).emit("roundOver",{winnerId:s.id,wins:Object.fromEntries(r.wins),matchWinner});if(matchWinner)io.to(c).emit("gameCoinsAwarded",{amount:100});if(!matchWinner){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.has(c)&&r.players.size===2)start(r,c)},2600);}}
   }else{io.to(s.id).emit("knifeHit",{attackerId:s.id,targetId:null,hit:false});}
  });
 s.on("move",d=>{let r=rooms.get(s.data.room),p=r?.players.get(s.id);if(!p||r.status!=="playing"||!d)return;p.x=clamp(d.x,-34.2,34.2);p.y=clamp(d.y,0,12);p.z=clamp(d.z,-25.2,25.2);p.yaw=clamp(d.yaw,-1000,1000);p.pitch=clamp(d.pitch,-1.4,1.4);s.to(s.data.room).emit("playerMoved",{id:p.id,x:p.x,y:p.y,z:p.z,yaw:p.yaw,pitch:p.pitch});});
 s.on("throwUtility",d=>{
  const c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);
  if(!p||r.status!=="playing"||!d||!["grenade","smoke"].includes(d.kind))return;
  if(!r.utilityLast)r.utilityLast=new Map();
  const now=Date.now();if(now-(r.utilityLast.get(s.id)||0)<900)return;r.utilityLast.set(s.id,now);
  const raw=d.dir||{},len=Math.hypot(Number(raw.x)||0,Number(raw.y)||0,Number(raw.z)||0)||1;
  const dir={x:(Number(raw.x)||0)/len,y:(Number(raw.y)||0)/len,z:(Number(raw.z)||0)/len};
  const origin={x:p.x,y:(p.y||0)+1.35,z:p.z};
  const point={x:p.x+dir.x*9,y:Math.max(.5,(p.y||0)+1.0+dir.y*5),z:p.z+dir.z*9};
  if(d.kind==="smoke"){
    io.to(c).emit("utilityEffect",{kind:"smoke",x:point.x,y:.8,z:point.z});
    return;
  }
  setTimeout(()=>{
    if(!rooms.has(c)||!r.players.has(s.id)||r.status!=="playing")return;
    io.to(c).emit("utilityEffect",{kind:"grenade",x:point.x,y:point.y,z:point.z});
    const target=[...r.players.values()].find(q=>q.id!==s.id);
    if(target&&target.hp>0){
      const dist=Math.hypot(target.x-point.x,(target.y||0)-point.y,target.z-point.z);
      if(dist<6.5){
        const damage=Math.max(8,Math.round(105*(1-dist/6.5)));
        target.hp=Math.max(0,target.hp-damage);
        io.to(c).emit("damage",{targetId:target.id,hp:target.hp,shooterId:s.id,damage,headshot:false,explosive:true});
        if(target.hp===0){
          r.wins.set(s.id,(r.wins.get(s.id)||0)+1);
          const matchWinner=r.wins.get(s.id)>=5;r.status=matchWinner?"matchOver":"roundOver";
          io.to(c).emit("roundOver",{winnerId:s.id,wins:Object.fromEntries(r.wins),matchWinner});
          if(matchWinner)io.to(c).emit("gameCoinsAwarded",{amount:100});
          if(!matchWinner){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.has(c)&&r.players.size===2)start(r,c)},2600);}
        }
      }
    }
  },1250);
 });
 s.on("shoot",()=>{let c=s.data.room,r=rooms.get(c),p=r?.players.get(s.id);if(!p||r.status!=="playing"||p.debuff==="knifeOnly")return;let now=Date.now(),interval=(p.fireRateBonus?72:110)*(p.debuff==="slowTrigger"?1.25:1);if(now-(r.last.get(s.id)||0)<interval)return;r.last.set(s.id,now);let d={x:-Math.sin(p.yaw)*Math.cos(p.pitch),y:Math.sin(p.pitch),z:-Math.cos(p.yaw)*Math.cos(p.pitch)},o={x:p.x,y:(p.y||0)+1.58,z:p.z},t=[...r.players.values()].find(q=>q.id!==s.id),hit=false;
 if(t&&t.hp>0){
   const bodyDist=raySphere(o,d,{x:t.x,y:(t.y||0)+1.05,z:t.z},.62);
   const headDist=raySphere(o,d,{x:t.x,y:(t.y||0)+1.84,z:t.z},.27);
   const headshot=headDist!==null&&(bodyDist===null||headDist<=bodyDist);
   const dist=headshot?headDist:bodyDist;
   if(dist!==null&&dist<65){
    const baseDamage=p.debuff==="shortRange"&&dist>35?Math.round((headshot?80:30)*.5):(headshot?80:30);const damage=Math.max(5,baseDamage+(p.damageBonus||0)-(p.debuff==="weakShots"?10:0));
    t.hp=Math.max(0,t.hp-damage);hit=true;
    io.to(c).emit("damage",{targetId:t.id,hp:t.hp,shooterId:s.id,damage,headshot});if(t.hp===0){r.wins.set(s.id,(r.wins.get(s.id)||0)+1);let matchWinner=r.wins.get(s.id)>=5;r.status=matchWinner?"matchOver":"roundOver";io.to(c).emit("roundOver",{winnerId:s.id,wins:Object.fromEntries(r.wins),matchWinner});if(matchWinner)io.to(c).emit("gameCoinsAwarded",{amount:100});if(!matchWinner){clearTimeout(r.timer);r.timer=setTimeout(()=>{if(rooms.has(c)&&r.players.size===2)start(r,c)},2600);}}}}
 io.to(c).emit("shotFired",{shooterId:s.id,origin:o,dir:d,hit,targetId:hit&&t?t.id:null,impact:hit&&t?{x:t.x,y:(t.y||0)+1.25,z:t.z}:null});});
 s.on("disconnect",()=>{let c=s.data.room,r=rooms.get(c);if(!r)return;r.players.delete(s.id);r.wins.delete(s.id);io.to(c).emit("opponentLeft");if(!r.players.size){clearTimeout(r.timer);rooms.delete(c)}else r.status="waiting";});
});
server.listen(process.env.PORT||3000,()=>console.log("ARENA FPS running on port "+(process.env.PORT||3000)));