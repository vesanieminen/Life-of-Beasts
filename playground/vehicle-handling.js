import {MathUtils} from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'

const {clamp,smoothstep}=MathUtils
const up=new Vec3(0,1,0)

export function resetHandling(car){
 car.shift=car.pause=car.skid=car.airTime=car.fallSpeed=car.touchdown=0
 car.steer=car.brake=car.turnAngle=car.slip=0
 car.stopping=false
}

// Let the tires decide which way the chassis can turn. Counter-steer and
// centering are quicker than turning in, and lock falls away at road speed.
// A short wheelbase makes a bicycle more nimble than a loaded tow truck.
function steering(car,speed,x,dt){
 const input=clamp(x,-1,1)
 const fast=smoothstep(Math.abs(speed),6.5,16)
 const response=input*car.steer<=0||Math.abs(input)<Math.abs(car.steer)?22:16-fast*3
 car.steer+=(input-car.steer)*(1-Math.exp(-response*dt))
 if(Math.abs(car.steer)<.001)car.steer=0
 const lock=1-fast*.35
 car.turnAngle=car.steer*.46*lock
 if(car.airborne)return car.landing?0:car.jetliner?.93:car.prop?1.22:2.26
 const nimble=car.kind==='bike'||car.kind==='scooter'
 const turn=car.water?1.94:nimble?3.11:2.63-clamp((car.d-2.5)*.136,-.134,.55)
 const grip=Math.sqrt(car.grip)*(car.tow?.9:1)
 return turn*lock*grip*speed/Math.hypot(speed,3.55)
}

// Opposite throttle brakes first. Hold it through a brief neutral to
// reverse, or release to stop. A fresh press from rest always moves now.
function power(car,throttle,forward,dt){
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
 if(brake||car.airborne&&car.b.position.y<3.6)target=0
 const coast=cruise?9:car.water?2.45:2.87+Math.abs(forward)*.34
 const effort=car.stopping?car.braking:car.shift?car.braking*.84:throttle?car.acceleration:coast
 const limit=dt*effort*car.grip
 car.lamp.visible=brake
 return forward+clamp(target*(1-car.drag)-forward,-limit,limit)
}

export function propel(car,x,z,jump,dt){
 const {b}=car,v=b.velocity
 const before=v.x*Math.sin(car.yaw)+v.z*Math.cos(car.yaw)
 const throttle=Math.abs(z)<.045?0:clamp(-z,-1,1)
 // A single brake tap also stops a tuned car at maximum speed.
 car.brake=jump?Math.max(.54,Math.abs(before)/(car.braking*car.grip)+.044):Math.max(0,car.brake-dt)
 car.stopping=!!(car.brake||car.exit||car.landing)
 const rate=steering(car,before,x,dt)
 car.speed=before
 if(car.ground||car.airborne){
   car.yaw-=(car.steer*(1-car.drag*.52)+(car.airborne?0:car.pull))*rate*car.turnRatio*dt
   b.quaternion.setFromAxisAngle(up,car.yaw);b.aabbNeedsUpdate=true
   const fx=Math.sin(car.yaw),fz=Math.cos(car.yaw)
   const forward=v.x*fx+v.z*fz
   const next=power(car,throttle,forward,dt)
   // Resolve velocity in the steered tire frame. Preserve lateral
   // impulses from crashes and scrub them gradually, even while braking.
   const grip=car.traction*car.grip*(car.lamp.visible?1.86:car.touchdown?1.68:1.26)
   car.slip=(v.x*fz-v.z*fx)*Math.exp(-dt*grip)
   if(Math.abs(car.slip)<.025)car.slip=0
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
 for(const {axle,front,r=.352,force} of car.wheels){
   if(!axle.visible||!force||front>0&&!landed)continue
   const contact=b.pointToWorldFrame(axle.position)
   contact.y-=r-.08
   fx.burst(contact,'land',landed?.48:.29)
 }
}
