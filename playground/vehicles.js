import {taxi} from './taxi.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Vec3,Material,ContactMaterial} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach,unlink} from './combat.js'

const up=new Vec3(0,1,0),clamp=T.MathUtils.clamp
const ink=0x172842,cream=0xfff3d9,gold=0xffc42d

// Batch the painted shell and each wheel separately. Each moving kart uses
// five draws plus a brake lamp, even in four-player split screen.
function batch(g){
 const data=g.children.map(m=>{
   m.updateMatrix()
   const geo=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone()
   geo.applyMatrix4(m.matrix)
   const colors=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   return geo
 })
 const model=new T.Mesh(mergeGeometries(data),new T.MeshStandardMaterial({vertexColors:true}))
 model.castShadow=model.receiveShadow=true
 g.clear().add(model)
}

export function vehicles({root,site,world,group,body,box,cyl,egg}){
 function kart(x,z,paint){
   const b=body(32,x,.53,z,1.88,.94,2.48),g=group(root,x,.53,z)
   b.fixedRotation=true;b.updateMassProperties()
   const part=site.add('kart',b,g,'metal',6)
   const shell=group(g),wheels=[]
   box(shell,ink,0,-.08,0,1.57,.3,2.26,.14)
   box(shell,paint,0,.1,0,1.5,.4,2.33,.16)
   box(shell,paint,0,.34,.86,1.42,.3,.67,.14)
   box(shell,ink,0,.31,-.23,.86,.12,.76,.06)
   box(shell,ink,0,.54,-.58,.87,.61,.21,.095).rotation.x=-.16
   box(shell,cream,0,.56,-.49,.62,.36,.065,.03).rotation.x=-.16
   box(shell,paint,0,.4,-.92,1.53,.39,.45,.14)
   box(shell,ink,0,.12,1.153,.64,.155,.05,.024)
   const rim=new T.Mesh(new T.TorusGeometry(.23,.035,6,20),new T.MeshStandardMaterial({color:ink}))
   rim.position.set(0,.69,.34);rim.rotation.x=-.45;shell.add(rim)
   box(shell,ink,0,.69,.34,.46,.046,.066)
   cyl(shell,ink,0,.53,.44,.048,.42).rotation.x=-.48
   egg(shell,gold,0,.69,.34,.076)
   for(const s of [-1,1]){
     box(shell,cream,0,-.044,s*1.17,1.59,.18,.19,.07)
     box(shell,cream,s*.164,.49,.858,.156,.016,.49)
     box(shell,cream,s*.164,.597,-.93,.156,.016,.242)
     box(shell,paint,s*.647,.35,-.054,.225,.235,1.32,.08)
     egg(shell,ink,s*.492,.257,1.138,.161,.161,.075)
     egg(shell,0xffed91,s*.492,.257,1.17,.132,.132,.067)
     egg(shell,0xf53536,s*.516,.373,-1.132,.134,.14,.053)
     for(const front of [-1,1]){
       const axle=group(g,s*.777,-.118,front*.757),wheel=group(axle)
       for(const [color,off,r,h] of [[ink,0,.352,.327],[cream,.164,.206,.042],[paint,.19,.144,.034],[gold,.215,.071,.032]])
         cyl(wheel,color,off*s,0,0,r,h).rotation.z=Math.PI/2
       box(wheel,cream,s*.216,.108,0,.026,.057,.044)
       batch(wheel);wheels.push({front,axle,wheel})
     }
   }
   batch(shell)
   const lamp=box(shell,0xff5033,0,.375,-1.15,.502,.087,.033)
   return {b,g,x,z,paint,part,shell,wheels,lamp}
 }
 const fleet=[kart(-2.3,17,0xf84934),kart(6.7,17,0x04aec7),
   kart(-31,10,0xa266ff),kart(31,11,gold)]

 // Each tiled road can yield several independent friction equations. Use
 // the controller for tire grip while driving and normal friction to park.
 const cab=taxi({root,site,group,box,cyl,egg})
 const normal=fleet[0].b.material,tires=new Material()
 world.addContactMaterial(new ContactMaterial(normal,tires,{friction:0}))
 function park(car){
   const {b,x,z,g,shell,lamp}=car
   Object.assign(car,{yaw:Math.PI,steer:0,speed:0,brake:0,exit:false,blocked:0,wait:0,bump:0,ground:false})
   b.position.set(x,.53,z);b.velocity.setZero();b.angularVelocity.setZero()
   b.quaternion.setFromAxisAngle(up,car.yaw);b.aabbNeedsUpdate=true
   g.position.copy(b.position);g.rotation.y=car.yaw;shell.rotation.set(0,0,0);lamp.visible=false
   for(const {axle,wheel} of car.wheels)axle.rotation.y=wheel.rotation.x=0
 }
 function reset(){
   cab.reset()
   for(const car of fleet){
     if(car.driver)release(car.driver)
     park(car)
   }
 }
 reset()

 function nearest(p){
   if(p.disabled||p.holder||p.captive||p.stagger||p.attack||p.limbs.some(l=>l.item))return
   let result,range=2.49
   for(const car of fleet){
     const {b,driver,ground}=car
     if(driver||!ground||!b.world||b.velocity.length()>2.2)continue
     const d=b.position.distanceTo(p.pos)
     if(d<range&&p.pos.y>.42&&p.pos.y<1.6&&clearReach(p,b.position,b)){range=d;result=car}
   }
   return result
 }
 function prompt(p){
   return p.car?(p.car.exit?'Cancel exit':'Exit kart'):nearest(p)?'Drive kart':''
 }

 // Keep the constrained limbs with the seat. The chassis owns every contact
 // while driving. Restore the exact filters on exit, disconnect or rebuild.
 function align(p,x,y,z){
   const {b,yaw}=p.car
   for(const l of [null,...p.limbs]){
     const part=l?l.b:p.core
     part.position.set(x,y,z)
     if(l){
       part.position.x+=Math.cos(yaw)*l.pivot.x
       part.position.z-=Math.sin(yaw)*l.pivot.x
       part.position.y+=l.pivot.y-.277
     }
     part.velocity.copy(b.velocity);part.angularVelocity.setZero()
     part.quaternion.copy(b.quaternion);part.aabbNeedsUpdate=true
   }
 }
 function mount(p){
   const {position:v}=p.car.b
   align(p,v.x-.18*Math.sin(p.car.yaw),v.y+.68,v.z-.18*Math.cos(p.car.yaw))
 }
 function use(p){
   if(p.car){
     const car=p.car
     car.exit=!car.exit
     if(car.exit&&car.b.velocity.length()<1.5)exit(car)
     return true
   }
   const car=nearest(p)
   if(!car)return false
   unlink(p);p.releaseProps();p.guard=0
   car.driver=p;p.car=car;car.b.material=tires
   car.filters=[p.core,...p.limbs.map(l=>l.b)].map(b=>[b,b.collisionFilterMask])
   for(const [b] of car.filters)b.collisionFilterMask=0
   mount(p)
   sound('bell',.21,.84,p.pan)
   return true
 }
 function release(p){
   const car=p.car
   if(!car)return
   cab.cancel(car)
   for(const [b,mask] of car.filters)b.collisionFilterMask=mask
   car.b.material=normal
   car.filters=null;p.car=car.driver=null;car.exit=false;car.brake=0;car.steer=0
   p.hint=''
 }

 // Test the footprint and full headroom, including loose cargo and other
 // players. A destroyed parking space stays empty until it is safe again.
 function clear(x,z,w,d,h,driver){
   for(const a of [-w,0,w])for(const b of [-d,0,d])if(!site.at(x+a,z+b)?.hp)return false
   return !world.bodies.some(b=>{
     if(b===driver?.car.b||b.collisionFilterGroup===driver?.core.collisionFilterGroup||b.piece?.floor&&!b.piece.floor.cloud)return false
     if(b.aabbNeedsUpdate)b.updateAABB()
     const {lowerBound:l,upperBound:u}=b.aabb
     return u.y>.06&&l.y<h&&u.x>x-w&&l.x<x+w&&u.z>z-d&&l.z<z+d
   })
 }
 function exit(car){
   if(!car.ground)return
   const {driver:p,b,yaw}=car
   for(const [side,end] of [[1.8,0],[-1.8,0],[0,-2.14],[0,2.14]]){
     const x=b.position.x+side*Math.cos(yaw)+end*Math.sin(yaw)
     const z=b.position.z-side*Math.sin(yaw)+end*Math.cos(yaw)
     if(!clear(x,z,.55,.55,2.3,p)||!clearReach(p,new Vec3(x,.9,z),b))continue
     b.velocity.setZero();car.blocked=0;align(p,x,.92,z);release(p)
     sound('pop',.23,.95,p.pan)
     return
   }
   car.exit=false;car.blocked=1.6
 }
 function drive(p,x,z,jump,dt,touch){
   const car=p.car,{b,shell}=car,v=b.velocity
   p.gait.advance(0,dt,true,0)
   car.blocked=Math.max(0,car.blocked-dt)
   car.brake=jump?.54:Math.max(0,car.brake-dt)
   const stopping=car.brake||car.exit
   const speed=v.x*Math.sin(car.yaw)+v.z*Math.cos(car.yaw)
   const throttle=clamp(-z,-1,1)
   car.steer+=(clamp(x,-1,1)-car.steer)*dt*12
   if(car.ground){
     // Steering unwinds in reverse. Preserve a little lateral motion on a
     // turn, and let Cannon handle the normal force, gravity and obstacles.
     car.yaw-=car.steer*clamp(speed*.61,-2.36,2.36)*dt
     b.quaternion.setFromAxisAngle(up,car.yaw);b.aabbNeedsUpdate=true
     const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw)
     const forward=v.x*fx+v.z*fz,slip=(v.x*fz-v.z*fx)*(1-dt*11)
     const limit=dt*(stopping?37:throttle*forward<0?27:throttle?20:2.4)
     const target=stopping?0:throttle*(throttle<0?7:14)
     const next=forward+clamp(target-forward,-limit,limit)
     v.x=fx*next+fz*slip;v.z=fz*next-fx*slip
   }
   car.speed=speed
   car.lamp.visible=!!stopping||throttle*speed<-.2
   shell.rotation.z+=(car.steer*clamp(speed/140,-.087,.087)-shell.rotation.z)*dt*7
   shell.rotation.x+=(clamp((speed-v.x*Math.sin(car.yaw)-v.z*Math.cos(car.yaw))*.17,-.05,.065)-shell.rotation.x)*dt*9
   const key=p.controller!==null?'A':p.arrows?'Enter':touch?'Tap':'Space'
   p.hint=car.blocked?'Move to clear ground to exit':Math.round(Math.abs(speed)*3.6)+' km/h · '+(car.exit?'Parking…':key+' Brake')
 }

 function contact(car,players,fx,wreck){
   const {b,driver:p,speed,yaw}=car
   car.ground=false
   for(const c of world.contacts){
     const first=c.bi===b
     if(!first&&c.bj!==b)continue
     const side=first?1:-1,other=first?c.bj:c.bi
     if(side*c.ni.y<-.65){car.ground=true;continue}
     if(car.bump||!p||Math.abs(c.ni.y)>.62)continue
     const dx=Math.sin(yaw)*speed,dz=Math.cos(yaw)*speed
     const impact=side*(dx*c.ni.x+dz*c.ni.z)
     if(impact<3.6)continue
     const q=players.find(a=>a.core.collisionFilterGroup===other.collisionFilterGroup)
     if(q&&!q.car&&!q.carWait){
       unlink(q);q.releaseProps()
       q.doll.launch(dx*1.25,4.2+impact*.18,dz*1.25,6)
       q.fall(.74);q.stagger=.3;q.flash=.23;q.carWait=.85
       fx.burst(q.pos,'hit',1.45);sound('clang',.67,.88,q.pan)
     }else if(other.piece&&impact>7.5){
       const at=b.position.vadd(first?c.ri:c.rj)
       wreck.hit(other,impact>11?4:2,at,p.pan)
       wreck.hit(b,impact>11?2:1,at,p.pan)
       car.bump=.32
     }
   }
 }
 function update(players,dt,fx,announce,wreck){
   for(const p of players)p.carWait=Math.max(0,p.carWait-dt)
   for(const car of fleet){
     const {b,part,g,driver:p}=car,v=b.position
     if(car.wait){
       car.wait-=dt
       if(car.wait<=0){
         if(clear(car.x,car.z,1.04,1.34,1.3)){park(car);site.restore(part)}
         else car.wait=1
       }
       continue
     }
     if(!part.hp||v.y< -1.05){
       if(!part.hp){
         if(p){
           align(p,v.x,v.y+.69,v.z);release(p)
           p.doll.launch(b.velocity.x*.6,5.6,b.velocity.z*.6,6);p.fall(.58)
           announce('Kart wrecked!')
         }
       }else{
         fx.burst(v,'splash',1.35);sound('water',.68,.78,p?.pan||0)
         part.hp=0;g.visible=false;world.removeBody(b)
         if(p){release(p);p.spawn();announce('Back on shore')}
       }
       car.wait=6;continue
     }
     car.bump=Math.max(0,car.bump-dt)
     contact(car,players,fx,wreck)
     g.position.copy(v);g.rotation.y=car.yaw
     for(const {wheel,axle,front} of car.wheels){
       wheel.rotation.x+=dt*car.speed/.352
       if(front>0)axle.rotation.y=-car.steer*.42
     }
     if(p){
       mount(p)
       if(car.exit&&b.velocity.length()<1.5)exit(car)
     }else{
       car.speed=b.velocity.x*Math.sin(car.yaw)+b.velocity.z*Math.cos(car.yaw)
       car.lamp.visible=false;car.shell.rotation.set(0,0,0)
     }
   }
   cab.update(fleet,dt,fx,announce)
 }
 // The torso and costume stay on the normal rig. Bend the knees forward and
 // pose the hands in world space like the existing grip animation.
 function seat(p){
   const point=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(p.core.quaternion).add(p.pos)
   const segment=(mesh,a,b)=>{
     mesh.position.lerpVectors(a,b,.5)
     mesh.scale.y=a.distanceTo(b)*.5+.068
     mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
   }
   for(const l of p.limbs){
     const s=l.side
     if(l.arm){
       const hand=point(s*.223,.01+s*p.car.steer*.062,.52),elbow=point(s*.345,-.035,.175)
       segment(l.upper,point(s*.336,.183,0),elbow);segment(l.lower,elbow,hand)
       l.hand.position.copy(hand)
       l.cuff.position.lerpVectors(elbow,hand,.65);l.cuff.quaternion.copy(l.lower.quaternion)
     }else{
       const knee=new T.Vector3(s*.183,-.176,.283),foot=new T.Vector3(s*.179,-.386,.455)
       segment(l.thigh,new T.Vector3(s*.166,-.207,0),knee)
       segment(l.calf,knee,foot);l.boot.position.copy(foot);l.boot.rotation.x=-.48
     }
   }
 }
 function radar(c){
   for(const {b,paint,driver} of fleet)if(b.world&&!driver){
     c.save();c.translate(b.position.x,b.position.z)
     c.fillStyle='#192e52';c.fillRect(-2.6,-1.5,5.2,2.8)
     c.fillRect(-1.9,-2.3,3.8,1.6);c.fillRect(-2.1,1,1.2,.9);c.fillRect(.9,1,1.2,.9)
     c.fillStyle='#'+paint.toString(16).padStart(6,'0');c.fillRect(-2.1,-.9,4.2,1.59)
     c.fillStyle='#fff9de';c.fillRect(-1.3,-1.9,2.6,.95)
     c.restore()
   }
   cab.radar(c)
 }
 return {cab,fleet,prompt,use,reset,release,drive,update,seat,radar}
}
