import * as T from 'three'
import {Body} from 'cannon-es'
import {sound} from './audio.js'

const delay=36,duration=2.4
const events=new Set(['packing pallet','fruit stand','warehouse wall','warehouse pillar','roof truss'])
const excluded=new Set(['test wall','barricade','cloud'])
const roof=new Set(['roof','canopy','roof truss'])
// The stopped City Line can be repaired even if the damaged pier is in
// deep water or the missing carriage normally moves under its own power.
const eligible=p=>p.kind==='city train'||p.kind==='rail pier'||!p.cargo&&!excluded.has(p.kind)&&(p.bodies[0].type===Body.STATIC||p.kind==='door')&&
  (p.base||p.supports||events.has(p.kind)||p.kind==='land'||p.kind==='dock')
const priority=p=>p.floor?-100:roof.has(p.kind)?100:p.bodies[0].position.y

// One reusable, non-colliding crew. No wallet, scrap or mission hooks are
// fired by restoration. A new hit always starts the quiet period over.
export function constructionCrews({site,repair,work,jobs,trouble,busy,...art}){
 const crew=workers(art),pending=new Map()
 let clock=0,scan=0,next=0,current=null,start=0
 function broken(part){
   if(eligible(part))pending.set(part,{hp:part.hp,ready:clock+delay})
   if(part===current)leave()
 }
 function leave(){
   current=null;crew.g.visible=false;next=clock+.35
 }
 function reset(){
   pending.clear();clock=scan=0;leave()
 }
 function reserved(p){
   if(busy?.(p)||repair.claimed(p)||trouble?.fires.has(p))return true
   const {x,z}=p.g.position
   for(const v of [work?.target,work?.incident,jobs?.active&&jobs.target]){
     if(v&&Math.hypot(x-v.x,z-v.z)<3.3)return true
   }
   return false
 }
 function update(dt,players,fx){
   clock+=dt
   // Cracks don't produce break events. Scan at city maintenance cadence,
   // not simulation cadence, and keep the fast path proportional to damage.
   if(clock>=scan){
     scan=clock+1.5
     for(const p of site.pieces){
       if(p.hp>0&&p.hp<p.max&&eligible(p)&&pending.get(p)?.hp!==p.hp)broken(p)
     }
     for(const p of pending.keys())if(p.hp===p.max)pending.delete(p)
   }
   if(!current&&pending.size&&clock>=next){
     next=clock+1
     let best,rank=Infinity
     for(const [p,job] of pending){
       if(p.hp===p.max||job.ready>clock||reserved(p))continue
       const r=priority(p)
       if(r>=rank||!repair.canRestore(p))continue
       best=p;rank=r
       if(p.floor)break
     }
     if(!best)return
     current=best;start=clock
     crew.place(current)
   }
   if(!current)return
   const p=current,record=pending.get(p)
   if(p.hp===p.max){pending.delete(p);leave();return}
   if(!record||record.hp!==p.hp){broken(p);return}
   if(reserved(p)){leave();return}
   const age=clock-start
   const near=players.some(a=>a.pos.distanceSquared(p.g.position)<18*18)
   crew.pose(age)
   if(near&&age>.72&&Math.floor(age*3)!==Math.floor((age-dt)*3))sound('clang',.09,.92+.16*Math.sin(age*3))
   if(age<duration)return
   // Recheck the actual footprint after the animation. Even a parked
   // vehicle or a parcel that arrived during the last swing must block it.
   if(repair.canRestore(p)){
     site.restore(p);pending.delete(p)
     if(near){fx.burst(p.g.position,'wind',.86);sound('bell',.18,1.12)}
   }else record.ready=clock+3
   leave()
 }
 reset()
 return {broken,reset,update,
   get pending(){return pending.size},
   get active(){return current},
   get status(){return current?'Crew fixing '+(current.kind==='land'?'street':current.kind):pending.size?'Repairs queued · '+pending.size:''},
   get target(){return current?.g.position||null}}
}

function workers({root,group,cyl,egg,box}){
 const g=group(root),deck=group(g),team=[]
 g.name='Construction crew'
 const ink=0x20385a,gold=0xffc42c,vest=0xfb641a,white=0xfffaeb
 for(const s of [-1,1]){
   const person=group(deck)
   const skin=s<0?0x2fcaca:0xa78aeb
   egg(person,vest,0,.68,0,.33,.41,.27)
   cyl(person,white,0,.65,0,.331,.089).scale.z=.84
   egg(person,skin,0,1.19,0,.395)
   for(const side of [-1,1])egg(person,ink,.145*side,1.21,.36,.038)
   box(person,ink,0,1.08,.38,.119,.024,.025)
   egg(person,gold,0,1.45,0,.416,.25,.425)
   cyl(person,gold,0,1.4,.046,.444,.073)
   box(person,white,0,1.54,.35,.19,.075,.09)
   const feet=[-1,1].map(side=>egg(person,ink,.142*side,.184,0,.128,.187,.178))
   const arm=group(person,.32,.78,.04)
   egg(arm,skin,0,0,.204,.107,.116,.29)
   cyl(arm,0x985230,0,.17,.431,.046,.55)
   box(arm,ink,0,.45,.43,.193,.19,.39)
   egg(person,skin,-.29,.68,.12,.133,.216,.13)
   team.push({person,feet,arm,s})
   const cone=group(deck,s*1.6,0,-.32)
   box(cone,ink,0,.03,0,.44,.066,.44)
   cyl(cone,vest,0,.34,0,.201,.6,.046)
   cyl(cone,white,0,.355,0,.129,.114,.1)
 }
 box(deck,ink,0,-.105,0,3.98,.166,1.45)
 for(let i=0;i<11;i++)box(deck,gold,i*.36-1.8,-.109,-.74,.19,.16,.03).rotation.z=.34
 const frame=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry()),new T.LineBasicMaterial({color:gold}))
 g.add(frame)
 const progress=group(g)
 box(progress,ink,0,0,0,2.1,.19,.19)
 const bar=box(progress,0x5fffd7,0,0,0,1,.129,.212)
 let height=0
 function place(p){
   const b=p.bodies[0]
   if(b.aabbNeedsUpdate)b.updateAABB()
   const {lowerBound:l,upperBound:u}=b.aabb
   const w=u.x-l.x,h=u.y-l.y,d=u.z-l.z
   g.position.set((l.x+u.x)/2,0,(l.z+u.z)/2)
   g.rotation.y=w>=d?0:Math.PI/2
   frame.position.y=(l.y+u.y)/2
   frame.scale.set(Math.max(w,d)+.04,h+.04,Math.min(w,d)+.04)
   height=Math.max(.16,frame.position.y-.83)
   deck.position.z=-Math.min(w,d)/2-.72
   progress.position.set(0,Math.max(u.y+.25,height+2),deck.position.z)
   g.visible=true;pose(0)
 }
 function pose(t){
   const fill=Math.min(1,t/duration),arrival=Math.min(1,t/.58)
   bar.scale.x=fill*2;bar.position.x=fill-1
   deck.position.y=.16+(height-.16)*arrival
   for(const {person,feet,arm,s} of team){
     const beat=Math.sin(t*9+s)
     person.position.set(s*(1.12-.46*arrival),Math.abs(beat)*.058,0)
     person.rotation.y=-s*.43
     arm.rotation.x=-.1+.94*beat
     feet[0].position.z=beat*.16*(1-arrival);feet[1].position.z=-feet[0].position.z
   }
 }
 return {g,place,pose}
}
