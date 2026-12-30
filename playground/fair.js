import * as T from 'three'
import {ContactMaterial,Material,Vec3} from 'cannon-es'
import {sound} from './audio.js'

const tau=Math.PI*2
export function fair(o){
 const {site,world,body,group,box,cyl,mesh,solid,block,post,ball,paint,control,marquee,colors,interact,board}=o
 const {ink,teal,gold,pink,blue,cream,red,orange}=colors
 const palette=[red,gold,teal,pink,blue,orange,pink,teal]
 paint(null)
 block(0xf5c289,-70,.015,8,36,.03,4)
 block(0xf5c289,-61,.018,18.25,5,.028,16.5)
 for(let i=0;i<17;i++)block(cream,-87+2*i,.034,9.78,.82,.02,.17)
 const wheel=solid('sky wheel',-61,.25,24.7,6,.5,3.8,'metal',9)
 block(ink,-61,.25,24.7,6,.5,3.8)
 const rotor=group(wheel.g,0,7.3)
 for(const s of [-1,1]){
   const z=s*1.52
   for(const a of [-1,1])box(wheel.g,teal,a*1.2,3.76,z,.4,7.65,.42).rotation.z=a*.327
   mesh(rotor,new T.TorusGeometry(6.11,.146,6,64),ink,0,0,z*.8)
   mesh(rotor,new T.TorusGeometry(5.56,.092,6,64),gold,0,0,z*.8)
   for(let i=0;i<4;i++)box(rotor,cream,0,0,z*.8,.133,12.2,.133).rotation.z=i*tau/8
   const hub=cyl(rotor,pink,0,0,z,1.14,.55);hub.rotation.x=Math.PI/2
   cyl(rotor,gold,0,0,z*1.2,.77,.1).rotation.x=Math.PI/2
 }
 const baskets=palette.map((color,i)=>{
   const g=group(rotor,0,0)
   box(g,color,0,-.61,0,1.98,.61,1.81,.16)
   box(g,cream,0,.98,0,2.14,.19,1.86,.08)
   for(const s of [-1,1])box(g,ink,s*.84,.24,0,.09,1.64,.09)
   box(g,gold,0,.01,-.74,1.72,.091,.1)
   const seat={g,part:wheel,point:new Vec3(),yaw:Math.PI,hint:'Sky wheel · Jump to hop off'}
   interact(wheel,seat.point,2.65,'Ride sky wheel',p=>board(p,seat),()=>!seat.player&&seat.point.y<2.8)
   return seat
 })
 const button=solid('wheel brake',-57,.72,23,.5,1.44,.45,'metal')
 block(ink,-57,.72,23,.5,1.44,.45)
 let spin=true,angle=0
 control(button,-57,1,23.24,()=>spin?'Stop wheel':'Start wheel',()=>spin=!spin,()=>spin)
 marquee(button,'SKY WHEEL',-57,2.47,23,3.2,gold,Math.PI)

 // Distance along a closed spline keeps individual carriages on both rails.
 const track=new T.CatmullRomCurve3([
   [-80,1,4],[-87,1.2,4.4],[-90,4.4,11],[-89,10,19],[-89,5,26],
   [-84,1.7,30],[-77,6,31],[-69,3,28],[-68,1.7,21],[-68,6.6,13],[-70,3.2,5],[-74,1,4]
 ].map(v=>new T.Vector3(...v)),true)
 const length=track.getLength(),side=u=>{
   const tangent=track.getTangentAt(u)
   return new T.Vector3(-tangent.z,0,tangent.x).normalize()
 }
 const station=solid('comet station',-80,.26,4,9,.52,3.3,'metal',9)
 block(blue,-80,.26,4,9,.52,3.3)
 for(const sign of [-1,1]){
   const points=Array.from({length:112},(_,i)=>track.getPointAt(i/112).addScaledVector(side(i/112),sign*.61))
   const rail=new T.TubeGeometry(new T.CatmullRomCurve3(points,true),184,.114,6,true)
   mesh(station.g,rail,red,80,-.26,-4)
 }
 for(let i=0;i<96;i++){
   const u=i/96,p=track.getPointAt(u),v=side(u)
   if(i%6===0&&p.y>1.45){
     solid('coaster pylon',p.x,p.y*.5,p.z,.41,p.y,.41,'metal',6,station)
     post(teal,p.x,p.y*.5,p.z,.235,p.y)
     post(ink,p.x,.36,p.z,.375,.72)
     ball(gold,p.x,p.y-.3,p.z,.43)
   }
   paint(station)
   block(ink,p.x,p.y-.1,p.z,1.57,.14,.12,Math.atan2(-v.z,v.x))
 }
 marquee(station,'COMET EXPRESS',-80,3.88,4,6.6,red)
 for(const s of [-1,1])post(ink,-80+s*3.3,1.99,4,.09,3.9)
 let distance=0,dwell=4,speed=0
 const train=palette.slice(0,4).map(color=>{
   const g=group(station.g)
   box(g,ink,0,0,0,1.56,.34,1.68,.14)
   box(g,color,0,.36,0,1.42,.61,1.59,.18)
   box(g,cream,0,.72,-.63,1.31,.61,.22,.07)
   box(g,gold,0,.84,.54,1.31,.1,.11)
   const seat={part:station,point:new Vec3(),yaw:0,g,hint:'Comet Express · Jump to hop off',
     out(){return {x:Math.sin(this.yaw)*speed*.64,y:5,z:Math.cos(this.yaw)*speed*.64}}}
   interact(station,seat.point,2.65,'Board coaster',p=>{board(p,seat);dwell=Math.min(dwell,2.5)},()=>dwell>0&&!seat.player)
   return seat
 })
 // Physical bumpers. A broken rail opens the arena to the rest of the island.
 paint(null)
 block(0x463373,-79,.021,18,16,.03,13)
 for(let i=0;i<8;i++)for(let j=0;j<6;j++)if((i+j)%2)block(0x684d9b,-86+i*2,.043,13+j*2,2,.014,2)
 for(let i=0;i<6;i++)for(const s of [-1,1])for(const axis of [0,1]){
   const x=axis?-79+s*8:-79+(i-2.5)*2.65,z=axis?18+(i-2.5)*2.16:18+s*6.5
   const w=axis?.41:2.65,d=axis?2.16:.41
   const rail=solid('bumper rail',x,.36,z,w,.72,d,'rubber',5)
   // The short end pieces stop at the perpendicular bumper.
   const end=!axis&&(i===0||i===5)
   block(i%2?pink:cream,end?x+(i?-.0775:.0775):x,.455,z,end?w-.155:w,.53,d)
   block(ink,x,.095,z,w+.02,.19,d+.02)
   if(!axis&&i===0&&s===-1)marquee(rail,'BUMP CLUB',x,2.3,z,3.8,pink,Math.PI)
 }
 const rubber=new Material()
 const bumpers=palette.slice(0,4).map((color,i)=>{
   const x=-79+(i%2?4:-4),z=18+(i<2?-2.6:2.6)
   const b=body(15,x,.96,z,.94)
   if(!i)world.addContactMaterial(new ContactMaterial(b.material,rubber,{friction:0}))
   b.material=rubber
   b.fixedRotation=true;b.updateMassProperties();b.linearDamping=.6
   const part=site.add('bumper car',b,null,'rubber',8),g=part.g
   cyl(g,ink,0,-.59,0,1,.46);cyl(g,cream,0,-.32,0,.93,.12)
   box(g,color,0,-.02,0,1.51,.64,1.58,.26)
   box(g,ink,0,.28,-.48,1.11,.72,.28,.13)
   box(g,gold,0,.44,.47,.71,.12,.19,.04)
   cyl(g,cream,-.5,1,-.58,.038,2);cyl(g,color,-.5,2,-.58,.13,.28)
   const seat={part,b,x,z,point:new Vec3(),yaw:0,hint:'Bump Club · Steer to ram · Jump to exit',
     control(x,z,dt){
       if(!x&&!z)return
       const v=b.velocity,delta=Math.atan2(x,z)-this.yaw
       this.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*.23
       const f=dt*34/Math.max(1,Math.hypot(x,z))*(this.cool?.13:1)
       v.x+=x*f;v.z+=z*f
       const scale=Math.min(1,11/Math.max(.01,Math.hypot(v.x,v.z)))
       v.x*=scale;v.z*=scale
     }}
   interact(part,seat.point,2.52,'Drive bumper',p=>board(p,seat),()=>!seat.player)
   return seat
 })
 function home(car){
   car.yaw=car.z<18?0:Math.PI;car.cool=0
   car.b.position.set(car.x,.96,car.z);car.b.velocity.setZero();car.b.aabbNeedsUpdate=true
 }
 const outline=Array.from({length:48},(_,i)=>track.getPoint(i/48))
 function radar(c){
   if(station.hp){
     c.beginPath()
     for(let i=0;i<outline.length;i++){
       const p=outline[i]
       if(i)c.lineTo(p.x,p.z)
       else c.moveTo(p.x,p.z)
     }
     c.closePath();c.strokeStyle='#ed3857';c.lineWidth=1.5;c.stroke()
   }
   c.fillStyle='#ff5989';c.fillRect(-86,12,15,12)
   if(wheel.hp){
     c.fillStyle='#ffc329';c.beginPath();c.arc(-61,24,5.5,0,tau);c.fill()
     c.strokeStyle='#fff7da';c.lineWidth=.85;c.stroke()
   }
 }
 function before(dt){
   if(spin&&wheel.hp)angle+=dt*.32
   rotor.rotation.z=angle
   baskets.forEach((s,i)=>{
     const a=i*tau/8,x=Math.sin(a)*6.11,y=-Math.cos(a)*6.11
     s.g.position.set(x,y,0);s.g.rotation.z=-angle
     s.point.set(-61+6.11*Math.sin(a+angle),7.68-6.11*Math.cos(a+angle),24.7)
   })
   if(station.hp&&dwell>0)dwell=Math.max(0,dwell-dt)
   else if(station.hp){
     const h=track.getPointAt(distance/length).y
     speed=Math.min(speed+dt*8,Math.sqrt(54+23*(10.5-h)))
     distance+=dt*speed
     if(distance>=length){dwell=5;distance=speed=0}
   }
   train.forEach((s,i)=>{
     const u=((distance+(1.5-i)*1.89+length)%length)/length,p=track.getPointAt(u),v=track.getTangentAt(u)
     s.yaw=Math.atan2(v.x,v.z)
     s.g.position.copy(p).sub(station.g.position)
     s.g.rotation.set(-Math.asin(v.y),s.yaw,0,'YXZ')
     s.point.set(p.x,p.y+1.05,p.z)
   })
 }
 function update(players,dt,fx){
   for(const s of bumpers){
     if(!s.part.hp)continue
     const {b,part}=s
     s.cool=Math.max(0,s.cool-dt)
     if(b.position.y< -1.5){if(s.player)o.leave(s.player,true);home(s)}
     part.g.position.copy(b.position);part.g.rotation.y=s.yaw
     s.point.copy(b.position);s.point.y+=.61
   }
   for(const c of world.contacts){
     const a=bumpers.find(s=>s.b===c.bi),b=bumpers.find(s=>s.b===c.bj)
     if(!a||!b||a.cool||b.cool)continue
     const force=Math.min(10,Math.max(a.b.velocity.length(),b.b.velocity.length()))
     if(force<1.6)continue
     const v=b.b.position.vsub(a.b.position);v.y=0;v.normalize()
     a.b.velocity.addScaledVector(-force,v,a.b.velocity);b.b.velocity.addScaledVector(force,v,b.b.velocity)
     a.cool=b.cool=.34
     fx.burst(a.b.position,'hit');sound('pop',.5,.71)
   }
 }
 function reset(){
   spin=true;angle=distance=speed=0;dwell=5
   bumpers.forEach(home);before(0);update([],0,null)
 }
 return {reset,before,update,radar,baskets,bumpers,train,station,wheel}
}
