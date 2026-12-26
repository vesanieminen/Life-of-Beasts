import {Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

// A long crate can be dragged from either end. Two grips share one drive,
// so neither player's update order nor a second joint can double the force.
export function freightLoads({root,body,group,box,site,cargo}){
 const loads=[]
 for(const [x,z] of [[-86,-5],[-74,-5]]){
   const g=group(root),b=body(10,x,.56,z,3.2,1.08,1.22)
   const obj={b,g,x,z};cargo.push(obj);site.cargo(obj,'freight')
   b.piece.max=b.piece.hp=9
   b.teamLoad=true
   box(g,0xda8546,0,0,0,3.2,1.08,1.22,.06)
   const ends=[]
   for(const s of [-1,1]){
     box(g,0x24446a,s*1.14,0,0,.21,1.115,1.28)
     box(g,0xffdf36,s*1.63,0,0,.14,.21,.76,.045)
     box(g,0xffe6bd,0,0,s*.619,.99,.69,.035)
     for(const d of [-1,1])box(g,0x374463,d*.19,0,s*.64,.112,.44,.03)
     ends.push({b,s,point:new Vec3()})
   }
   loads.push({b,ends})
 }
 function release(p){
   const h=p.haul
   if(!h)return
   h.b.collisionFilterMask|=p.core.collisionFilterGroup
   h.player=h.throw=p.haul=null
 }
 function locate(h){
   h.b.pointToWorldFrame(new Vec3(1.63*h.s,0,0),h.point)
   return h.point
 }
 function prompt(p){
   if(p.haul)return {label:'Let go',use:()=>release(p)}
   if(p.disabled||p.pos.x> -49||p.holder||p.captive||p.moving||p.fishing||p.canSpin)return
   for(const {b,ends} of loads)for(const h of ends){
     if(!b.world||h.player||p.pos.distanceTo(locate(h))>1.49||!clearReach(p,h.point,b))continue
     return {label:'Grab handle',use(){
       p.releaseProps();p.haul=h;h.player=p;b.collisionFilterMask&=~p.core.collisionFilterGroup
       sound('clang',.22,.79,p.pan)
     }}
   }
 }
 function drive(){
   for(const {b,ends} of loads){
     for(const h of ends){
       const p=h.player
       if(p&&(!b.world||p.disabled||p.holder||p.pos.distanceTo(locate(h))>2.65||!clearReach(p,h.point,b)))release(p)
     }
     const grips=ends.filter(h=>h.player)
     if(!grips.length)continue
     const team=grips.length===2
     const toss=grips.find(h=>h.throw)
     if(team&&toss){
       const p=toss.player
       const v=b.velocity
       v.set(v.x*.47+12*Math.sin(p.face),6.5,v.z*.47+12*Math.cos(p.face))
       b.angularVelocity.set(0,1.77,0)
       p.launchFx(.82)
       for(const h of grips)release(h.player)
       b.cooldown=.18
       continue
     }
     const v=new Vec3()
     for(const h of grips){
       const p=h.player
       h.throw=false
       h.hint=team?'Team lift · Either player can throw':'Drag · A friend can lift the other end'
       const d=p.pos.vsub(h.point)
       const f=Math.max(0,d.length()-.69)*7
       d.normalize()
       v.x+=d.x*f+p.core.velocity.x*.9
       v.z+=d.z*f+p.core.velocity.z*.9
       if(team)v.y+=(p.pos.y+.47-h.point.y)*7+.87
       else b.angularVelocity.y+=Math.max(-.32,Math.min(.32,((h.point.z-b.position.z)*d.x-(h.point.x-b.position.x)*d.z)*f*.045))
     }
     v.scale(1/grips.length,v)
     if(!team)v.y=b.velocity.y
     if(v.length()>8)v.scale(8/v.length(),v)
     b.wakeUp();b.velocity.lerp(v,team?.32:.21,b.velocity)
     if(team)b.angularVelocity.scale(.77,b.angularVelocity)
   }
 }
 function clear(){for(const {ends} of loads)for(const h of ends)if(h.player)release(h.player)}
 return {loads,release,prompt,drive,clear}
}
