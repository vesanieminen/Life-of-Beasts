import {unlink} from './combat.js'

// Measure approach speed before the solver removes the incoming velocity.
// Resolve one response per moving prop, even on multi-shape contacts.
export function stepWithProps(world,dt,props,actors){
 const incoming=new Map()
 for(const {b} of props){
   b.cooldown=Math.max(0,(b.cooldown||0)-dt)
   if(b.cooldown||b.velocity.lengthSquared()<12||actors.some(p=>p.limbs.some(l=>l.item===b)))continue
   incoming.set(b,b.velocity.clone())
 }
 const prior=incoming.size?actors.map(p=>p.core.velocity.clone()):[]
 world.step(dt)
 if(!incoming.size)return
 for(const c of world.contacts){
   const first=incoming.has(c.bi),b=first?c.bi:c.bj
   if(!incoming.has(b))continue
   const other=first?c.bj:c.bi
   const i=actors.findIndex(p=>p.core===other||p.doll.touches(other)||p.limbs.some(l=>l.b===other))
   if(i<0)continue
   const p=actors[i],v=incoming.get(b),normal=c.ni.scale(first?1:-1)
   // A spinning box can meet the torso corner-first on an oblique normal.
   const toward=p.pos.vsub(b.position).unit(),relative=v.vsub(prior[i])
   const closing=Math.max(Math.min(v.dot(normal),relative.dot(normal)),
     .8*Math.min(v.dot(toward),relative.dot(toward)))
   if(closing<3)continue
   const impulse=closing*b.mass
   if(impulse<5)continue
   incoming.delete(b);b.cooldown=.38
   const knock=Math.min(8,impulse*.36)
   unlink(p);p.releaseProps();p.flash=.23;p.stagger=.18
   const d=v.unit()
   p.core.velocity.set(d.x*knock,Math.min(3,knock*.34),d.z*knock)
   if(impulse>=12)p.fall(Math.min(.96,.32+impulse*.019))
 }
}
