import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'

const navy=0x15254a,white=0xfff6df,gold=0xffc128,red=0xe72a34,blue=0x0764d5
// Keep faces outside the opaque part of the window. Only the driver's
// head and the light bar need their own animation draw calls.
export function occupant({g,bus,y,role,color,group,box,cyl,egg,bake}){
 const cop=role==='police',robber=role==='getaway',rescue=role==='engine'||role==='medic'
 const coat=robber||cop?navy:rescue?red:color
 for(const s of [-1,1]){
   if(cop){
     box(g,white,s*.938,y+.702,0,.043,.659,1.634)
     cyl(g,gold,s*.979,y+.717,0,.241,.069).rotation.z=Math.PI/2
   }
   if(rescue){
     box(g,role==='medic'?red:white,s*.95,y+.701,0,.047,.155,1.788)
     box(g,role==='medic'?red:white,s*.95,y+.701,0,.047,.566,.155)
   }
 }
 if(rescue){
   box(g,color,0,y+1.484,-1.052,1.809,1.08,1.103,.084)
   for(let i=0;i<5;i++)box(g,navy,0,y+1.164+i*.159,-1.61,1.465,.078,.052)
 }
 if(robber){
   egg(g,gold,.477,y+1.363,.171,.285,.293,.255)
   box(g,navy,.48,y+1.555,.171,.293,.096,.285)
 }
 const x=-.322,z=bus?1.787:.189,h=y+(bus?1.61:1.381)
 egg(g,coat,x,h-.242,z,.269,.226,.261)
 cyl(g,navy,x,h-.171,z+.379,.203,.04).rotation.x=.94
 for(const s of [-1,1])egg(g,gold,x+.169*s,h-.161,z+.334,.071)
 return ()=>{
   const driver=group(g)
   egg(driver,gold,0,0,0,.285,.282,.28)
   if(robber)box(driver,navy,0,.036,.268,.494,.137,.072,.032)
   for(const s of [-1,1])egg(driver,robber?white:navy,s*.101,.037,robber?.307:.264,.032)
   box(driver,navy,0,-.074,.271,.112,.019,.017)
   cyl(driver,coat,0,.235,0,.265,.123,.23)
   if(!robber)box(driver,coat,0,.194,.252,.367,.043,.233,.021)
   if(cop)egg(driver,gold,0,.252,.253,.061)
   bake(driver);driver.position.set(x,h,z)
   const flash=[]
   if(cop||rescue)for(const s of [-1,1]){
     const m=box(g,s===1?red:blue,s*.352,y+1.991,.337,.572,.183,.22,.059)
     m.material=new T.MeshBasicMaterial({color:s===1?0xff2534:0x00bfff})
     flash.push(m)
   }
   return {driver,flash}
 }
}

// Arc length around the second lane of the loop. Police and the fugitive
// share this coordinate, so catching up can't cut across buildings.
const X=34.42,Z=1.48,W=X*2,H=24,L=2*(W+H)
function lane(distance){
 const d=(distance%L+L)%L
 if(d<W)return {x:d-X,z:Z,yaw:Math.PI/2}
 if(d<W+H)return {x:X,z:Z-(d-W),yaw:Math.PI}
 if(d<2*W+H)return {x:X-(d-W-H),z:Z-H,yaw:-Math.PI/2}
 return {x:-X,z:Z-(L-d),yaw:0}
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function nearest(p){
 const x=T.MathUtils.clamp(p.x+X,0,W),z=T.MathUtils.clamp(Z-p.z,0,H)
 return [x,W+z,2*W+H-x,L-z].sort((a,b)=>distance(lane(a),p)-distance(lane(b),p))[0]
}
export function responses({root,site,world,cars,shuttle,traffic,group,egg,wreck}){
 const make=(role,color)=>shuttle(0,0,0,false,color,role)
 const police=make('police',blue),getaway=make('getaway',0x563674),engine=make('engine',red)
 const medic=make('medic',white),motorist=make('motorist',0x00ac93)
 const units=[police,getaway,engine,medic,motorist],all=[...traffic,...units]
 const smoke=group(root)
 for(let i=0;i<4;i++)egg(smoke,i%2?0x536477:0x9ca6b7,0,0,0,.214+i*.046)
 const jet=group(root)
 for(let i=0;i<10;i++)egg(jet,0x68ddff,0,0,0,.132)
 let current,clock=0,players=[]
 function park(k){
   k.active=false;k.b.collisionFilterMask=0
   k.b.position.set(0,-90,0);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
   k.g.position.copy(k.b.position)
 }
 function reset(){
   if(current){current.done=true;if(current.stranded)current.stranded.stranded=false}
   for(const k of units)park(k)
   smoke.visible=jet.visible=false
   current=null;clock=0
 }
 const occupied=v=>players.some(p=>p.pos.y<3&&distance(v,p.pos)<2.79)||
   cars.fleet.some(k=>k.b.world&&k.b.position.y<3&&distance(v,k.b.position)<3.16)
 function deploy(k,at){
   const v=lane(at)
   site.restore(k.part)
   k.b.position.set(v.x,.78,v.z);k.b.aabbNeedsUpdate=true;k.b.collisionFilterMask=-1
   k.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,v.yaw)
   k.g.position.copy(k.b.position);k.g.rotation.y=v.yaw
   k.active=true;k.at=at;k.speed=0
 }
 function start(kind,point,stranded){
   reset()
   if(kind==='crash'&&!stranded){
     stranded=traffic.find(k=>k.part.hp&&distance(point,k.b.position)<1.4)
     if(stranded)wreck?.hit(stranded.b,2,stranded.b.position)
   }
   const unit=kind==='robbery'?police:kind==='crash'?medic:engine
   const goal=nearest(point),chase=unit===police
   const r=current={kind,status:chase?'pursuit':'responding',target:new Vec3(point.x,point.y||.87,point.z),unit,
     getaway:chase?getaway:null,done:false,goal,stranded,age:0}
   // Reserve the whole entry length before bringing a pooled body back.
   const safe=at=>[-1.53,0,1.53].every(d=>{
     const v=lane(at+d)
     return site.at(v.x,v.z)?.hp&&!occupied(v)
   })
   const behind=[22,25,29,34,40].find(d=>safe(goal-d))
   if(!behind){r.status='blocked';r.done=true;return r}
   deploy(unit,goal-behind)
   if(chase||kind==='crash'&&!stranded){
     const offset=[0,3.8,7.6,-4,-8].find(d=>safe(goal+d))
     if(offset===undefined){park(unit);r.done=true;r.status='blocked';return r}
     const k=chase?getaway:motorist
     r.goal+=offset;deploy(k,r.goal)
     if(chase)r.target=k.b.position
     else{
       r.stranded=k;k.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,lane(k.at).yaw+.37)
       wreck?.hit(k.b,2,k.b.position)
     }
   }
   if(r.stranded){r.stranded.stranded=true;stop(r.stranded)}
   return r
 }
 function stop(k){
   k.speed=0;k.b.velocity.setZero()
 }
 function move(k,speed,dt){
   const a=lane(k.at+2.01)
   if(!site.at(a.x,a.z)?.hp||cars.fleet.some(c=>c.b.world&&c.b.position.y<2.8&&distance(a,c.b.position)<1.72)){
     stop(k);return
   }
   k.speed=speed;k.at+=speed*dt
   const p=lane(k.at),v=k.b.position
   k.b.velocity.set((p.x-v.x)/dt,0,(p.z-v.z)/dt)
   k.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,p.yaw);k.b.aabbNeedsUpdate=true
 }
 function finish(status){
   const r=current
   r.done=true;r.status=status
   if(r.stranded)r.stranded.stranded=false
   if(r.getaway)r.target=r.target.clone()
   smoke.visible=jet.visible=false
   for(const k of units)park(k)
 }
 function before(dt){
   const r=current
   if(!r||r.done)return
   const {unit:k,getaway:q}=r
   r.age+=dt
   if(!k.part.hp||r.age>20){finish(q?'escaped':'blocked');return}
   if(r.status==='caught'||r.status==='on scene'){
     if((r.hold-=dt)<=0)finish(q?'caught':'cleared')
     return
   }
   if(q&&q.part.hp)move(q,8.25,dt)
   const left=q?q.at-k.at-4.1:r.goal-k.at-(r.stranded?4.7:0)
   if(left<=.14||q&&!q.part.hp){
     stop(k);if(q)stop(q)
     r.status=q?'caught':'on scene';r.hold=q?3:6
     sound('bell',.26,q?1.48:1.04)
     return
   }
   move(k,Math.min(q?11.2:9.1,left/dt),dt)
 }
 function update(team,dt,fx){
   players=team;clock+=dt
   // Colliding with a civilian can strand it until an ambulance arrives.
   if(!current||current.done){
     for(const c of world.contacts){
       if(!c.bi.vehicle&&!c.bj.vehicle)continue
       const car=traffic.find(k=>k.part.hp&&(k.b===c.bi||k.b===c.bj))
       if(!car)continue
       const other=c.bi===car.b?c.bj:c.bi
       const rider=cars.fleet.find(k=>k.b===other)
       if(!rider?.driver)continue
       const dx=rider.speed*Math.sin(rider.yaw)-car.b.velocity.x
       const dz=rider.speed*Math.cos(rider.yaw)-car.b.velocity.z
       if(Math.abs(dx*c.ni.x+dz*c.ni.z)<4.2)continue
       wreck?.hit(car.b,2,car.b.position);start('crash',car.b.position,car)
       fx.burst(car.b.position,'hit');break
     }
   }
   const r=current
   if(!r||r.done)return
   const v=r.unit.b.position
   // A local two-tone siren fades with distance from the closest listener.
   if(r.unit.speed&&Math.floor(clock*3)!==Math.floor((clock-dt)*3)){
     let nearby=23,pan=0
     for(const p of team){
       const d=distance(v,p.pos)
       if(d<nearby){nearby=d;pan=p.pan}
     }
     if(nearby<23)sound('bell',.084*(1-nearby/23),Math.floor(clock*3)%2?.565:.741,pan)
   }
   r.unit.flash.forEach((m,i)=>m.visible=i===Math.floor(clock*6)%2)
   if(r.stranded?.part.hp){
     smoke.visible=true;smoke.position.copy(r.stranded.b.position)
     smoke.children.forEach((m,i)=>m.position.set(.13*Math.sin(clock*4+i),.6+((clock*1.42+i*.463)%1.81),0))
   }else smoke.visible=false
   if(r.status==='on scene'&&r.kind==='fire'&&distance(v,r.target)<13){
     jet.visible=true
     jet.children.forEach((m,i)=>{
       const t=(clock*1.51+i*.1)%1
       m.position.lerpVectors(v,r.target,t);m.position.y+=1.36*(1-t)+4.8*t*(1-t)
     })
   }
 }
 function radar(c){
   if(!current||current.done)return
   for(const k of units)if(k.active){
     const {x,z}=k.b.position
     c.fillStyle='#102947';c.fillRect(x-2.45,z-2.45,4.9,4.9)
     c.fillStyle=k===getaway?'#ffc222':k===motorist?'#aaa':k.flash[0].visible?'#ff3656':'#41dbff'
     c.fillRect(x-1.6,z-1.6,3.2,3.2)
   }
 }
 return {units,all,reset,start,before,update,radar,get current(){return current}}
}
