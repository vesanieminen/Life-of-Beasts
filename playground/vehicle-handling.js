import {MathUtils} from 'three'
import {steer,yawStep,tireSlip} from './tires.js'
import {sound} from './audio.js'

const {clamp,smoothstep}=MathUtils
const toLane=(offset,pitch)=>Math.abs(offset-Math.round(offset/pitch)*pitch)

export function resetHandling(car){
 car.shift=car.pause=car.skid=car.airTime=car.fallSpeed=car.touchdown=0
 car.steer=car.brake=car.turnAngle=car.slip=car.yawRate=car.drift=0
 car.surfaceGrip=1
 car.stopping=false
}

// Let the tires decide which way the chassis can turn. Counter-steer and
// centering are quicker than turning in, and lock falls away at road speed.
// A short wheelbase makes a bicycle more nimble than a loaded tow truck.
function steering(car,speed,x,dt){
 const lock=steer(car,x,speed,dt)
 car.turnAngle=car.steer*.46*lock
 if(car.airborne)return car.landing?0:car.jetliner?.93:car.prop?1.22:2.26
 const nimble=car.kind==='bike'||car.kind==='scooter'
 const turn=car.water?1.94:nimble?3.11:2.63-clamp((car.d-2.5)*.136,-.134,.55)
 const grip=Math.sqrt(car.grip*car.surfaceGrip)*(car.tow?.9:1)
 return turn*lock*grip*speed/Math.hypot(speed,3.55)
}

// Opposite throttle brakes first. Hold it through a brief neutral to
// reverse, or release to stop. A fresh press from rest always moves now.
function power(car,throttle,forward,dt,road){
 const cruise=car.airborne&&(car.prop||car.jetliner)
 const gear=Math.sign(throttle)
 if(car.stopping||cruise||gear!==car.shift){
   car.shift=0;car.pause=0
 }
 if(!car.stopping&&!cruise&&gear*forward<-.69)car.shift=gear
 if(car.shift&&Math.abs(forward)<.09){
   car.pause+=dt
   if(car.pause>=.113)car.shift=car.pause=0
 }
 const brake=car.stopping||!!car.shift
 const reverse=car.water?6:Math.min(7,car.maxSpeed*.67)
 let target=throttle*(throttle<0?reverse:car.maxSpeed)
 if(cruise)target=(car.prop?clamp(14+throttle*7,8,21):16+throttle*10)*car.powerRatio
 if(brake||car.airborne&&car.b.position.y<car.flightBase+3.6)target=0
 const coast=cruise?9:car.water?2.45:road?2.25+.016*forward*forward+(1-car.surfaceGrip)*6:2.87+Math.abs(forward)*.34
 const motor=road?car.acceleration*(1-.32*smoothstep(Math.abs(forward)/car.maxSpeed,.56,1)):car.acceleration
 const effort=car.stopping?car.braking:car.shift?car.braking*.84:throttle?motor:coast
 const limit=dt*effort*car.grip*(brake?car.surfaceGrip:Math.sqrt(car.surfaceGrip))
 car.lamp.visible=brake
 return forward+clamp(target*(1-car.drag)-forward,-limit,limit)
}

// The painted road network includes city grids and the superstore approach.
// Terrain outside that network has looser shoulders and less grip on snow.
export function roadGrip(site,{x,y,z}){
 const land=site.countryside
 if(!land||!site.at(x,z)?.floor?.terrain||Math.abs(land.height(x,z)-y)>2)return 1
 for(const q of land.city.areas){
   if(Math.abs(x-q.x)>q.w/2||Math.abs(z-q.z)>q.d/2)continue
   if(!q.xs)return z<47&&(z<29||x<=255)?1:.76
   const edge=Math.min(toLane(x-q.xs[0],40),toLane(z-q.zs[0],36))
   return 1-.24*smoothstep(edge,6,8)
 }
 const shoulder=smoothstep(land.roadDistance(x,z),3.48,5.1)
 return 1-shoulder*(.24+.16*smoothstep(y,24,31))
}

export function propel(car,x,z,jump,dt,handbrake=false,surface=1){
 const {b}=car,v=b.velocity
 const road=!car.air&&!car.water
 car.surfaceGrip+=((road?surface:1)-car.surfaceGrip)*(1-Math.exp(-11*dt))
 const before=v.x*Math.sin(car.yaw)+v.z*Math.cos(car.yaw)
 const throttle=Math.abs(z)<.045?0:clamp(-z,-1,1)
 // A single brake tap also stops a tuned car at maximum speed.
 car.brake=jump?Math.max(.54,Math.abs(before)/(car.braking*car.grip*car.surfaceGrip)+.044):Math.max(0,car.brake-dt)
 car.stopping=!!(car.brake||car.exit||car.landing)
 const rate=steering(car,before,x,dt)
 car.speed=before
 if(car.ground||car.airborne){
   const yaw=(car.steer*(1-car.drag*.52)+(car.airborne?0:car.pull))*rate*car.turnRatio
   car.yaw-=road?yawStep(car,yaw,handbrake&&!car.stopping,dt):yaw*dt
   const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw)
   const forward=v.x*fx+v.z*fz
   let next=power(car,throttle,forward,dt,road)
   const side=v.x*fz-v.z*fx
   const grip=car.traction*car.grip*(car.lamp.visible?1.86:car.touchdown?1.68:1.26)
   if(road){
     const mu=car.surfaceGrip*car.grip
     const limit=(27+(car.traction-11)*1.76)*mu
     // Reserve some steering authority under maximum braking. The
     // brakes ease off when the tires are already slipping sideways.
     if(car.lamp.visible)next+=(forward-next)*.13*smoothstep(Math.abs(side),.4,2.4)
     const effort=(next-forward)/(car.braking*dt)*(car.lamp.visible?.7:1)
     car.slip=tireSlip(side,grip*car.surfaceGrip,limit,effort,car.drift,dt)
     // Scrub speed as the rear breaks away. Limit the engine while
     // sideways so holding full throttle cannot create extra momentum.
     const cap=car.maxSpeed*(1-car.drag*.85)
     const straight=Math.sqrt(Math.max(0,cap*cap-car.slip*car.slip))
     if(next>forward&&next>straight)next=Math.max(forward,straight)
     if(!car.stopping&&next>0)next=Math.max(0,next-dt*car.drift*(4+.6*Math.abs(car.slip)))
   }else{
     car.slip=side*Math.exp(-dt*grip)
     if(Math.abs(car.slip)<.025)car.slip=0
   }
   v.x=fx*next+fz*car.slip;v.z=fz*next-fx*car.slip
   car.speed=next
 }
 car.pushing=!!(throttle>.2&&!car.stopping)
 const {shell,speed}=car
 const bank=car.airborne||car.kind==='bike'||car.kind==='scooter'?.28:.087
 shell.position.y=-car.missing*.059-car.touchdown*.24
 shell.rotation.z+=(car.roll-car.pull+car.steer*clamp(speed/12,-1,1)*bank-shell.rotation.z)*dt*7
 const pitch=clamp((before-speed)*.002/dt,-.05,.065)
 shell.rotation.x+=(car.pitch+pitch-shell.rotation.x)*dt*9
}

// Use actual support rather than height above sea level so a roof, a
// ramp or the repaired edge of a bridge all register the same landing.
export function roadFeedback(car,dt,fx){
 if(!car.driver||car.air||car.water)return
 const {b,driver,ground}=car
 car.touchdown=Math.max(0,car.touchdown-dt)
 car.skid=Math.max(0,car.skid-dt)
 if(!ground){
   car.airTime+=dt
   car.fallSpeed=Math.max(car.fallSpeed,-b.velocity.y)
   return
 }
 const landed=car.airTime>.16&&car.fallSpeed>3.64
 if(landed){
   car.touchdown=clamp(car.fallSpeed*.026,.13,.32)
   if(b.velocity.y>1.3)b.velocity.y=1.3
   sound('thump',.22+car.touchdown,.89,driver.pan)
 }
 car.airTime=car.fallSpeed=0
 const braking=car.lamp.visible&&Math.abs(car.speed)>5.8
 if(!landed&&(car.skid||!braking&&Math.abs(car.slip)<1.65))return
 car.skid=.154
 if(!landed&&Math.abs(car.slip)>2.38)sound('swish',.14,.72+Math.min(.5,Math.abs(car.slip)*.048),driver.pan)
 for(const {axle,front,r=.352,force} of car.wheels){
   if(!axle.visible||!force||front>0&&!landed)continue
   const contact=b.pointToWorldFrame(axle.position)
   contact.y-=r-.08
   fx.burst(contact,'land',landed?.48:.29)
 }
}
