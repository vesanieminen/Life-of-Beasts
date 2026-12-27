import {Body,Box,Cylinder,Quaternion,Vec3} from 'cannon-es'
import {sound} from './audio.js'

// Cache the undamaged vertex positions only for cars that actually get
// hit. Compress the metal toward the center, with the strongest crease
// at the contact point. The rigid chassis stays stable under passengers.
function dent(k,local,amount){
 const geo=k.shell.children[0].geometry,pos=geo.attributes.position
 const original=k.original??=pos.array.slice()
 if(Math.hypot(local.x,local.z)<.1)local.z=k.d*.42
 const r=1.14+Math.min(amount,5)*.084
 const depth=Math.min(.295,.091*amount)
 const len=Math.hypot(local.x,local.z)
 for(let i=0;i<pos.count;i++){
   const j=i*3,x=original[j],y=original[j+1],z=original[j+2]
   const d=(x-local.x)**2+(y-local.y)**2+(z-local.z)**2
   if(d>=r*r)continue
   const force=(1-d/(r*r))**2*depth
   const fold=.41*Math.sin(x*11+z*13)+.18*Math.cos(y*17)
   pos.setXYZ(i,
     x+Math.max(-.41,Math.min(.41,pos.getX(i)-x-force*local.x/len)),
     y+Math.max(-.16,Math.min(.16,pos.getY(i)-y+force*fold)),
     z+Math.max(-.41,Math.min(.41,pos.getZ(i)-z-force*local.z/len)))
 }
 pos.needsUpdate=true;geo.computeVertexNormals()
}

function doors(k,{group,box},batch){
 const kart=k.kind==='kart',work=['tractor','bulldozer','forklift'].includes(k.kind)
 if(!kart&&!work&&(!k.wheels.length||k.air||k.seats.length<2))return []
 const w=kart?.225:.17,h=kart?.297:work?.488:.548,d=kart?1.189:work?.987:1.324
 return [-1,1].map(side=>{
   const g=group(k.g,side*(kart?.664:work?k.w*.368:1.011),kart?.36:work?.878:.483,kart?-.054:work?-.33:.524)
   box(g,0x263957,0,0,0,w,h,d,.058)
   box(g,k.paint,side*.019,0,0,w,h-.028,d-.056,.059)
   box(g,0xfff3d9,side*w*.58,-.058,0,.041,h*.22,d-.068)
   box(g,0x172842,side*w*.622,h*.246,-d*.273,.064,.061,d*.231,.03)
   batch(g)
   return {g,w,h,d,side}
 })
}

export function vehicleDamage(options,fleet,batch){
 const {root,world}=options,loose=[]
 function remove(i){
   const {b,g}=loose[i]
   if(b.world)world.removeBody(b)
   g.removeFromParent();loose.splice(i,1)
 }
 function clear(car){
   for(let i=loose.length-1;i>=0;i--)if(loose[i].car===car)remove(i)
 }
 function repair(car){
   clear(car)
   const {original}=car
   if(original){
     const geo=car.shell.children[0].geometry
     geo.attributes.position.array.set(original)
     geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
     car.original=null
   }
   for(const {g} of car.doors)g.visible=true
   for(const {axle} of car.wheels)axle.visible=true
   if(car.trunk&&!car.trunk.g.visible){
     car.trunk.g.visible=true;car.trunk.g.rotation.x=0;car.trunk.open=false
   }
   car.drag=car.pull=car.missing=0
   car.shell.position.y=0
 }
 function eject(car,part,side){
   const wheel=!!part.axle,node=part.axle||part.g
   const r=part.r||.352,w=wheel?part.width||.327:part.w
   const hatch=part===car.trunk
   const local=hatch?new Vec3(0,node.position.y+.251,-car.d/2-part.d*.5-.16):
     new Vec3(side*(car.w/2+w/2+.116),node.position.y+.18,node.position.z)
   const b=new Body({mass:wheel?1.8:1.24,material:car.b.material,angularDamping:.29,linearDamping:.15})
   if(wheel){
     const turn=new Quaternion().setFromAxisAngle(Vec3.UNIT_Z,Math.PI/2)
     b.addShape(new Cylinder(r,r,w,12),new Vec3(),turn)
   }else b.addShape(new Box(new Vec3(w/2,part.h/2,part.d/2)))
   car.b.pointToWorldFrame(local,b.position)
   // Prefer throwing a loose piece up if its normal exit is against a wall.
   world.raycastAll(car.b.position,b.position,{collisionFilterMask:1},hit=>{
     if(hit.body===car.b)return
     b.position.copy(car.b.position);b.position.y+=car.h/2+1.11
     hit.abort()
   })
   b.quaternion.copy(car.b.quaternion)
   car.b.vectorToWorldFrame(new Vec3(hatch?0:3.48*side,3.55,hatch?-3.2:wheel?-1.26:.517),b.velocity)
   b.velocity.addScaledVector(.72,car.b.velocity,b.velocity)
   car.b.vectorToWorldFrame(new Vec3(wheel?10:4,side*3.1,side*5),b.angularVelocity)
   const g=node.clone()
   if(hatch){
     // The hinge pivot on the car is at the front of the lid. Free
     // debris spins around the center of mass instead.
     g.children[0].position.z=part.d/2
     car.trunk.spill()
   }
   node.visible=false;root.add(g);g.position.copy(b.position);g.quaternion.copy(b.quaternion)
   b.piece={kind:wheel?'wheel':hatch?'trunk lid':'vehicle door',material:'metal',g,bodies:[b],hp:2,max:2,extras:[]}
   world.addBody(b);loose.push({car,b,g,time:6})
   if(loose.length>18)remove(0)
   sound('clang',.46,wheel?.67:.83,car.driver?.pan||0)
 }
 function damage(car,at,amount){
   const {hp,max}=car.part
   if(!hp){clear(car);return}
   car.b.wakeUp()
   const local=car.b.pointToLocalFrame(at)
   dent(car,local,amount)
   const side=local.x<0?-1:1,severity=1-hp/max
   const door=car.doors.find(d=>d.side===side&&d.g.visible)
   if(car.trunk?.g.visible&&local.z< -car.d*.26&&severity>=.3)eject(car,car.trunk,side)
   else if(door&&severity>=.3)eject(car,door,side)
   const count=severity>=.83?2:severity>=.54?1:0
   if(car.missing<count&&car.wheels.length){
     const closest=car.wheels.filter(w=>w.axle.visible).sort((a,b)=>
       a.axle.position.distanceToSquared(local)-b.axle.position.distanceToSquared(local))[0]
     if(closest){
       const sign=Math.sign(closest.axle.position.x)||side
       eject(car,closest,sign);car.missing++;car.pull+=sign*.091
     }
   }
   car.drag=Math.min(.657,severity*.174+car.missing*.231)
 }
 for(const car of fleet){
   car.doors=doors(car,options,batch)
   car.part.damage=(at,amount)=>damage(car,at,amount)
   repair(car)
 }
 function update(dt){
   for(let i=loose.length-1;i>=0;i--){
     const part=loose[i],{b,g}=part
     if(!b.world||b.position.y< -1.2||(part.time-=dt)<=0){remove(i);continue}
     g.position.copy(b.position);g.quaternion.copy(b.quaternion)
   }
 }
 return {loose,repair,clear,update}
}
