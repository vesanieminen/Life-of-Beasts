import {skyRoute} from './clouds.js'
import * as T from 'three'
import {Body,Box,Vec3} from 'cannon-es'
import {sound} from './audio.js'

// One continuous neighborhood. Its colliders live in the same Cannon world
// as the players. Batch the fixed scenery by geometry to keep four views cheap.
export function createBay({scene,world,body,group,box,egg,cyl,mesh,props}){
 const root=group(scene),start=world.bodies.length
 const cream=0xfff1cc,white=0xfffdf5,ink=0x203759,sea=0x008f9c,red=0xf75248,
   gold=0xffc239,wood=0xb3673e,grass=0x83ce63,sand=0xffdb91,road=0x71819b
 const blocks=[],batches=new Map(),land=[],buildings=[],pads=[],stars=[],cargo=[],clerks=[]
 const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,10,7),pole=new T.CylinderGeometry(1,1,1,12)
 const dummy=new T.Object3D()
 function add(geo,c,x,y,z,w,h,d,angle=0,tilt=0){
   if(!batches.has(geo))batches.set(geo,[])
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,tilt)
   dummy.updateMatrix()
   batches.get(geo).push([dummy.matrix.clone(),new T.Color(c)])
 }
 const block=(...args)=>add(cube,...args)
 const ball=(c,x,y,z,r,h=r,d=r)=>add(round,c,x,y,z,r,h,d)
 const post=(c,x,y,z,r,h)=>add(pole,c,x,y,z,r,h,r)
 function solid(x,y,z,w,h,d){
   body(0,x,y,z,w,h,d)
   blocks.push(new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d)))
 }
 function floor(x,z,w,d,c){
   land.push({x,z,w,d,c})
   block(c,x,-.62,z,w,1.24,d)
   body(0,x,-.62,z,w,1.24,d)
 }
 function deck(x,z,w,d){
   floor(x,z,w,d,wood)
   for(let i=0;i<d;i++)block(i%2?0xe8a361:0xf1b672,x,.008,z-d/2+i+.5,w,.03,.974)
   for(let s of [-1,1])for(let i=1;i<d;i+=4){
     post(wood,x+s*(w/2-.2),-.18,z-d/2+i,.21,1.9)
     post(cream,x+s*(w/2-.2),.75,z-d/2+i,.24,.21)
   }
 }
 function sign(title,x,y,z,w,c){
   const el=document.createElement('canvas')
   el.width=512;el.height=96
   const ctx=el.getContext('2d')
   ctx.fillStyle='#'+c.toString(16).padStart(6,'0')
   ctx.fillRect(0,0,512,96);ctx.fillStyle='white';ctx.textAlign='center'
   ctx.font='900 62px sans-serif';ctx.fillText(title,256,70,485)
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
   const board=new T.Mesh(new T.PlaneGeometry(w,w*96/512),new T.MeshBasicMaterial({map}))
   board.position.set(x,y,z);root.add(board)
 }
 function tree(x,z,s=1){
   post(wood,x,1.23*s,z,.26*s,2.46*s)
   solid(x,1.4*s,z,.5*s,2.8*s,.5*s)
   for(const [dx,y,c] of [[-.7,2.6,0x24ad65],[.72,2.9,0x47c963],[0,3.8,0x86d450]])
     ball(c,x+dx*s,y*s,z,1.23*s,1.46*s,1.28*s)
   for(let i=-1;i<=1;i++)ball(i?gold:red,x+i*.57*s,(3+i*i*.49)*s,z+1.16*s,.14*s)
 }
 function lamp(x,z){
   post(ink,x,1.8,z,.09,3.6);post(ink,x,.3,z,.18,.6)
   solid(x,1.8,z,.2,3.6,.2)
   ball(cream,x,3.75,z,.36,.49,.36);post(ink,x,4.14,z,.42,.13)
 }
 function counter(x,z,color){
   block(wood,x,.52,z,2.1,1.04,1.46);block(cream,x,1.06,z+.29,2.22,.13,.92)
   block(color,x,.68,z+.74,1.76,.35,.04)
   solid(x,.58,z,2.12,1.16,1.5)
   const face=group(root,x,1.65,z-.26)
   const skin=0xffb624
   egg(face,color,0,-.63,0,.4,.47,.33)
   egg(face,skin,0,0,0,.49,.48,.47)
   for(const s of [-1,1]){
     egg(face,ink,s*.18,.02,.435,.047,.085,.025)
     egg(face,skin,s*.38,-.47,.36,.13)
   }
   egg(face,ink,0,-.12,.45,.11,.058,.018)
   cyl(face,color,0,.32,0,.53,.2,.44)
   egg(face,color,0,.38,0,.46,.23,.46)
   egg(face,color,0,.27,.39,.45,.052,.32)
   egg(face,white,0,.4,.45,.105)
   clerks.push(face)
 }
 function house(x,z,w,d,h,c,roof,name='',open=false){
   const front=z+d/2,back=z-d/2
   buildings.push({x,z,w,d,c:roof})
   function wall(a,b,width,depth){
     block(c,a,h/2,b,width,h,depth);solid(a,h/2,b,width,h,depth)
   }
   if(open){
     wall(x,back+.2,w,.4)
     for(const s of [-1,1]){
       wall(x+s*(w/2-.2),z,.4,d)
       for(let i=0;i<3;i++)block(wood,x+s*(w/2-1),.6+i*.8,z,1.3,.14,d-2)
       for(let i=0;i<4;i++)block(i%2?gold:red,x+s*(w/2-1),1.78,z+i-1.6,.68,.58,.68)
     }
     block(cream,x,.014,z,w,.03,d)
     block(ink,x,1.5,back+.44,w*.45,1.7,.12)
     sign('TUMBLE BAY',x,1.55,back+.52,w*.42,sea)
   }else{
     wall(x,z,w,d)
     block(cream,x,.26,z,w+.14,.52,d+.14)
     block(white,x,1.38,front+.04,1.94,2.76,.18)
     block(roof,x,1.31,front+.14,1.65,2.62,.12)
     block(0x75dbea,x,1.95,front+.22,1.15,.84,.04)
     ball(gold,x+.55,1.1,front+.24,.11)
     for(const s of [-1,1]){
       const a=x+s*w*.31
       for(let y=1.84;y<h-1;y+=3){
         block(white,a,y,front+.06,1.94,1.94,.18)
         block(0x409eca,a,y,front+.16,1.64,1.64,.1)
         block(0x8be4f3,a,y+.35,front+.22,1.59,.78,.05)
         block(cream,a,y,front+.26,.12,1.72,.05)
         block(cream,a,y-.96,front+.24,2.16,.19,.39)
         for(let k=-1;k<=1;k++){
           block(cream,x+s*(w/2+.03),y,z+k*d*.29,.14,1.92,1.65)
           block(0x48a6cc,x+s*(w/2+.11),y,z+k*d*.29,.08,1.62,1.33)
         }
         block(cream,a,y,back-.08,2,1.88,.18)
         block(0x58bee1,a,y,back-.18,1.73,1.6,.08)
       }
     }
   }
   solid(x,h+.22,z,w+.65,.44,d+.65)
   block(cream,x,h,z,w+.78,.3,d+.78)
   block(roof,x,h+.29,z,w+.68,.3,d+.68)
   if(!name){
     block(roof,x,h+.73,z,w-.46,.67,d-.56)
     solid(x,h+.76,z,w-.46,.64,d-.56)
     block(c,x-w*.24,h+1.4,z-.87,1,1.6,1)
     block(cream,x-w*.24,h+2.25,z-.87,1.24,.23,1.24)
   }else{
     for(let i=0;i<13;i++){
       const a=x+(i-6)*w/13
       block(i%2?white:roof,a,h-.37,front+.72,w/13,.17,1.6)
       block(i%2?white:roof,a,h-.59,front+1.46,w/13,.47,.12)
     }
     block(cream,x,h+.83,front+.34,6.45,1.45,.31)
     sign(name,x,h+.83,front+.51,6.18,ink)
   }
 }
 // The promenade, loop road and side streets are flush with the ground.
 floor(0,-3,88,62,grass)
 block(sand,0,.005,21,88,.018,14)
 block(0xffedb5,0,.018,14,88,.019,3.6)
 for(const [x,z,w,d] of [[0,0,74,7],[0,-21,68,6],[0,1.5,7,27],[-33,-4,6,36],[33,-4,6,36]]){
   block(0xcfd4d8,x,.014,z,w+2.6,.02,d+2.6)
 }
 const streets=[[0,0,72,7],[0,-21,68,6],[0,1.5,7,27],[-33,-4,6,36],[33,-4,6,36]]
 for(const [x,z,w,d] of streets){
   block(road,x,.031,z,w,.012,d)
   for(let i=-Math.max(w,d)/2+1;i<Math.max(w,d)/2;i+=3){
     const a=x+(w>d?i:0),b=z+(w>d?0:i)
     if(Math.abs(b)<4&&(Math.abs(a)<5||Math.abs(a)>29))continue
     block(cream,a,.047,b,w>d?1.55:.13,.012,w>d?.13:1.55)
   }
 }
 for(const z of [-3,3])for(let i=-4;i<=4;i++)block(white,i*.77,.048,z,.47,.01,1.36)
 for(const [x,z] of [[5,5],[-5,5],[5,-5],[-5,-5],[-28,5],[28,5],[-28,-17],[28,-17]])lamp(x,z)
 for(const x of [-18,18]){
   block(cream,x,.014,8.5,5,.023,9.44)
   block(cream,x,.014,-6.8,4.8,.023,5.25)
 }
 for(let i=-5;i<=5;i++){
   block(0xf8ba70,i*1.14,.026,19.5,1.09,.028,9)
   for(let j=0;j<2;j++)post(0xcc8d54,i*1.14,.05,15.4+8.2*j,.042,.012)
 }
 for(let i=0;i<105;i++){
   const x=43*Math.cos(i*13.9),z=16+11*Math.abs(Math.sin(i*3.1))
   if(Math.abs(x)>6.7)ball(i%2?0xf9bf7e:cream,x,.02,z,.06+i%4*.06,.047,.09)
 }
 house(0,-13,10,7,4.3,0xffdca2,red,'RESCUE',true)
 for(const x of [-4,4]){
   block(red,x,1.6,-9.41,.7,.23,.12);block(red,x,1.6,-9.41,.23,.72,.12)
 }
 house(-18,-11,11,8,4,0xffbc47,sea,'MARKET',true)
 for(const s of [-1,1])for(let i=0;i<12;i++)
   ball([red,gold,grass][i%3],-18+s*(3.28+(i%3)*.33),.93,-6.8+Math.floor(i/3)*.34,.22)
 for(const s of [-1,1]){
   block(wood,-18+s*3.6,.44,-6.34,1.78,.85,1.58)
   solid(-18+s*3.6,.44,-6.34,1.78,.85,1.58)
 }
 house(18,8.5,10,7,3.9,0x90e7dd,0x137cb3,'SURF CLUB',true)
 house(18,-12,11,7,4,0xf5a083,0x9b4951,'GARAGE',true)
 counter(2,-12,red);counter(-16,-11,sea);counter(16,8,0x137cb3);counter(19.8,-13,ink)
 house(-18,8.3,9,6.5,4,0xffec94,0x2aaeac)
 const paint=[0xff9f73,0x8fe7cb,0xf5c673,0xf89aaa,0x9bc7ff,0xffe6a2]
 for(let i=0;i<6;i++)house(-36+i*12,-29,8,6,4+(i%3)*1.5,paint[i],[red,sea,ink][i%3])
 for(const s of [-1,1])for(let i=0;i<3;i++)house(s*40,-17+i*12,6,7,4+i,paint[i+1],[sea,red,ink][i])
 for(const [x,z] of [[-26,9],[-28,-9],[-10,-13],[9,-14],[27,-10],[27,10],[9,9],[-9,9],[-40,18],[39,19],[-11,22],[12,21],[-25,-28],[7,-29],[17,-27],[-6,-27],[-42,-27]])tree(x,z,1+(x*x%7)*.07)
 for(let i=0;i<90;i++){
   const x=41*Math.sin(i*37),z=-13+5*Math.sin(i*29)
   if(Math.abs(x)<6||Math.abs(x)>29||Math.abs(Math.abs(x)-18)<6)continue
   ball(i%2?gold:white,x,.16,z,.13)
 }
 // South docks and a walkable lighthouse island across the footbridge.
 deck(-21,36,9,16);deck(23,35,7,14);deck(0,32,8,8)
 // Five seconds alongside each dock, nine seconds underway. A kinematic
 // hull carries loose cargo and provides the floor velocity for walkers.
 const ferry=group(root),hull=body(0,16.5,-.35,38.85,5.96,.7,4.9)
 hull.type=Body.KINEMATIC;hull.updateMassProperties()
 box(ferry,sea,0,-.52,0,5.96,.89,4.88,.18)
 box(ferry,cream,0,-.09,0,5.96,.18,4.9,.05)
 for(let i=-4;i<=4;i++)box(ferry,i%2?0xe4a15f:0xf3b772,0,.006,i*.42,5.91,.013,.412)
 for(const s of [-1,1]){
   for(let i=-2;i<=2;i++){
     cyl(ferry,ink,i,.35,s*2.28,.062,.76)
     if(i!==0)mesh(ferry,new T.TorusGeometry(.24,.09,7,16),ink,i,-.39,s*2.5)
   }
   box(ferry,red,0,.74,s*2.28,5,.13,.16,.05)
   hull.addShape(new Box(new Vec3(2.5,.4,.09)),new Vec3(0,.75,s*2.28))
 }
 cyl(ferry,ink,-2,1.23,-2.28,.048,2.38)
 box(ferry,gold,-1.55,2.15,-2.28,.9,.51,.055)
 function sail(dt){
   const next=(time+dt)%28
   const u=T.MathUtils.clamp((next%14-5)/9,0,1)
   const x=1.5+(next<14?15:-15)*Math.cos(Math.PI*u)
   hull.velocity.x=(x-hull.position.x)/dt
 }
 deck(12,-39,5,10);floor(12,-50,17,12,grass)
 for(let i=0;i<6;i++)post(i%2?red:cream,12,1+i*2,-51,2.35-i*.16,2)
 solid(12,6,-51,3.6,12,3.6)
 post(ink,12,12,-51,2.32,.62);post(gold,12,13,-51,1.44,1.7);post(red,12,14,-51,1.86,.48)
 ball(red,12,14.14,-51,1.61,.91,1.61)
 block(ink,12,1.35,-48.7,1.46,2.7,.17);tree(6,-48);tree(18,-52)
 for(const [x,z] of [[-32,21],[-17,18],[18,23],[34,21]]){
   post(wood,x,1.4,z,.08,2.8)
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5
     ball(i%2?white:x>0?red:sea,x+1.04*Math.sin(a),2.6,z+1.04*Math.cos(a),.84,.32,.84)
   }
   ball(cream,x,2.85,z,1.12,.34,1.12)
   block(x>0?red:sea,x,.04,z+1.28,1.48,.06,2.6)
 }
 for(const [x,z] of [[-12,7],[12,-12],[-24,-27],[25,10]]){
   pads.push({x,z})
   post(ink,x,.12,z,1.78,.24);post(gold,x,.255,z,1.64,.05);post(sea,x,.29,z,1.4,.05)
   for(const s of [-1,1])block(white,x+s*.39,.325,z,.99,.04,.29,-s*.59)
 }
 // Small moored sailboats and offshore hills.
 for(let i=0;i<15;i++){
   const x=i<8?(i%2?1:-1)*51:(i-11)*12,z=i<8?-30+i*9:47+3*(i%3)
   ball(i%2?red:sea,x,-.7,z,2.7,.77,1.15);post(wood,x,1.86,z,.082,4.4)
   for(let j=0;j<8;j++)block(white,x+.16+(8-j)*.13,.6+j*.4,z,(8-j)*.26,.42,.09)
 }
 for(let i=0;i<28;i++){
   const a=i*Math.PI/14,x=67*Math.cos(a),z=69*Math.sin(a)
   ball(0x40b18d,x,-2,z,7,5+i%9,8)
   ball(0x8bda79,x,1+i%9*.6,z,6,3+i%9*.39,6)
 }
 for(const [geo,list] of batches){
   const material=new T.MeshStandardMaterial({roughness:.84})
   const instances=new T.InstancedMesh(geo,material,list.length)
   list.forEach(([matrix,color],i)=>{instances.setMatrixAt(i,matrix);instances.setColorAt(i,color)})
   instances.receiveShadow=instances.castShadow=true;root.add(instances)
 }
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
   const a=Math.PI*i/5,r=i%2?.28:.52
   shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 shape.closePath()
 const starGeo=new T.ExtrudeGeometry(shape,{depth:.085,bevelSegments:2,bevelSize:.038,bevelThickness:.045})
 for(const [x,y,z] of [[0,1.2,6],[-9,1,0],[9,1,0],[0,1,-14],[-20,1,-10],[19,1,9],[-17,6.2,8],[18,5.6,-12],[-21,1,42],[23,1,40],[33,1,-21],[-33,1,-21],[12,1,-39],[12,1,-46],[0,1,34]]){
   const m=mesh(root,starGeo,0xffca17,x,y,z)
   stars.push({m,x,y,z})
 }
 function loose(g,b,x,z){cargo.push({g,b,x,z});return b}
 for(const [x,z,index] of [[-6,17,0],[31,23,1],[-32,15,2],[15,-11,3],[21,-10,3],[-20,36,3]]){
   const ball=index<3
   const g=props[index].g.clone();root.add(g)
   loose(g,body(ball?.8:2,x,.6,z,...(ball?[.46]:[1,1,1])),x,z)
 }
 const stops=[
   {x:0,z:14,name:'Promenade'},{x:0,z:-7,name:'Rescue'},
   {x:-18,z:-5,name:'Market'},{x:18,z:14,name:'Surf Club'},
   {x:23,z:38,name:'East Dock'},{x:-21,z:38,name:'West Dock'}
 ]
 const parcel=group(root)
 box(parcel,0xffa517,0,0,0,1,.97,1,.085)
 box(parcel,cream,0,0,0,.21,1.01,1.015)
 box(parcel,cream,0,0,0,1.015,1.01,.21)
 for(const s of [-1,1]){
   box(parcel,ink,.24,.08,s*.51,.32,.23,.027,.01)
   box(parcel,white,.24,.11,s*.534,.2,.04,.02)
 }
 const item=loose(parcel,body(1.3,0,.56,14,1,1,1),0,14)
 const goal=group(root)
 const ring=mesh(goal,new T.RingGeometry(1.75,2,56),0x00d7b4,0,.075,0)
 ring.rotation.x=-Math.PI/2
 const pointer=group(root)
 const tip=mesh(pointer,new T.ConeGeometry(.37,.58,5),gold,0,0,0);tip.rotation.z=Math.PI
 box(pointer,cream,0,.41,0,.34,.34,.34,.05)
 const clouds=skyRoute(root,(x,y,z,w,h,d)=>body(0,x,y,z,w,h,d),51,(x,z,i)=>Math.abs(x)>39?2.45+i%2:4.9+i%3,40)
 const bodies=world.bodies.slice(start)
 function mount(on){
   root.visible=on
   for(const b of bodies){
     if(on&&!b.world)world.addBody(b)
     if(!on&&b.world)world.removeBody(b)
   }
 }
 mount(false)
 let deliveries=0,collected=0,time=0,held=false,picked=false
 const origin=()=>stops[deliveries%stops.length],destination=()=>stops[(deliveries+1)%stops.length]
 function recall(place){
   if(held)return
   const s=origin()
   place(item,s.x,.58,s.z);item.cooldown=0;picked=false
   const t=destination()
   goal.position.set(t.x,0,t.z)
 }
 function reset(place){
   deliveries=collected=time=0;held=false
   place(hull,16.5,-.35,38.85)
   stars.forEach(({m})=>m.visible=true)
   for(const {b,x,z} of cargo){place(b,x,.56,z);b.cooldown=0}
   recall(place)
 }
 function update(players,dt,fx,announce){
   time+=dt
   for(const p of players){
     if(p.disabled||p.holder)continue
     for(const {x,z} of pads){
       if(p.pos.y>.68&&p.pos.y<1.17&&p.core.velocity.y<1&&Math.hypot(p.pos.x-x,p.pos.z-z)<1.64){
         p.core.velocity.y=15.8
         fx.burst({x,y:.34,z},'wind',1.8);sound('bounce',.35,.76,p.pan)
       }
     }
   }
   for(const {x,y,z,m} of stars){
     if(!m.visible)continue
     for(const p of players){
       if(Math.hypot(x-p.pos.x,z-p.pos.z,y-p.pos.y)>.99||p.pos.y<0)continue
       m.visible=false;collected++;fx.burst(m.position,'score');sound('bell',.24,1.38,p.pan)
       if(collected===stars.length)announce('All '+collected+' stars found!')
       break
     }
   }
   held=players.some(p=>p.limbs.some(l=>l.item===item))
   if(held)picked=true
   const t=destination(),v=item.position
   if(v.y<-1.05&&!held){recall(players[0].place);announce('Parcel returned to '+origin().name)}
   if(picked&&!held&&v.y<1.3&&v.y>.22&&Math.hypot(t.x-v.x,t.z-v.z)<2&&item.velocity.length()<2.3){
     fx.burst(v,'score',1.6);sound('bell',.36)
     announce(t.name+' delivered!  +25 coins')
     deliveries++;recall(players[0].place)
   }
 }
 function pose(players){
   ferry.position.set(hull.position.x,0,hull.position.z)
   for(const clerk of clerks){
     const v=clerk.position
     let closest=10,angle=0
     for(const {pos} of players){
       const d=Math.hypot(pos.x-v.x,pos.z-v.z)
       if(pos.z>v.z&&d<closest){closest=d;angle=Math.atan2(pos.x-v.x,pos.z-v.z)}
     }
     clerk.rotation.y=T.MathUtils.clamp(angle,-.84,.84)
     clerk.position.y=1.65+.045*Math.sin(time*3+v.x)
   }
   for(const {m,y,x} of stars)if(m.visible){m.rotation.y=time*2+x;m.position.y=y+.13*Math.sin(time*3+x)}
   const t=target()
   pointer.position.set(t.x,(held?2.45:t.y+1.38)+.16*Math.sin(time*4),t.z)
   tip.material=held?ring.material:parcelMarker
 }
 const parcelMarker=tip.material
 function target(){return held?destination():item.position}
 function cameraDistance(aim,dir,dist){
   const ray=new T.Ray(aim,dir),hit=new T.Vector3()
   for(const box of blocks)if(ray.intersectBox(box,hit))dist=Math.min(dist,Math.max(.66,hit.distanceTo(aim)-.22))
   return dist
 }
 function radar(c,large=false){
   c.fillStyle='#208eb0';c.fillRect(0,0,240,240)
   c.translate(120,131);c.scale(2,2)
   for(const {x,z,w,d,c:color} of land.concat(buildings)){
     c.fillStyle='#'+color.toString(16).padStart(6,'0');c.fillRect(x-w/2,z-d/2,w,d)
   }
   c.fillStyle='#809ba3'
   for(const [x,z,w,d] of streets)c.fillRect(x-w/2,z-d/2,w,d)
   c.fillStyle='#ffdd75'
   for(const {x,z} of pads)c.fillRect(x-1.6,z-1.6,3.2,3.2)
   c.fillStyle='#fffef4';c.fillRect(hull.position.x-3,hull.position.z-2.5,6,5)
   const dot=(p,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(p.x,p.z,r,0,Math.PI*2);c.fill()}
   for(const {x,z,m} of stars)if(m.visible){
     if(large){
       c.font='bold 4.5px sans-serif';c.textAlign='center'
       c.lineWidth=.6;c.strokeStyle='#905417';c.fillStyle='#ffed60'
       c.strokeText('★',x,z+1.6);c.fillText('★',x,z+1.6)
     }else dot({x,z},1.35,'#fff6b0')
   }
   const t=target()
   dot(t,3.9,'#213558');dot(t,2.85,held?'#00ffda':'#ffb314')
 }
 function map(canvas,players){
   const c=canvas.getContext('2d')
   c.setTransform(canvas.width/240,0,0,canvas.height/240,0,0)
   radar(c,true)
   const destinationPoint=destination()
   c.beginPath();c.arc(destinationPoint.x,destinationPoint.z,2.45,0,Math.PI*2)
   c.lineWidth=.93;c.strokeStyle='#00ffda';c.stroke()
   c.font='bold 3.3px sans-serif';c.textAlign='center';c.lineJoin='round'
   function label(text,x,z){
     c.lineWidth=1.35;c.strokeStyle='#143354';c.fillStyle='white'
     c.strokeText(text,x,z);c.fillText(text,x,z)
   }
   for(const [text,x,z] of [['Lighthouse',12,-58],['Garage',18,-15],['Market',-18,-14],
     ['Rescue',0,-16],['Surf Club',18,7],['Promenade',-17,20],['East Dock',25,48],
     ['West Dock',-23,48],['Ferry',1,46],['N ↑',-50,-55]]){
     label(text,x,z)
   }
   for(const p of players){
     c.fillStyle=p.color;c.strokeStyle='white';c.lineWidth=.42
     c.beginPath();c.arc(p.pos.x,p.pos.z,1.66,0,Math.PI*2);c.fill();c.stroke()
     label('P'+(p.slot+1),p.pos.x,p.pos.z-2.65)
   }
   return origin().name+'  →  '+destination().name
 }
 return {clouds,mount,reset,update,pose,cargo,item,recall,cameraDistance,radar,map,sail,hull,
   get held(){return held},
   get score(){return collected+' / '+stars.length+'  ★　'+deliveries*25+' coins'},
   get job(){return held?'Drop in the ring at '+destination().name:'Pick up the parcel'},
   distance(p){const t=target();return Math.round(Math.hypot(t.x-p.pos.x,t.z-p.pos.z))}
 }
}
