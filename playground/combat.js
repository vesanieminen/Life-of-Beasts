import * as C from 'cannon-es'
// Fixed-step close combat. All reach tests use the shared simulation.
const punches={duration:.34,contact:.13,range:1.43,push:3.4,up:.65}
const moves={
 left:{...punches,side:1},right:{...punches,side:-1},
 kick:{duration:.64,contact:.25,range:1.65,push:5.25,up:2.1},
 shove:{duration:.52,contact:.19,range:1.48,push:6.4,up:1.05}
}
export const bindings={KeyZ:'left',KeyX:'right',KeyC:'kick',KeyV:'shove'}
export const second={KeyU:'left',KeyO:'right',KeyP:'kick',KeyY:'shove'}
function release(p){
 if(!p.captive)return
 const q=p.captive
 q.carriers.delete(p)
 q.holder=[...q.carriers][0]||null
 p.captive.escape=0
 p.captive=null
 p.blockGrip=true
}
export function unlink(p){
 for(const partner of p.carriers||[])release(partner)
 release(p)
 p.attack=null;p.request=null;p.strikeWindow=0;p.stagger=0;p.flash=0;p.combo=0
}
function nearest(p,players,range,grabbing){
 let target
 const x=Math.sin(p.face),z=Math.cos(p.face)
 for(const q of players){
   if(q.out||q===p||Math.abs(q.pos.y-p.pos.y)>.93)continue
   if(grabbing&&(q.carriers?.size>=2||q.captive))continue
   const dx=q.pos.x-p.pos.x,dz=q.pos.z-p.pos.z,d=Math.hypot(dx,dz)
   if(d<range&&dx*x+dz*z>d*(grabbing?.2:.4)){target=q;range=d}
 }
 return target
}
export function grapple(p,players,left,right,lift,toss,jump){
 const raised=p.lift
 p.left=left;p.right=right;p.lift=lift
 if(!left&&!right)p.blockGrip=false
 if(p.holder){
   if(jump&&++p.escape>=3){for(const partner of p.carriers)release(partner);p.stagger=.12}
   return true
 }
 if(p.captive){
   const q=p.captive
   if(toss||(!left&&!right)||p.disabled||q.pos.distanceTo(p.pos)>3.3){
     release(p)
     if(!p.disabled&&!q.holder){
       // A passive release keeps the horizontal tangent omega x radius.
       const w=raised&&Math.abs(p.spin)>2.1?p.spin:0
       if(toss||w){
         const power=toss?(raised?6.6:4.7):0
         let x=(q.pos.z-p.pos.z)*w+Math.sin(p.face)*power+p.core.velocity.x*.65
         let z=-(q.pos.x-p.pos.x)*w+Math.cos(p.face)*power+p.core.velocity.z*.65
         const scale=Math.min(1,11/Math.max(.01,Math.hypot(x,z)))
         q.doll.launch(x*scale,toss?(raised?3.6:2):0,z*scale,w)
         q.fall(.58)
       }
     }
     return true
   }
   return true
 }
 if(!p.disabled&&!p.attack&&!p.blockGrip&&(left||right)&&!p.limbs.some(l=>l.item)){
   const q=nearest(p,players,1.72,true)
   if(q){
     p.captive=q;q.carriers??=new Set();q.carriers.add(p);q.holder??=p;q.escape=0;q.attack=null;q.releaseProps()
     return true
   }
 }
 return false
}
export function resolve(players,dt){
 for(const p of players){
   p.stagger=Math.max(0,p.stagger-dt)
   p.flash=Math.max(0,p.flash-dt)
   p.combo=Math.max(0,p.combo-dt)
   if(p.request){p.pendingStrike=p.request;p.strikeWindow=.15;p.request=null}
   p.strikeWindow=Math.max(0,(p.strikeWindow||0)-dt)
   const kind=p.strikeWindow?p.pendingStrike:null
   if(p.disabled||p.holder||p.captive){p.attack=null;continue}
   if(kind&&!p.attack&&!p.stagger&&!p.limbs.some(l=>l.item))
     {p.attack={...moves[kind],kind,time:0};p.strikeWindow=0}
   const a=p.attack
   if(!a)continue
   a.time+=dt
   if(a.time>=a.duration){p.attack=null;continue}
   if(a.time<a.contact||a.spent)continue
   a.spent=true
   const q=nearest(p,players,a.range,false)
   if(!q)continue
   const angle=Math.atan2(q.pos.x-p.pos.x,q.pos.z-p.pos.z)
   const down=a.kind==='kick'||(a.side&&q.combo>0)
   unlink(q)
   q.releaseProps()
   q.flash=.24;q.combo=a.side?.83:0
   q.stagger=a.kind==='shove'?.28:.16
   q.core.velocity.set(Math.sin(angle)*a.push,a.up,Math.cos(angle)*a.push)
   if(down)q.fall(.49)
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
   const distance=high?.81:.99
   const v=q.core.velocity
   for(const axis of ['x','y','z']){
     const offset=axis==='y'?(high?2.06:0):distance*(axis==='x'?Math.sin(p.face):Math.cos(p.face))
     const mean=fn=>team.reduce((total,m)=>total+fn(m),0)/team.length
     const target=team.length===1?p.pos[axis]+offset:mean(m=>m.pos[axis]+(axis==='y'?offset:distance*(axis==='x'?Math.sin(m.face):Math.cos(m.face))))
     const speed=15*(target-q.pos[axis])+mean(m=>m.core.velocity[axis])+(axis==='y'?.55:0)
     v[axis]+=(Math.max(-8,Math.min(8,speed))-v[axis])*(high?.31:.21)
   }
 }
}
