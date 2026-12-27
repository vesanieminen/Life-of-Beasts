import * as T from 'three'
import {Vec3,Body} from 'cannon-es'
import {rotation} from './harbor-jobs.js'
import {sound} from './audio.js'
import {clearReach} from './combat.js'
import {props} from './east-props.js'

export const extraListings=[
 ['garbage','Bin patrol',45,'Bin truck','Back the truck up to each green bin. Brake and press Use to compact it. Take the load to Recycling.'],
 ['ambulance','Ambulance call',65,'First aid','Interact beside the stretcher, then beside the parked ambulance to load it. Drive to the clinic and unload.'],
 ['demolition','Wrecking crew',65,'Bulldozer','Interact with the green console to swing the ball. Press Use to lower the bulldozer blade and push through the barriers.'],
 ['tow','Tow patrol',50,'Tow truck','Reverse up to the smoking vehicle. Press Use to hook it. Tow it into the gold ring and press Use to release.'],
 ['farm','Harvest run',40,'Tractor','Use lowers the cutter behind the tractor. Drive through ripe corn, then park the load at the barn.'],
 ['mail','Air mail',65,'Airplane','Board the mail plane on the runway. Press Use to fly, then Use above each yellow ring to drop a parcel.'],
 ['animals','Sky shepherd',70,'Helicopter','Fly above the lost sheep. Hover and press Use to lower the rescue harness. Return to the pen and use it again.']
]

const kinds={garbage:'garbage',ambulance:'ambulance',demolition:'bulldozer',tow:'tow',farm:'tractor',mail:'plane',animals:'helicopter'}
const clinic={x:61.78,z:13.6},barn={x:64,z:33.43},plant={x:85.7,z:11.2},pen={x:68.48,z:37.91}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const vec=({x,z},y=.63)=>new Vec3(x,y,z)
const location=k=>k.b.world?k.b.position:k
const setPoint=(g,p,y=.072)=>g.position.set(p.x,y,p.z)
const pick=points=>rotation(points.map(([x,z])=>({x,z})))

export function eastJobs(options){
 const {cars,site,world,east}=options
 const stopped=k=>k.b.world&&cars.supported(k)&&k.b.velocity.length()<2.4
 const {clear,bins,cot,boxStack,smoke,chute,zone,flock,cable}=props(options)
 const binsRoute=pick([[70,-12],[82.5,-21.8],[87.94,23.36],[70.28,16.3],[63.45,-21.9],[73.25,-21.46]])
 const patients=pick([[69.3,-17.91],[85.17,14.18],[69.2,24.5],[58.41,19.1]])
 const drops=pick([[15,-20],[32,15],[-14,-21],[-31,0],[0,19],[70,32]])
 const strays=pick([[87.82,-29.52],[69.2,-19.3],[87.2,25.44],[55.2,16.87]])
 const roads=pick([[70.5,-6.85],[77.55,9.21],[69.84,-17.6]])
 const all=cars.fleet.filter(car=>car.region==='east')
 const targetVehicle=kind=>all.find(k=>k.kind===kind)
 const vehicleJob={label,use}
 let id,s,level,clock,car
 function off(){
   if(!s)return
   if(car){
     car.job=null;car.inService=false;car.flashing=false
     if(car.kind==='tow')cars.untow(car)
     if(car.beacon)car.beacon.visible=false
   }
   if(s.customer)s.customer.reserved=false
   if(s.collecting){
     const bin=bins[s.count]
     bin.scale.setScalar(1);bin.rotation.set(0,0,0)
   }
   clear();car=s=id=null
 }
 function leave(p){
   if(s?.porter===p)s.porter=null
 }
 function mark(point,r=1.74){
   zone.visible=true;setPoint(zone,point,0)
   zone.scale.setScalar(r/1.74)
 }
 function start(job,players,rank,state,select){
   clear();id=job;s=state;level=rank;clock=0
   car=s.car=targetVehicle(kinds[id])
   car.job=vehicleJob
   s.count=0
   select('Find '+car.name,location(car))
   if(id==='garbage'){
     s.total=2+Math.floor(level/2)
     s.bins=[{x:56.4,z:-10.69}]
     while(s.bins.length<s.total){
       const point=binsRoute()
       if(!s.bins.includes(point))s.bins.push(point)
     }
     s.bins.forEach((v,i)=>{bins[i].visible=true;setPoint(bins[i],v)})
   }else if(id==='ambulance'){
     s.patient=patients();s.seconds=49-level*4
     cot.visible=true;cot.rotation.set(0,0,0);setPoint(cot,s.patient)
     mark(clinic,2.66);select('Collect stretcher',cot.position)
   }else if(id==='tow'){
     s.destination=roads();mark(s.destination,3.8-level*.18)
     s.customer=customer()
   }else if(id==='demolition'){
     s.total=1+Math.floor(level/2)
     s.swings=east.swing.count
     for(const part of east.lot)part.blade=null
     s.ready=rebuildLot()
     select('Swing the wrecking ball',east.consolePoint)
   }else if(id==='farm'){
     s.total=5+level*2
     for(const crop of east.crops)crop.cut=false
   }else if(id==='mail'){
     s.total=1+Math.floor(level/2);s.destination=drops()
     s.radius=7.65-.624*level
     mark(s.destination,s.radius)
   }else if(id==='animals'){
     s.sheep=strays();s.radius=4.41-.33*level
     flock.visible=true;setPoint(flock,s.sheep);mark(s.sheep,s.radius)
   }
 }
 function customer(){
   const selected=all.find(k=>k.kind==='pickup'&&!k.driver&&!k.load&&!k.towedBy&&k.b.world)
   if(selected)selected.reserved=true
   return selected
 }
 // The test walls are consumable. Rebuild only this small target lot,
 // after every panel's original foundation and footprint are available.
 function rebuildLot(){
   for(const part of east.lot){
     if(part.hp)continue
     const {x,z}=part.g.position
     if(!site.at(x,z)?.hp)return false
     const b=part.bodies[0]
     if(b.aabbNeedsUpdate)b.updateAABB()
     if(world.bodies.some(q=>{
       if(q.type===Body.STATIC||!q.collisionFilterMask)return false
       if(q.aabbNeedsUpdate)q.updateAABB()
       return q.aabb.overlaps(b.aabb)
     }))return false
   }
   for(const part of east.lot)if(!part.hp)site.restore(part)
   return true
 }
 function prompt(p){
   if(id!=='ambulance'||p.disabled||p.holder||p.captive||p.limbs.some(l=>l.item))return
   const near=stopped(car)&&dist(p.pos,car.b.position)<3.47&&clearReach(p,car.b.position,car.b)
   if(s.onboard){
     if(!near||dist(car.b.position,clinic)>4.8)return
     return {label:'Unload stretcher',use(){
       s.onboard=false;s.porter=p;cot.visible=true;car.flashing=false
       setPoint(cot,p.pos)
     }}
   }
   if(s.porter===p){
     const done=s.delivered&&dist(p.pos,clinic)<2.95
     return {label:done?'Check in':near?'Load patient':'Set down',use(){
       if(done){s.complete=true;return}
       if(near){
         s.onboard=true;s.delivered=true;car.inService=true;car.flashing=true
         cot.visible=false;sound('bell',.33,1.31,p.pan)
       }
       s.porter=null
     }}
   }
   if(!s.porter&&dist(p.pos,cot.position)<2.27&&clearReach(p,vec(cot.position))){
     return {label:'Lift stretcher',use(){p.releaseProps();s.porter=p}}
   }
 }
 function label(k){
   if(!k.airborne)return ''
   if(id==='mail')return 'Drop'
   if(id==='animals')return s.slung?'Lower':'Winch'
   return ''
 }
 function use(k,fx,announce){
   const b=k.b
   if(id==='garbage'){
     if(s.count===s.total||k.cycle>0)return true
     const mouth=b.pointToWorldFrame(new Vec3(0,0,-3.11))
     if(!stopped(k)||dist(mouth,s.bins[s.count])>2.31-level*.128){
       announce('Back up to the marked bin and brake');return true
     }
     k.cycle=1.1;k.inService=true;s.collecting=true;sound('crate',.42,.8,k.driver.pan)
     return true
   }
   if(!k.airborne||id!=='mail'&&id!=='animals')return false
   if(s.drop||s.winching)return true
   const target=id==='mail'?s.destination:s.slung?pen:s.sheep
   if(b.position.y<5||dist(b.position,target)>s.radius){announce('Fly above the yellow ring');return true}
   if(id==='mail'){
     s.drop={from:b.position.clone(),time:0}
     chute.visible=true;sound('swish',.57,1.21,k.driver.pan)
   }else{
     if(b.velocity.length()>4.2){announce('Brake to hover');return true}
     s.winching=true;s.t=0;sound('whip',.35,.8,k.driver.pan)
   }
   return true
 }
 function garbage(select,announce,fx,pay){
   if(s.collecting){
     const bin=bins[s.count],t=1-car.cycle/1.1
     const pos=car.b.pointToWorldFrame(new Vec3(0,1.18*Math.sin(t*Math.PI)-.27,-3.03+t*.913))
     bin.position.copy(pos);bin.rotation.set(t*2.7,car.yaw,0,'YXZ')
     bin.scale.setScalar(Math.min(1,(1-t)*3+.01))
     if(!car.cycle){
       bin.visible=false;bin.scale.setScalar(1);bin.rotation.set(0,0,0)
       s.count++;s.collecting=false;fx.burst(pos,'wind',.56)
       announce('Compacted '+s.count+' / '+s.total)
     }
   }
   if(s.count===s.total){
     mark(plant,3.21)
     select('Park at Recycling',plant)
     if(stopped(car)&&dist(car.b.position,plant)<3.21)pay(0)
   }else{
     const point=s.bins[s.count]
     select('Back up · Compact '+s.count+'/'+s.total,point)
   }
 }
 function ambulance(select,pay,dt){
   if(s.complete){pay(s.seconds>0?10:0);return}
   if(s.delivered)s.seconds=Math.max(0,s.seconds-dt)
   if(s.onboard){
     const arrived=dist(car.b.position,clinic)<4.8&&stopped(car)
     if(!car.driver&&!arrived)select('Board ambulance',car.b.position)
     else select(arrived?'Step out · Unload patient':'Clinic · '+(s.seconds?Math.ceil(s.seconds)+'s for tip':'Safe arrival'),clinic)
   }else if(s.porter){
     const p=s.porter
     if(p.disabled||p.holder||p.car||p.pos.y<.36||p.pos.distanceTo(cot.position)>3.6){leave(p);return}
     cot.position.set(p.pos.x+.93*Math.sin(p.face),.21,p.pos.z+.93*Math.cos(p.face))
     cot.rotation.y=p.face
     if(s.delivered)select('Check in at clinic',clinic)
     else select('Load into ambulance',car.b.position)
   }else select('Lift the stretcher',cot.position)
 }
 function demolition(select,pay){
   if(!east.crane.hp||!east.panel.hp){
     select('Repair the demolition rig',!east.crane.hp?east.crane.g.position:east.consolePoint)
     return
   }
   if(!s.ready){
     s.ready=rebuildLot()
     select('Clear or repair the work site',east.lot[0].g.position)
     return
   }
   if(!s.swept){
     s.swept=east.swing.count>s.swings&&east.lot.slice(0,6).some(part=>!part.hp)
     select('Swing the wrecking ball',east.consolePoint)
     return
   }
   const barriers=east.lot.filter(p=>p.kind==='barricade')
   s.count=barriers.filter(p=>!p.hp&&p.blade===car).length
   if(s.count>=s.total){pay(0);return}
   if(!car.driver){select('Drive bulldozer',location(car));return}
   const part=barriers.find(p=>p.hp)
   if(!part){
     select('Clear the barriers to reset',barriers[0].g.position)
     s.ready=rebuildLot();return
   }
   select((car.working?'Push through':'Lower blade')+' · '+s.count+'/'+s.total,part.g.position)
 }
 function tow(select,pay){
   const other=s.customer??=customer()
   if(!other){select('Free the red pickup',targetVehicle('pickup').b.position);return}
   const v=other.b.position
   setPoint(smoke,v,1.83);smoke.visible=!!other.b.world
   smoke.children.forEach((m,i)=>{
     m.position.y=(clock*1.14+i*.386)%1.54
     m.position.x=.25*Math.sin(i*1.6+clock*3.23)
   })
   const inside=dist(v,s.destination)<3.8-level*.18
   if(!other.b.world){s.attached=false;select('Wait for pickup recovery',other);return}
   if(!car.driver){select('Find tow truck',location(car));return}
   if(car.tow===other){
     s.attached=true;select(inside?'Stop and release':'Tow into gold ring',s.destination)
   }else{
     if(s.attached&&inside&&other.b.velocity.length()<2.6){pay(0);return}
     s.attached=false
     select(car.tow?'Release other vehicle':'Reverse · Hook pickup',v)
   }
 }
 function harvest(select,fx,pay){
   const rear=car.b.pointToWorldFrame(new Vec3(0,0,-2.14))
   if(s.count>=s.total){
     mark(barn,3.56);select('Park at the barn',barn)
     if(stopped(car)&&dist(car.b.position,barn)<3.56)pay(0)
     return
   }
   let closest,distance=Infinity
   for(const c of east.crops){
     if(!c.tile.hp||c.cut)continue
     const d=dist(rear,c)
     if(car.working&&car.ground&&d<1.38&&Math.abs(car.speed)>.26){
       c.cut=true;s.count++;fx.burst(vec(c),'wind',.77);sound('step',.23,1.31,car.driver.pan)
       break
     }
     if(d<distance){distance=d;closest=c}
   }
   const text=car.working?'Harvest':'Lower cutter'
   select(closest?text+' '+s.count+'/'+s.total:'Repair field or rebuild',closest||barn)
 }
 function delivery(select,dt,fx,pay){
   if(!s.drop){
     select((car.airborne?'Drop over ring':'Take off')+' · '+s.count+'/'+s.total,s.destination)
     return
   }
   const t=Math.min(1,(s.drop.time+=dt)/1.42)
   chute.position.lerpVectors(s.drop.from,vec(s.destination,.11),t);chute.rotation.z=.162*Math.sin(t*7)
   if(t<1)return
   s.drop=null;chute.visible=false;s.count++
   fx.burst(chute.position,'score');sound('bell',.33,1.19)
   if(s.count>=s.total){pay(0);return}
   s.destination=drops();mark(s.destination,s.radius)
 }
 function rescue(select,dt,fx,pay){
   const target=s.slung?pen:s.sheep
   if(!s.slung)flock.position.y=.044+.11*Math.abs(Math.sin(clock*5.4))
   if(s.winching||s.slung){
     const a=car.b.position,t=s.winching?Math.min(1,s.t+=dt):1
     const height=new T.Vector3(a.x,a.y-3.18,a.z)
     const ground=vec(target,.1)
     if(s.winching&&s.slung)flock.position.lerpVectors(height,ground,t)
     else flock.position.lerpVectors(ground,height,t)
     const end=flock.position.clone();end.y+=.725
     cable.visible=true;cable.position.lerpVectors(a,end,.5)
     cable.scale.y=end.distanceTo(a)
     cable.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(a).normalize())
     if(s.winching&&t>=1){
       if(s.slung){fx.burst(flock.position,'score');pay(0);return}
       s.slung=true;s.winching=false;mark(pen,s.radius)
     }
   }
   select(!car.airborne?'Take off':s.slung?'Hover above pen · Lower':'Hover over sheep · Winch',target)
 }
 function update(players,dt,fx,announce,select,pay){
   clock+=dt
   if(!car.b.world){
     if(id==='farm')boxStack.visible=false
     if(id==='mail'){s.drop=null;chute.visible=false}
     if(id==='animals'){
       s.slung=s.winching=false;cable.visible=false
       setPoint(flock,s.sheep);mark(s.sheep,s.radius)
     }
     if(id==='garbage'&&s.collecting){
       const bin=bins[s.count]
       setPoint(bin,s.bins[s.count]);bin.scale.setScalar(1);bin.rotation.set(0,0,0)
       s.collecting=false
     }
     if(id==='ambulance'&&s.onboard){
       s.onboard=s.delivered=car.inService=car.flashing=false;cot.visible=true;setPoint(cot,s.patient)
     }
     select('Vehicle recovering',car)
     return
   }
   if(id==='ambulance')return ambulance(select,pay,dt)
   if(id==='demolition')return demolition(select,pay)
   if(id==='tow')return tow(select,pay)
   if(id==='animals'&&(s.slung||s.winching)&&(!car.driver||!car.airborne)){
     s.slung=s.winching=false;cable.visible=false
     setPoint(flock,s.sheep);mark(s.sheep,s.radius)
   }
   if(id==='farm'&&s.count>0){
     boxStack.visible=true;boxStack.position.copy(car.b.pointToWorldFrame(new Vec3(0,.691,-1.337)))
     boxStack.rotation.y=car.yaw;boxStack.scale.setScalar(.41+.49*s.count/s.total)
   }
   if(!car.driver){
     select('Get the '+car.name.toLowerCase(),car.b.position)
     return
   }
   if(id==='garbage')garbage(select,announce,fx,pay)
   if(id==='farm')harvest(select,fx,pay)
   if(id==='mail')delivery(select,dt,fx,pay)
   if(id==='animals')rescue(select,dt,fx,pay)
 }
 return {start,off,leave,prompt,update}
}
