import * as T from 'three'
import {Vec3,RaycastResult} from 'cannon-es'
import {sound} from './audio.js'

const point=(car,x,y,z)=>car.b.pointToWorldFrame(new Vec3(x,y,z))

// Cargo retains its original identity in the shared physics world, so damage,
// deliveries and rebuilds still refer to the same parcel or crate.
export function hauling({world,cargo}){
 function detach(car){
   const b=car.load
   if(!b)return
   b.collisionFilterMask=car.loadMask
   b.loadedBy=null;car.load=null;car.raised=false
   b.wakeUp()
 }
 function blocked(car,b,end){
   let wall=false
   world.raycastAll(point(car,0,.38,0),end,{collisionFilterMask:1},hit=>{
     if(hit.body!==car.b&&hit.body!==b){wall=true;hit.abort()}
   })
   return wall
 }
 function hoist(car,players){
   if(!car.ground||car.b.velocity.length()>2.5)return 'Stop to handle cargo'
   const {forks,load}=car
   const target=point(car,0,.56-car.h/2,forks?1.87:-2.9)
   if(load){
     // Test the whole drop area, including players who can walk up under
     // raised forks. Never teleport a load across a wall.
     const {x,y,z}=target
     const occupied=world.bodies.some(b=>{
       if(b===car.b||b===load||b.piece?.floor||b.collisionFilterMask===0)return false
       if(b.aabbNeedsUpdate)b.updateAABB()
       const {lowerBound:l,upperBound:u}=b.aabb
       return l.x<x+.54&&u.x>x-.54&&l.z<z+.54&&u.z>z-.54&&l.y<y+.6&&u.y>.06
     })
     if(occupied||blocked(car,load,target))return 'Clear the drop area'
     detach(car)
     load.position.copy(target);load.quaternion.set(0,0,0,1);load.aabbNeedsUpdate=true
     load.velocity.setZero();load.angularVelocity.setZero()
     sound('crate',.45,.86,car.driver.pan)
     return 'Unloaded'
   }
   let nearest,distance=forks?1.6:1.75
   for(const {b} of cargo){
     if(!b.world||b.loadedBy||b.teamLoad||b.mass<1||players.some(p=>p.limbs.some(l=>l.item===b)))continue
     const r=b.position.distanceTo(target)
     if(r>=distance||blocked(car,b,b.position))continue
     nearest=b;distance=r
   }
   if(!nearest){
     if(forks)car.raised=!car.raised
     return forks?'Line up forks with a crate':'Back up to a crate or parcel'
   }
   car.load=nearest;car.loadMask=nearest.collisionFilterMask
   nearest.loadedBy=car;nearest.collisionFilterMask=0;car.raised=true
   sound('crate',.45,1.35,car.driver.pan)
   return nearest.piece.kind==='parcel'?'Parcel secured':'Crate secured'
 }
 function follow(car,dt){
   const {forks,load,b}=car
   if(forks){
     const y=car.raised?1.14:-.415
     forks.position.y+=T.MathUtils.clamp(y-forks.position.y,-3*dt,3*dt)
   }
   if(!load)return
   if(!load.world||!load.piece?.hp){detach(car);return}
   load.position.copy(forks?point(car,0,forks.position.y+.565,1.748):point(car,0,.912,-1.022))
   load.velocity.copy(b.velocity);load.angularVelocity.setZero()
   load.quaternion.copy(b.quaternion);load.aabbNeedsUpdate=true
 }
 return {hoist,follow,detach}
}

// Sample the full hose path starting at the swivel. A wall between the
// nozzle and its base also blocks the stream.
export function hose({root,world}){
 const drop=new T.Object3D(),ray=new RaycastResult()
 const stream=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0x50e5ff}),30)
 stream.visible=false;stream.frustumCulled=false;root.add(stream)
 const white=new T.Color(0xe4ffff),blue=new T.Color(0x44c6ff)
 for(let i=0;i<30;i++)stream.setColorAt(i,i%3?blue:white)
 function stop(car){
   stream.visible=false;car.spray=null;car.jet=0
 }
 function update(car,dt,time,fx){
   const {turret,lights,driver:p}=car
   lights.visible=!!p
   lights.rotation.y=time*6
   if(!p){stop(car);return}
   const yaw=car.aim??car.yaw
   turret.rotation.y=yaw-car.yaw
   if(car.jet<=0){stop(car);return}
   car.jet-=dt
   const base=car.b.pointToWorldFrame(turret.position)
   const start=base.vadd(new Vec3(Math.sin(yaw)*1.36,0,Math.cos(yaw)*1.36))
   const end=base.vadd(new Vec3(Math.sin(yaw)*13,-1.65,Math.cos(yaw)*13))
   if(world.raycastClosest(base,end,{collisionFilterMask:1},ray)){
     end.copy(ray.hitPointWorld)
     if(ray.distance<1.38)start.copy(base)
     if(ray.body.mass&&ray.body.mass<5){
       ray.body.velocity.x+=Math.sin(yaw)*dt*14
       ray.body.velocity.z+=Math.cos(yaw)*dt*14
     }
     if(Math.floor(time*6)!==Math.floor((time-dt)*6))fx.burst(end,'splash',.44)
   }
   car.spray={start,end}
   stream.visible=true
   for(let i=0;i<30;i++){
     const t=(i/30+time*1.86)%1
     drop.position.lerpVectors(start,end,t)
     drop.position.y+=Math.sin(t*Math.PI)*.52
     drop.position.x+=Math.cos(i*13.4)*.21*t
     drop.position.z+=Math.sin(i*17.4)*.21*t
     drop.rotation.y=yaw;drop.scale.set(.088+t*.08,.092+t*.081,.326)
     drop.updateMatrix();stream.setMatrixAt(i,drop.matrix)
   }
   stream.instanceMatrix.needsUpdate=true
 }
 return {stop,update}
}

export function garages({root,site,group,box}){
 const pads=[[18.35,-5.9],[-22.9,13.4],[25,31.2]].map(([x,z],i)=>{
   const g=group(root,x,.096,z),r=i===2?.75:1.98
   const mat=new T.Mesh(new T.RingGeometry(r*.88,r,40),new T.MeshBasicMaterial({color:0x00a777}))
   mat.rotation.x=-Math.PI/2;g.add(mat)
   const symbol=group(g,0,.022,0)
   symbol.rotation.y=.69
   symbol.scale.setScalar(r*.52)
   const white=0xffffff
   box(symbol,white,0,0,0,.291,.034,1.534,.016)
   for(const s of [-1,1])box(symbol,white,.282*s,0,.846,.248,.041,.656).rotation.y=s*.34
   box(symbol,white,0,0,.564,.63,.039,.291)
   box(symbol,white,0,0,-.806,.57,.041,.543)
   box(symbol,0x00826b,0,.026,-.806,.273,.026,.26)
   return {g,x:i===2?28.2:x,z,water:i===2,tile:site.at(x,z)}
 })
 function service(car,dt,fx,announce){
   if(car.part.hp===car.part.max||!car.driver)return
   const {x,z}=car.b.position
   const inside=pads.some(pad=>pad.water===!!car.water&&pad.tile?.hp&&Math.hypot(x-pad.x,z-pad.z)<2)
   if(!inside||car.b.velocity.length()>1.1){car.service=0;return}
   car.service+=dt
   car.driver.hint='Repairing · '+Math.floor(100*car.service/1.26)+'%'
   if(car.service<1.26)return
   site.restore(car.part);car.service=0
   fx.burst(car.b.position,'score',1.22);sound('bell',.43,1.21,car.driver.pan)
   announce(car.name+' repaired')
 }
 function radar(c){
   for(const {g,tile} of pads){
     if(!tile.hp)continue
     const {x,z}=g.position
     c.fillStyle='#007450';c.fillRect(x-2.37,z-2.37,4.74,4.74)
     c.fillStyle='white';c.fillRect(x-.54,z-1.65,1.08,3.3);c.fillRect(x-1.65,z-.54,3.3,1.08)
   }
 }
 function update(){for(const pad of pads)pad.g.visible=!!pad.tile.hp}
 return {service,update,radar}
}
