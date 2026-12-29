import {streetLife} from './street-life.js'
import {routines} from './routines.js'
import {responses,occupant} from './response.js'
import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sound} from './audio.js'

const navy=0x203758,white=0xfff9df,blue=0x4abadd,gold=0xffc326,red=0xe74736
const colors=[0xff672d,0x019580,0x9273ec,0xff6497,0x228bdb,0x6da332]
// Bake rigid model pieces into one draw call. Leave walks, heads and
// traffic light lenses separate so they can be animated independently.
function bake(g){
 const data=[]
 g.updateMatrixWorld(true)
 g.traverse(o=>{
   if(!o.isMesh)return
   const geom=o.geometry.index?o.geometry.toNonIndexed():new T.BufferGeometry().copy(o.geometry)
   geom.applyMatrix4(o.matrixWorld)
   const colors=new Float32Array(geom.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
   geom.setAttribute('color',new T.BufferAttribute(colors,3));data.push(geom)
 })
 const model=new T.Mesh(mergeGeometries(data),new T.MeshStandardMaterial({vertexColors:true}))
 model.castShadow=model.receiveShadow=true
 g.clear().add(model)
}

export function city({root,site,world,cars,group,body,box,egg,cyl,mesh,doors,wreck,districts=[],power,block,paint}){
 const traffic=[],people=[]
 const wheelShape=new T.CylinderGeometry(.405,.405,.21,12)
 function shuttle(x,z,yaw,bus,color,role){
   const g=group(root),len=bus?5:3.27
   const b=body(0,x,bus?1.18:.78,z,1.86,bus?2.36:1.55,len)
   b.type=Body.KINEMATIC;b.updateMassProperties()
   const part=site.add(role||(bus?'bus':'traffic'),b,g,'metal',bus?9:5)
   const y=bus?-1.18:-.78
   box(g,color,0,y+.67,0,1.88,.89,len,.13)
   box(g,white,0,y+1.01,0,1.91,.16,len+.02)
   if(bus)box(g,0x21617b,0,y+1.64,-.593,1.74,1.13,3.664,.1)
   else box(g,navy,0,y+1.35,-.694,1.74,.61,.535,.073)
   const top=bus?2.25:1.819
   box(g,bus?gold:color,0,y+top,0,1.84,.17,bus?5:2.08,.07)
   for(const s of [-1,1])box(g,navy,s*.826,y+(top+1)/2,bus?2.39:.941,.087,top-1,.086)
   for(const s of [-1,1]){
     for(const side of [-1,1]){
       const w=mesh(g,wheelShape,navy,s*.877,y+.405,side*(len*.32))
       w.rotation.z=Math.PI/2
       cyl(g,white,s*.995,y+.405,side*(len*.32),.19,.04).rotation.z=Math.PI/2
     }
     box(g,0xffeb78,s*.63,y+.7,len*.5,.34,.22,.111)
     box(g,red,s*.63,y+.72,-len*.5,.34,.22,.111)
     if(bus)for(let k=-2;k<=2;k++)box(g,gold,s*.87,y+1.64,k*.98,.068,1.13,.089)
   }
   if(bus){
     box(g,navy,0,y+2.133,2.445,1.3,.34,.08)
     for(let k=-2;k<=2;k++)box(g,white,.193*k,y+2.133,2.494,.102,.127,.03)
   }
   if(role==='commuter'){
     // Fleet liveries read differently even from a block away.
     if(color===gold||color===0xffb524){
       box(g,navy,0,y+1.98,0,1.09,.24,.31)
       for(let s=-2;s<=2;s++)box(g,white,s*.18,y+1.98,.17,.1,.15,.035)
       for(const s of [-1,1])for(let i=-4;i<=4;i++)box(g,navy,s*.962,y+1.01,i*.25,.06,.147,.13)
     }else if(color===0xfffded||color===0x039596){
       box(g,color,0,y+1.38,-1.01,1.81,1.07,1.23)
       for(const s of [-1,1])box(g,red,s*.923,y+1.44,-1.04,.052,.23,.88)
       box(g,navy,0,y+1.39,-1.64,.045,.93,.033)
     }else if(color===0x9062db){
       for(const s of [-1,1])box(g,navy,0,y+1.938,s*.64,1.82,.094,.13)
       box(g,gold,0,y+2.123,0,1.27,.33,1.68,.083)
       for(const s of [-1,1])box(g,navy,s*.372,y+2.123,0,.088,.36,1.69)
     }
   }
   const dress=occupant({g,bus,y,role,color,group,box,cyl,egg,bake})
   bake(g)
   const actor={part,b,g,bus,x,z,yaw,len,role,rate:bus?4.7:6.25,wait:0,...dress()}
   if(!role)traffic.push(actor)
   return actor
 }
 shuttle(-10,-1.47,Math.PI/2,true,gold)
 shuttle(16,-1.47,Math.PI/2,false,red)
 shuttle(20,-19.45,-Math.PI/2,true,blue)
 shuttle(-19,-19.45,-Math.PI/2,false,0xd584ed)
 const dispatch=responses({root,site,world,cars,shuttle,traffic,group,box,egg,wreck})
 // Same toy proportions and simple face as the player, with a shorter
 // silhouette, small shoes, hats and a visible walk cycle.
 const simple=new T.SphereGeometry(1,12,8)
 function walker(points,i,list=people){
   function egg(p,c,x,y,z,a,b=a,d=a){
     const m=mesh(p,simple,c,x,y,z);m.scale.set(a,b,d);return m
   }
   const g=group(root),coat=group(g),color=colors[i%colors.length]
   const skin=[0xffb840,0xffcf75,0xf7a654][i%3]
   egg(coat,color,0,.72,0,.323,.383,.27)
   egg(coat,skin,0,1.25,0,.4,.405,.407)
   for(const s of [-1,1])egg(coat,0x191724,s*.142,1.28,.383,.04)
   box(coat,navy,0,1.168,.405,.126,.024,.021)
   cyl(coat,color,0,1.53,0,.393,.13,.325)
   if(i%2)egg(coat,color,0,1.58,0,.328,.14,.328)
   else cyl(coat,white,0,1.508,0,.432,.048)
   bake(coat)
   const legs=[],arms=[]
   for(const s of [-1,1]){
     const leg=group(g,s*.138,.48,0),arm=group(g,s*.312,.91,0)
     egg(leg,navy,0,-.153,0,.104,.217,.105)
     egg(leg,white,0,-.356,.027,.123,.114,.154)
     egg(arm,skin,0,-.17,0,.088,.224,.098)
     legs.push(leg);arms.push(arm)
   }
   list.push({g,legs,arms,points,i,color,skin})
 }
 const residents=routines({people,walker,doors,group,box,egg,bake,site,traffic:dispatch.all})
 const streets=streetLife({root,site,districts,power,wreck,body,group,box,cyl,egg,bake,block,paint,walker,shuttle,cars})
 const citizens=[...people,...streets.locals]
 let time=0,light=2
 function reset(){
   time=0;light=2;dispatch.reset();streets.reset()
   for(const d of doors){
     d.open=false;d.offset=0;d.b.velocity.setZero();d.b.position.x=d.x
     d.b.aabbNeedsUpdate=true;d.part.g.position.x=d.x
     d.bounds.setFromCenterAndSize(d.part.g.position,new T.Vector3(2,2.76,.36))
   }
   for(const car of traffic){
     const {x,z,yaw,b,bus,g}=car
     b.position.set(x,bus?1.18:.78,z);b.velocity.setZero()
     b.quaternion.setFromAxisAngle(new Vec3(0,1,0),yaw)
     b.aabbNeedsUpdate=true;g.position.copy(b.position);g.rotation.y=yaw
     car.wait=0;car.speed=0
   }
   residents.reset()
 }
 reset()
 function door(p){
   if(p.disabled||p.holder||p.captive)return
   return doors.find(d=>d.part.hp&&Math.abs(d.x-p.pos.x)<1.45&&Math.abs(d.z-p.pos.z)<2.06&&p.pos.y<1.6&&p.pos.y>.25)
 }
 function use(d){
   d.open=!d.open;sound('pop',.26,d.open?1.2:.81)
 }
 // A kinematic sliding door has no sweep through the room. Reverse before
 // closing on either a person or cargo. Keep its camera blocker in sync.
 function slide(d,dt){
   if(!d.part.hp)return
   if(!d.open&&d.offset>.01)for(const b of world.broadphase.mobile||world.bodies){
     if(b.type!==Body.DYNAMIC)continue
     if(b.aabbNeedsUpdate)b.updateAABB()
     const {lowerBound:l,upperBound:h}=b.aabb
     if(h.y>.1&&l.y<2.8&&l.x<d.x+.99&&h.x>d.x-.99&&l.z<d.z+.28&&h.z>d.z-.28){
       d.open=true;break
     }
   }
   d.offset=T.MathUtils.clamp(d.offset+(d.open?dt:-dt)*4.7,0,2.07)
   d.b.velocity.x=(d.x-d.offset-d.b.position.x)/dt
 }
 const right=Math.PI/2
 function drive(car,dt){
   const {part,b,rate,bus}=car
   if(!part.hp)return
   const v=b.position
   let dx=0,dz=0
   if(v.z> -2&&v.x<31.4)dx=1
   else if(v.x>30&&v.z> -19.45)dz=-1
   else if(v.z< -18&&v.x> -31.4)dx=-1
   else dz=1
   // Snap only the corner coordinate. Traffic follows the inner lane in a
   // single direction. Stop for lights, missing road, parked cars and queues.
   if(dx>0)v.z=-1.47
   if(dx<0)v.z=-19.45
   if(dz<0)v.x=31.4
   if(dz>0)v.x=-31.4
   const distance=car.len*.5+.58
   const x=v.x+dx*distance,z=v.z+dz*distance
   const gate=dx>0?streets.signals.harbor:streets.signals.north
   const stop=dx&&dx*(x-gate.x)> -3.8&&dx*(x-gate.x)< -2.6&&gate.live&&gate.xLight!==2
   const walker=people.some(w=>w.g.visible&&Math.abs(w.g.position.x-x)<1.17&&Math.abs(w.g.position.z-z)<1.28)
   const gap=!site.at(x,z)?.hp
   const blocked=traffic.some(other=>other!==car&&other.part.hp&&Math.hypot(x-other.b.position.x,z-other.b.position.z)<other.len*.5+.63)
   const obstacle=cars.fleet.some(({b})=>b.world&&Math.hypot(x-b.position.x,z-b.position.z)<1.15)
   const target=stop||gap||blocked||walker||obstacle||car.stranded||car.transitStop?0:rate
   car.speed+=T.MathUtils.clamp(target-car.speed,-dt*22,dt*4.3)
   b.velocity.set(dx*car.speed,0,dz*car.speed)
   b.quaternion.setFromAxisAngle(new Vec3(0,1,0),dx?right*dx:dz<0?Math.PI:0)
   b.aabbNeedsUpdate=true
 }
 function before(dt){
   time+=dt
   streets.before(dt,time)
   light=streets.signals.harbor.xLight
   for(const d of doors)slide(d,dt)
   for(const car of traffic)drive(car,dt)
   dispatch.before(dt)
 }
 function update(players,dt,fx){
   for(const d of doors)if(d.part.hp){
     d.part.g.position.x=d.b.position.x
     d.bounds.min.x=d.b.position.x-1;d.bounds.max.x=d.b.position.x+1
   }
   streets.update(players,dt,time,fx)
   dispatch.update(players,dt,fx)
   for(const car of dispatch.all){
     const {g,b,part}=car
     if(!part.hp||car.active===false)continue
     car.driver.rotation.y=Math.sin(time*1.77+car.x)*.141
     car.driver.rotation.z=Math.sin(time*4+car.z)*.019
     g.position.copy(b.position);g.quaternion.copy(b.quaternion)
     for(const p of players){
       if(p.car||p.disabled||p.holder||p.bumpWait||p.ride||car.speed<3.6||p.pos.y>2.45)continue
       const local=b.pointToLocalFrame(p.pos)
       if(Math.abs(local.x)>1.49||local.z<car.len*.5-.16||local.z>car.len*.5+.64)continue
       p.releaseProps();p.fall(.45);p.doll.launch(b.velocity.x*1.35,4.5,b.velocity.z*1.35,3)
       p.bumpWait=.55;fx.burst(p.pos,'hit');sound('thump',.54,.87,p.pan)
     }
   }
   residents.update(players,dt,time,streets.signals)
 }
 return {walker,before,update,reset,door,use,doors,traffic,people,citizens,streets,dispatch:dispatch.start,radar:dispatch.radar,get response(){return dispatch.current},get light(){return light}}
}
