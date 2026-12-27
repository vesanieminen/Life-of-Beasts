import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'
import {fair} from './fair.js'
import {freight} from './freight.js'

export const colors={cream:0xfff6d5,red:0xff4952,blue:0x147bad,teal:0x00bfa8,
 ink:0x18365c,orange:0xf87728,gold:0xffcb32,pink:0xf367aa,steel:0x657595}
export function west(options){
 const {group,body,box,site,mesh}=options
 const riders=new Map(),interactions=[],switches=[]
 const {ink,cream,red,teal,gold}=colors
 // Rides borrow only the input and collision filters of occupied seats.
 // The camera is still under the player's look controls.
 function board(p,seat){
   if(p.attraction||seat.player||p.holder||p.captive||p.car||p.disabled)return
   p.releaseProps();p.attack=null;p.request=null
   p.attraction=seat;seat.player=p;riders.set(p,seat)
   seat.masks=[p.core,...p.limbs.map(l=>l.b)].map(b=>[b,b.collisionFilterMask])
   for(const [b] of seat.masks)b.collisionFilterMask=0
   seat.start?.()
   align(p,seat)
   sound('bell',.24,1.34,p.pan)
 }
 function align(p,s){
   const {point,yaw}=s
   const d=new Vec3(point.x-p.pos.x,point.y-p.pos.y,point.z-p.pos.z)
   for(const [b] of s.masks){
     b.position.vadd(d,b.position);b.aabbNeedsUpdate=true
     b.velocity.setZero();b.angularVelocity.setZero()
   }
   p.core.quaternion.setFromEuler(s.mode==='swing'?-s.angle:0,yaw,0,'XYZ')
   p.hint=s.hint
 }
 function leave(p,jump=false){
   const s=riders.get(p)
   if(!s)return
   for(const [b,mask] of s.masks)b.collisionFilterMask=mask
   s.masks=null;s.player=p.attraction=null;riders.delete(p)
   if(s.mode==='swing')p.core.quaternion.setFromEuler(0,s.yaw,0)
   if(!jump)return
   const v=s.out?.()||{x:Math.sin(s.yaw)*3,y:6,z:Math.cos(s.yaw)*3}
   for(const b of [p.core,...p.limbs.map(l=>l.b)])b.velocity.set(v.x,v.y,v.z)
   p.doubleLanding=true;p.hint=''
   sound('swish',.24,1,p.pan)
 }
 function drive(p,x,z,jump,dt){
   const seat=p.attraction
   if(jump){leave(p,true);return}
   seat.control?.(x,z,dt)
   align(p,seat)
 }
 function prompt(p,fx,announce){
   if(p.attraction)return {label:'Hop off',use:()=>leave(p,true)}
   if(p.disabled||p.holder||p.captive||p.moving||p.fishing||p.canSpin||p.out||p.pos.x> -49)return
   let best,score=Infinity
   for(const a of interactions){
     const {point,r,part}=a
     if(!part.hp||a.ready&&!a.ready())continue
     const d=p.pos.distanceTo(point)
     if(d>r||d>=score||!clearReach(p,point,part.bodies[0]))continue
     best=a;score=d
   }
   if(best)return {label:best.label(),use:()=>best.use(p,fx,announce)}
 }
 function interact(part,point,r,label,use,ready){
   interactions.push({point,r,part,label:typeof label==='string'?()=>label:label,use,ready})
 }
 function control(part,x,y,z,label,use,lit){
   const g=group(part.g,x-part.g.position.x,y-part.g.position.y,z-part.g.position.z)
   box(g,ink,0,0,0,.47,.73,.26,.06)
   const light=box(g,red,0,0,.16,.29,.45,.14,.05)
   light.material=new T.MeshBasicMaterial({color:red})
   switches.push({light,lit})
   interact(part,new Vec3(x,y,z+.23),2.15,label,p=>{
     use(p);sound('pop',.19,1.22,p.pan)
   })
 }
 function marquee(part,title,x,y,z,w,paint=gold,angle=0){
   const canvas=document.createElement('canvas');canvas.width=768;canvas.height=144
   const ctx=canvas.getContext('2d')
   const fill=col=>'#'+col.toString(16).padStart(6,'0')
   ctx.fillStyle=fill(ink);ctx.beginPath();ctx.roundRect(0,0,768,144,36);ctx.fill()
   ctx.strokeStyle=fill(paint);ctx.lineWidth=7;ctx.stroke()
   ctx.fillStyle=fill(cream);ctx.font='900 85px sans-serif';ctx.textAlign='center'
   ctx.fillText(title,384,103,676)
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const m=mesh(part.g,new T.PlaneGeometry(w,w*.1875),cream,x-part.g.position.x,y-part.g.position.y,z-part.g.position.z)
   m.material=new T.MeshBasicMaterial({map,transparent:true,side:T.DoubleSide})
   m.rotation.y=angle
 }
 function moving(name,x,y,z,w,h,d){
   const b=body(0,x,y,z,w,h,d)
   b.type=Body.KINEMATIC;b.updateMassProperties()
   const part=site.add(name,b,null,'metal',7)
   site.support(part)
   return {part,b,g:part.g}
 }
 const helpers={...options,colors,control,interact,moving,board,leave,marquee}
 const yard=freight(helpers),park=fair(helpers)
 const clear=()=>{for(const p of riders.keys())leave(p)}
 function reset(){clear();yard.reset();park.reset()}
 function before(dt){yard.before(dt);park.before(dt)}
 function update(players,dt,fx,announce){
   yard.update(players,dt);park.update(players,dt,fx)
   for(const [p,s] of riders){
     if(!players.includes(p)||!s.part.hp||p.limp||s.done){leave(p,true);continue}
     align(p,s)
   }
 }
 function pose(){
   for(const {light,lit} of switches)light.material.color.setHex(lit()?teal:red)
 }
 function radar(c){
   c.fillStyle='#325880';c.fillRect(-90,-31,26,22)
   if(yard.ladder.part.hp){
     c.strokeStyle='#1f405c';c.lineWidth=1.3;c.beginPath();c.moveTo(-57,-20);c.lineTo(-57,13);c.stroke()
     c.fillStyle='#ffcc43';c.fillRect(-59,-23,4,4)
   }
   park.radar(c)
 }
 return {yard,park,reset,clear,board,leave,drive,before,update,pose,prompt,radar,riders}
}
