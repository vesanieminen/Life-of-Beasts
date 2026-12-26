import {Body} from 'cannon-es'

// Do not solve 8–24 nearly identical resting contacts per crate on the tiled
// ground. Sleep only on static support, out of reach, and remember that exact
// panel so breaking it wakes the load even when the island is off screen.
export function restLoads(world,cargo,sofa,bumpers){
 const loads=[...cargo.map(o=>o.b),sofa,...bumpers.map(s=>s.b)]
 const resting=new Map()
 function before(players){
   for(const [b,r] of resting){
     if(!b.world||!r.base.world||b.sleepState!==Body.SLEEPING||b.loadedBy||
         b.velocity.lengthSquared()||b.angularVelocity.lengthSquared()||
         !b.position.almostEquals(r.v)||players.some(p=>p.pos.distanceSquared(b.position)<16)){
       b.wakeUp();resting.delete(b)
     }
   }
 }
 function after(players){
   for(const b of loads){
     if(!b.world||resting.has(b)||b.loadedBy||b.velocity.lengthSquared()>.0001||
         b.angularVelocity.lengthSquared()>.0001||players.some(p=>p.pos.distanceSquared(b.position)<16))continue
     const c=world.contacts.find(c=>
       c.bi===b&&c.ni.y<-.93&&c.bj.type===Body.STATIC||
       c.bj===b&&c.ni.y>.93&&c.bi.type===Body.STATIC)
     if(!c)continue
     resting.set(b,{base:c.bi===b?c.bj:c.bi,v:b.position.clone()})
     b.sleep()
   }
 }
 function clear(){for(const b of resting.keys())b.wakeUp();resting.clear()}
 return {before,after,clear}
}
