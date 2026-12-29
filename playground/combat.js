import * as C from 'cannon-es'
// Fixed-step close combat. All reach tests use the shared simulation.
const punches={duration:.235,contact:.067,range:1.48,push:1.25,up:.3}
const moves={
 left:{...punches,side:1},right:{...punches,side:-1},
 kick:{duration:.405,contact:.133,range:1.65,push:5.25,up:2.1},
 shove:{duration:.32,contact:.1,range:1.48,push:6.4,up:1.05}
}
export const bindings={KeyZ:'left',KeyX:'right',KeyC:'kick',KeyV:'shove'}
export const second={KeyU:'left',KeyO:'right',KeyP:'kick',KeyY:'shove'}
const cooldown=1.5, maxHold=4
function countdown(value,dt){
 return value>dt+1e-8?value-dt:0
}
function resetChain(p){
 p.chainTarget=null;p.hits=0;p.chainTime=0
}
function release(p){
 if(!p.captive)return
 const q=p.captive
 q.carriers.delete(p)
 q.doll.carriedBy(q.carriers)
 q.holder=[...q.carriers][0]||null
 p.grabWait=cooldown
 if(!q.holder){q.escape=0;q.protection=cooldown;q.heldTime=0}
 p.captive=p.gripPart=null
 p.blockGrip=!!(p.left||p.right)
}
export function unlink(p){
 for(const partner of p.carriers||[])release(partner)
 release(p)
 p.attack=null;p.request=null;p.strikeWindow=0;p.stagger=0;p.flash=0;resetChain(p)
}
// Layer 1 contains solid scenery, moving platforms and cargo. Ignore the
// destination prop itself, even if its near face is closer than its center.
export function clearReach(p,to,prop){
 let clear=true
 p.core.world.raycastAll(p.pos,to,{collisionFilterMask:1},hit=>{
   if(hit.body!==prop){clear=false;hit.abort()}
 })
 return clear
}
function nearest(p,players,range,grabbing){
 let target,extended,tipDistance=1.57
 const x=Math.sin(p.face),z=Math.cos(p.face)
 for(const q of players){
   if(p.team&&p.team===q.team)continue
   if(q.out||q.attraction||q.swim||q.car||q.guard>0||q===p||Math.abs(q.pos.y-p.pos.y)>.93)continue
   // A low dodge ducks a straight punch. Kicks, shoves and grips still connect.
   if(!grabbing&&p.attack?.side&&q.motion?.low&&q.motion.t>.12&&q.motion.t<.84)continue
   if(grabbing&&(q.protection>0||q.carriers?.size>=2||q.captive))continue
   const dx=q.pos.x-p.pos.x,dz=q.pos.z-p.pos.z,d=Math.hypot(dx,dz)
   if(dx*x+dz*z<=d*(grabbing?.2:.4))continue
   if(d<range&&clearReach(p,q.pos,q.prop)){target=q;range=d}
   // A sprawled rival's nearest wrist or foot can be within reach
   // before their torso is. Both paths must still be free of obstacles.
   if(!target&&grabbing&&!p.lift&&q.doll.live&&d<2.37&&clearReach(p,q.pos)){
     const part=exposed(p,q,tipDistance)
     if(part){extended=q;tipDistance=p.pos.distanceTo(part.position)}
   }
 }
 return target||extended
}
// Build power from sustained rotation. Direction changes cancel the windup,
// and stopping quickly dissipates it so it cannot be stored for later.
export function windUp(p,delta,dt,loaded){
 if(!loaded){
   p.spin=p.wind=p.power=0
   return
 }
 const speed=Math.max(-13,Math.min(13,delta/dt))
 p.spin+=(speed-p.spin)*.145
 if(speed*p.wind<0)p.wind=0
 p.wind=Math.abs(speed)>1.5?Math.max(-5,Math.min(5,p.wind+speed*dt)):p.wind*.91
 p.power=Math.min(1,Math.abs(p.wind)/4.6)*Math.min(1,Math.abs(p.spin)/5)
}
// Single grips target the nearest exposed hand/head or foot of a prone rival.
// The selected endpoint stays fixed until the grip or body state changes.
function exposed(p,q,reach){
 const candidates=q.limbs.filter(l=>l.arm===!!p.left).map(l=>l.end)
 if(p.left)candidates.push(q.doll.skull)
 if(candidates.includes(p.gripPart)&&clearReach(p,p.gripPart.position))return p.gripPart
 return candidates.sort((a,b)=>a.position.distanceTo(p.pos)-b.position.distanceTo(p.pos))
   .find(b=>p.pos.distanceTo(b.position)<reach&&clearReach(p,b.position))
}
function grip(p,q){
 p.gripPart=p.lift||!q.doll.live?null:exposed(p,q,2.06)
}
export function grapple(p,players,left,right,toss,jump,slam=false,preset){
 const raised=p.lift||p.liftGrace>0
 p.left=left;p.right=right;p.lift=left&&right
 if(!left&&!right)p.blockGrip=false
 if(p.holder){
   if(jump&&++p.escape>=3){for(const partner of p.carriers)release(partner);p.stagger=.12}
   return true
 }
 if(p.captive){
   const q=p.captive
   // Shorten the uncharged throw in Standard. Deliberate spin still
   // earns most of the full release speed, including the tangent.
   const strength=preset==='standard'?.7:preset==='mayhem'?1.2:1
   if(!clearReach(p,q.pos)){release(p);return true}
   grip(p,q)
   if(raised&&slam&&p.lift&&!p.disabled&&q.carriers.size===1){
     release(p)
     p.request=null;p.strikeWindow=0
     q.doll.launch(Math.sin(p.face)*3.1,-13,Math.cos(p.face)*3.1,0)
     q.fall(.94);p.launchFx(.82);p.chainLabel='Body slam';p.labelTime=.7
     return true
   }
   if(!raised&&p.request==='shove'&&!p.disabled&&q.carriers.size===1){
     const dir=left?1:-1
     release(p)
     p.request=null;p.strikeWindow=0
     q.doll.launch(Math.cos(p.face)*dir*6.8*strength,2.4,-Math.sin(p.face)*dir*6.8*strength,dir*9)
     q.fall(.62);p.launchFx(.55);p.chainLabel='Hip toss';p.labelTime=.7
     return true
   }
   if(raised&&p.request==='shove'&&!p.disabled&&q.carriers.size===1){
     release(p)
     p.request=null;p.strikeWindow=0
     q.doll.launch(Math.sin(p.face)*4.5*strength,12.5,Math.cos(p.face)*4.5*strength,0)
     q.fall(.32);p.launchFx(.72)
     return true
   }
   if(toss||(!left&&!right)||p.disabled||q.pos.distanceTo(p.pos)>3.3){
     release(p)
     if(!p.disabled&&!q.holder){
       // A passive release keeps the horizontal tangent omega x radius.
       const w=raised&&Math.abs(p.spin)>2.1?p.spin:0
       if(toss||w){
         const boost=toss?p.power||0:0
         const power=toss?(raised?6.6:4.7)+boost*9:0
         let x=(q.pos.z-p.pos.z)*w+Math.sin(p.face)*power+p.core.velocity.x*.65
         let z=-(q.pos.x-p.pos.x)*w+Math.cos(p.face)*power+p.core.velocity.z*.65
         const force=preset==='standard'?strength+.22*boost:strength
         const scale=force*Math.min(1,(11+8*boost)/Math.max(.01,Math.hypot(x,z)))
         q.doll.launch(x*scale,toss?(raised?3.6:2)+boost*3:0,z*scale,w+p.spin*boost)
         if(boost>.18)p.launchFx(boost)
         q.fall(.58)
       }
     }
     return true
   }
   return true
 }
 if(!p.disabled&&!p.stagger&&!p.grabWait&&!p.attack&&!p.blockGrip&&(left||right)&&!p.limbs.some(l=>l.item)){
   const q=nearest(p,players,1.72,true)
   if(q){
     resetChain(p);resetChain(q);p.captive=q;grip(p,q)
     q.carriers??=new Set();q.carriers.add(p);q.doll.carriedBy(q.carriers)
     if(!q.holder){q.holder=p;q.escape=0;q.heldTime=0}
     q.attack=null;q.releaseProps()
     return true
   }
 }
 return false
}
export function resolve(players,dt,props=[],feedback,scenery,onHit){
 // Determine every contact before interrupting anyone. Hits from an earlier
 // tick still cancel a windup, but same-tick swings can trade.
 const impacts=new Map()
 const loose=props.filter(({b})=>!b.loadedBy&&!players.some(actor=>actor.limbs.some(l=>l.item===b)))
   .map(({b})=>({pos:b.position,prop:b}))
 for(const p of players){
   p.labelTime=Math.max(0,(p.labelTime||0)-dt)
   p.stagger=Math.max(0,p.stagger-dt)
   p.flash=Math.max(0,p.flash-dt)
   p.grabWait=countdown(p.grabWait,dt)
   p.protection=countdown(p.protection,dt)
   // Allow two fingers to release a few frames apart during a spin.
   p.liftGrace=p.captive&&p.lift?.1:Math.max(0,(p.liftGrace||0)-dt)
   if(p.holder&&(p.heldTime+=dt)>=maxHold-1e-8){
     for(const partner of p.carriers)release(partner)
   }
   p.chainTime=Math.max(0,(p.chainTime||0)-dt)
   if(!p.chainTime)resetChain(p)
   if(p.request){p.pendingStrike=p.request;p.strikeWindow=.17;p.request=null}
   p.strikeWindow=Math.max(0,(p.strikeWindow||0)-dt)
   const kind=p.strikeWindow?p.pendingStrike:null
   if(p.disabled||p.haul||p.holder||p.captive){
     p.attack=null;p.strikeWindow=0;resetChain(p);continue
   }
   if(p.attack?.pause>0){p.attack.pause-=dt;continue}
   // Only a connected punch can cancel its recovery into a follow-up.
   const link=p.attack?.connected&&p.attack.side&&p.attack.time>=.123&&p.chainTime
   if(kind&&(!p.attack||link)&&!p.stagger&&!p.limbs.some(l=>l.item)){
     const linked=p.chainTime>0
     p.attack={...moves[kind],kind,time:0,linked}
     if(kind==='shove'&&p.running&&!linked){
       const v=p.core.velocity,forward=v.x*Math.sin(p.face)+v.z*Math.cos(p.face)
       if(forward>5.3)Object.assign(p.attack,{tackle:true,push:6+Math.min(5,forward*.56),up:2.43,range:1.75,contact:.07})
     }
     if(linked){
       p.attack.range+=.21;p.attack.contact*=.81
       p.attack.uppercut=!!p.attack.side&&p.hits===2
     }
     p.strikeWindow=0
   }
   const a=p.attack
   if(!a)continue
   a.time+=dt
   if(a.time>=a.duration){p.attack=null;continue}
   if(a.time<a.contact||a.spent)continue
   const q=nearest(p,players.concat(loose),a.range,false)
   if(!q){
     if(scenery?.(p,a)){a.spent=true;a.pause=.04;resetChain(p)}
     else if(a.time>a.contact+.045){a.spent=true;resetChain(p)}
     continue
   }
   a.spent=a.connected=true
   const angle=Math.atan2(q.pos.x-p.pos.x,q.pos.z-p.pos.z)
   if(q.prop){
     const b=q.prop,kick=a.kind==='kick',push=a.kind==='shove'
     const force=(kick?14:push?11:7)/Math.sqrt(b.mass)
     const dx=Math.sin(angle),dz=Math.cos(angle)
     b.wakeUp()
     b.velocity.set(dx*force,kick?5.4/Math.sqrt(b.mass):push?.48:2,dz*force)
     b.angularVelocity.set(dz*force*.65,(a.side||0)*4,-dx*force*.65)
     b.cooldown=0
     a.pause=.035;a.connected=false
     resetChain(p);feedback?.(b,p)
     continue
   }
   const count=q===p.chainTarget?p.hits+1:1
   const end=count===3||!a.side
   a.finisher=end&&count>1
   a.pause=a.finisher?.055:.023
   if(end)resetChain(p)
   else {p.hits=count;p.chainTime=.39;p.chainTarget=q}
   if(count>1){
     p.chainLabel=count+' hits · '+(a.kind==='kick'?'High kick':a.kind==='shove'?'Power push':end?'Uppercut':'One-two')
     p.labelTime=.65
   }
   const push=a.finisher?(a.side?4.7:a.push+2.35):a.push
   const up=a.finisher?(a.side?5:a.up+1):a.up
   // Keep one response per target, independent of join or update order.
   const force=push*push+up*up,prior=impacts.get(q)
   if(!prior||force>prior.force||force===prior.force&&p.slot<prior.slot){
     impacts.set(q,{a,angle,push,up,force,slot:p.slot,end,p})
   }
 }
 for(const [q,{a,angle,push,up,end,p}] of impacts){
   onHit?.(p,q)
   unlink(q);q.releaseProps()
   q.flash=.24;q.stagger=a.kind==='shove'?.28:.215
   q.core.velocity.set(Math.sin(angle)*push,up,Math.cos(angle)*push)
   if(a.tackle){
     q.fall(.79);p.fall(.32);p.chainLabel='Tackle';p.labelTime=.7
   }else if(a.kind==='kick'||(a.side&&end))q.fall(a.finisher?.67:.49)
 }
 // Damped, capped pursuit lets a held body collide with the world and break free.
 for(const p of players){
   const q=p.captive
   if(!q)continue
   if(p.disabled){release(p);continue}
   if(q.holder!==p)continue
   const team=[...q.carriers]
   const high=team.every(member=>member.lift)
   if(high){
     q.fall(.31)
     // Roll the lifted body across the carrier's raised arms, keeping the
     // joints free. Use shortest-path orientation error for wraparound turns.
     const target=new C.Quaternion().setFromEuler(0,p.face,Math.PI/2,'YXZ')
     const diff=target.mult(q.core.quaternion.inverse())
     const gain=diff.w<0?-17:17
     for(const axis of ['x','y','z']){
       const w=q.core.angularVelocity
       w[axis]+=(gain*diff[axis]-w[axis])*.26
     }
   }
   if(!high&&team.length===1&&p.gripPart&&q.doll.live){
     // A gentle tug on the selected extremity and a weaker pull on the torso
     // keep the hinge limits in control. No position snaps or vertical stacking.
     q.fall(.19)
     const tip=p.gripPart,delta=p.pos.vsub(tip.position)
     delta.x+=.66*Math.sin(p.face);delta.z+=.66*Math.cos(p.face);delta.y-=.26
     for(const axis of ['x','y','z']){
       const goal=Math.max(-5,Math.min(5,delta[axis]*10+p.core.velocity[axis]))
       tip.velocity[axis]+=(goal-tip.velocity[axis])*.45
       if(axis!=='y')q.core.velocity[axis]+=(goal-q.core.velocity[axis])*.11
     }
     continue
   }
   const distance=high?.81:.99
   const v=q.core.velocity
   for(const axis of ['x','y','z']){
     const offset=axis==='y'?(high?2.24:0):distance*(axis==='x'?Math.sin(p.face):Math.cos(p.face))
     const mean=fn=>team.reduce((total,m)=>total+fn(m),0)/team.length
     const target=team.length===1?p.pos[axis]+offset:mean(m=>m.pos[axis]+(axis==='y'?offset:distance*(axis==='x'?Math.sin(m.face):Math.cos(m.face))))
     const speed=15*(target-q.pos[axis])+mean(m=>m.core.velocity[axis])+(axis==='y'?.55:0)
     v[axis]+=(Math.max(-8,Math.min(8,speed))-v[axis])*(high?.31:.21)
   }
 }
}
