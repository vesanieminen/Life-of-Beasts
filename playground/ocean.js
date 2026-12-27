// The island's 800 m terrain grid stays put. Including its dry land, this
// square gives 2.79 km² of water around the same 0.36 km² of land.
export const span=1776
export const ocean={left:-span/2,right:span/2,top:-span/2-32,bottom:span/2-32}
export const pier={x:0,z:354,yaw:Math.PI,name:'Bluewater Pier',detail:'Speedboats & ship challenges',biome:'ocean'}
export const delta=d=>d-Math.round(d/span)*span

function outside(v){
 return v.x<ocean.left||v.x>=ocean.right||v.z<ocean.top||v.z>=ocean.bottom
}
function move(b,dx,dz){
 b.position.x+=dx;b.position.z+=dz
 b.previousPosition.x+=dx;b.previousPosition.z+=dz
 b.interpolatedPosition.x+=dx;b.interpolatedPosition.z+=dz
 b.aabbNeedsUpdate=true
}
// Keep linked bodies on one side of the seam. Never reset a swimmer's
// breath or break the controller, cargo or seat constraints on a crossing.
export function crossings(world,cars){
 return function wrap(players,props){
   let moved
   function cross(b){
     if(!b.world||!outside(b.position)||moved?.has(b))return
     const {x,z}=b.position
     const dx=-span*Math.floor((x-ocean.left)/span),dz=-span*Math.floor((z-ocean.top)/span)
     const group=new Set([b])
     for(const q of group){
       const car=q.vehicle&&cars.fleet.find(k=>k.b===q)
       if(car){
         if(car.load)group.add(car.load)
         if(car.driver)group.add(car.driver.core)
         for(const p of car.passengers)group.add(p.core)
       }
       for(const p of players){
         if(p.ride?.b===q)group.add(p.core)
         if(p.core!==q)continue
         for(const l of p.limbs){
           group.add(l.b)
           if(l.item)group.add(l.item)
         }
         if(p.captive)group.add(p.captive.core)
         if(p.doll.live)for(const part of world.broadphase.mobile)if(p.doll.touches(part))group.add(part)
       }
     }
     moved??=new Set()
     for(const q of group)if(!moved.has(q)){
       move(q,dx,dz);moved.add(q)
     }
   }
   for(const k of cars.fleet)if(k.water||k.airborne)cross(k.b)
   for(const p of players)if(!p.car&&!p.holder&&!p.ride)cross(p.core)
   for(const {b} of props)if(!b.loadedBy&&outside(b.position)&&!players.some(p=>p.limbs.some(l=>l.item===b)))cross(b)
 }
}
