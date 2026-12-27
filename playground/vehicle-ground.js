import {AABB} from 'cannon-es'

// A supported center is not enough for a parked vehicle or its cargo.
// Sample the corners and edges as well. Limit the cross-slope on landing,
// and keep the chassis clear of crests while it settles onto its springs.
function footprint(site,x,z,w,d){
 let low=Infinity,high=-Infinity
 for(const a of [-w,0,w])for(const b of [-d,0,d]){
   const y=site.height(x+a,z+b)
   if(y==null)return
   low=Math.min(low,y);high=Math.max(high,y)
 }
 return {low,high}
}

export function vehicleGround({site,world}){
 const area=new AABB()
 function clear(x,z,w,d,h,car,water=false){
   const land=water?{low:-1,high:0}:footprint(site,x,z,w,d)
   if(!land||land.high-land.low>(car.air?.76:1.55))return
   area.lowerBound.set(x-w,water?-1:land.low+.06,z-d)
   area.upperBound.set(x+w,land.high+h,z+d)
   for(const b of world.broadphase.aabbQuery(world,area,[])){
     const floor=b.piece?.floor
     if(b===car.b||!b.collisionFilterMask||b.terrain||!water&&floor&&!floor.cloud)continue
     return
   }
   return land
 }
 // The load itself is already masked by the truck or trunk. Reject a
 // steep bank or a wall under the cargo before releasing the constraint.
 function drop(car,v,r){
   const spot=clear(v.x,v.z,r,r,1.16,car)
   if(!spot||spot.high-spot.low>.65||Math.abs(spot.high+.56-v.y)>.96)return false
   v.y=spot.high+.56
   return true
 }
 function parking(car,x=car.x,z=car.z,yaw=car.heading){
   const s=Math.abs(Math.sin(yaw)),c=Math.abs(Math.cos(yaw))
   return clear(x,z,(car.w*c+car.d*s)/2+.06,(car.d*c+car.w*s)/2+.06,car.air?3.5:2,car,car.water)
 }
 // Anticipate rising ground along the actual velocity vector. A distant
 // hill only affects flight if it will require early climbing to clear.
 function cruise(car){
   const {position:p,velocity:v}=car.b
   const speed=Math.hypot(v.x,v.z),base=site.height(p.x,p.z)??0
   let y=base
   car.flightBase=base
   for(let i=1;i<=8&&speed>1;i++){
     const t=i*.25,h=site.height(p.x+v.x*t,p.z+v.z*t)
     if(h!=null)y=Math.max(y,h-speed*t*.19)
   }
   return y+(car.jetliner?18:car.prop?13.5:10)
 }
 return {clear,parking,cruise,drop}
}
