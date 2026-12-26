import * as T from 'three'
import {sound} from './audio.js'
import {clearReach,unlink} from './combat.js'
import {distance,nearest,seek} from './team-games.js'

export const monsterGames={
 giant:{name:'Giant vs three',venue:'Crown Coliseum',action:'Stomp',
   blurb:'Three hunters face one towering giant. Eliminate the other side. The giant wins at the bell.',
   tip:'The giant can stomp every 4s. Hunters, jump the red shockwave and land hits together.'},
 zombies:{name:'Zombie survival',venue:'Pumpkin Point',action:'Flash',
   blurb:'Hold out together until sunrise. Zombies keep coming. Collect first aid to recover or revive a teammate.',
   tip:'Flash knocks back nearby zombies. Follow the green cross for aid. Survive until the clock runs out.'}
}
const gold=0xffc225,ivory=0xfffaeb,ink=0x203153,red=0xff4356,green=0x79e79e
const portals=[[0,-8],[8,0],[0,8],[-8,0]]
export function buildMonsters({id,a,panel,box,group,circle,egg,cyl,stands}){
 const {root}=a
 function pulse(tint){
   const ring=circle(0,.1,0,1,tint,.046)
   ring.visible=false
   return ring
 }
 if(id==='giant'){
   panel(0,0,18,18,0xc75946)
   stands(18,18)
   circle(0,.04,0,7.88,gold,.12);circle(0,.04,0,7.52,ivory)
   circle(0,.04,0,3.54,ivory)
   for(let i=0;i<24;i++){
     const g=group(root);g.rotation.y=i*Math.PI/12
     box(g,i%2?gold:ivory,0,.03,6.97,.24,.02,.66)
   }
   for(const s of [-1,1]){
     box(root,gold,s*.97,.04,0,.48,.03,3).rotation.y=-s*.47
     box(root,gold,s*1.14,.04,-.11,.48,.03,2.24).rotation.y=s*.78
     box(root,gold,s*.88,.04,1.31,1.93,.03,.45)
     for(const z of [-1,1]){
       const g=group(root,s*8.46,0,z*8.46)
       cyl(g,ink,0,1.29,0,.36,2.58)
       for(const y of [.35,1.19,2.47])cyl(g,gold,0,y,0,.4,.14)
       egg(g,ivory,0,2.84,0,.42)
       box(g,s>0?red:0x1467cc,0,1.67,-z*.96,.17,1.15,1.36)
       a.solid(s*8.46,1.51,z*8.46,.75,3.02,.75,g)
     }
   }
   const crown=a.crown=group(root,0,.39,0)
   crown.visible=false
   cyl(crown,gold,0,0,0,.375,.145,.39)
   for(let i=0;i<8;i++){
     const g=group(crown);g.rotation.y=i*Math.PI/4
     cyl(g,gold,0,.14,.33,.109,.19,.014)
     egg(g,i%2?ivory:red,0,.24,.33,.04)
     egg(g,i%2?red:ivory,0,0,.39,.044)
   }
   a.shock=pulse(red);a.danger=pulse(gold)
   return
 }
 panel(0,0,19,19,0x366857)
 circle(0,.04,0,3.6,green)
 for(const [x,z] of portals){
   circle(x,.04,z,1.16,0xba94ff,.12)
   const g=group(root,x*1.23,0,z*1.23)
   g.rotation.y=Math.atan2(-x,-z)
   for(const s of [-1,1]){
     box(g,ink,s*1.65,.86,0,.58,2.85,.58,.1)
     cyl(g,0x765490,s*1.65,2.24,0,.48,.3)
     egg(g,green,s*1.65,2.71,0,.32,.5,.32)
     for(let i=0;i<5;i++){
       const d=s*(2.5+i*1.27)
       box(g,ink,d,.37,0,.23,1.63,.18)
       if(!i)box(g,ink,s*5.09,.75,0,6.01,.18,.15)
     }
   }
   box(g,ink,0,2.25,0,3.6,.38,.48)
   egg(g,ivory,0,2.63,0,.62,.58,.52)
   for(const s of [-1,1])egg(g,ink,s*.21,2.6,.459,.13,.15,.07)
 }
 for(const x of [-1,1])for(const z of [-1,1]){
   const g=group(root,x*6,0,z*6)
   box(g,0x8593a6,0,.73,0,1.5,1.46,.8,.21)
   box(g,0x8593a6,0,1.4,0,.52,1.38,.8,.15)
   box(g,0x8593a6,0,1.55,0,1.16,.33,.79,.07)
   for(let i=-1;i<=1;i++)egg(g,0xff8623,.38+i*.23,.32,-z*.57,.28,.35,.37)
   cyl(g,0x4c6035,.38,.73,-z*.57,.07,.29)
   a.solid(x*6,.94,z*6,1.5,1.88,.8,g,'stone',4)
 }
 const kit=a.aid=group(root)
 box(kit,ivory,0,0,0,1.27,.91,.69,.14)
 for(const s of [-1,1]){
   box(kit,0x05a267,0,0,s*.35,.7,.22,.04)
   box(kit,0x05a267,0,0,s*.35,.22,.7,.04)
 }
 a.flashes=portals.map(()=>pulse(0xfdf088))
 a.aidRing=pulse(green)
}

function burst(p,q,power,fx){
 const angle=Math.atan2(q.pos.x-p.pos.x,q.pos.z-p.pos.z)
 unlink(q);q.releaseProps()
 q.doll.launch(Math.sin(angle)*power,5.6,Math.cos(angle)*power,5)
 q.fall(.64);q.flash=.23
 fx.burst(q.pos,'wind',1.14)
}
function hitPoints(roster,hp,fx,knockOut){
 for(const p of roster)if(!p.out&&hp.get(p)<=0){
   fx.burst(p.pos,'score',1.1);sound('boom',.34,1,p.pan)
   knockOut(p)
 }
}
function ring(g,p,r){
 g.visible=true;g.position.set(p.x,.12,p.z);g.scale.setScalar(r)
}
function strike(p,q,m,delay){
 if(!p.disabled&&!p.attack&&m.time>(p.cpu.attack||0)&&distance(p.pos,q.pos)<1.46){
   p.request='left';p.cpu.attack=m.time+delay
 }
}
function giants({m,roster,layout,spawn,controls,fx,finish,knockOut,name,actionKey}){
 const giant=m.seeker===1?roster.at(-1):m.seeker===2?roster[Math.floor(Math.random()*roster.length)]:roster[0]
 const hunters=roster.filter(p=>p!==giant),hp=new Map([[giant,18]])
 spawn(giant,0,4.7);giant.team=1
 hunters.forEach((p,i)=>{spawn(p,(i-1)*3.35,-4.7);p.team=2;hp.set(p,5)})
 const {core,scene}=giant,{shock,danger,crown}=layout
 const head=scene.getObjectByName('bodyHead'),hat=head.getObjectByName('hat')
 const visible=hat.visible
 head.add(crown);hat.visible=false;crown.visible=true
 // Keep the foot height and combat pivot shared with the hunters. Widen
 // the base and raise the two upper collision spheres with the visual rig.
 const normal=core.shapes.map((s,i)=>[s.radius,core.shapeOffsets[i].y])
 function size(spec){
   spec.forEach(([r,y],i)=>{
     core.shapes[i].radius=r;core.shapes[i].updateBoundingSphereRadius()
     core.shapeOffsets[i].y=y
   })
   core.updateBoundingRadius();core.aabbNeedsUpdate=true
 }
 size([[.58,-.29],[.65,.67],[.84,1.98]])
 shock.visible=danger.visible=false
 let ready=0,impact=0
 function plan(active){
   giant.protection=.08
   if(giant.attack)giant.attack.range=2.24
   for(const p of active){
     if(!p.cpu)continue
     const boss=p===giant
     const foe=boss?nearest(hunters.filter(q=>!q.out),q=>distance(p.pos,q.pos)):giant
     if(!foe||foe.out)continue
     const d=distance(p.pos,foe.pos)
     seek(p,foe.pos,m,d<1.38?.23:.91)
     strike(p,foe,m,[.86,.55,.33][m.skill])
     if(boss&&d<3.94&&m.time>ready)p.action('KeyT')
     if(!boss&&impact>m.time&&impact-m.time<.27&&d<5.4&&m.skill&&
       (m.skill===2||p!==hunters[0])&&p.cpu.dodge!==impact){
       p.action('Space');p.cpu.dodge=impact
     }
   }
 }
 function update(){
   const t=m.time
   if(!giant.out&&controls.get(giant).use&&t>=ready&&!giant.disabled&&!giant.holder&&!giant.captive&&giant.pos.y<1.4){
     impact=t+.62;ready=t+4
     sound('swish',.57,.58,giant.pan)
   }
   if(impact&&!giant.out){
     const dt=t-impact
     ring(shock,giant.pos,dt<0?5.25:5.25+dt*6)
     if(dt<0)ring(danger,giant.pos,(.63+dt)*8.34)
     else if(danger.visible){
       danger.visible=false
       sound('boom',.72,.64,giant.pan);fx.burst(giant.pos,'land',2)
       for(const p of hunters)if(!p.out&&distance(p.pos,giant.pos)<5.25&&p.pos.y<1.79&&clearReach(giant,p.pos)){
         burst(giant,p,9,fx);hp.set(p,hp.get(p)-2)
       }
     }
     if(dt>.19){shock.visible=false;impact=0}
   }
   hitPoints(roster,hp,fx,knockOut)
   if(giant.out)return finish(hunters,'Hunters win!')
   if(hunters.every(p=>p.out))return timeout()
   giant.hint=t>=ready?actionKey(giant)+' · Stomp':'Stomp in '+Math.ceil(ready-t)+'s'
   for(const p of hunters)if(!p.out)p.hint=impact>t?'Jump!':hp.get(p)+' HP'
 }
 // The crown and shoulders can hide hunters at close range. Raise the
 // default orbit, preserving stick yaw and independent split-screen zoom.
 function view(p,camera,yaw,pitch,zoom){
   const big=p===giant,pos=p.pos
   const angle=yaw+(big?0:Math.atan2((hunters.indexOf(p)-1)*3.35,-4.7))
   const tilt=T.MathUtils.clamp((big?1.18:.96)+pitch,.38,1.42)
   const d=Math.max(6,zoom*(big?16:13))*Math.min(1.48,Math.max(1,.79/camera.aspect))
   const reach=d*Math.cos(tilt),y=pos.y+(big?.46:.25)
   const x=pos.x-T.MathUtils.clamp(pos.x*.34,-1.7,1.7)
   const z=pos.z-T.MathUtils.clamp(pos.z*.34,-1.7,1.7)
   camera.position.set(x+Math.sin(angle)*reach,y+d*Math.sin(tilt),z+Math.cos(angle)*reach)
   camera.lookAt(x,y,z)
 }
 function pose(){
   if(giant.out)return
   const scale=1.73
   scene.scale.setScalar(scale)
   const feet=new T.Vector3(giant.pos.x,giant.pos.y-(giant.doll.live?.32:.87),giant.pos.z)
   scene.position.multiplyScalar(scale).addScaledVector(feet,1-scale)
 }
 const timeout=()=>finish([giant],name(giant)+' wins as the giant!')
 return {action:giant===m.roster[0]?'Stomp':'Throw',giant,hp,plan,update,pose,view,timeout,
   hit:(p,q)=>hp.set(q,hp.get(q)-(p===giant?2:1)),
   scores:chip=>[giant,...hunters].map(p=>chip(name(p),p===giant?'#bd3449':'#136ab8',p.out?0:hp.get(p))).join(''),
   status:()=>impact>m.time?'Stomp incoming · Jump!':name(giant)+' is the giant · '+hunters.filter(p=>!p.out).length+' hunters',
   close(){
     layout.root.add(crown);crown.visible=false;hat.visible=visible
     size(normal);giant.protection=0;scene.scale.setScalar(1);scene.position.setScalar(0)
     shock.visible=danger.visible=false
   }}
}

// Apply a temporary palette only to the pooled bots. Player wardrobes share
// base materials, so replace references and restore the originals on exit.
function zombieLook(p){
 const restore=[],skin=new T.MeshStandardMaterial({color:0x8dd149}),coat=new T.MeshStandardMaterial({color:0x713b90})
 p.scene.traverse(obj=>{
   if(['shirt','hat','back','pants'].includes(obj.name)){
     const on=obj.visible;restore.push(()=>obj.visible=on);obj.visible=false
   }
   if(['skin','torso','sleeve','forearm','thigh','shin'].includes(obj.name)||obj.parent?.parent?.name==='shoes'){
     const mat=obj.material;restore.push(()=>obj.material=mat)
     obj.material=['skin','forearm'].includes(obj.name)||obj.parent?.parent?.name==='shoes'?skin:coat
   }
 })
 return ()=>{restore.forEach(fn=>fn());skin.dispose();coat.dispose()}
}
function zombies({m,layout,roster,spawn,fx,finish,knockOut,name,actionKey,controls}){
 const crew=m.roster,foes=m.bots,hp=new Map(),ready=new Map(),rise=new Map()
 const {aid,aidRing,flashes}=layout,restore=foes.map(zombieLook)
 let supplies=6,cycle=0,kos=0
 aid.visible=aidRing.visible=false
 crew.forEach((p,i)=>{
   p.team=1;spawn(p,(i-(crew.length-1)/2)*1.9,1.2)
   ready.set(p,0);hp.set(p,7);flashes[i].visible=false
 })
 function deploy(p,i){
   const [x,z]=portals[i]
   p.team=2;spawn(p,x,z);hp.set(p,2);p.cpu.attack=m.time+.93
   fx.burst(p.pos,'wind',1.25)
 }
 foes.forEach((p,i)=>{
   if(i<=crew.length)deploy(p,i)
   else {p.team=2;knockOut(p);rise.set(p,(i-1)*m.limit*.23)}
 })
 function plan(){
   for(const p of foes){
     if(p.out)continue
     const q=nearest(crew.filter(q=>!q.out),q=>distance(p.pos,q.pos))
     if(!q)continue
     const d=distance(p.pos,q.pos)
     seek(p,q.pos,m,d<1.27?.1:.34+.42*m.time/m.limit)
     strike(p,q,m,[1.36,.98,.69][m.skill])
   }
 }
 function update(){
   const t=m.time
   for(const [i,p] of crew.entries()){
     const flash=flashes[i]
     if(p.out){flash.visible=false;continue}
     if(controls.get(p).use&&t>=ready.get(p)&&!p.holder&&!p.captive&&!p.disabled){
       ready.set(p,t+5);ring(flash,p.pos,.32)
       sound('bell',.43,1.74,p.pan);fx.burst(p.pos,'score',1)
       for(const q of foes)if(!q.out&&p.pos.distanceTo(q.pos)<4.4&&clearReach(p,q.pos)){
         burst(p,q,7.2,fx);hp.set(q,hp.get(q)-1)
       }
     }
     const wait=ready.get(p)-t
     flash.visible=wait>4.7
     if(flash.visible)flash.scale.setScalar(.32+(5-wait)*14)
     if(!p.holder)p.hint=wait>0?'Flash in '+Math.ceil(wait)+'s':actionKey(p)+' · Flash'
   }
   hitPoints(roster,hp,fx,knockOut)
   if(crew.every(p=>p.out))return finish([],'Zombies overran the pier!')
   for(const [i,p] of foes.entries()){
     if(!p.out)continue
     if(!rise.has(p)){rise.set(p,t+3.1-1.6*t/m.limit);kos++}
     if(t>=rise.get(p)){
       rise.delete(p);deploy(p,i)
     }
   }
   if(t>=supplies){
     if(!aid.visible){
       const [x,z]=[[0,0],[-4,-3],[4,3],[4,-3],[-4,3]][cycle++%5]
       aid.position.set(x,1,z);aid.visible=true;ring(aidRing,aid.position,1.02)
     }
     aid.position.y=1+.22*Math.sin(t*4);aid.rotation.y=t*1.8
     const lost=crew.find(p=>p.out)
     const collector=crew.find(p=>!p.out&&(lost||hp.get(p)<7)&&p.pos.distanceTo(aid.position)<1.49)
     if(collector){
       if(lost){spawn(lost,aid.position.x+1.65,aid.position.z);lost.guard=1.4;hp.set(lost,5)}
       else hp.set(collector,Math.min(7,hp.get(collector)+3))
       sound('bell',.47,1.26);fx.burst(aid.position,'score',1.45)
       aid.visible=aidRing.visible=false;supplies=t+8
     }
   }
 }
 return {hp,plan,update,hit:(p,q)=>hp.set(q,hp.get(q)-1),
   timeout:()=>finish(crew,'Sunrise! Crew saved · '+kos+' KOs'),
   scores:chip=>'<span>Crew HP</span>'+crew.map(p=>chip(name(p),p.color,p.out?0:hp.get(p))).join(''),
   status:()=>aid.visible?'First aid · '+(crew.some(p=>p.out)?'Revive a friend':'Recover 3 HP'):'Survive until dawn · '+kos+' KOs',
   close(){restore.forEach(fn=>fn());aid.visible=aidRing.visible=false;flashes.forEach(g=>g.visible=false)}}
}
export const playMonsters=args=>args.m.mode==='giant'?giants(args):zombies(args)
