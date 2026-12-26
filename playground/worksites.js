import * as T from 'three'
import {Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const gold=0xffbc22,ink=0x203452,white=0xfff7dc,red=0xe84135,green=0x32e5c4
const clamp=T.MathUtils.clamp
export function worksites({root,site,cargo,group,body,box,egg,cyl,mesh}){
 // Only the two ends of the sofa are valid grips. A single hand can't
 // propel the whole load. Opposite endpoints set both position and yaw.
 const sofa=group(root),seat=body(12,13,.63,24.7,3.55,1.22,1.44)
 const couch=site.add('moving sofa',seat,sofa,'wood',7)
 seat.fixedRotation=true;seat.updateMassProperties()
 box(sofa,0xb84354,0,-.17,0,3.55,.65,1.42,.16)
 box(sofa,0xef6c61,0,.24,-.49,3.53,.92,.51,.18)
 for(const s of [-1,1]){
   box(sofa,0xff9081,s*.73,.07,.19,1.45,.38,.94,.13)
   box(sofa,0xf65951,s*1.6,.15,0,.4,.68,1.37,.11)
   box(sofa,gold,s*1.81,.06,0,.1,.16,.68,.045)
   box(sofa,white,s*1.11,.42,-.035,.52,.56,.27,.12).rotation.z=s*.16
   for(const z of [-.54,.54])cyl(sofa,ink,s*1.51,-.49,z,.102,.28)
 }
 const movers=new Map(),home={x:13,z:24.7},delivery={x:26,z:23.6}
 const ends=()=>[-1,1].map(side=>seat.pointToWorldFrame(new Vec3(side*1.83,.07,0)))
 function letGo(p){
   if(!movers.has(p))return
   movers.delete(p);p.moving=null;seat.collisionFilterMask|=p.core.collisionFilterGroup
 }
 function release(){for(const p of movers.keys())letGo(p)}
 function restoreSofa(){
   release()
   if(!couch.hp)site.restore(couch)
   seat.position.set(home.x,.64,home.z);seat.quaternion.set(0,0,0,1)
   seat.velocity.setZero();seat.angularVelocity.setZero();seat.aabbNeedsUpdate=true
   sofa.position.copy(seat.position);sofa.quaternion.copy(seat.quaternion)
 }
 function carryPrompt(p){
   if(movers.has(p))return {label:'Let go',use:()=>letGo(p)}
   if(p.car||p.disabled||p.holder||p.captive||p.limbs.some(l=>l.item)||!couch.hp)return
   const i=ends().findIndex((v,i)=>v.distanceTo(p.pos)<1.49&&![...movers.values()].includes(i)&&clearReach(p,v,seat))
   if(i<0)return
   return {label:'Lift end',use(){
     p.releaseProps();p.moving=ends()[i];movers.set(p,i)
     seat.collisionFilterMask&=~p.core.collisionFilterGroup
     sound('pop',.3,1.1,p.pan)
   }}
 }
 function carry(players,level){
   const grips=ends()
   for(const [p,i] of movers){
     if(!players.includes(p)||p.disabled||p.holder||p.car||!couch.hp||p.pos.distanceTo(grips[i])>2.42||!clearReach(p,grips[i],seat))letGo(p)
     else p.moving=grips[i]
   }
   if(movers.size<2)return false
   const [a,b]=[...movers.keys()].sort((a,b)=>movers.get(a)-movers.get(b))
   const delta=b.pos.vsub(a.pos),span=Math.hypot(delta.x,delta.z)
   const center=a.pos.vadd(b.pos).scale(.5)
   if(span<2.75)return false
   const dir=Math.atan2(-delta.z,delta.x)
   const local=seat.quaternion.vmult(new Vec3(1,0,0))
   const turn=dir-Math.atan2(-local.z,local.x)
   seat.quaternion.setFromAxisAngle(new Vec3(0,1,0),dir-turn+clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.04,.04))
   seat.aabbNeedsUpdate=true
   const target=center.vsub(seat.position)
   target.y+=.31
   const pace=5.8-level*.37
   for(const k of ['x','y','z'])seat.velocity[k]=clamp(target[k]*12,-pace,pace)
   return Math.hypot(center.x-delivery.x,center.z-delivery.z)<2&&Math.hypot(seat.position.x-delivery.x,seat.position.z-delivery.z)<2.05
 }

 // A working tower crane. The same crate delivered by hand or by the
 // forklift travels under the hook, then returns to the supply rack.
 const tower=group(root,-36.6,0,37),base=site.add('crane',body(0,-36.6,3.6,37,1.44,7.2,1.44),tower,'metal',9)
 site.support(base)
 box(tower,ink,0,.24,0,2,.48,2)
 for(const s of [-1,1])for(const u of [-1,1])box(tower,gold,.61*s,3.8,.61*u,.17,7.4,.17)
 for(let i=0;i<6;i++)for(const s of [-1,1]){
   box(tower,gold,0,1.04+i*1.1,.61*s,1.68,.125,.116).rotation.z=(i%2?1:-1)*.715
   box(tower,ink,.61*s,1.05+i*1.1,0,.12,.13,1.27)
 }
 const arm=group(tower,0,7.4,0)
 box(arm,gold,.43,.06,0,8.35,.46,.88,.04)
 box(arm,ink,-3.12,.28,0,1.23,.99,1.07,.08)
 box(arm,gold,0,.8,0,1.08,1.52,1.1)
 box(arm,0x1895b7,.22,.97,0,.86,.96,1.18)
 for(let n=0;n<9;n++)box(arm,white,-2.16+n*.74,.08,.451,.32,.4,.06).rotation.z=.39
 const rope=cyl(arm,ink,3.3,0,0,.038,1),hook=group(arm,3.3,0,0)
 box(hook,ink,0,.125,0,.96,.29,.88,.06)
 for(const s of [-1,1])box(hook,gold,s*.36,0,0,.16,.22,.95)
 const pad={x:-33.3,z:37},control={x:-36.6,z:34.6},work=group(root,-40,0,37)
 const station=site.add('crane controls',body(0,control.x,.54,control.z,1,1.08,.72),group(root,control.x,0,control.z),'metal',4)
 site.support(station)
 box(station.g,ink,0,.45,0,1,.9,.7,.07);box(station.g,green,0,.99,0,.91,.2,.76,.045)
 egg(station.g,red,0,1.17,0,.2)
 const platform=site.add('frame',body(0,-40,.18,37,3,.36,3),work,'wood',5)
 site.support(platform)
 box(work,ink,0,.18,0,3,.36,3)
 const levels=[]
 for(let i=0;i<4;i++){
   const floor=group(work,0,.36+i*1.02,0)
   levels.push(floor)
   for(const s of [-1,1])for(const u of [-1,1])box(floor,0xa06136,s*1.16,.5,u*1.16,.19,1,.19)
   box(floor,i%2?gold:0xebb86f,0,1,0,2.9,.18,2.9)
 }
 const circle=mesh(tower,new T.RingGeometry(1.35,1.53,40),gold,3.3,.092,0);circle.rotation.x=-Math.PI/2
 let freight,clock=0,count=0
 function crate(){
   return cargo.find(({b})=>b.mass===2&&b.world&&!b.loadedBy&&b.position.y<1.38&&b.velocity.length()<1.45&&
     Math.hypot(b.position.x-pad.x,b.position.z-pad.z)<1.55)
 }
 function unhook(){
   if(!freight)return
   const {b,x,z}=freight
   b.collisionFilterMask=-1;b.loadedBy=null;b.velocity.setZero();b.angularVelocity.setZero()
   b.position.set(x,.65,z);b.aabbNeedsUpdate=true;freight=null
 }
 function rig(y,yaw){
   arm.rotation.y=yaw
   hook.position.y=y-7.4
   rope.position.y=hook.position.y*.5;rope.scale.y=-hook.position.y
 }
 function buildPrompt(p,players){
   if(freight||!ready()||Math.hypot(p.pos.x-control.x,p.pos.z-control.z)>2.13||p.car)return
   const o=crate()
   if(!o||players.some(q=>q.limbs.some(l=>l.item===o.b)))return
   return {label:'Run crane',use(){
     freight=o;clock=0;o.b.loadedBy=station;o.b.collisionFilterMask=0
     sound('clang',.46,.92)
   }}
 }
 const ready=()=>base.hp&&station.hp&&platform.hp
 function build(dt,level,fx){
   const total=level>3?3:level>1?2:1
   if(!ready()){unhook();return {text:'Repair the crane or rebuild',target:control}}
   if(!freight){
     const staged=!!crate()
     return {text:staged?'Use crane controls':'Bring a crate to gold ring',target:staged?control:pad}
   }
   clock+=dt
   const lift=clamp(clock/.96,0,1),swing=T.MathUtils.smoothstep(clock,1,2.8)
   const lower=clamp((clock-2.8)/.88,0,1)
   const y=.58+lift*5.25-lower*(4.79-count*1.02),angle=swing*Math.PI
   const {b}=freight
   b.position.set(-36.6+Math.cos(angle)*3.3,y,37-Math.sin(angle)*3.3)
   b.velocity.setZero();b.angularVelocity.setZero();b.aabbNeedsUpdate=true
   rig(y+.54,angle)
   if(clock>=3.72){
     fx.burst(b.position,'score');sound('clang',.37,1.22)
     unhook();levels[count++].visible=true;rig(1.21,0)
     if(count===total)return {complete:true}
   }
   return {text:'Building '+(count+1)+'/'+total,target:control}
 }
 function reset(){
   release();unhook();restoreSofa()
   count=0;levels.forEach(g=>g.visible=false);rig(1.21,0)
 }
 function pose(){
   sofa.position.copy(seat.position);sofa.quaternion.copy(seat.quaternion)
 }
 reset()
 return {seat,sofa,couch,home,movers,delivery,ends,carry,carryPrompt,release,letGo,restoreSofa,build,buildPrompt,unhook,pad,control,pose,reset,
   resetBuild(){unhook();count=0;levels.forEach(g=>g.visible=false);rig(1.21,0)}}
}
