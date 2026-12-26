import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

const navy=0x203758,white=0xfff9df,blue=0x4abadd,gold=0xffc326,red=0xe74736
const colors=[0xff672d,0x019580,0x9273ec,0xff6497,0x228bdb,0x6da332]
// Bake rigid model pieces into one draw call. Leave walks, heads and
// traffic light lenses separate so they can be animated independently.
function bake(g){
 const data=[]
 g.updateMatrixWorld(true)
 g.traverse(o=>{
   if(!o.isMesh)return
   const geom=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
   geom.applyMatrix4(o.matrixWorld)
   const colors=new Float32Array(geom.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
   geom.setAttribute('color',new T.BufferAttribute(colors,3));data.push(geom)
 })
 const model=new T.Mesh(mergeGeometries(data),new T.MeshStandardMaterial({vertexColors:true}))
 model.castShadow=model.receiveShadow=true
 g.clear().add(model)
}

export function city({root,site,world,cars,group,body,box,egg,cyl,mesh,doors}){
 const signals=[],traffic=[],people=[]
 // Two crossings on the promenade and a stop on the loop road.
 for(const [x,z] of [[-4.1,-3.9],[4.1,3.9],[-30.5,-17.4],[30.5,-17.4]]){
   const g=group(root,x,0,z)
   const part=site.add('signal',body(0,x,1.66,z,.38,3.32,.38),g,'metal',4)
   site.support(part)
   cyl(g,navy,0,1.26,0,.097,2.52)
   box(g,navy,0,2.82,0,.6,1.45,.59,.09)
   const lights=[0xf83444,0xffb52b,0x38ff9e].map((c,i)=>{
     const light=egg(g,c,0,3.26-i*.44,0,.207,.207,.34)
     light.material=new T.MeshBasicMaterial({color:c})
     return light
   })
   signals.push({part,lights})
 }
 const wheelShape=new T.CylinderGeometry(.405,.405,.21,12)
 function shuttle(x,z,yaw,bus,color){
   const g=group(root),len=bus?5:3.27
   const b=body(0,x,bus?1.18:.78,z,1.86,bus?2.36:1.55,len)
   b.type=Body.KINEMATIC;b.updateMassProperties()
   const part=site.add(bus?'bus':'traffic',b,g,'metal',bus?9:5)
   const y=bus?-1.18:-.78
   box(g,color,0,y+.67,0,1.88,.89,len,.13)
   box(g,white,0,y+1.01,0,1.91,.16,len+.02)
   box(g,0x21617b,0,y+(bus?1.64:1.27),0,1.74,bus?1.13:.64,bus?4.86:1.99,.1)
   box(g,bus?gold:color,0,y+(bus?2.25:1.6),0,1.84,.17,bus?5:2.08,.07)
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
     box(g,navy,0,y+2,2.445,1.3,.34,.08)
     for(let k=-2;k<=2;k++)box(g,white,.193*k,y+2,2.494,.102,.127,.03)
   }
   bake(g)
   const actor={part,b,g,bus,x,z,yaw,len,rate:bus?4.7:6.25,wait:0}
   traffic.push(actor)
 }
 shuttle(-10,-1.47,Math.PI/2,true,gold)
 shuttle(16,-1.47,Math.PI/2,false,red)
 shuttle(20,-19.45,-Math.PI/2,true,blue)
 shuttle(-19,-19.45,-Math.PI/2,false,0xd584ed)
 // Same toy proportions and simple face as the player, with a shorter
 // silhouette, small shoes, hats and a visible walk cycle.
 function walker(points,i){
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
   people.push({g,legs,arms,points,i})
 }
 for(const [i,path] of [
   [[-10,4.35],[-19,4.35],[-26,4.35]],[[10,4.28],[21,4.28],[26,4.28]],
   [[-26,-4.41],[-10,-4.41]],[[8,-4.51],[20,-4.51],[26,-4.51]],
   [[-29,-24.95],[-14,-24.95]],[[1,-24.95],[20,-24.95]],
   [[-25,14.4],[-14,14.4],[-6.3,14.4]],[[9,14.4],[16,14.4],[27,14.4]],
   [[-29.1,-14],[-29.1,-6]],[[29.1,-15],[29.1,-5]],
   [[-1.6,4.75],[-1.6,-4.6]]
 ].entries())walker(path,i)
 let time=0,light=2
 function reset(){
   time=0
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
   for(const npc of people){
     const [x,z]=npc.points[0]
     npc.g.position.set(x,0,z)
     Object.assign(npc,{fright:0,next:1,dir:1,wait:npc.i*.21,phase:0})
   }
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
   if(!d.open&&d.offset>.01&&world.bodies.some(b=>{
     if(b.type!==Body.DYNAMIC)return false
     if(b.aabbNeedsUpdate)b.updateAABB()
     const {lowerBound:l,upperBound:h}=b.aabb
     return h.y>.1&&l.y<2.8&&l.x<d.x+.99&&h.x>d.x-.99&&l.z<d.z+.28&&h.z>d.z-.28
   }))d.open=true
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
   const stop=dx>0&&x> -3.8&&x< -2.6&&light!==2
   const gap=!site.at(x,z)?.hp
   const blocked=traffic.some(other=>other!==car&&other.part.hp&&Math.hypot(x-other.b.position.x,z-other.b.position.z)<other.len*.5+.63)
   const obstacle=cars.fleet.some(({b})=>b.world&&Math.hypot(x-b.position.x,z-b.position.z)<1.15)
   const target=stop||gap||blocked||obstacle?0:rate
   car.speed+=T.MathUtils.clamp(target-car.speed,-dt*22,dt*4.3)
   b.velocity.set(dx*car.speed,0,dz*car.speed)
   b.quaternion.setFromAxisAngle(new Vec3(0,1,0),dx?right*dx:dz<0?Math.PI:0)
   b.aabbNeedsUpdate=true
 }
 function before(dt){
   time+=dt
   const phase=time%20
   light=phase<10?2:phase<11?1:0
   for(const d of doors)slide(d,dt)
   for(const car of traffic)drive(car,dt)
 }
 function update(players,dt,fx){
   for(const d of doors)if(d.part.hp){
     d.part.g.position.x=d.b.position.x
     d.bounds.min.x=d.b.position.x-1;d.bounds.max.x=d.b.position.x+1
   }
   for(const {lights} of signals)lights.forEach((m,i)=>m.material.color.setHex(i===light?[0xff4444,0xffca26,0x54ff90][i]:0x374155))
   for(const car of traffic){
     const {g,b,part}=car
     if(!part.hp)continue
     g.position.copy(b.position);g.quaternion.copy(b.quaternion)
     for(const p of players){
       if(p.car||p.disabled||p.holder||p.bumpWait||p.ride||car.speed<3.6||p.pos.y>2.45)continue
       const local=b.pointToLocalFrame(p.pos)
       if(Math.abs(local.x)>1.49||local.z<car.len*.5-.16||local.z>car.len*.5+.64)continue
       p.releaseProps();p.fall(.45);p.doll.launch(b.velocity.x*1.35,4.5,b.velocity.z*1.35,3)
       p.bumpWait=.55;fx.burst(p.pos,'hit');sound('thump',.54,.87,p.pan)
     }
   }
   for(const w of people){
     const {g,points,legs,arms,i}=w,v=g.position,[x,z]=points[w.next]
     const d=Math.hypot(x-v.x,z-v.z)
     w.wait=Math.max(0,w.wait-dt)
     const crossing=i===people.length-1
     const distracted=players.find(p=>Math.hypot(v.x-p.pos.x,v.z-p.pos.z)<1.8)
     const hold=crossing&&Math.abs(v.z)>4.4&&d>8&&light!==0
     const pace=(1.34+.19*(i%4))*dt
     if(w.fright>0){
       w.fright=Math.max(0,w.fright-dt)
       const a=v.x+w.fleeX*dt*3.1,b=v.z+w.fleeZ*dt*3.1
       if(site.at(a,b)?.hp&&!site.occupied(a,b)){v.x=a;v.z=b}
       w.phase+=dt*15;g.rotation.y=Math.atan2(w.fleeX,w.fleeZ)
     }else if(!w.wait&&!hold&&d>pace&&site.at(v.x,v.z)?.hp&&!distracted){
       const dx=(x-v.x)/d,dz=(z-v.z)/d
       if(site.at(v.x+dx*.7,v.z+dz*.7)?.hp){
         v.x+=dx*pace;v.z+=dz*pace;w.phase+=pace*5.7
         g.rotation.y=Math.atan2(dx,dz)
       }else{w.dir*=-1;w.next=Math.max(0,Math.min(points.length-1,w.next+w.dir));w.wait=1}
     }else if(distracted)g.rotation.y=Math.atan2(distracted.pos.x-v.x,distracted.pos.z-v.z)
     else if(d<=pace){
       if(w.next===points.length-1||w.next===0)w.dir*=-1
       w.next+=w.dir;w.wait=.63
     }
     g.visible=!!site.at(v.x,v.z)?.hp
     const swing=w.fright?Math.sin(w.phase)*.83:distracted||w.wait||hold?0:Math.sin(w.phase)*.5
     v.y=.05+Math.abs(swing)*.08
     legs[0].rotation.x=arms[1].rotation.x=swing
     legs[1].rotation.x=arms[0].rotation.x=-swing
     arms[0].rotation.z=w.fright?-2.5:-.1
     arms[1].rotation.z=w.fright?2.5:distracted?2.3+Math.sin(time*8)*.21:.1
   }
 }
 return {before,update,reset,door,use,doors,traffic,people,get light(){return light}}
}
