import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

const navy=0x20385a,gold=0xffbd20,red=0xf33848,cream=0xfff9df,blue=0x008ec5,
  steel=0x8e9db5,orange=0xff673a,glass=0x71ddff
const rail=-88.42
const spot=(x,z)=>new T.Vector3(x,.96,z)
const accessible=p=>!p.disabled&&!p.captive&&!p.holder&&!p.citizen&&!p.moving&&!p.haul&&
  !p.fishing&&!p.attack&&!p.limbs.some(l=>l.item)

// The siding crosses the existing Port approach. Attach flush sleepers
// and rails to the exact ground tiles that support them, even on the road.
function junction({root,site,group,body,box,egg,cyl,buildings}){
 const track=new Set(),bend=[]
 function tie(x,z){
   const part=site.at(x,z)
   const g=group(root,x,0,z)
   g.userData.viewRadius=5
   part.extras.push(g);track.add(part)
   return g
 }
 for(let x=39;x<=77;x+=2){
   const paved=x>=59&&x<=65
   if(!paved)buildings.push({x,z:rail,w:1.75,d:1.13,c:navy,part:site.at(x,rail)})
   for(const side of [-1,1]){
     const z=rail+side*.77
     const g=tie(x,z)
     if(!paved)for(const d of [-.5,.5])
       box(g,0x885239,d,.032,-side*.19,.28,.071,1.14)
     box(g,navy,0,.074,0,2,.042,.22)
     const bar=box(g,steel,0,.11,0,2,.054,.14)
     if(x<=43&&side===1)bend.push(bar)
     else g.userData.fixedModel=true
     for(const d of [-.5,.5])box(g,paved?cream:navy,d,.105,side*.206,.174,.075,.22)
   }
 }
 function fixture(name,x,z,w,h,d){
   const g=group(root,x,h/2,z)
   const part=site.support(site.add(name,body(0,x,h/2,z,w,h,d),g,'metal',6))
   const base=group(g,0,-h/2,0)
   track.add(part)
   return base
 }
 const lights=[]
 for(const [x,z] of [[57.7,-86.34],[66.3,-90.46]]){
   const g=fixture('rail signal',x,z,.71,2.95,.71)
   cyl(g,navy,0,1.41,0,.14,2.82)
   for(let i=0;i<5;i++)cyl(g,gold,0,i*.37+.24,0,.151,.22)
   for(const d of [-1,1]){
     box(g,cream,0,2.98,0,1.94,.23,.123).rotation.z=d*.52
     for(const s of [-1,1])box(g,red,s*.628,2.98+s*d*.356,0,.27,.25,.135).rotation.z=d*.52
     cyl(g,navy,d*.32,2.18,0,.32,.38).rotation.x=Math.PI/2
     lights.push(egg(g,red,d*.32,2.18,0,.213,.213,.268))
   }
   box(g,navy,0,.82,0,.74,1.18,.74,.05)
   box(g,gold,0,.98,0,.762,.622,.762)
   egg(g,red,0,1.03,.389,.2)
 }
 const hose=fixture('foam hydrant',53.6,-86.12,.84,1.32,.81)
 cyl(hose,red,0,.64,0,.31,1.28)
 for(const y of [.15,.89,1.24])cyl(hose,cream,0,y,0,.362,.12)
 cyl(hose,navy,0,.76,0,.194,.864).rotation.z=Math.PI/2
 egg(hose,red,0,1.27,0,.334,.25,.334)
 const aid=fixture('first aid station',54.91,-91.2,1.63,1.66,1.21)
 box(aid,cream,0,.78,0,1.63,1.56,1.21,.096)
 box(aid,blue,0,.364,0,1.663,.45,1.23)
 box(aid,navy,0,1.622,0,1.743,.176,1.31)
 for(const s of [-1,1]){
   box(aid,red,0,1.077,s*.613,.218,.76,.048)
   box(aid,red,0,1.077,s*.613,.76,.218,.048)
 }
 const buffer=fixture('rail buffer',39.17,rail,.47,1.16,2.53)
 box(buffer,red,0,.61,0,.471,1.12,2.55)
 for(let i=-1;i<=1;i++)box(buffer,cream,0,.61,i*.781,.49,.934,.36).rotation.x=.32
 return {lights,track,bend}
}

function stock({root,site,group,body,box,egg,cyl},coach){
 const g=group(root),h=1.38,x=coach?74.35:68.28
 g.userData.viewRadius=10
 const b=body(0,x,h,rail,5.69,2.63,2.41)
 b.type=Body.KINEMATIC;b.updateMassProperties()
 const part=site.add(coach?'rescue coach':'locomotive',b,g,'metal',10)
 const deck=group(g,0,-h,0),paint=coach?blue:orange
 box(deck,navy,0,.533,0,5.8,.42,2.44,.084)
 box(deck,paint,0,1.15,0,5.56,.91,2.31,.089)
 box(deck,cream,0,1.45,0,5.57,.196,2.36)
 for(const s of [-1,1]){
   for(const i of [-2.15,-1.34,1.34,2.15]){
     cyl(deck,navy,i,.435,.952*s,.401,.385).rotation.x=Math.PI/2
     cyl(deck,steel,i,.435,1.171*s,.259,.115).rotation.x=Math.PI/2
     cyl(deck,gold,i,.435,1.234*s,.111,.022).rotation.x=Math.PI/2
   }
   if(!coach){
     box(deck,navy,-2.61,.62,0,.332,.664,2.69)
     egg(deck,cream,-2.797,1.68,s*.791,.075,.194,.194)
     for(let i=0;i<4;i++)box(deck,navy,i*.264+.03,1.071,s*1.162,.125,.432,.036)
   }
   box(deck,navy,2.78*s,.512,0,.47,.21,.53)
 }
 const cab=coach?0:-1.45,w=coach?5.55:2.55
 box(deck,navy,cab,2,0,w,.983,2.225)
 box(deck,cream,cab,2.525,0,w+.18,.26,2.48,.094)
 for(const s of [-1,1]){
   for(let i=0;i<(coach?5:2);i++)
     box(deck,glass,cab+(i-(coach?2:.5))*1.07,2.031,s*1.12,.913,.69,.072,.032)
   box(deck,glass,cab-w*.5,2.031,s*.542,.063,.682,.908)
 }
 if(!coach){
   box(deck,orange,1.29,1.722,0,2.944,.45,2.134,.099)
   for(const dx of [.491,.889])cyl(deck,navy,dx,2.16,-.51,.163,.543)
   for(let i=-2;i<=2;i++)box(deck,navy,-2.78,1.2,i*.207,.047,.55,.118)
   for(const s of [-1,1])cyl(deck,gold,-1.58,2.751,s*.491,.173,.627,.091).rotation.z=-Math.PI*.5
 }
 function pose(x,z,roll=0,yaw=0,hop=0){
   b.position.set(x,h+Math.abs(roll)*.77+hop,z)
   b.quaternion.setFromEuler(roll,yaw,0,'YXZ')
   b.aabbNeedsUpdate=true
   g.position.copy(b.position);g.quaternion.copy(b.quaternion)
 }
 function park(){pose(x,rail);b.velocity.setZero();b.angularVelocity.setZero()}
 park()
 return {g,b,part,pose,park}
}

function crew({root,group,box,cyl,egg}){
 const g=group(root)
 egg(g,gold,.52,0,0,.362,.365,.36)
 egg(g,blue,-.087,.012,0,.433,.28,.3)
 cyl(g,navy,.794,0,0,.362,.14).rotation.z=Math.PI/2
 egg(g,navy,.785,.21,0,.078,.22,.331)
 for(const s of [-1,1]){
   egg(g,navy,.557,.343,s*.116,.042)
   egg(g,gold,.081,.132,s*.34,.117,.13,.115)
   box(g,navy,-.53,0,s*.14,.38,.254,.212,.064)
   egg(g,cream,-.702,.075,s*.14,.155,.209,.128)
 }
 box(g,cream,-.174,.02,0,.131,.56,.58,.031)
 return g
}

function flames({root,group,egg},x){
 const g=group(root,x,1.56,-86.24)
 const tongues=[],smoke=[]
 for(let i=-2;i<=2;i++){
   tongues.push(egg(g,i%2?red:orange,i*.226,.63,0,.363,1,.41))
   egg(g,gold,i*.203,.182,.193,.233,.573,.27)
   smoke.push(egg(g,0x5d6377,i*.126,1.74,0,.59))
 }
 return {g,pose(t){
   for(const [i,tongue] of tongues.entries()){
     tongue.scale.y=.98+Math.sin(14*t+i*2)*.34
     const age=(t*.68+i/5)%1
     smoke[i].position.set(age*age*1.7,1.46+age*3.84,.22*Math.sin(7*age))
     smoke[i].scale.setScalar(.84*Math.sin(age*Math.PI))
   }
 }}
}

// A single ordered incident with independent responders. Anyone can handle
// a free station. A patient or a rail must actually reach the destination.
const stages=[
 ['mechanic','Port crossing · Sound the alarm','Close crossing',57.7,-84.97],
 ['mechanic','Stand clear of the tracks',null,57.7,-84.97],
 ['firefighter','Open the red hydrant','Prime hose',53.6,-84.91],
 ['firefighter','Douse the engine compartment','Spray engine',45.46,-84.8],
 ['firefighter','Cool the cab','Spray cab',42.12,-84.8],
 ['paramedic','Rescue the guard behind the coach','Lift guard',49.2,-90.46],
 ['paramedic','Carry the guard to first aid','Treat guard',53.36,-90.82],
 ['mechanic','Pick up the spare rail','Lift rail',51.28,-85.35],
 ['mechanic','Fit the rail by the red buffer','Fit rail',40.02,-86.14],
 ['mechanic','Raise the engine at the jack','Pump jack',46.11,-85.36],
 ['mechanic','Clear the line at the crossing','Restart train',57.7,-84.97],
 ['mechanic','Stand clear · Train returning',null,57.7,-84.97]
].map(([role,task,label,x,z])=>({role,task,label,point:spot(x,z)}))

export function derailment(ctx){
 const {root,site,world,group,box,cyl}=ctx
 const {lights,track,bend}=junction(ctx)
 const engine=stock(ctx,false),coach=stock(ctx,true)
 const fires=[flames(ctx,45.46),flames(ctx,42.12)]
 const guard=crew(ctx)
 const spare=group(root)
 for(const y of [-.109,.109])box(spare,steel,0,y,0,1.81,.06,.251)
 box(spare,navy,0,0,0,1.81,.19,.085)
 for(const s of [-1,1])box(spare,gold,s*.62,0,0,.115,.29,.269)
 const jack=group(root,46.13,0,-86.24)
 box(jack,navy,0,.079,0,.94,.158,.68)
 cyl(jack,red,0,.236,0,.204,.272)
 const piston=group(jack)
 cyl(piston,steel,0,.377,0,.11,.44)
 box(piston,gold,0,.639,0,.67,.092,.48)
 let active,done,failed,stage,clock,time,carrier,sprayer,pumps,press
 const hold=new Vec3()
 const grip={[-1]:new T.Vector3(-.355,.191,.61),1:new T.Vector3(.355,.191,.61)}
 function release(){
   if(carrier?.gearHands===grip)carrier.gearHands=null
   carrier=null
 }
 function reset(){
   active=done=false;failed='';stage=clock=time=pumps=press=0
   release();sprayer=null
   guard.visible=spare.visible=jack.visible=false
   for(const f of fires)f.g.visible=false
   for(const light of lights)light.visible=false
   for(const bar of bend)bar.rotation.y=0
   engine.park();coach.park()
 }
 function start(){
   reset();active=true
   // Dispatch a replacement only after a previous train was destroyed.
   // Never respawn a solid on top of a player, cargo or parked vehicle.
   for(const {part,b} of [engine,coach])if(!part.hp){
     b.updateAABB()
     if(world.bodies.some(q=>{
       if(q.type===Body.STATIC||!q.collisionFilterMask)return false
       if(q.aabbNeedsUpdate)q.updateAABB()
       return q.aabb.overlaps(b.aabb)
     })){failed='Clear the parked train berth';return}
     site.restore(part)
   }
 }
 function advance(fx,announce){
   time=0;stage++
   if(stage===2){
     sound('boom',.61,.86)
     for(const f of fires)fx.burst(f.g.position,'hit',1.8)
   }else if(stage===7||stage===9){
     release()
     fx.burst(stages[stage-1].point,'score',.9)
   }else sound('bell',.31,1.05)
   if(stage===stages.length)done=true
   else announce(stages[stage].task)
 }
 function interaction(p,fx,announce){
   if(!active||done||failed||sprayer||press>0||!accessible(p))return
   if(carrier&&carrier!==p)return
   const {point,label}=stages[stage]
   if(!label||point.distanceTo(p.pos)>1.77||!clearReach(p,point))return
   const previous=stage
   return {label:stage===9?label+' '+pumps+'/3':label,use(){
     if(stage!==previous||!active||sprayer||press>0)return false
     if(stage===3||stage===4){
       sprayer=p;time=0
       sound('water',.51,.91,p.pan)
       return true
     }
     if(stage===9){
       press=.29;pumps++
       fx.burst(jack.position,'hit',.65)
       sound('clang',.5,.9+pumps*.08,p.pan)
       return true
     }
     if(stage===5||stage===7){carrier=p;hold.copy(p.pos)}
     if(stage===8)sound('clang',.43,1.08,p.pan)
     advance(fx,announce)
     return true
   }}
 }
 // Drive a kinematic collision shell towards the next pose rather than
 // warping colliders through people standing on the rails.
 function drive(stock,offset,dt){
   const {b,g}=stock
   b.velocity.set((offset.x-b.position.x)/dt,(offset.y-b.position.y)/dt,(offset.z-b.position.z)/dt)
   g.position.copy(b.position)
 }
 const travel=2.86
 function renderTrain(dt){
   const rolling=stage===1||stage===11
   const t=Math.min(time/travel,1)
   const distance=stage===1?t:stage===11?1-t:stage===0?0:1
   const crash=stage===1?Math.max(0,1-(1-t)*6):stage>=2&&stage<=9?
     1-(pumps-Math.min(1,press/.29))/3:0
   const hop=stage===1?.59*Math.sin(crash*Math.PI):0
   const at=68.28-distance*24.97
   const x=at+6.07
   if(rolling){
     drive(engine,{x:at,y:1.38+crash*.337+hop,z:rail+crash*1.03},dt)
     drive(coach,{x,y:1.38+hop*.16,z:rail},dt)
     engine.b.quaternion.setFromEuler(-.438*crash,.132*crash,0,'YXZ')
     engine.g.quaternion.copy(engine.b.quaternion)
   }else{
     engine.b.velocity.setZero();coach.b.velocity.setZero()
     engine.pose(at,rail+crash*1.03,-.438*crash,.132*crash)
     coach.pose(x,rail)
   }
   for(const [i,bar] of bend.entries())bar.rotation.y=crash*(i%2?.56:-.56)
   jack.visible=stage===9;piston.position.y=.17*(pumps-press/.29)
 }
 function present(p,players){
   return players.includes(p)&&!!p.core.world&&accessible(p)
 }
 function update(players,dt,fx,announce){
   if(!active||failed||done)return
   if(!engine.part.hp||!coach.part.hp){failed='Train destroyed';return}
   for(const part of track)if(!part.hp){failed='Rebuild the damaged rail yard';return}
   const point=stages[stage].point
   if(!site.at(point.x,point.z)?.hp){failed='Repair the approach';return}
   time+=dt;clock+=dt
   if(press>0){
     press=Math.max(0,press-dt)
     if(!press&&pumps===3)advance(fx,announce)
   }
   renderTrain(dt)
   if((stage===1||stage===11)&&time>=travel){
     advance(fx,announce)
     if(done)return
   }
   for(const [i,l] of lights.entries())l.visible=Math.floor(clock*5)%2===i%2
   if(stage===1&&Math.floor(time*4)!==Math.floor((time-dt)*4))sound('bell',.24,.81)
   if(sprayer){
     const fire=fires[stage-3]
     if(!present(sprayer,players)||point.distanceTo(sprayer.pos)>2.01||!clearReach(sprayer,point)){
       sprayer=null;time=0
     }else if(time>.74){
       fx.burst(fire.g.position,'wind',.77)
       sprayer=null;advance(fx,announce)
     }
   }
   for(const [i,f] of fires.entries()){
     f.g.visible=stage>=2&&stage<=3+i
     if(f.g.visible)f.pose(clock)
   }
   guard.visible=stage>=2
   spare.visible=stage>=2&&stage<=8
   guard.position.set(stage<7?49.2:53.38,.421,-90.45)
   spare.position.set(51.28,.181,-85.98)
   guard.rotation.y=spare.rotation.y=0
   if(carrier){
     // Drops, arrests and disconnected controllers return the load to
     // its marked pickup so another responder can complete this leg.
     if(!present(carrier,players)||hold.distanceTo(carrier.pos)>1.45){
       release();stage--;time=0;announce(stages[stage].task)
       return
     }
     hold.copy(carrier.pos)
     carrier.gearHands=grip
     const lift=stage===6?guard:spare
     const d=.743,angle=carrier.face
     lift.rotation.y=angle
     lift.position.set(hold.x+d*Math.sin(angle),hold.y+.31,hold.z+d*Math.cos(angle))
   }
 }
 reset()
 return {engine,coach,guard,spare,fires,track,start,reset,update,interaction,
   // The career renderer emits a single stream at its animated nozzle.
   get aim(){return sprayer?fires[stage-3].g.position:null},
   get sprayFlash(){return sprayer ? .55*(1-time/.74):0},
   get role(){return stages[stage]?.role},get target(){return stages[stage]?.point},
   get task(){return stages[stage]?.task},get done(){return done},get failed(){return failed},
   get stage(){return stage},get carrier(){return carrier},get pumps(){return pumps}}
}
