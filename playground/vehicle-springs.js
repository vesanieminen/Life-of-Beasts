import {Ray} from 'cannon-es'
import {MathUtils} from 'three'

// The rigid belly remains a bump stop. Supporting impulses come from a
// separate spring + damper at each tire, sampled against nearby deck,
// road, roof and ramp shapes. A tire over a hole contributes no lift.
const clamp=MathUtils.clamp
export function suspension(world){
 const ray=new Ray()
 ray.mode=Ray.CLOSEST;ray.skipBackfaces=true
 function reset(car){
   car.grip=1;car.pitch=car.roll=car.axles=0
   for(const w of car.wheels){
     w.rest??=w.axle.position.y
     w.axle.position.y=w.rest;w.travel=w.force=0
   }
 }
 function update(car,dt){
   const {wheels,b}=car
   if(!wheels.length)return
   if(!car.driver||car.airborne||car.towedBy){
     if(car.axles||car.pitch||car.roll)reset(car)
     return
   }
   const grid=world.broadphase.grid
   let lift=0,pitch=0,roll=0,contact=0
   const ride=.224,half=car.h/2
   for(const w of wheels){
     const {axle}=w,{x,z}=axle.position
     w.force=0
     if(!axle.visible)continue
     ray.from.set(x,.16,z)
     b.pointToWorldFrame(ray.from,ray.from)
     ray.to.copy(ray.from);ray.to.y=b.position.y-half-ride
     const cell=Math.floor(ray.from.x/4)*1024+Math.floor(ray.from.z/4)
     ray.updateDirection();ray.result.reset()
     for(const surface of grid?.get(cell)||[]){
       if(surface.world===world&&surface.collisionFilterMask)ray.intersectBody(surface)
     }
     const ground=ray.result.hasHit&&ray.result.hitNormalWorld.y>.51
     const travel=ground?clamp(ray.result.hitPointWorld.y+half-b.position.y,-ride,.16):-ride
     // Critical damping would lock the chassis to the road. Keep some
     // rebound on landing, limiting shock from the edge of a curb.
     if(ground){
       const load=car.load?.mass||0
       const spring=128*(ride+travel)-15*b.velocity.y
       w.force=clamp(spring,0,66)*b.mass/wheels.length
       lift+=w.force/(b.mass+load);contact++
     }
     w.travel=travel
     axle.position.y=w.rest+travel
     pitch-=travel*Math.sign(z);roll+=travel*Math.sign(x)
   }
   car.axles=contact
   car.grip=clamp(contact/wheels.length,.32,1)
   if(contact){
     b.velocity.y+=lift*dt
     car.ground=true
   }
   // The solver holds the rigid collision cage upright. Let the bodywork
   // follow differences in left/right and front/rear ride height.
   const response=Math.min(1,dt*11)
   car.pitch+=(clamp(pitch/car.d,-.14,.14)-car.pitch)*response
   car.roll+=(clamp(roll/car.w,-.17,.17)-car.roll)*response
 }
 return {reset,update}
}
