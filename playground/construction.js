import * as T from 'three'
import {AABB,Body,RaycastResult,Vec3} from 'cannon-es'
import {sound} from './audio.js'

// The same grid fits bridges, stepped ramps and two storeys of wall.
const step=2.5,rise=1.25,budget=24
const parts=[
 {name:'Ramp',w:2.46,h:.16,d:Math.hypot(2.4,1.2),angle:-Math.atan(.5)},
 {name:'Deck',w:2.46,h:.16,d:2.46},
 {name:'Wall',w:2.46,h:2.5,d:.25},
 {name:'Pillar',w:1.04,h:rise,d:1.04},
 {name:'Undo'}
]
const paint=[0xf15540,0x2a97e8,0xaa68ef,0x38b462]
const ready=p=>p.tool==='builder'&&!p.disabled&&!p.captive&&!p.holder&&!p.weapon&&!p.haul&&!p.moving&&!p.fishing&&!p.limbs.some(l=>l.item)
const snap=v=>step*Math.round(v/step)

export function construction({root,world,body,group,box,blocks,wreck,site}){
 const placed=[],kit=[],cube=new T.BoxGeometry(),edges=new T.EdgesGeometry(cube)
 let clock=0,tell=()=>{},sparks
 // Keep transient structures out of the street index and world save.
 // The visual prototypes and placement guides are reused across rebuilds.
 for(const color of paint){
   const ghost=group(root)
   ghost.visible=false
   const guide=new T.Mesh(cube,new T.MeshBasicMaterial({transparent:true,opacity:.32,depthWrite:false}))
   ghost.add(guide,new T.LineSegments(edges,new T.LineBasicMaterial({color:0xffffff})))
   const models=parts.slice(0,-1).map(({w,h,d,name})=>{
     const g=new T.Group(),flat=h<.2
     box(g,0x7d492f,0,0,0,w,h,d)
     if(flat){
       for(let i=-2;i<=2;i++)box(g,i%2?0xf1af57:0xffc975,0,h*.32,i*d/5,w-.06,.082,d/5-.019)
       for(const s of [-1,1])box(g,color,s*(w/2-.09),.1,0,.16,.029,d)
       if(name==='Ramp')for(const s of [-1,1]){
         box(g,0xfffae7,s*.25,.11,0,.77,.024,.15).rotation.y=s*.66
       }
     }else{
       for(let i=-2;i<=2;i++)box(g,i%2?0xf6bf65:0xde9d4c,0,h*i/5,0,w+.015,h/5-.02,d+.018)
       for(const s of [-1,1]){
         box(g,color,s*(w/2-.1),0,0,.19,h,d+.06)
         box(g,0x735239,0,s*(h/2-.09),0,w+.04,.17,d+.069)
       }
     }
     return g
   })
   kit.push({ghost,guide,models,index:0})
 }
 const label=p=>parts[kit[p.slot].index].name
 const ray=new RaycastResult(),from=new Vec3(),to=new Vec3()
 function cast(a,b){
   return world.raycastClosest(a,b,{collisionFilterMask:1},ray)?ray.body:null
 }
 function bounds(b){
   if(b.aabbNeedsUpdate)b.updateAABB()
   return b.aabb
 }
 // Check the whole footprint against players, cargo and scenery. Ramps
 // reserve their swept volume so the builder can't wedge a body inside.
 const footprint=new AABB()
 function occupied({x,y,z,half}){
   footprint.lowerBound.set(x-half.x,y-half.y,z-half.z)
   footprint.upperBound.set(x+half.x,y+half.y,z+half.z)
   for(const b of world.broadphase.aabbQuery(world,footprint)){
     if(!b.collisionFilterMask||b.terrain)continue
     const {lowerBound:l,upperBound:u}=bounds(b)
     if(l.x>=x+half.x||u.x<=x-half.x||l.z>=z+half.z||u.z<=z-half.z||
       l.y>=y+half.y||u.y<=y-half.y)continue
     return true
   }
   return false
 }
 function plan(p){
   const {index}=kit[p.slot],spec=parts[index]
   const items=placed.filter(v=>v.owner===p.slot&&v.part.hp)
   if(spec.name==='Undo'){
     const undo=items.at(-1)
     return undo?{...undo,undo}:{error:'Nothing to undo'}
   }
   if(items.length===budget)return {error:'Use Undo to reclaim a piece'}
   const {w,h,d,angle=0}=spec
   const yaw=Math.round(p.face/(Math.PI/2))*Math.PI/2
   const dx=Math.round(Math.sin(yaw)),dz=Math.round(Math.cos(yaw))
   from.copy(p.pos);to.copy(from);to.y-=1.11
   const footing=cast(from,to)
   if(!footing?.piece?.hp||footing.type!==Body.STATIC||Math.abs(p.core.velocity.y)>3.6)return {error:'Stand on solid ground'}
   const origin=footing.piece.built
   let x=snap(p.pos.x)+dx*step,z=snap(p.pos.z)+dz*step
   if(origin){x=origin.x+dx*step;z=origin.z+dz*step}
   const floor=origin?origin.top:ray.hitPointWorld.y
   const flat=h<.2
   let support=footing.piece,base=floor
   // Pillars and walls stack from their own foundation. Decks and ramps
   // can cantilever from the last piece underfoot, including over water.
   from.set(x,floor+(flat?.24:3.85),z);to.set(x,floor-.34,z)
   const below=cast(from,to)
   if(below?.type===Body.STATIC&&below.piece?.hp&&(!flat||Math.abs(ray.hitPointWorld.y-floor)<.055)){
     if(!flat||!origin){support=below.piece;base=ray.hitPointWorld.y}
   }else if(!flat)return {error:'Build a foundation first'}
   if(support.floor?.terrain&&!origin){
     // A heightfield patch can include an entire ridge. Check the
     // actual footprint, not its bounding box, and level the base.
     let high=base,low=base
     for(const i of [-1,0,1])for(const j of [-1,0,1]){
       const v=site.height(x+i*(dx?d:w)*.5,z+j*(dx?w:d)*.5)
       if(v!=null){low=Math.min(low,v);high=Math.max(high,v)}
     }
     if(high-low>.38)return {error:'Choose a gentler slope'}
     base=high
   }
   if(!flat&&base>floor+.24&&!support.built)return {error:'Choose an open spot'}
   if(flat&&!origin)base+=.17
   const top=base+(flat?angle?rise:0:h)
   const y=flat?(base+top)/2-.08:base+h/2
   const half={x:(dx?angle?2.44:d:w)/2-.01,y:(angle?.68:h/2)-.009,z:(dz?angle?2.44:d:w)/2-.01}
   const plan={x,y,z,yaw,angle,spec,half,top,support}
   from.copy(p.pos);to.set(x,Math.max(p.pos.y,y),z)
   const barrier=cast(from,to)
   if(barrier&&barrier!==support&&barrier!==footing||occupied(plan))plan.error='Choose an open spot'
   return plan
 }
 function transform(g,t){
   g.position.set(t.x,t.y,t.z)
   g.rotation.set(t.angle,t.yaw,0,'YXZ')
 }
 function use(p){
   if(!ready(p))return false
   const t=plan(p),k=kit[p.slot]
   k.next=0
   if(t.error){tell(t.error);sound('pop',.19,.54,p.pan);return false}
   if(t.undo)return wreck.hit(t.b,t.part.max,t.b.position,p.pan)
   const {w,h,d,name}=t.spec
   const g=k.models[k.index].clone()
   root.add(g);transform(g,t)
   const b=body(0,t.x,t.y,t.z,w,h,d)
   b.quaternion.copy(g.quaternion);b.aabbNeedsUpdate=true
   const part={kind:name,material:'wood',max:5,hp:5,g,bodies:[b],extras:[],built:t}
   b.piece=part
   const {lowerBound,upperBound}=bounds(b)
   const blocker={part,box:new T.Box3(new T.Vector3().copy(lowerBound),new T.Vector3().copy(upperBound))}
   blocks.push(blocker)
   ;(t.support.fixtures??=[]).push(b)
   Object.assign(t,{g,b,part,blocker,owner:p.slot})
   placed.push(t)
   sparks?.burst(b.position,'wind',.64);sound('crate',.42,1.22,p.pan)
   return true
 }
 function interaction(p){
   if(!ready(p))return
   const k=kit[p.slot],next=(k.index+1)%parts.length
   return {label:'Next · '+parts[next].name,use(){
     k.index=next;k.next=0
     sound('pop',.23,.86+next*.13,p.pan)
   }}
 }
 function remove(i){
   const [t]=placed.splice(i,1)
   const fixtures=t.support.fixtures
   fixtures.splice(fixtures.indexOf(t.b),1)
   blocks.splice(blocks.indexOf(t.blocker),1)
   if(t.b.world)world.removeBody(t.b)
   root.remove(t.g);t.part.hp=0
 }
 function reset(){
   while(placed.length)remove(placed.length-1)
   for(const k of kit){k.index=k.next=0;k.ghost.visible=false}
 }
 function update(players,dt,fx,announce){
   clock+=dt;tell=announce;sparks=fx
   for(let i=placed.length-1;i>=0;i--)if(!placed[i].part.hp){
     remove(i)
     for(const k of kit)k.next=0
   }
 }
 function pose(players){
   for(const k of kit)k.ghost.visible=false
   for(const p of players){
     if(!ready(p))continue
     const k=kit[p.slot]
     if(!k.next||clock>=k.next){
       k.plan=plan(p);k.next=clock+.07
     }
     const t=k.plan
     if(!t.spec)continue
     transform(k.ghost,t)
     k.ghost.scale.set(t.spec.w+.04,t.spec.h+.04,t.spec.d+.04)
     k.guide.material.color.setHex(t.error?0xff3048:t.undo?0xffad31:0x00e9ad)
     k.ghost.visible=true
   }
 }
 return {placed,use,label,interaction,update,pose,reset,plan}
}
