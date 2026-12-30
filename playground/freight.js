import * as T from 'three'
import {swingStep,swingLaunch} from './swing-motion.js'
import {Body,Vec3} from 'cannon-es'
import {sound} from './audio.js'

export function freight(o){
 const {world,solid,paint,block,ball,post,box,moving,control,marquee,colors,cargo,interact,board}=o
 const {ink,blue,steel,cream,gold,orange,teal,red}=colors
 // Three bays around a skylit sorting floor. Each column and pane can
 // fail independently. Leave the main aisle clear for a loaded forklift.
 paint(null)
 block(0x9baace,-77,.014,-19.5,28.96,.016,25)
 block(0x7384a3,-77,.018,-4.625,29,.028,4.75)
 for(let i=0;i<6;i++)block(cream,-89.5+i*5,.05,-4.7,.11,.015,4.2)
 function panel(x,z,w,d){
   const p=solid('warehouse wall',x,3.8,z,w,7.6,d,'metal',6)
   // The outer panels return over the side walls. Keep their edges
   // off the vertical cut at the end of the breakable floor.
   const end=w>1&&Math.abs(x+77)>11
   block(blue,end?x+Math.sign(x+77)*.01:x,2.4,z,w+(w<1?.04:end?.02:0),4.8,d)
   block(0x76e1eb,x,5.73,z,w*.98,1.86,d*.98)
   block(ink,x,7.13,z,w,.94,d)
   for(const y of [.23,4.6,6.65])block(gold,x,y,z,w+.07,.215,d+.07)
   return p
 }
 for(let i=0;i<10;i++)panel(-88.7+2.6*i,-30.8,2.6,.4)
 for(let i=0;i<8;i++)for(const x of [-89.8,-64.2])panel(x,-29.3+i*2.7,.4,2.7)
 for(let i=0;i<=4;i++){
   const x=-89.65+i*6.325
   const pillar=solid('warehouse pillar',x,3.76,-9.41,.7,7.52,.8,'metal',7)
   block(ink,x,3.77,-9.41,.736,7.5,.8)
   for(let j=0;j<5;j++)block(gold,x,.4+j*.44,-9.41,.75,.22,.85)
   if(i===2)marquee(pillar,'HARBOR FREIGHT',x,6.44,-8.67,9.2)
   if(i===4)continue
   const a=x+3.16
   for(let k=0;k<2;k++){
     const top=solid('roof truss',a,7.52,-10.8-k*18.6,6.34,.4,3.25,'metal',5,pillar)
     block(0xcfe8e9,a,7.52,-10.8-k*18.6,6.34,.4,3.25)
     block(ink,a,7.12,-10.8-k*18.6,6.3,.41,.13)
     if(!k)block(orange,a,7.52,-9.18,6.3,.5,.18)
   }
   block(cream,x,7.67,-20,.32,.4,19.5)
 }
 for(const x of [-86.5,-67.5]){
   for(let i=0;i<2;i++){
     const z=-25.4+i*4.5
     solid('shipping container',x,1.44,z,5.42,2.88,3.43,'metal',6)
     const color=(x< -80?[teal,orange]:[red,blue])[i]
     block(color,x,1.44,z,5.42,2.88,3.43)
     for(let j=-5;j<=5;j++)block(color,x+j*.46,1.4,z+1.75,.22,2.66,.14)
     for(const y of [.16,2.7])block(ink,x,y,z+1.77,5.4,.15,.15)
     for(const s of [-1,1])block(cream,x+s*.38,1.44,z+1.88,.085,2.55,.09)
     block(gold,x+1.65,1.7,z+1.87,.81,.62,.045)
   }
 }
 const gate=moving('roller door',-73.84,2.27,-9.46,5.62,4.54,.21)
 for(let i=0;i<10;i++)box(gate.g,i===0?orange:steel,0,-2.05+i*.455,0,5.6,.429,.2)
 for(let i=0;i<6;i++)box(gate.g,gold,-2.38+i*.93,-2.05,.106,.42,.415,.04)
 let open=false,on=false,high=false
 const belt=solid('conveyor',-77,.08,-15,14,.18,2.52,'metal',7)
 block(ink,-77,.09,-15,13.98,.16,2.52)
 for(const s of [-1,1])block(gold,-77,.14,-15+1.2*s,13.94,.07,.093)
 const rollers=[]
 for(let i=0;i<28;i++)rollers.push(box(belt.g,steel,-6.75+i*.5,.087,0,.446,.055,2.19))
 const consolePart=solid('switch box',-79,.69,-13,.48,1.38,.42,'metal',3)
 block(ink,-79,.69,-13,.48,1.38,.42)
 control(consolePart,-79,1.08,-12.78,()=>on?'Stop belt':'Start belt',()=>on=!on,()=>on)
 const lift=moving('freight lift',-80.2,.09,-25.5,5,.18,4.8)
 box(lift.g,orange,0,0,0,5,.18,4.8)
 box(lift.g,steel,0,.096,0,4.5,.018,4.3)
 for(let i=-2;i<3;i++)box(lift.g,gold,i,.111,0,.41,.01,2.1)
 const platform=solid('gantry',-74.55,4,-25.5,6.3,.3,4.8,'metal',8)
 block(ink,-74.55,4,-25.5,6.3,.3,4.8)
 for(let i=0;i<3;i++)block(orange,-74.55,4.23,-27.72+i*2.22,6.26,.17,.15)
 for(const s of [-1,1]){
   const x=-80.2+s*2.4
   solid('lift rail',x,3,-27.6,.23,6,.22,'metal',5)
   block(ink,x,3.015,-27.6,.23,5.97,.22)
   for(const d of [0,4.15])block(cream,x,d+.36,-27.6,.27,.54,.27)
 }
 interact(lift.part,lift.b.position,2.96,()=>high?'Lower lift':'Raise lift',()=>{high=!high;sound('clang',.31)})
 const doorSwitch=solid('switch box',-70.63,1.25,-8.84,.5,.91,.27,'metal',3)
 block(gold,-70.63,1.25,-8.84,.5,.91,.27)
 control(doorSwitch,-70.63,1.22,-8.69,()=>open?'Shut door':'Open shutter',()=>open=!open,()=>open)
 // The same switch is reachable from inside, without crossing the shutter.
 interact(gate.part,new Vec3(-71.57,1.15,-10),1.85,()=>open?'Shut door':'Open shutter',()=>open=!open)
 // A ladder and zip line link the freight yard with the fair.
 const tower=solid('zip tower',-57,4,-21,4,8,4,'metal',8)
 block(blue,-57,4,-21,4,8,4)
 for(const s of [-1,1]){
   block(orange,-57+1.6*s,4,-18.96,.29,7.96,.35)
   block(gold,-57+.63*s,4,-18.77,.12,8,.13)
 }
 for(let i=0;i<18;i++)block(cream,-57,.18+i*.435,-18.76,1.32,.09,.13)
 for(const z of [-20,13]){
   const x=-57,height=z<0?10.3:3
   if(z>0)solid('zip anchor',x,height/2,z,.36,height,.36,'metal',5)
   post(ink,x,height/2,z,.18,height)
   ball(gold,x,height,z,.32)
 }
 paint(tower)
 const length=Math.hypot(33,7.3)
 const cable=box(tower.g,ink,0,2.65,17.5,.088,.09,length)
 cable.rotation.x=Math.atan2(7.3,33)
 marquee(tower,'ZIP LINE',-57,6.5,-18.85,3.3)
 const ladder={pose:'ladder',part:tower,hint:'Climbing · Jump to drop',point:new Vec3(-57,.94,-18.37),yaw:Math.PI,
   start(){this.point.y=.94;this.done=false},out(){return {x:0,y:4,z:-3}}}
 const zip={pose:'up',part:tower,hint:'Zip line · Jump to let go',point:new Vec3(-57,8.75,-19),yaw:0,
   start(){this.t=0;this.done=false},out(){return {x:0,y:3,z:6}}}
 interact(tower,new Vec3(-57,1,-18.4),2,'Climb ladder',p=>board(p,ladder),()=>!ladder.player)
 interact(tower,new Vec3(-57,8.8,-19.38),2.7,'Ride zip line',p=>board(p,zip),()=>!zip.player)
 // Pendulum suspended between two uprights. Pump by reversing at each apex.
 const swingPart=solid('swing frame',-63,3.4,2,.25,6.8,.25,'metal',6)
 post(ink,-63,3.4,2,.13,6.8)
 block(gold,-60.5,6.67,2,5.5,.27,.34)
 const rope=box(swingPart.g,cream,2.5,.5,0,.09,5.1,.09)
 const handle=box(swingPart.g,red,2.5,-1.81,0,1.27,.14,.14)
 const swing={mode:'swing',localInput:true,pose:'up',part:swingPart,hint:'Hold forward or back to loop · Jump to launch',point:new Vec3(-60.5,.86,2),yaw:0,
   start(){if(Math.abs(this.speed)<.1)this.speed=1.5},
   control(x,z){this.push=z},out(){return swingLaunch(this,5.8)}}
 interact(swingPart,swing.point,2,'Grab swing',p=>board(p,swing),()=>!swing.player)
 let phase=0
 function reset(){
   open=high=on=false;phase=0
   for(const [part,y] of [[gate,2.27],[lift,.09]]){
     part.b.position.y=part.g.position.y=y;part.b.velocity.setZero();part.b.aabbNeedsUpdate=true
   }
   swing.angle=swing.speed=swing.push=0
 }
 reset()
 function before(dt){
   const move=(m,y,speed)=>{m.b.velocity.y=T.MathUtils.clamp((y-m.b.position.y)/dt,-speed,speed)}
   if(!open&&gate.b.position.y>2.28)for(const b of world.broadphase.mobile||world.bodies){
     if(b.type===Body.DYNAMIC&&Math.abs(b.position.z+9.46)<.91&&Math.abs(b.position.x+73.84)<3.05){
       open=true;break
     }
   }
   move(gate,open?6.63:2.27,3.2)
   move(lift,high?4.06:.09,2.37)
 }
 function update(players,dt){
   for(const m of [gate,lift])m.g.position.copy(m.b.position)
   if(on&&belt.hp){
     phase=(phase+dt*4.3)%.5
     rollers.forEach((g,i)=>g.position.x=-6.93+i*.5+phase)
     for(const b of [...players.map(p=>p.core),...cargo.map(o=>o.b)]){
       const v=b.position
       if(!b.world||b.loadedBy||v.y>1.46||v.y<.2||v.x< -84||v.x> -70||Math.abs(v.z+15)>1.21)continue
       b.wakeUp();b.velocity.x+=(4.3-b.velocity.x)*.47
     }
   }
   if(ladder.player){
     ladder.point.y+=dt*3.86
     ladder.done=ladder.point.y>=8.94
   }
   if(zip.player){
     zip.t+=dt
     const u=Math.min(1,(zip.t*6+zip.t*zip.t*2.2)/30)
     zip.point.set(-57,8.95-6.64*u,-19+u*30)
     zip.done=u===1
   }
   swingStep(swing,5.1,dt)
   const dy=Math.cos(swing.angle),dz=Math.sin(swing.angle)
   swing.point.set(-60.5,6.67-5.8*dy,2+5.8*dz)
   rope.rotation.x=-swing.angle;rope.position.set(2.5,3.27-2.55*dy,2.55*dz)
   handle.rotation.x=-swing.angle
   handle.position.set(2.5,3.27-5.1*dy,5.1*dz)
 }
 return {reset,before,update,gate,lift,belt,ladder,zip,swing,get running(){return on}}
}
