import {Ray,Vec3} from 'cannon-es'
import {MathUtils} from 'three'

// The rigid belly remains a bump stop. Supporting impulses come from a
// separate spring + damper at each tire, sampled against nearby deck,
// road, roof and ramp shapes. A tire over a hole contributes no lift.
const clamp=MathUtils.clamp
export function suspension(world,site){
 const ray=new Ray()
 ray.mode=Ray.CLOSEST;ray.skipBackfaces=true
 function reset(car){
   car.grip=1;car.pitch=car.roll=car.axles=0
   for(const w of car.wheels){
     w.rest??=w.axle.position.y
     w.axle.position.y=w.rest;w.travel=w.force=0
   }
 }
 // Follow the grade over a whole wheelbase. The spring below handles
 // individual bumps, while the rigid belly stays tangent to the hillside.
 function orient(car,dt=1){
   const {b,yaw}=car,{x,y,z}=b.position
   let dx=0,dz=0
   if(!car.airborne&&!car.water&&site.at(x,z)?.floor?.terrain){
     const center=site.height(x,z)
     if(Math.abs(y-center-car.h/2)<1.4){
       const r=Math.min(1.7,car.d*.36)
       const h=(a,b)=>site.height(a,b)??center
       dx=clamp((h(x+r,z)-h(x-r,z))/(2*r),-.7,.7)
       dz=clamp((h(x,z+r)-h(x,z-r))/(2*r),-.7,.7)
     }
   }
   const k=Math.min(1,dt*34)
   car.gradeX=(car.gradeX||0)*(1-k)+dx*k
   car.gradeZ=(car.gradeZ||0)*(1-k)+dz*k
   if(Math.abs(car.gradeX)+Math.abs(car.gradeZ)<.0001){
     b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,yaw)
   }else{
     const s=Math.sin(yaw),c=Math.cos(yaw)
     const pitch=-Math.atan(car.gradeX*s+car.gradeZ*c)
     const roll=Math.atan((car.gradeX*c-car.gradeZ*s)*Math.cos(pitch))
     b.quaternion.setFromEuler(pitch,yaw,roll,'YXZ')
   }
   b.aabbNeedsUpdate=true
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
   const vertical=b.velocity.y-car.gradeX*b.velocity.x-car.gradeZ*b.velocity.z
   for(const w of wheels){
     const {axle}=w,{x,z}=axle.position
     w.force=0
     if(!axle.visible)continue
     ray.from.set(x,.16,z)
     b.pointToWorldFrame(ray.from,ray.from)
     const belly=ray.from.y-.16-half
     ray.to.copy(ray.from);ray.to.y=belly-ride
     const cell=Math.floor(ray.from.x/4)*1024+Math.floor(ray.from.z/4)
     ray.updateDirection();ray.result.reset()
     for(const surface of grid?.get(cell)||[]){
       if(surface.terrain||surface.world!==world||!surface.collisionFilterMask)continue
       // The grid includes every shape whose sphere touches a four-metre
       // cell. Reject boxes outside this vertical segment before casting.
       // Leave a margin for roundoff on shared edges and sloping decks.
       if(surface.aabbNeedsUpdate)surface.updateAABB()
       const {lowerBound:l,upperBound:h}=surface.aabb
       const {from,to}=ray,pad=1e-6
       if(from.x<l.x-pad||from.x>h.x+pad||from.z<l.z-pad||from.z>h.z+pad||
          from.y<l.y-pad||to.y>h.y+pad)continue
       ray.intersectBody(surface)
     }
     let height=ray.result.hasHit&&ray.result.hitNormalWorld.y>.51?ray.result.hitPointWorld.y:-Infinity
     // A heightfield would perform many triangle tests per wheel. Read
     // the same triangle directly from the shared two-metre lattice.
     const y=site.countryside.height(ray.from.x,ray.from.z)
     if(y!=null&&y<=ray.from.y)height=Math.max(height,y)
     const ground=height>=ray.to.y
     const travel=ground?clamp(height-belly,-ride,.16):-ride
     // Critical damping would lock the chassis to the road. Keep some
     // rebound on landing, limiting shock from the edge of a curb.
     if(ground){
       const load=car.load?.mass||0
       const spring=128*(ride+travel)-15*vertical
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
 return {reset,orient,update}
}
