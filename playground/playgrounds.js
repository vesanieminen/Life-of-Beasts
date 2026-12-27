import {Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {batch} from './vehicles.js'

const blue=0x1872b7,red=0xe94352,yellow=0xffc520,teal=0x00b798,iron=0x314b6a,cream=0xfff1cf
const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x))

// The fair manages rider masks, camera controls, respawns and dismounts.
// A playground integrates its own momentum even when the last rider leaves.
export function playgrounds({group,box,cyl,post,block,ball,solid,paint},fixture,board){
 const swings=[],roundabouts=[],seats=[]
 function park(x,y,z,cx,cz){
   const length=3.1,top=3.76
   const frame=fixture('swing frame',x,z,6.6,.09,6.1)
   block(0x53c2b9,x,y+.05,z,6.6,.1,6.1)
   for(const s of [-1,1]){
     const a=x+s*2.88
     solid('swing post',a,y+1.93,z,.25,3.8,.25,'metal',4,frame)
     post(blue,a,y+1.93,z,.14,3.8)
     post(yellow,a,y+.34,z,.22,.53)
     ball(red,a,y+top,z,.24)
   }
   paint(frame)
   block(yellow,x,y+top,z,5.92,.22,.21)
   for(const side of [-1,1]){
     const a=x+side*1.35,g=group(frame.g,a-x,top-.045,0)
     block(cream,a,y+.107,z,1.63,.023,4.95)
     for(const s of [-1,1]){
       cyl(g,iron,s*.52,-length/2,0,.032,length)
       cyl(g,yellow,s*.52,-length+.56,0,.063,.76)
       cyl(g,blue,s*.52,0,0,.11,.24).rotation.z=Math.PI/2
     }
     box(g,side<0?red:blue,0,-length,0,1.22,.13,.61,.056)
     batch(g)
     const seat={part:frame,mode:'swing',localInput:true,yaw:Math.PI,point:new Vec3(),
       hint:'Swing · Pump forward and back · Jump to launch',
       control(dx,dz){seat.push=dz},
       out:()=>({x:0,y:6+length*Math.sin(seat.angle)*seat.speed,z:length*Math.cos(seat.angle)*seat.speed}),
       poseAt(){
         g.rotation.x=-seat.angle
         seat.point.set(a,y+top+.46-length*Math.cos(seat.angle),z+length*Math.sin(seat.angle))
       }}
     swings.push(seat);seats.push(seat)
   }
   const part=fixture('roundabout',cx,cz,3.06,.26,3.06)
   post(iron,cx,y+.14,cz,1.84,.26)
   const rotor=group(part.g),ride={part,rotor,seats:[],x:cx,y,z:cz}
   cyl(rotor,teal,0,.197,0,1.86,.13)
   cyl(rotor,cream,0,.267,0,1.67,.02)
   cyl(rotor,red,0,.85,0,.14,1.16)
   cyl(rotor,yellow,0,1.42,0,.21,.17)
   for(let i=0;i<4;i++){
     const phase=i*Math.PI/2,color=[blue,red,teal,yellow][i],s=Math.sin(phase),c=Math.cos(phase)
     box(rotor,color,s*1.24,.39,c*1.24,.93,.22,.73,.081).rotation.y=phase
     cyl(rotor,color,s*.63,.79,c*.63,.056,1.04)
     box(rotor,iron,s*.63,1.29,c*.63,.91,.099,.098).rotation.y=phase
     const seat={part,mode:'roundabout',localInput:true,point:new Vec3(),hint:'Roundabout · Move left or right to spin · Jump to launch',
       control(dx,dz){ride.push+=dx},
       out:()=>{const t=ride.angle+phase
         return {x:Math.cos(t)*ride.speed*1.24+Math.sin(t)*3,y:6,z:-Math.sin(t)*ride.speed*1.24+Math.cos(t)*3}},
       poseAt(){
         const t=ride.angle+phase
         seat.yaw=t+Math.PI
         seat.point.set(cx+1.24*Math.sin(t),y+1.05,cz+1.24*Math.cos(t))
       }}
     seats.push(seat);ride.seats.push(seat)
   }
   batch(rotor)
   roundabouts.push(ride)
   paint(null)
 }
 function reset(){
   for(const r of [...swings,...roundabouts])r.speed=r.angle=r.push=0
   for(const r of roundabouts)r.rotor.rotation.y=0
   for(const s of seats)s.poseAt()
 }
 function update(players,dt){
   for(const s of swings){
     const push=s.player?s.push:0
     s.speed+=dt*(2.15*push-9.81/3.1*Math.sin(s.angle)-.34*s.speed)
     s.angle+=s.speed*dt
     if(Math.abs(s.angle)>1.23){s.angle=clamp(s.angle,1.23);s.speed*=-.23}
     s.push=0;s.poseAt()
   }
   for(const r of roundabouts){
     r.speed=clamp(r.speed+dt*(2.12*r.push-.71*r.speed),5)
     r.angle=(r.angle+dt*r.speed)%(2*Math.PI)
     r.rotor.rotation.y=r.angle
     r.push=0
     for(const s of r.seats)s.poseAt()
   }
 }
 function interaction(p){
   if(p.captive||p.moving||p.fishing||p.canSpin||p.out)return
   let near,range=2.48
   for(const s of seats){
     if(!s.part.hp||s.player||Math.abs(p.pos.y-s.point.y)>1.15)continue
     const d=p.pos.distanceTo(s.point)
     if(d<range&&clearReach(p,s.point,s.part.bodies[0])){range=d;near=s}
   }
   if(near)return {label:near.mode==='swing'?'Ride swing':'Ride roundabout',use:()=>board(p,near)}
 }
 return {park,interaction,reset,update,swings,roundabouts}
}
