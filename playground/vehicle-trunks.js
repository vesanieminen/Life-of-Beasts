import {Vec3,RaycastResult} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const point=(k,x,z,y=.42)=>k.b.pointToWorldFrame(new Vec3(x,y,z))
const noun=b=>b.piece.kind
export function luggageRack({world,cargo,site},fleet,freight){
 const cars=fleet.filter(k=>k.trunk)
 const ray=new RaycastResult()
 function detach(k){
   const b=k.load
   if(!b)return
   freight.detach(k)
   b.piece.g.visible=!!b.piece.hp
   b.piece.g.scale.copy(k.trunk.scale)
   return b
 }
 function spill(k){
   const b=detach(k)
   if(!b||!b.world)return
   // Drop the original object vertically clear of the chassis. Never
   // spawn a replacement or leave it masked when the hatch is torn off.
   b.position.copy(point(k,0,-1.23,1.52));b.aabbNeedsUpdate=true
   b.velocity.copy(k.b.velocity);b.velocity.y=2.68
 }
 for(const k of cars)k.trunk.spill=()=>spill(k)
 function toggle(k,open){
   k.trunk.open=open;k.b.wakeUp()
   sound('clang',.32,open?1.39:.88)
 }
 function update(k,dt){
   const lid=k.trunk
   if(lid.open&&k.b.velocity.length()>1)toggle(k,false)
   const target=lid.open?1.41:0
   lid.g.rotation.x+=Math.max(-6*dt,Math.min(6*dt,target-lid.g.rotation.x))
   const b=k.load
   if(!b)return
   if(!b.world||!b.piece.hp){detach(k);return}
   b.piece.g.visible=lid.g.rotation.x>.22
   b.position.copy(point(k,0,-1.244,.644));b.quaternion.copy(k.b.quaternion)
   b.velocity.copy(k.b.velocity);b.angularVelocity.setZero();b.aabbNeedsUpdate=true
 }
 function nearby(p,k,players,hatch){
   // A carried item takes priority over an object sitting at the bumper.
   let choice,range=1.89
   for(const {b} of cargo){
     if(!b.world||b.teamLoad||b.loadedBy||!b.piece?.hp)continue
     if(players.some(q=>q!==p&&q.limbs.some(l=>l.item===b)))continue
     const held=p.limbs.some(l=>l.item===b),distance=b.position.distanceTo(hatch)
     if(!held&&distance>=range||distance>2.42||!clearReach(p,b.position,b))continue
     if(held)return b
     choice=b;range=distance
   }
   return choice
 }
 function release(k,p,announce){
   const b=k.load,start=point(k,0,-1.94)
   for(const x of [0,.99,-.99]){
     const v=point(k,x,-2.712,.035)
     if(!site.at(v.x,v.z)?.hp)continue
     if(world.raycastClosest(start,v,{collisionFilterMask:1},ray))continue
     if(world.bodies.some(q=>{
       if(q===k.b||q===b||!q.collisionFilterMask||q.piece?.floor) return false
       if(q.aabbNeedsUpdate)q.updateAABB()
       const {lowerBound:l,upperBound:u}=q.aabb
       return l.x<v.x+.56&&u.x>v.x-.56&&l.z<v.z+.56&&u.z>v.z-.56&&l.y<v.y+.55&&u.y>v.y-.53
     }))continue
     detach(k);b.position.copy(v);b.quaternion.set(0,0,0,1);b.aabbNeedsUpdate=true
     b.velocity.setZero();b.angularVelocity.setZero();toggle(k,false)
     sound('crate',.42,.84,p.pan)
     return
   }
   announce('Step aside and clear the space behind the car')
 }
 function luggage(p,players,announce){
   if(p.car||p.disabled||p.holder||p.captive||p.haul||p.moving)return
   for(const car of cars){
     const {trunk,b,load}=car
     if(!b.world||!trunk.g.visible||car.towedBy||!car.ground||b.velocity.length()>.61)continue
     const local=b.pointToLocalFrame(p.pos)
     if(Math.abs(local.x)>1.72||local.z> -1.6||local.z< -3.64||Math.abs(local.y) > 1.55)continue
     const hatch=point(car,0,-1.96)
     // Cargo in hand may sit directly between its carrier and the
     // latch. Ignore only loose luggage, never a wall or another car.
     let blocked=false
     world.raycastAll(p.pos,hatch,{collisionFilterMask:1},hit=>{
       if(hit.body!==b&&!hit.body.piece?.cargo){blocked=true;hit.abort()}
     })
     if(blocked)continue
     const target=trunk.open&&!load?nearby(p,car,players,hatch):null
     const label=!trunk.open?'Open trunk'+(load?' · '+noun(load):''):load?'Take '+noun(load):
       target?'Store '+noun(target):'Close trunk'
     return {label,use(){
       if(!trunk.open)return toggle(car,true)
       if(load)return release(car,p,announce)
       if(target){
         p.releaseProps()
         car.load=target;car.loadMask=target.collisionFilterMask
         target.wakeUp();target.loadedBy=car;target.collisionFilterMask=0
         trunk.scale=target.piece.g.scale.clone();target.piece.g.scale.multiplyScalar(.728)
         update(car,0)
         sound('crate',.38,1.31,p.pan)
       }
       toggle(car,false)
     }}
   }
 }
 return {luggage,update,spill}
}
