import {MathUtils} from 'three'
const {clamp,smoothstep}=MathUtils

// The rack and chassis settle on different time scales. A dab of opposite
// lock catches a slide sooner than winding on the same amount of steering.
export function steer(car,input,speed,dt){
 input=clamp(input,-1,1)
 const fast=smoothstep(Math.abs(speed),6.5,16)
 const response=input*car.steer<=0||Math.abs(input)<Math.abs(car.steer)?22:16-fast*3
 car.steer+=(input-car.steer)*(1-Math.exp(-response*dt))
 if(Math.abs(car.steer)<.001)car.steer=0
 return 1-fast*.35
}

export function yawStep(car,rate,drift,dt){
 const slide=drift?smoothstep(car.speed,3.8,8.5):0
 car.drift+=(slide-car.drift)*(1-Math.exp(-(slide>car.drift?9:13)*dt))
 const target=rate*(1+.34*car.drift)
 const response=car.yawRate*target<=0?23:12
 car.yawRate+=(target-car.yawRate)*(1-Math.exp(-response*dt))
 // Front tires respond immediately. The sprung body retains some yaw.
 return (.68*target+.32*car.yawRate)*smoothstep(Math.abs(car.speed),.05,1.3)*dt
}

// Lateral and longitudinal acceleration share the same contact patch.
// Scale the available side force down under hard braking or acceleration.
// Preserve any excess momentum from cornering, drifting and collisions.
export function tireSlip(side,stiffness,capacity,effort,drift,dt){
 const load=clamp(effort,-1,1)
 const maxChange=capacity*Math.sqrt(1-.84*load*load)*(1-.59*drift)*dt
 const correction=side*(1-Math.exp(-stiffness*(1-.79*drift)*dt))
 const slip=side-clamp(correction,-maxChange,maxChange)
 return Math.abs(slip)<.022?0:slip
}
