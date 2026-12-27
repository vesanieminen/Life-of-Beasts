import {MathUtils} from 'three'

const {clamp,smoothstep}=MathUtils
const approach=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const speedOf=({x,z})=>Math.hypot(x,z)
const gravity=16 // same vertical acceleration as the rest of the world

export function launch(car){
 const {position,velocity}=car.b
 car.flight={bank:0,nose:0,throttle:.79,auto:true,hold:position.y+10,
   base:position.y-car.h/2,stall:false,brake:0}
 car.landing=false
 car.airborne=!!car.rotor
 car.rolling=!car.rotor
 car.speed=speedOf(velocity)
}

// Find a runway ahead of the nose. A helicopter can settle on the spot.
// Sample the rollout as well as the final footprint, including after a
// descent starts. A newly blocked runway calls for a go-around.
export function approachRunway(car,parking){
 const {x,y,z}=car.b.position,s=Math.sin(car.yaw),c=Math.cos(car.yaw)
 const height=Math.max(0,y-(car.flight?.base||0))
 const distance=car.rotor?0:clamp(height*1.72+speedOf(car.b.velocity)*.44,6,56)
 for(let d=distance;d>=(car.rotor?0:5);d-=1){
   const spot=parking(car,x+d*s,z+d*c,car.yaw)
   if(!spot)continue
   const roll=car.rotor?0:Math.min(d*.34,5)
   const start=parking(car,x+(d-roll)*s,z+(d-roll)*c,car.yaw)
   if(!start||Math.abs(start.high-spot.high)>.46)continue
   car.landX=x+d*s;car.landZ=z+d*c;car.landY=spot.high
   car.landing=true;car.brake=0
   car.approach={d,roll,y,elapsed:0,duration:Math.max(.7,(y-spot.high-car.h/2)/6.7,d/Math.max(11,car.speed))}
   return true
 }
 car.blocked=2;car.exit=null
 return false
}

function descend(car,dt){
 const a=car.approach,f=car.flight,{position:p,velocity:v}=car.b
 a.elapsed+=dt
 const t=Math.min(1,a.elapsed/a.duration),sink=(a.y-car.landY-car.h/2+.065)/a.duration
 // Ease into a nose-up flare. Keep moving forward through touchdown.
 const s=Math.sin(car.yaw),c=Math.cos(car.yaw)
 const left=(car.landX-p.x)*s+(car.landZ-p.z)*c
 const travel=a.d-a.roll
 const pace=travel/a.duration
 const ref=travel*t
 const target=clamp(pace+(ref-(a.d-left))*3,0,car.maxSpeed*1.4)
 car.speed=approach(car.speed,target,8,dt)
 if(car.rotor){
   v.x=clamp((car.landX-p.x)*3,-5,5);v.z=clamp((car.landZ-p.z)*3,-5,5)
 }else{
   v.x=car.speed*s;v.z=car.speed*c
 }
 v.y=clamp(-sink+(a.y-t*a.duration*sink-p.y)*5,-8,-.52)+gravity*dt
 f.nose=approach(f.nose,car.rotor?0:-.16+.26*smoothstep(t,.64,.97),5,dt)
 f.bank=approach(f.bank,0,5,dt)
 f.stall=false
}

function helicopter(car,x,z,power,dt,cruise){
 const f=car.flight,{position:p,velocity:v}=car.b
 const yaw=car.yaw-=x*dt*1.95
 const speed=-z*(z>0?7*car.powerRatio:car.maxSpeed)
 v.x=approach(v.x,Math.sin(yaw)*speed,3.8,dt)
 v.z=approach(v.z,Math.cos(yaw)*speed,3.8,dt)
 car.speed=v.x*Math.sin(yaw)+v.z*Math.cos(yaw)
 f.bank=approach(f.bank,x*.33,4,dt)
 f.nose=approach(f.nose,z*.25,5,dt)
 const safe=cruise(car)
 if(power){f.auto=false;f.hold=clamp(p.y+power*3.4,car.flightBase+1.24,102)}
 else if(f.auto)f.hold=safe
 const target=Math.max(f.hold,safe-(f.auto?0:9))
 const rate=clamp((target-p.y)*2.65,-7,12)
 // Reserve collective for the leading edge of steep ridges. At speed the
 // safety assist must respond immediately, before the next terrain sample.
 v.y=(f.auto&&speedOf(v)>7?rate:approach(v.y,rate,7,dt))+gravity*dt
}

// Accelerate along the runway before rotation. In flight, thrust and drag
// change airspeed, gravity trades speed for height and bank diverts lift
// into the turn. Low airspeed removes pitch authority until recovery.
function wing(car,x,z,power,dt){
 const f=car.flight,{position:p,velocity:v}=car.b
 const jet=!!car.jetliner,rotate=jet?9.4:8.1
 const top=(jet?28:24)*car.powerRatio
 f.throttle=clamp(f.throttle+power*.54*dt,0,1)
 const speed=car.rolling?Math.max(0,v.x*Math.sin(car.yaw)+v.z*Math.cos(car.yaw)):speedOf(v)
 if(car.rolling){
   car.yaw-=x*dt*.59*speed/rotate
   if(speed>=rotate){
     car.rolling=false;car.airborne=true
     f.base=p.y-car.h/2
   }
 }
 const lift=speed*speed/(rotate*rotate)
 const authority=smoothstep(lift,.39,1.52)
 f.stall=!car.rolling&&lift<.91
 if(Math.abs(z)>.065||p.y-f.base>18)f.auto=false
 const pitch=f.stall?-.4:car.rolling?0:f.auto?.53:-z*.64
 f.nose=approach(f.nose,pitch,car.rolling?2.8:4.6,dt)
 f.bank=approach(f.bank,x*(jet?.85:1.04)*authority,jet?2.65:3.72,dt)
 if(!car.rolling)car.yaw-=gravity*Math.tan(f.bank)*dt/Math.max(speed,rotate)
 const thrust=(jet?17:15)*f.throttle*(1-car.drag)
 const drag=(jet?17:15)*(speed/top)**2+.68+Math.abs(f.bank)*1.47
 const acceleration=thrust-drag-Math.sin(f.nose)*8-(f.brake>0?15:0)
 const next=car.speed=clamp(speed+dt*acceleration,0,top*1.22)
 // Sideslip washes out as the tail aligns with the relative wind.
 const s=Math.sin(car.yaw),c=Math.cos(car.yaw)
 const slip=(v.x*c-v.z*s)*Math.exp(-dt*5.8)
 const forward=Math.sqrt(Math.max(0,next*next-slip*slip))
 v.x=s*forward+c*slip;v.z=c*forward-s*slip
 if(car.rolling)return
 const climb=next*Math.sin(f.nose)*authority
 const liftFactor=Math.min(1,lift)*Math.cos(f.bank)
 const sink=gravity*(1-liftFactor)*.68
 v.y=approach(v.y,clamp(climb-sink,-14,Math.min(14,(104-p.y)*1.6)),4,dt)+gravity*dt
}

export function fly(car,x,z,power,jump,dt,cruise){
 // Scenario restores and pilot changes may enter with a craft in flight.
 if(!car.flight){launch(car);car.airborne=true;car.rolling=false;car.flight.auto=false}
 const f=car.flight
 f.brake=jump?.68:Math.max(0,f.brake-dt)
 car.steer=approach(car.steer,x,7,dt)
 if(car.landing)descend(car,dt)
 else if(car.rotor)helicopter(car,f.brake?0:x,f.brake?0:z,power,dt,cruise)
 else wing(car,x,z,power,dt)
 car.lamp.visible=f.brake>0||car.landing
 car.shell.rotation.set(0,0,0)
}

export function attitude(car,site){
 const {b,flight:f}=car
 if(!f||!car.airborne)return
 const {x,y,z}=b.position
 const clearance=y-(site.height(x,z)??0)-car.h/2
 // Fold the attitude back onto the runway at wheel height. The chassis,
 // propeller, cockpit and each rider then share one physical orientation.
 const room=smoothstep(clearance,0,car.d*.37)
 b.quaternion.setFromEuler(-f.nose*room,car.yaw,f.bank*room,'YXZ')
 b.aabbNeedsUpdate=true
}
