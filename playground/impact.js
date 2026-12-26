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

// Capture approach speeds before the solver cancels them. A ragdoll has many
// possible contacts, but one heavy collision should produce just one sound.
export function contactFeedback(world,actors,props,dt,sound,damage){
 const sources=new Map()
 for(const p of actors){
   p.bumpWait=Math.max(0,(p.bumpWait||0)-dt)
   sources.set(p.core.collisionFilterGroup,{p,b:p.core,v:p.core.velocity.clone()})
 }
 for(const o of props){
   o.bumpWait=Math.max(0,(o.bumpWait||0)-dt)
   if(!actors.some(p=>p.limbs.some(l=>l.item===o.b)))sources.set(o.b,{o,b:o.b,v:o.b.velocity.clone()})
 }
 return ()=>{
   for(const c of world.contacts){
     for(const side of [1,-1]){
       const self=side===1?c.bi:c.bj,other=side===1?c.bj:c.bi
       const source=sources.get(self.collisionFilterGroup)||sources.get(self)
       if(!source||source.p?.holder)continue
       const rival=sources.get(other.collisionFilterGroup)
       if(other.collisionFilterGroup!==1&&(!rival||!source.p||rival.p.holder||rival.p.captive||source.p.captive))continue
       const at=self.position.vadd(side===1?c.ri:c.rj)
       let v=rival?.v||sources.get(other)?.v||other.velocity
       if(!other.mass&&other.angularVelocity.lengthSquared()>0){
         // A sweeper's tip can hit hard even if its center never moves.
         v=other.velocity.clone();other.getVelocityAtWorldPoint(at,v)
       }
       const speed=side*(source.v.dot(c.ni)-v.dot(c.ni))
       if(speed<3.1||speed<=(source.speed||0))continue
       Object.assign(source,{speed,other,at,down:side*c.ni.y<-.65})
     }
   }
   for(const {p,o,b,other,speed,at,down} of sources.values()){
     const source=p||o
     if(!other)continue
     // A floor thump must not cancel the next impact against a rival.
     const target=sources.get(other.collisionFilterGroup)?.p
     if(p?.limp&&target&&target!==p&&speed>7.5&&!target.limp&&!target.guard&&
         !target.disabled&&!target.holder&&(!p.team||p.team!==target.team)){
       const incoming=sources.get(b.collisionFilterGroup).v
       const toward=target.pos.vsub(p.pos);toward.y=0;toward.normalize()
       if(incoming.dot(toward)>5.5){
         const push=Math.min(8,speed*.54)
         target.releaseProps();target.fall(.51);target.flash=.19
         target.core.velocity.set(toward.x*push,2.1,toward.z*push)
         b.velocity.scale(.64,b.velocity)
       }
     }
     if(source.bumpWait>0)continue
     source.bumpWait=.22
     const pan=p?.pan??Math.max(-.65,Math.min(.65,at.x/12))
     const mat=other.cloud?'cloud':other.piece?.material
     const tone=mat==='cloud'?'puff':mat==='metal'?'clang':mat==='ice'?'shatter':
       o?.b.mass<1?'bounce':o||mat==='wood'?'crate':'thump'
     sound(tone,Math.min(.75,speed*.053),Math.max(.7,1.42-speed*.043),pan)
     if(!damage||other.collisionFilterGroup!==1)continue
     // Ordinary jumps, running and standing contact leave terrain intact.
     if(o&&speed>7){
       damage.hit(other,speed>18?6:speed>12?3:2,at,pan)
       if(!down||speed>18)damage.hit(b,speed>18?4:2,at,pan)
     }else if(p&&((!down&&speed>8.3)||(down&&speed>13&&p.limp))){
       damage.hit(other,speed>13?5:2,at,pan)
     }
   }
 }
}

// Inspect real contact normals, so riders aren't crushed and a car roof
// remains a valid landing. Group all ragdoll shapes under one player.
export function arenaContacts(world,players,dt,fx,sound){
 for(const p of players)p.carWait=Math.max(0,p.carWait-dt)
 for(const c of world.contacts){
   const deck=c.bi.collisionFilterGroup===1?c.bi:c.bj
   if(!deck.descending&&!deck.piece?.vehicle)continue
   const first=c.bi===deck,other=first?c.bj:c.bi
   const p=players.find(q=>q.core.collisionFilterGroup===other.collisionFilterGroup)
   if(!p||p.crushed)continue
   const ny=first?c.ni.y:-c.ni.y
   if(deck.descending&&ny<-.65&&p.pos.y<deck.position.y){
     p.crushed=true
     fx.burst(p.pos,'hit',2);sound('boom',.8,.89,p.pan)
   }else if(deck.piece?.vehicle&&!p.carWait&&Math.abs(ny)<.62){
     const v=deck.velocity,speed=Math.hypot(v.x,v.z)
     if(speed<3||v.dot(c.ni)*(first?1:-1)<1.5)continue
     unlink(p);p.releaseProps()
     const scale=(speed+4.5)/speed
     p.doll.launch(v.x*scale,5.6+speed*.16,v.z*scale,6)
     p.fall(.74);p.stagger=.3;p.flash=.23;p.carWait=.85
     fx.burst(p.pos,'hit',1.65);sound('clang',.82,.78,p.pan)
   }
 }
}
