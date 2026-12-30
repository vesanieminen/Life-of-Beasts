import * as C from 'cannon-es'
import {sound} from './audio.js'

const ivory=0xfffaeb,gold=0xffd835,ink=0x172b47

const ballRadius=.42,launchSpeed=14,pinHeight=.39

export function buildLanes(a,{panel,group,box,egg,cyl}){
 const {root}=a
 a.lanes=[]
 for(let i=0;i<4;i++){
   const x=(i-1.5)*5.7
   const c=[0xed3931,0x138ec9,0x8841de,0x27904a][i]
   panel(x,0,4.76,19,0xf5b972)
   box(root,ink,x,-.34,0,5.7,.4,18.9)
   for(let j=0;j<7;j++){
     box(root,0xe29b5d,x+(j-3)*.59,.01,0,.026,.015,18.64)
     box(root,ink,x+(j-3)*.59,.03,3-.16*Math.abs(j-3),.12,.025,.26)
   }
   box(root,c,x,.04,5.7,4.51,.04,.11)
   box(root,c,x,1.44,-9.41,5.62,3.8,.26)
   for(const s of [-1,1])box(root,i%2?0xb7ecf6:ivory,x+s*1.52,1.58,-9.25,.4,3.94,.08).rotation.z=s*.48
   for(let j=0;j<=i;j++)egg(root,gold,x+.49*(j-i/2),1.63,-9.12,.2)
   const ball=group(root,x,.51,5.99),pins=[]
   egg(ball,c,0,0,0,ballRadius)
   for(let j=0;j<3;j++)egg(ball,ink,Math.cos(j*2.1)*.12,.408,Math.sin(j*2.1)*.12,.048)
   for(let row=0;row<4;row++)for(let j=0;j<=row;j++){
     const px=x+(j-row/2)*.91,z=-4.25-row*.85
     const g=group(root,px,pinHeight,z)
     cyl(g,ivory,0,-.33,0,.129,.12)
     egg(g,ivory,0,.06,0,.246,.45,.246)
     cyl(g,ivory,0,.43,0,.13,.42)
     egg(g,ivory,0,.74,0,.16,.22,.16)
     for(const y of [.39,.5])cyl(g,0xe63c3e,0,y,0,.138,.06)
     pins.push({g,x:px,z})
   }
   const pointer=group(root,x,.09,5.35)
   box(pointer,ink,0,0,-1,.16,.06,2)
   for(const s of [-1,1])box(pointer,ink,s*.2,0,-1.84,.14,.06,.73).rotation.y=s*.67
   a.lanes.push({pins,x,ball,pointer})
 }
}

export function bowling({m,layout,world,roster,spawn,controls,finish,fx,actionKey}){
 const lanes=new Map(),bodies=[]
 function body(i,mass,shape){
   const b=new C.Body({mass,shape,linearDamping:.03,angularDamping:.12,collisionFilterGroup:1024<<i,collisionFilterMask:1|(1024<<i)})
   bodies.push(b);world.addBody(b);return b
 }
 function rack(lane,all){
   const p=lane.p
   for(const pin of lane.pins){
     if(!all&&!pin.g.visible)continue
     pin.g.visible=true
     if(!pin.b.world)world.addBody(pin.b)
     p.place(pin.b,pin.x,pinHeight,pin.z)
     pin.g.position.copy(pin.b.position);pin.g.rotation.set(0,0,0)
   }
   lane.ball.visible=true;lane.pointer.visible=true
   lane.elapsed=0;lane.rolling=false
   if(lane.b.world)world.removeBody(lane.b)
   lane.b.position.set(lane.x,1,6)
 }
 for(const lane of layout.lanes)lane.pointer.visible=false
 roster.forEach((p,i)=>{
   const model=layout.lanes[i],{x}=model
   // Catch flying pins against the padded wall. The ball drops into the
   // return just before it so it can't bounce through the rack twice.
   const wall=body(i,0,new C.Box(new C.Vec3(2.38,1.9,.13)))
   wall.position.set(x,1.44,-9.41);wall.aabbNeedsUpdate=true
   const lane={...model,p,frame:1,roll:1,fallen:0,
     b:body(i,24,new C.Sphere(ballRadius)),pins:model.pins.map(pin=>{
       // A narrow foot gives the pin a tipping edge. Hits on the belly and
       // head have leverage above its low centre of mass, including pin-to-pin.
       const b=body(i,.52)
       b.addShape(new C.Box(new C.Vec3(.105,.09,.105)),new C.Vec3(0,.09-pinHeight,0))
       b.addShape(new C.Sphere(.244),new C.Vec3(0,.08,0))
       b.addShape(new C.Sphere(.17),new C.Vec3(0,.75,0))
       b.updateMassProperties()
       b.addEventListener('collide',({body,contact})=>{
         if(body.collisionFilterGroup!==b.collisionFilterGroup||lane.elapsed<lane.nextClack)return
         const speed=Math.abs(contact.getImpactVelocityAlongNormal())
         if(speed<1)return
         lane.nextClack=lane.elapsed+.048
         sound('crate',Math.min(.52,speed*.08),body===lane.b?1.12:1.55,p.pan)
       })
       return {...pin,b}
     })}
   lanes.set(p,lane)
   spawn(p,x,7.86);rack(lane,true)
 })
 function settle(lane){
   const {p}=lane
   let count=0
   for(const pin of lane.pins){
     if(!pin.g.visible)continue
     const up=pin.b.quaternion.vmult(new C.Vec3(0,1,0))
     if(up.y>.72&&pin.b.position.y>pinHeight-.06&&Math.abs(pin.b.position.x-lane.x)<2.33&&pin.b.position.z> -9.18)continue
     pin.g.visible=false;world.removeBody(pin.b)
     count++
   }
   lane.fallen+=count
   const bonus=lane.fallen===10?lane.roll===1?5:2:0
   m.points[p.slot]+=count+bonus
   lane.note=bonus===5?'Strike! +15':bonus?'Spare! +'+(count+bonus):count?'+'+count+' pins':'Miss!'
   sound(count?'bell':'pop',.36,bonus?1.5:.92,p.pan)
   if(bonus)fx.burst(p.pos,'score',1.22)
   if(lane.roll===2||bonus){
     lane.frame++;lane.roll=1;lane.fallen=0
   }else lane.roll++
   lane.ball.visible=false;lane.pointer.visible=false
   if(lane.b.world)world.removeBody(lane.b)
   if(lane.frame>3){p.hint='Finished · '+m.points[p.slot];return}
   rack(lane,lane.roll===1)
 }
 function update(dt){
   for(const [p,lane] of lanes){
     if(lane.frame>3)continue
     lane.elapsed+=dt
     const input=controls.get(p),x=lane.x
     if(!lane.rolling){
       const angle=.186*Math.sin(lane.elapsed*2.35)
       const aim=11*Math.tan(angle)
       const offset=lane.roll===2?lane.pins.find(pin=>pin.g.visible).x-x:0
       const steer=p.cpu?Math.sign(offset+.12-(p.pos.x-x))*.48:input.x
       const px=Math.max(x-1.91,Math.min(x+1.91,p.pos.x+steer*3.35*dt))
       const pos=lane.ball.position
       pos.set(px,.47,5.52);lane.pointer.position.x=px;lane.pointer.rotation.y=-angle
       lane.px=px
       const cpuBowl=lane.elapsed>1.3&&Math.abs(aim+px-x-offset)<[.9,.45,.19][m.skill]
       if((p.cpu?cpuBowl:input.use)||lane.elapsed>=12){
         p.place(lane.b,px,.46,5.52);world.addBody(lane.b)
         const {velocity:v,angularVelocity:w}=lane.b
         v.set(Math.sin(angle)*launchSpeed,0,-Math.cos(angle)*launchSpeed)
         w.set(v.z/ballRadius,0,-v.x/ballRadius)
         lane.nextClack=0
         lane.rolling=true;lane.pointer.visible=false;lane.elapsed=0
         sound('swish',.4,.74,p.pan)
       }
     }
     p.hint='Frame '+lane.frame+'/3 · '+(lane.rolling?'Rolling…':lane.note&&lane.elapsed<1.3?lane.note:actionKey(p)+' · Bowl '+lane.roll+' · '+Math.ceil(12-lane.elapsed)+'s')
   }
   world.step(dt)
   for(const [p,lane] of lanes){
     const px=lane.px??lane.x
     p.place(p.core,px,.87,7.86);p.core.quaternion.setFromAxisAngle({x:0,y:1,z:0},Math.PI)
     for(const {b,side,arm} of p.limbs){
       p.place(b,px-side*(arm?.35:.17),arm?.71:.34,7.86)
       b.quaternion.copy(p.core.quaternion)
     }
     if(lane.frame>3)continue
     for(const pin of lane.pins)if(pin.g.visible){
       pin.g.position.copy(pin.b.position);pin.g.quaternion.copy(pin.b.quaternion)
     }
     if(!lane.rolling)continue
     const b=lane.b
     if(b.world&&(Math.abs(b.position.x-lane.x)>2.35||b.position.z< -8.78)){
       world.removeBody(b);lane.ball.visible=false
     }
     lane.ball.position.copy(b.position);lane.ball.quaternion.copy(b.quaternion)
     if(lane.elapsed>2.42)settle(lane)
   }
   if([...lanes.values()].every(l=>l.frame>3)){
     const max=Math.max(...m.points)
     finish(roster.filter(p=>m.points[p.slot]===max))
   }
 }
 function close(){
   for(const b of bodies)if(b.world)world.removeBody(b)
   for(const lane of layout.lanes){
     lane.ball.position.set(lane.x,.5,5.99);lane.ball.visible=true;lane.pointer.visible=true
     for(const pin of lane.pins){pin.g.position.set(pin.x,pinHeight,pin.z);pin.g.rotation.set(0,0,0);pin.g.visible=true}
   }
 }
 function view(p,camera,yaw,pitch,zoom){
   const {x,rolling,b}=lanes.get(p)
   const z=rolling?Math.max(-5,Math.min(5,b.position.z)):5
   camera.position.set(x+Math.sin(yaw)*6.84*zoom,Math.max(1.6,(6.65+pitch*7)*zoom),z+Math.cos(yaw)*6.84*zoom)
   camera.lookAt(x,.1,z-1.93)
 }
 return {manual:true,lanes,update,close,view,heading:'Pins',status:()=>'Move to aim · Bowl on the arrow'}
}
