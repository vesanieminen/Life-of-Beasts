import * as T from 'three'
import {steer as rack,yawStep,tireSlip} from './tires.js'
import {sound} from './audio.js'

const tau=Math.PI*2,radius=a=>14+1.48*Math.sin(a*3)
const point=(a,offset=0)=>({x:(radius(a)+offset)*Math.cos(a),z:-(radius(a)+offset)*Math.sin(a)})
const angle=(dx,dz)=>Math.atan2(dx,-dz)
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const white=0xfffaeb,gold=0xffce34,ink=0x172b47,teal=0x10c7ca
const gates=8,laps=3
function stripe(root,color,from,to,n){
 const v=[],indices=[]
 for(let i=0;i<=n;i++){
   for(const offset of [from,to]){
     const p=point(tau*i/n,offset)
     v.push(p.x,0,p.z)
   }
   const j=i*2
   if(i<n)indices.push(j,j+1,j+2,j+1,j+3,j+2)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geom.setIndex(indices);geom.computeVertexNormals()
 const road=new T.Mesh(geom,new T.MeshStandardMaterial({color,side:T.DoubleSide}))
 road.receiveShadow=true;root.add(road)
}
export function buildTrack(a,{box,group,cyl,egg}){
 const {root}=a
 // This course uses continuous polar road boundaries for vehicle collision.
 // Four bounds give the arena picker the same extents as the driveable road.
 for(const x of [-10,10])for(const z of [-10,10]){
   const g=group(root,x,0,z)
   g.piece={extras:[]};a.tiles.push({g,b:{},w:20,d:20})
 }
 stripe(root,0x354c70,-4,4,144)
 for(const s of [-1,1])stripe(root,white,s*3.86,s*4,144)
 a.packs=[]
 for(let i=0;i<96;i++){
   const r=tau*i/96
   for(const s of [-1,1]){
     const A=point(r,s*4.15),B=point(r+tau/96,s*4.15)
     const rail=box(root,i%2?white:0xff4630,(A.x+B.x)/2,.12,(A.z+B.z)/2,.35,.39,Math.hypot(B.x-A.x,B.z-A.z)+.08)
     rail.rotation.y=Math.atan2(B.x-A.x,B.z-A.z)
   }
   if(i%3===0){
     const {x,z}=point(r)
     box(root,white,x,.023,z,.14,.032,.98).rotation.y=r
   }
   if(i%12===0){
     const {x,z}=point(r),gate=group(root,x,0,z);gate.rotation.y=r
     for(const s of [-1,1]){
       cyl(gate,teal,s*4.23,1.95,0,.17,4.2)
       egg(gate,gold,s*4.23,4.25,0,.31)
     }
     box(gate,i?teal:gold,0,4.06,0,8.44,.68,.22)
     for(let k=0;k<8;k++)box(gate,k<=i/12?white:ink,(k-3.5)*.8,4.06,0,.57,.36,.25)
     if(!i)for(let k=0;k<16;k++)for(let j=0;j<2;j++)box(gate,(j+k)%2?white:ink,(k-7.5)*.5,.04,j*.5,.5,.031,.5)
   }
   if(i%24===6){
     const {x,z}=point(r,i%48===6?-1.35:1.35)
     const pack=group(root,x,.81,z)
     for(const k of [-1,1])box(pack,gold,-.12*k,k*.21,0,.32,.69,.21).rotation.z=-.49
     cyl(pack,teal,0,-.7,0,.92,.16)
     a.packs.push(pack)
   }
 }
 cyl(root,teal,0,-.26,0,7.23,1.2)
 for(let i=0;i<8;i++){
   const r=i*tau/8,x=Math.cos(r)*5.5,z=Math.sin(r)*5.5
   cyl(root,0xbe6e3c,x,1.27,z,.26,2)
   egg(root,i%2?0x45d348:0x84e84a,x,2.38,z,1.23,1.5,1.23)
 }
 a.karts=[0xed3931,0x058cda,0x8841de,0x27904a].map((c,i)=>{
   const g=group(root,11+i*2,0,1)
   box(g,ink,0,.39,0,1.4,.32,2.06,.12)
   box(g,c,0,.72,.08,1.4,.59,2,.19)
   box(g,gold,0,.65,1.16,1.53,.22,.21,.08)
   box(g,ink,0,1.12,-.49,1.04,.91,.23,.09)
   box(g,c,0,1.16,-1.06,1.85,.13,.43,.06)
   const tires=[]
   for(const s of [-1,1]){
     box(g,white,s*.45,.81,1.05,.26,.18,.08)
     box(g,ink,s*.44,1,-.98,.11,.44,.12)
     for(const z of [-.68,.74]){
       const wheel=group(g,s*.71,.39,z)
       cyl(wheel,ink,0,0,0,.37,.31).rotation.z=Math.PI/2
       cyl(wheel,gold,s*.16,0,0,.21,.04).rotation.z=Math.PI/2
       box(wheel,white,s*.2,0,0,.025,.27,.078)
       tires.push(wheel)
     }
   }
   const flame=group(g)
   for(const x of [-.38,.38])egg(flame,0x13dcff,x,.53,-1.45,.14,.14,.64)
   flame.visible=false
   return {g,tires,flame}
 })
}
export function race({m,layout,roster,spawn,controls,finish,fx,actionKey}){
 const cars=new Map(),packs=layout.packs
 for(const pack of packs){pack.ready=0;pack.visible=true}
 for(const {g} of layout.karts)g.visible=false
 roster.forEach((p,i)=>{
   const model=layout.karts[p.slot],a=-.11-i*.006,r=(i-(roster.length-1)/2)*1.84
   const c={...point(a,r),a,yaw:.26,speed:0,slip:0,steer:0,drift:0,yawRate:0,fuel:true,boost:0,brake:0,gate:1,...model}
   cars.set(p,c);spawn(p,c.x,c.z);c.g.visible=true;position(p,c)
 })
 function position(p,c){
   const angle=Math.PI-c.yaw
   c.g.position.set(c.x,0,c.z);c.g.rotation.z=-c.steer*Math.min(.055,c.speed*.004);c.g.rotation.y=angle;c.flame.visible=c.boost>0
   p.pos.set(c.x,1.01,c.z);p.core.quaternion.setFromAxisAngle({x:0,y:1,z:0},angle)
   const dx=Math.cos(c.yaw),dz=Math.sin(c.yaw)
   for(const {arm,side,b} of p.limbs){
     const reach=arm?.21:.27,shift=-side*(arm?.36:.2)
     b.position.set(c.x+shift*dx+reach*dz,arm?1.12:.7,c.z+shift*dz-reach*dx)
     b.quaternion.copy(p.core.quaternion)
   }
 }
 function update(dt){
   const t=m.time
   for(const g of packs){
     g.visible=t>=g.ready;g.rotation.y=t*4
     g.position.y=.83+Math.sin(t*5)*.085
   }
   for(const [p,c] of cars){
     const input=controls.get(p)
     let steer=Math.max(-1,Math.min(1,input.x)),boost=input.use
     if(p.cpu){
       const goal=point(c.a+.34,Math.sin(c.a*4+p.slot)*.83)
       const target=angle(goal.x-c.x,goal.z-c.z)
       steer=Math.max(-1,Math.min(1,wrap(target-c.yaw)*3.1))
       boost=Math.abs(steer)<.6&&t>4
     }
     if(t>2.5){
       if(input.jump)c.brake=.54
       if(boost&&c.fuel&&!c.boost){c.boost=1.19;c.fuel=false;sound('whip',.38,1.34,p.pan)}
       const top=c.brake?3:c.boost?20:p.cpu?[7.2,9.8,12][m.skill]:12.5
       const lock=rack(c,steer,c.speed,dt)
       const turn=yawStep(c,c.steer*(c.brake?2.78:2.13)*(.54+.46*lock),!p.cpu&&input.handbrake&&!c.brake,dt)
       c.yaw+=turn
       // Rotate the tire frame under the existing velocity. A boost into
       // a tight bend can now run wide, and releasing drift catches it.
       const forward=c.speed*Math.cos(turn)+c.slip*Math.sin(turn)
       const side=c.slip*Math.cos(turn)-c.speed*Math.sin(turn)
       const drive=(top-forward)*Math.min(1,dt*(c.brake?10:2.5))
       c.slip=tireSlip(side,14,30,drive/(dt*46),c.drift,dt)
       c.speed=Math.max(0,forward+drive-dt*(c.drift*3.2+Math.abs(c.slip)*.16))
       c.brake=Math.max(0,c.brake-dt);c.boost=Math.max(0,c.boost-dt)
       const s=Math.sin(c.yaw),f=Math.cos(c.yaw)
       c.x+=(s*c.speed+f*c.slip)*dt;c.z+=(s*c.slip-f*c.speed)*dt
       for(const tire of c.tires){
         tire.rotation.order='YXZ'
         tire.rotation.y=tire.position.z>0?-c.steer*.43*lock:0
         tire.rotation.x+=c.speed*dt*2.7
       }
     }
     for(const g of packs)if(g.visible&&!c.fuel&&Math.hypot(c.x-g.position.x,c.z-g.position.z)<1.55){
       g.ready=t+2;g.visible=false;c.fuel=true;sound('bell',.26,1.5,p.pan)
     }
     for(const other of cars.values()){
       if(other===c)continue
       const x=c.x-other.x,z=c.z-other.z,d=Math.hypot(x,z)
       if(d>=1.64||!d)continue
       const k=(1.64-d)*.5/d
       c.x+=x*k;c.z+=z*k;other.x-=x*k;other.z-=z*k
       if(c.speed>other.speed+1.5){other.speed+=1.2;c.speed-=1.1;sound('thump',.3,1,p.pan)}
     }
     const next=Math.atan2(-c.z,c.x),off=Math.hypot(c.x,c.z)-radius(next)
     if(Math.abs(off)>3.27){
       if(c.speed>9){sound('thump',.28,1,p.pan);fx.burst(p.pos,'hit',.5)}
       Object.assign(c,point(next,Math.sign(off)*3.27))
       c.speed=Math.min(c.speed,5);c.slip*=.34
       const lead=point(next+.33)
       c.yaw+=wrap(angle(lead.x-c.x,lead.z-c.z)-c.yaw)*dt*5
     }
     // An unwrapped angle prevents finish-line rocking from earning laps.
     c.a+=wrap(next-c.a)
     if(c.a>=c.gate*tau/gates){
       c.gate++
       if((c.gate-1)%gates===0)sound('bell',.33,1.25,p.pan)
     }
     position(p,c)
     m.points[p.slot]=Math.floor((c.gate-1)/gates)
     p.hint=t<2.5?'Ready… '+Math.ceil(2.5-t):c.a<(c.gate-2)*tau/gates?'Wrong way!':
       'Gate '+((c.gate-1)%gates+1)+'/8 · '+(c.boost?'Boost!':c.fuel?actionKey(p)+' · Boost':'Find a bolt')
   }
   const leader=[...cars].sort((a,b)=>b[1].a-a[1].a)[0]
   if(leader[1].a>=tau*laps)finish([leader[0]])
 }
 function view(p,camera,yaw,pitch,zoom){
   const c=cars.get(p)
   const x=Math.sin(c.yaw-yaw),z=-Math.cos(c.yaw-yaw)
   camera.position.set(c.x-x*6.6*zoom,Math.max(1.7,(4.5+pitch*6)*zoom),c.z-z*6.6*zoom)
   camera.lookAt(c.x+x*4,1.2,c.z+z*4)
 }
 return {manual:true,update,view,cars,heading:'Laps / 3',status:()=>m.time<2.5?'Get ready!':'Steer · Jump brakes · Bolts refill boost'}
}
