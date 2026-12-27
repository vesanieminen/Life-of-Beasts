import {suspension} from './vehicle-springs.js'
import {luggageRack} from './vehicle-trunks.js'
import {equipVehicle} from './vehicle-upgrades.js'
import {vehicleDamage} from './vehicle-damage.js'
import {workTools} from './vehicle-work.js'
import {finishVehicle} from './vehicle-paint.js'
import {workVehicles} from './vehicle-models.js'
import {hauling,hose,garages} from './vehicle-tools.js'
import {taxi} from './taxi.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {Vec3,Material,ContactMaterial,Body} from 'cannon-es'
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

export function vehicles(options){
 const {root,site,world,group,body,box,cyl,egg}=options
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
   return {b,g,x,z,paint,part,shell,wheels,lamp,kind:'kart',name:'Kart',
     w:1.88,d:2.48,h:.94,heading:Math.PI,maxSpeed:14,seats:[{x:0,y:.68,z:-.18}]}
 }
 const fleet=[kart(-2.3,17,0xf84934),kart(6.7,17,0x04aec7),
   kart(-29,12.4,0xa266ff),kart(29,12.4,gold),...workVehicles(options,batch)]
 // Keep a compact passenger queue. On a driver handoff the next
 // passenger moves into the cockpit without leaving the vehicle.
 for(const car of fleet){
   car.passengers=[]
   Object.defineProperty(car,'passenger',{get(){return this.passengers[0]}})
 }
 const damage=vehicleDamage(options,fleet,batch)
 const cab=taxi(options),freight=hauling(options),jet=hose(options),shops=garages(options)
 const springs=suspension(world),racks=luggageRack(options,fleet,freight)
 let time=0
 // Each tiled road can yield several independent friction equations. Use
 // the controller for tire grip while driving and normal friction to park.
 const normal=fleet[0].b.material,tires=new Material()
 world.addContactMaterial(new ContactMaterial(normal,tires,{friction:0}))
 const tools=workTools(options,fleet,tires,normal)
 function customize(car,p){
   finishVehicle(car,p)
   equipVehicle(car,p?.profile)
 }
 function tune(p,id){
   for(const car of fleet)if(car.kind===id&&(car.driver===p||!car.driver&&car.artist===p.slot))equipVehicle(car,p.profile)
 }
 function paint(p,id){
   for(const car of fleet)if(car.kind===id&&(car.driver===p||!car.driver&&car.artist===p.slot))customize(car,p)
 }
 function park(car,x=car.x,z=car.z,yaw=car.heading){
   const {b,g,shell,lamp}=car
   springs.reset(car)
   if(car.trunk){racks.spill(car);car.trunk.open=false;car.trunk.g.rotation.x=0}
   Object.assign(car,{yaw,steer:0,speed:0,brake:0,exit:null,blocked:0,wait:0,bump:0,ground:false,
     airborne:false,landing:false,service:0,spin:0,aim:yaw,jet:0,raised:false,request:false})
   tools.unlink(car)
   car.working=car.flashing=false;car.cycle=car.press=0
   if(car.beacon)car.beacon.visible=false
   if(car.tool)car.tool.position.y=.296
   b.vehicle=car.part.vehicle=true
   b.wakeUp();car.support=null
   b.position.set(x,car.water?-.38:car.h/2+.06,z);b.velocity.setZero();b.angularVelocity.setZero()
   b.quaternion.setFromAxisAngle(up,yaw);b.aabbNeedsUpdate=true
   g.position.copy(b.position);g.rotation.y=yaw;shell.rotation.set(0,0,0);lamp.visible=false
   if(car.forks)car.forks.position.y=-.415
   if(car.turret){jet.stop(car);car.lights.visible=false}
   for(const {axle,wheel} of car.wheels)axle.rotation.y=wheel.rotation.x=0
 }
 function reset(){
   time=0;cab.reset();shops.update()
   for(const car of fleet){
     while(car.passenger)release(car.passenger)
     if(car.driver)release(car.driver)
     if(car.trunk)racks.spill(car)
     freight.detach(car);damage.repair(car);park(car);customize(car,null)
   }
 }
 reset()

 function nearest(p){
   if(p.disabled||p.ride||p.moving||p.holder||p.captive||p.stagger||p.attack||p.limbs.some(l=>l.item))return
   let result,range=Infinity
   for(const car of fleet){
     const {b,driver,ground}=car
     if(car.towedBy||car.reserved)continue
     if(driver&&(car.passengers.length>=car.seats.length-1||car.exit))continue
     if(!ground||car.airborne||!b.world||b.velocity.length()>2.2)continue
     const target=b.position.clone()
     if(car.water)target.y=.54
     const d=target.distanceTo(p.pos)
     if(d<Math.min(range,Math.max(2.49,car.d/2+1.24))&&p.pos.y>.42&&p.pos.y<1.6&&clearReach(p,target,b)){
       range=d;result=car
     }
   }
   return result
 }
 function prompt(p){
   if(p.car)return p.car.exit===p?'Cancel exit':'Exit '+p.car.name.toLowerCase()
   const car=nearest(p)
   if(!car||car.private&&!car.stolen&&!car.driver)return ''
   if(car.driver)return car.jetliner?'Board airliner · '+(car.passengers.length+1)+'/4':'Ride along'
   return (car.air?'Pilot ':car.kind==='bike'?'Ride ':'Drive ')+car.name.toLowerCase()
 }

 // Keep the constrained limbs with the seat. The chassis owns every contact
 // while driving. Restore each rider's filters on exit, disconnect or rebuild.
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
   const {b,seats,passengers}=p.car,s=seats[passengers.indexOf(p)+1]
   const v=b.pointToWorldFrame(new Vec3(s.x,s.y,s.z))
   align(p,v.x,v.y,v.z)
 }
 function use(p,steal=false){
   if(p.car){
     const car=p.car
     if(car.exit===p){car.exit=null;return true}
     if(car.airborne){
       if(p===car.driver){land(car);if(car.landing)car.exit=p}
       return true
     }
     if(car.driver!==p&&car.b.velocity.length()>1.5)return true
     car.exit=p
     if(car.b.velocity.length()<1.5)exit(car)
     return true
   }
   const car=nearest(p)
   if(!car||car.private&&!car.stolen&&!car.driver&&!steal)return false
   unlink(p);p.releaseProps();p.guard=0
   if(car.driver)car.passengers.push(p)
   else {car.driver=p;customize(car,p)}
   p.car=car;car.b.material=tires;car.b.wakeUp()
   p.seatFilters=[p.core,...p.limbs.map(l=>l.b)].map(b=>[b,b.collisionFilterMask])
   for(const [b] of p.seatFilters)b.collisionFilterMask=0
   mount(p)
   sound('bell',.21,.84,p.pan)
   return true
 }
 function release(p){
   const car=p.car
   if(!car)return
   if(car.exit===p)car.exit=null
   for(const [b,mask] of p.seatFilters)b.collisionFilterMask=mask
   p.seatFilters=p.car=null;p.hint=''
   const index=car.passengers.indexOf(p)
   if(index>=0){
     car.passengers.splice(index,1)
     car.passengers.forEach(mount)
     return
   }
   cab.cancel(car)
   if(car.turret)jet.stop(car)
   car.driver=car.passengers.shift();car.brake=0;car.steer=0;car.request=false
   if(car.driver){mount(car.driver);car.passengers.forEach(mount);customize(car,car.driver)}
   else car.b.material=normal
 }

 // Cover the whole footprint and headroom. Exclude only the vehicle itself
 // and masked occupants. Damaged parking spaces stay vacant until repaired.
 function clear(x,z,w,d,h,car,water=false){
   if(!water)for(const a of [-w,0,w])for(const b of [-d,0,d])if(!site.at(x+a,z+b)?.hp)return false
   return !world.bodies.some(b=>{
     if(b===car.b||!b.collisionFilterMask||!water&&b.piece?.floor&&!b.piece.floor.cloud)return false
     if(b.aabbNeedsUpdate)b.updateAABB()
     const {lowerBound:l,upperBound:u}=b.aabb
     return u.y>(water?-1:.06)&&l.y<h&&u.x>x-w&&l.x<x+w&&u.z>z-d&&l.z<z+d
   })
 }
 function parking(car,x=car.x,z=car.z,yaw=car.heading){
   const s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw))
   return clear(x,z,(car.w*c+car.d*s)/2+.06,(car.d*c+car.w*s)/2+.06,car.air?3.5:2,car,car.water)
 }
 function returnPrivate(car){
   if(!car.private||car.driver||car.towedBy||!car.b.world||!parking(car))return false
   park(car);damage.repair(car);site.restore(car.part);car.stolen=null
   return true
 }
 function recall(p,id){
   if(!p.profile.ownsVehicle(id))return 'Buy a garage license first'
   if(p.car||p.disabled||p.holder||p.captive)return 'Stand on foot to call a vehicle'
   const car=fleet.find(k=>k.kind===id&&k.b.world&&!k.driver&&!k.load&&!k.tow&&!k.towedBy&&!k.reserved&&!k.inService&&!k.airborne&&k.b.velocity.length()<2.2)
   if(!car)return 'Vehicle in use or recovering'
   if(car.water){
     if(!parking(car))return 'Dock blocked'
     park(car);customize(car,p);return 'Boat waiting by East Dock'
   }
   for(const r of [3.4,5.5,8])for(let i=0;i<8;i++){
     const angle=p.face+i*Math.PI/4
     const x=p.pos.x+r*Math.sin(angle),z=p.pos.z+r*Math.cos(angle)
     if(!parking(car,x,z,p.face))continue
     park(car,x,z,p.face);customize(car,p)
     return car.name+' parked nearby'
   }
   return 'Move to open ground'
 }
 function exit(car){
   if(!car.ground||car.airborne)return
   const {exit:p,b,yaw}=car
   const side=car.w/2+.86,end=car.d/2+.9
   const spots=car.jetliner?[[side,2],[-side,2],[0,-end],[0,end]]:[[side,0],[-side,0],[0,-end],[0,end]]
   if(car.water)spots.push([2.57,0],[-2.57,0],[0,-3.48],[0,3.48])
   for(const [a,d] of spots){
     const x=b.position.x+a*Math.cos(yaw)+d*Math.sin(yaw)
     const z=b.position.z-a*Math.sin(yaw)+d*Math.cos(yaw)
     if(!clear(x,z,.55,.55,2.3,car)||!clearReach(p,new Vec3(x,.9,z),b))continue
     b.velocity.setZero();car.blocked=0;align(p,x,.92,z);release(p)
     sound('pop',.23,.95,p.pan)
     return
   }
   car.exit=null;car.blocked=1.6
 }
 function land(car){
   const {x,z}=car.b.position
   if(!parking(car,x,z,car.yaw)){
     car.blocked=2;car.exit=null
     return
   }
   car.landing=true;car.brake=0
 }

 function drive(p,x,z,jump,dt,touch,action=false,aim){
   const car=p.car,{b,shell}=car,v=b.velocity
   p.gait.advance(0,dt,true,0)
   if(car.driver!==p){
     p.hint=car.airborne?'Passenger · In flight':Math.abs(car.speed)>1.5?'Passenger · Stop to exit':'Passenger'
     return
   }
   car.blocked=Math.max(0,car.blocked-dt)
   car.brake=jump?.54:Math.max(0,car.brake-dt)
   car.aim=aim??car.yaw
   if(action)car.request=true
   const stopping=car.brake||car.exit||car.landing
   const speed=v.x*Math.sin(car.yaw)+v.z*Math.cos(car.yaw)
   const throttle=clamp(-z,-1,1)
   car.steer+=(clamp(x,-1,1)-car.steer)*dt*12
   if(car.ground||car.airborne){
     // Steering unwinds in reverse. Preserve a little lateral motion on a
     // turn, and let Cannon handle the normal force, gravity and obstacles.
     const turn=car.water?1.86:car.kind==='bike'?3:2.36
     const rate=car.airborne?car.landing?0:car.jetliner?.93:car.prop?1.22:2.26:clamp(speed*.61,-turn,turn)
     car.yaw-=(car.steer*(1-car.drag*.52)+(car.airborne?0:car.pull))*rate*car.turnRatio*dt
     b.quaternion.setFromAxisAngle(up,car.yaw);b.aabbNeedsUpdate=true
     const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw)
     const forward=v.x*fx+v.z*fz,slip=(v.x*fz-v.z*fx)*(1-dt*car.traction*car.grip)
     const limit=dt*car.grip*(stopping?car.braking:throttle*forward<0?27:throttle?car.acceleration:car.airborne&&(car.prop||car.jetliner)?9:2.4)
     let target=stopping?0:throttle*(throttle<0?7:car.maxSpeed)
     if(car.airborne&&car.prop&&!stopping)target=clamp(14+throttle*7,8,21)*car.powerRatio
     if(car.airborne&&car.jetliner&&!stopping)target=(16+throttle*10)*car.powerRatio
     if(car.airborne&&b.position.y<3.6&&!car.landing)target=0
     target*=1-car.drag
     const next=forward+clamp(target-forward,-limit,limit)
     v.x=fx*next+fz*slip;v.z=fz*next-fx*slip
   }
   car.speed=speed;car.pushing=!!(throttle>.2&&!stopping)
   car.lamp.visible=!!stopping||throttle*speed<-.2
   const bank=car.airborne||car.kind==='bike'||car.kind==='scooter'?.28:.087
   shell.position.y=-car.missing*.059
   shell.rotation.z+=(car.roll-car.pull+car.steer*clamp(speed/12,-1,1)*bank-shell.rotation.z)*dt*7
   shell.rotation.x+=(car.pitch+clamp((speed-v.x*Math.sin(car.yaw)-v.z*Math.cos(car.yaw))*.17,-.05,.065)-shell.rotation.x)*dt*9
   const key=p.controller!==null?'A':p.arrows?'Enter':touch?'Tap':'Space'
   const use=p.controller!==null?'X':p.arrows?'K':touch?'Tap':'T'
   car.actionName=car.job?.label?.(car)||tools.tool(car)||(car.forks?car.load?'Drop':'Lift':car.kind==='pickup'?car.load?'Unload':'Load':
     car.air?car.airborne?'Land':'Fly':car.water?'Dock':car.turret?'Spray':'')
   const blocked=car.airborne?'Find clear land':car.water?'Approach shore or dock':'Move to clear ground to exit'
   const label=car.landing?'Landing…':car.exit?'Parking…':car.actionName?use+' '+car.actionName:key+' Brake'
   const status=car.missing?' · Wheel off!':car.part.hp<car.part.max?' · '+Math.round(car.part.hp/car.part.max*100)+'%':''
   p.hint=car.blocked?blocked:Math.round(Math.abs(speed)*3.6)+' km/h · '+label+status
 }
 function contact(car,players,fx,wreck){
   const {b,driver:p,speed,yaw}=car
   car.ground=false;car.support=null
   for(const c of world.contacts){
     const first=c.bi===b
     if(!first&&c.bj!==b)continue
     const side=first?1:-1,other=first?c.bj:c.bi
     if(side*c.ni.y<-.65){
       car.ground=true
       if(other.type===Body.STATIC&&other.piece?.floor)car.support=other
       continue
     }
     if(car.bump||!p||Math.abs(c.ni.y)>.62)continue
     const dx=Math.sin(yaw)*speed,dz=Math.cos(yaw)*speed
     const impact=side*(dx*c.ni.x+dz*c.ni.z)
     if(impact<3.6)continue
     const q=players.find(a=>a.core.collisionFilterGroup===other.collisionFilterGroup)
     if(q&&!q.car&&q.ride?.b!==b&&!q.carWait){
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
 function special(car,players,announce,dt,fx,wreck){
   const {b,driver:p,water,air}=car
   const action=car.request&&p
   car.request=false
   if(action&&!car.job?.use?.(car,fx,announce)){
     if(tools.tool(car))tools.use(car,announce,wreck)
     else if(air){
       if(!car.airborne){car.airborne=true;car.landing=false;sound('whip',.38,.68,p.pan)}
       else if(car.landing){car.landing=false;car.exit=null}
       else land(car)
     }else if(car.forks||car.kind==='pickup')announce(freight.hoist(car,players))
     else if(car.turret){car.jet=2.25;sound('swish',.56,.74,p.pan)}
     else if(water){
       if(parking(car)&&site.at(25,31.2)?.hp){park(car);announce('Moored at East Dock')}
       else announce('East Dock blocked')
     }
   }
   tools.update(car,dt,time,wreck)
   if(car.forks||car.kind==='pickup')freight.follow(car,dt)
   if(car.turret)jet.update(car,dt,time,fx)
   if(air){
     const {x,y,z}=b.position
     // A disconnected pilot may be over open sea. Return an empty craft
     // to its stand instead of waiting for a landing that cannot happen.
     if(!p&&car.airborne){
       if(parking(car))park(car)
       else b.velocity.set(0,16*dt,0)
       return
     }
     if(car.landing&&car.ground&&y<car.h/2+.24){
       car.airborne=car.landing=false
       b.velocity.setZero()
       fx.burst(b.position,'land',1.45)
       sound('thump',.31,.8,p?.pan||0)
     }
     if(car.airborne){
       // The pilot steers horizontally. Ease up to cruising height and
       // descend only over an open landing spot.
       if(p&&car.landing&&!parking(car,x,z,car.yaw)){
         car.landing=false;car.exit=null;car.blocked=2
       }
       if(car.landing){b.velocity.x*=.79;b.velocity.z*=.79}
       const target=car.landing?car.h/2-.175:car.jetliner?18:car.prop?13.5:10
       b.velocity.y=clamp((target-y)*2.1,-5.7,7.8)+16*dt
     }
     car.spin+=((p?car.airborne?1:.36:0)-car.spin)*dt*3.6
     if(car.prop)car.prop.rotation.z+=dt*car.spin*33
     if(car.rotor){car.rotor.rotation.y+=dt*car.spin*24;car.tail.rotation.x+=dt*car.spin*32}
   }
   if(water){
     car.ground=true
     b.velocity.y=clamp((-.38+.047*Math.sin(time*2.85)-b.position.y)*5,-3,3)+16*dt
     if(!p){b.velocity.x*=.948;b.velocity.z*=.948}
   }
   if(car.airborne||water){
     for(const a of ['x','z'])if((a==='x'?Math.abs(b.position.x)>104:b.position.z< -144||b.position.z>78)&&b.velocity[a]*b.position[a]>0){
       b.velocity[a]=-Math.sign(b.position[a])*1.9
     }
   }
 }
 function lost(car,fx,announce){
   const {b,g,part}=car,v=b.position
   const riders=[...car.passengers,car.driver].filter(Boolean)
   if(car.trunk)racks.spill(car)
   freight.detach(car);tools.unlink(car);damage.clear(car)
   if(!part.hp){
     for(const p of riders){
       release(p)
       p.doll.launch(b.velocity.x*.6,5.6,b.velocity.z*.6,6);p.fall(.58)
     }
     if(riders.length)announce(car.name+' wrecked!')
   }else{
     fx.burst(v,'splash',1.35);sound('water',.68,.78,car.driver?.pan||0)
     part.hp=0;g.visible=false;world.removeBody(b)
     for(const p of riders){release(p);p.spawn()}
     if(riders.length)announce('Back on shore')
   }
   car.wait=6
 }
 function update(players,dt,fx,announce,wreck){
   time+=dt;shops.update();damage.update(dt)
   for(const p of players)p.carWait=Math.max(0,p.carWait-dt)
   for(const car of fleet){
     const {b,part,g,driver:p}=car,v=b.position
     if(car.wait){
       car.wait-=dt
       if(car.wait<=0){
         if(parking(car)&&(!car.water||site.at(25,31.2)?.hp)){damage.repair(car);park(car);site.restore(part)}
         else car.wait=1
       }
       continue
     }
     if(!part.hp||v.y< -1.05&&!car.water){lost(car,fx,announce);continue}
     // A stationary car can be repaired while asleep, without a driver.
     if(car.original&&part.hp===part.max)damage.repair(car)
     // Skip resting wheel contacts in the solver. A surviving support
     // suffices for an upright chassis, even if another panel is lost.
     if(b.sleepState===Body.SLEEPING){
       if(car.support?.world&&(!car.load||car.load.world))continue
       b.wakeUp()
     }
     car.bump=Math.max(0,car.bump-dt)
     contact(car,players,fx,wreck)
     springs.update(car,dt)
     special(car,players,announce,dt,fx,wreck)
     if(car.trunk)racks.update(car,dt)
     g.position.copy(v);g.rotation.y=car.yaw
     for(const {wheel,axle,front,r=.352} of car.wheels){
       wheel.rotation.x+=dt*car.speed/r
       if(front>0)axle.rotation.y=-car.steer*.42
     }
     if(p){
       mount(p)
       car.passengers.forEach(mount)
       if(car.exit&&b.velocity.length()<1.5)exit(car)
     }else{
       car.speed=b.velocity.x*Math.sin(car.yaw)+b.velocity.z*Math.cos(car.yaw)
       car.lamp.visible=false;car.shell.rotation.set(0,0,0)
       if(!car.towedBy&&!car.tow&&!car.cycle&&!car.flashing&&car.support&&!car.water&&!car.airborne&&!car.load&&!car.trunk?.g.rotation.x&&car.spin<.015&&b.velocity.lengthSquared()<.0001)b.sleep()
     }
     shops.service(car,dt,fx,announce)
     if(car.original&&part.hp===part.max)damage.repair(car)
   }
   cab.update(fleet,dt,fx,announce)
 }
 // The torso and costume stay on the normal rig. Bend the knees forward and
 // pose the hands in world space like the existing grip animation.
 function seat(p){
   const passenger=p.car.driver!==p,bike=p.car.kind==='bike'
   const point=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(p.core.quaternion).add(p.pos)
   const segment=(mesh,a,b)=>{
     mesh.position.lerpVectors(a,b,.5)
     mesh.scale.y=a.distanceTo(b)*.5+.068
     mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
   }
   for(const l of p.limbs){
     const s=l.side
     if(l.arm){
       const hand=passenger?point(s*.352,-.235,.198):point(s*.223,.01+s*p.car.steer*.062,.52),elbow=point(s*.345,-.035,.175)
       segment(l.upper,point(s*.336,.183,0),elbow);segment(l.lower,elbow,hand)
       l.hand.position.copy(hand)
       l.cuff.position.lerpVectors(elbow,hand,.65);l.cuff.quaternion.copy(l.lower.quaternion)
     }else{
       const knee=new T.Vector3(s*.183,-.176,.283),foot=new T.Vector3(s*.179,-.386,.455)
       if(bike){
         const angle=p.car.wheels[0].wheel.rotation.x*.5
         knee.y+=.091*s*Math.cos(angle)
         foot.z=.161+.117*s*Math.sin(angle);foot.y=-.693+.117*s*Math.cos(angle)
       }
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
     if(b.piece.kind!=='kart'){
       c.fillStyle='#192e52';c.fillRect(-2.51,-2.62,5.02,4.76)
       c.font='900 4.2px sans-serif';c.textAlign='center';c.fillStyle='#fffbcc'
       const initials={wagon:'W',airliner:'✈',coupe:'$',plane:'A',helicopter:'H',pickup:'P',fire:'F',forklift:'L',scooter:'S',bike:'B',boat:'⚓',tractor:'T',bulldozer:'D',ambulance:'+',garbage:'G',tow:'W'}
       c.fillText(initials[b.piece.kind],0,1.42)
     }
     c.restore()
   }
   shops.radar(c);cab.radar(c)
 }
 return {cab,fleet,tires,normal,damage,luggage:racks.luggage,paint,tune,recall,nearest,returnPrivate,untow:tools.unlink,prompt,use,reset,release,drive,update,seat,radar}
}
