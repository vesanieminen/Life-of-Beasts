import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'
import {unmountScenery} from './breakables.js'

// Simultaneous hits all see the same arena. Commit changes between physics steps.
const fracture={rubber:'pop',metal:'clang',stone:'boom',wood:'crack',ice:'shatter',cloud:'puff'}
const color={rubber:0xffe547,metal:0xff9a34,stone:0x32669c,wood:0xcb7739,ice:0x79eaff,cloud:0xffffff}
export function demolition(scene,world,fx){
 const pending=new Map(),damaged=new Set()
 const pool=[],chip=new T.Object3D(),tint=new T.Color()
 const debris=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),200)
 debris.count=0;debris.frustumCulled=false;scene.add(debris)
 const crack=new T.BufferGeometry().setFromPoints([
   [-1,0,-.8],[-.32,0,-.34],[-.32,0,-.34],[-.5,0,.03],[-.5,0,.03],[.13,0,.15],
   [.13,0,.15],[.17,0,.65],[.17,0,.65],[.83,0,1],[.13,0,.15],[.64,0,-.6]
 ].map(v=>new T.Vector3(...v)))
 const fissure=new T.LineBasicMaterial({color:0x21142b})
 let battlePreset
 function reset(preset){
   battlePreset=preset
   for(const part of damaged)if(part.mark)part.mark.visible=false
   damaged.clear();pending.clear();pool.length=debris.count=0
 }
 function prepareCrate(o){
   const b=o.b
   if(b.piece?.mark)b.piece.mark.visible=false
   b.piece={bodies:[b],material:'wood',max:4,hp:4,g:o.g,extras:[],cargo:o,mark:o.breakMark}
 }
 function hit(b,amount,at,pan=0){
   const part=b?.piece
   if(!part?.hp||!b.world)return false
   // All damage sources use the same gate, including shrapnel, support
   // failures and scripted explosions. Other modes have no battle preset.
   if(battlePreset&&(part.floor?.cloud||battlePreset==='standard'&&!part.small&&!part.cargo))return false
   const prev=pending.get(part)
   pending.set(part,{amount:(prev?.amount||0)+amount,at:at.clone(),pan})
   return true
 }
 function strike(p,a){
   const start=p.pos,end=start.clone(),dx=Math.sin(p.face),dz=Math.cos(p.face)
   const result=new C.RaycastResult()
   const cast=()=>world.raycastClosest(start,end,{collisionFilterMask:1},result)
   end.x+=a.range*dx;end.z+=a.range*dz
   if(!cast()){
     // An empty kick stamps the panel ahead. Never reach through a wall.
     if(a.kind!=='kick')return false
     end.x=start.x+dx*1.35;end.z=start.z+dz*1.35;end.y-=1.42
     if(!cast())return false
   }
   const b=result.body
   if(!b.piece||b.piece.cargo)return false
   return hit(b,a.kind==='kick'?2:1,result.hitPointWorld,p.pan)
 }
 function breakApart(part,at){
   const {floor,material}=part
   const origin=floor?.g.position||at
   const count=material==='cloud'?0:floor?24:14
   for(let i=0;i<count;i++){
     if(pool.length>=200)pool.shift()
     const r=Math.random()*6.28,s=1+Math.random()*5
     pool.push({x:origin.x+(Math.random()-.5)*(floor?.w||1),y:origin.y,
       z:origin.z+(Math.random()-.5)*(floor?.d||1),vx:Math.cos(r)*s,vz:Math.sin(r)*s,
       vy:1+Math.random()*7,turn:r,age:0,size:.14+Math.random()*.46,
       color:i%4===0?0xffdb70:floor?.color||color[material]})
   }
 }
 // Shrapnel shares the rendering pool. Sweep the entire path between
 // samples, so a fast chip cannot pass through a pane or hit twice.
 const from=new C.Vec3(),to=new C.Vec3(),ray=new C.RaycastResult()
 function scatter(at,pan=0,normal){
   const angle=Math.random()*Math.PI*2
   for(let i=0;i<10;i++){
     if(pool.length>=200)pool.shift()
     const r=angle+i*Math.PI/5,s=10+Math.random()*4
     if(normal&&s*(Math.cos(r)*normal.x+Math.sin(r)*normal.z)+(2.6+(i%3)*1.6)*normal.y<0)continue
     pool.push({x:at.x,y:at.y,z:at.z,vx:s*Math.cos(r),vz:s*Math.sin(r),
       vy:2.6+(i%3)*1.6,turn:r,age:0,size:.26+Math.random()*.16,
       color:i%2?0xffaf39:0x623b4c,sweep:new C.Vec3(at.x,at.y,at.z),next:0,pan})
   }
 }
 function update(dt){
   let n=0
   for(let i=pool.length-1;i>=0;i--){
     const f=pool[i]
     f.age+=dt;f.vy-=19*dt;f.x+=f.vx*dt;f.z+=f.vz*dt;f.y+=f.vy*dt
     if(f.sweep&&f.age>=f.next){
       from.copy(f.sweep);to.set(f.x,f.y,f.z)
       f.next=f.age+.032
       if(world.raycastClosest(from,to,{collisionFilterMask:1},ray)){
         const b=ray.body
         if(!b.piece?.floor)hit(b,1,ray.hitPointWorld,f.pan)
         if(b.type===C.Body.DYNAMIC&&!b.loadedBy){
           b.wakeUp()
           b.applyImpulse(new C.Vec3(f.vx*.12,f.vy*.12+.5,f.vz*.12),ray.hitPointWorld.vsub(b.position))
         }
         pool.splice(i,1);continue
       }
       f.sweep.copy(to)
     }
     if(f.y< -1||f.age>1.3){pool.splice(i,1);continue}
     const size=f.size*Math.min(1,(1.3-f.age)*2)
     chip.position.set(f.x,f.y,f.z)
     chip.rotation.set(f.turn+f.age*8,f.age*10,f.turn-f.age*5)
     chip.scale.set(size,size*.47,size*.8);chip.updateMatrix()
     debris.setMatrixAt(n,chip.matrix);debris.setColorAt(n++,tint.setHex(f.color))
   }
   debris.count=n
   if(n){debris.instanceMatrix.needsUpdate=true;debris.instanceColor.needsUpdate=true}
 }
 function markDamage(part,at=part.bodies[0].position){
   const {g,cargo,floor}=part
   if(!part.mark){
     part.mark=new T.LineSegments(crack,fissure)
     g.add(part.mark)
     if(cargo)cargo.breakMark=part.mark
   }
   const mark=part.mark
   mark.visible=true
   if(!part.built)damaged.add(part)
   if(floor)mark.position.set(0,floor.cloud?.13:.075,0)
   else{
     const local=g.worldToLocal(new T.Vector3(at.x,at.y,at.z))
     mark.position.copy(local);mark.rotation.x=Math.PI/2
   }
   mark.scale.setScalar((floor?Math.min(floor.w,floor.d)*.46:.5)*(1-.6*part.hp/part.max))
 }
 function flush(props,players,onBreak){
   if(!pending.size)return
   const gone=[]
   for(const [part,{amount,at,pan}] of pending){
     // Let a later support collapse requeue a piece we already grazed this tick.
     pending.delete(part)
     const {g,cargo,bodies,material,floor}=part
     if(!part.hp||!bodies[0].world)continue
     if(part.dig&&amount<part.max){
       part.dig(at,amount)
       fx.burst(at,'hit',.84);sound('thump',.49,.94,pan)
       continue
     }
     part.hp=Math.max(0,part.hp-amount)
     part.damage?.(at,amount)
     const broken=!part.hp
     fx.burst(at,material==='cloud'?'wind':'hit',broken?1.55:.64)
     sound(broken?fracture[material]:material==='metal'?'clang':material==='cloud'?'puff':'crack',
       broken?.75:.39,broken?.93:1.04+part.hp*.07,pan)
     if(!broken){
       markDamage(part,at)
       continue
     }
     if(cargo){
       for(const p of players)if(p.limbs.some(l=>l.item===cargo.b))p.releaseProps()
       const index=props.indexOf(cargo)
       if(index>=0)props.splice(index,1)
     }
     // Map iterators also visit newly queued dependent fixtures.
     for(const b of part.fixtures||[]){
       if(!b.piece.supports?.some(s=>s.hp))hit(b,b.piece.max,b.position,pan)
     }
     for(const b of bodies)if(b.world)gone.push(b)
     g.visible=false
     for(const extra of part.extras)extra.visible=false
     breakApart(part,at)
     onBreak?.(part,at)
     if(material!=='cloud')sound('boom',.34,1.42,pan)
   }
   if(gone.length)unmountScenery(world,gone)
 }
 return {reset,markDamage,prepareCrate,scatter,hit,strike,flush,update}
}
