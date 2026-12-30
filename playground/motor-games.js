import * as T from 'three'
import {raceRail} from './race-rails.js'
import {sound} from './audio.js'

export const motorGames={
 carts:{name:'Shopping carts',venue:'Checkout Chute',action:'Hop',
   blurb:'Race downhill through the produce aisle. Hit green speed strips and leap over fruit crates.',
   tip:'Steer left and right. Hop over boxes and rivals. Jump brakes. First cart to the checkers wins.'},
 derby:{name:'Demolition derby',venue:'Bumper Bowl',action:'Ram',
   blurb:'Crush rival cars and dodge the spinning bumpers. The last car running wins.',
   tip:'Drive forward or reverse. Jump brakes. Ram from the side for extra damage. Most armor wins on time.'}
}

const paint=[0xf14340,0x098ae8,0x8c4de9,0x24af58],ink=0x203451,white=0xfff8de,gold=0xffc72a,green=0x02c997
const clamp=T.MathUtils.clamp,turn=Math.PI*2,start=84,length=168,radius=14,armor=8
const center=s=>5*Math.sin(s*.097)*Math.sin(s*.042)
const height=s=>.16*(length-s)+1.4
const course=(s,lane=0)=>new T.Vector3(center(s)+lane,height(s),start-s)

// Consolidate repeated static pieces (stripes, rails and basket wires).
function instances(g){
 const sets=new Map()
 for(const mesh of g.children){
   const key=mesh.geometry
   if(!sets.has(key))sets.set(key,[])
   sets.get(key).push(mesh)
 }
 g.clear()
 for(const [geo,list] of sets){
   if(list.length<3){g.add(...list);continue}
   const group=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),list.length)
   list.forEach((m,i)=>{
     m.updateMatrix();group.setMatrixAt(i,m.matrix);group.setColorAt(i,m.material.color)
   })
   group.receiveShadow=group.castShadow=true;g.add(group)
 }
}
function chute(a,{box,group,egg,cyl}){
 const g=group(a.root)
 a.crates=[];a.strips=[]
 // Same centerline drives traffic, edge collision, and the continuous
 // sloping road mesh. Dummy bounds let the picker fit the track in 3D.
 const edges=[-6.3,-5.95,-5.84,5.84,5.95,6.3]
 const colors=[gold,white,0x406184,white,gold],geometry=new T.BufferGeometry(),v=[],c=[]
 for(let s=-6;s<length+8;s++){
   if(!(s%12)){
     const t=group(a.root)
     t.position.copy(course(s));t.piece={extras:[]}
     a.tiles.push({g:t,b:{},w:14,d:12})
   }
   for(let j=0;j<colors.length;j++){
     const tint=new T.Color(colors[j])
     for(const i of [0,1,2,2,1,3]){
       const p=course(s+(i>>1),edges[j+i%2])
       v.push(p.x,p.y,p.z);c.push(tint.r,tint.g,tint.b)
     }
   }
   for(const side of [-1,1]){
     const p=course(s+.5,side*6.28)
     if(s%4===0)box(g,white,p.x-side*4.29,p.y+.022,p.z,.11,.029,1.6).rotation.x=-.159
     if(s%12===0){
       const x=p.x+side*.66
       box(g,ink,x,p.y-2,p.z,.51,9,.51)
       box(g,(s+side)%3?0xff785c:green,x,p.y+2,p.z,.93,1.84,.22)
       box(g,white,x,p.y+2,p.z+.12,.57,.53,.06).rotation.z=Math.PI/4
       egg(g,gold,x,p.y+2.99,p.z,.33)
     }
   }
 }
 for(const side of [-1,1])raceRail(g,length+14,.13,.44,
   (i,edge)=>course(i-6,side*6.28+edge*.235),i=>((i-6)&2)?ink:gold,false)
 geometry.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(c,3));geometry.computeVertexNormals()
 const road=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 road.receiveShadow=true;a.root.add(road)
 for(const s of [1,length])for(let i=0;i<20;i++)for(let j=0;j<2;j++){
   const p=course(s+j*.6,(i-9.5)*.6)
   box(g,(j+i)%2?white:ink,p.x,p.y+.025,p.z,.6,.04,.6).rotation.x=-.159
 }
 for(let i=0;i<11;i++){
   const s=13+i*14,lane=[0,3,-3,0,-1.7,2,0,3,-3,2,0][i]
   for(const shift of i%4===3?[-3,3]:[lane]){
     const p=course(s,shift),w=i%4===3?3.2:4.2
     a.crates.push({s,x:p.x,w})
     const {x,y,z}=p
     box(g,0xb45328,x,y+.34,z,w,.73,1)
     for(const dy of [.18,.52])box(g,0xff9132,x,y+dy,z,w+.03,.24,1.04)
     for(let j=-1;j<2;j++)box(g,gold,x+j*(w/2-.16),y+.39,z,.17,.81,1.12)
     for(let j=-2;j<=2;j++)egg(g,[0xf04735,0x9de537,0xffc32b][(j+2+i)%3],x+j*w/5,y+.81,z,.24)
   }
   const p=course(s+6,lane>0?-2.8:2.8)
   a.strips.push({s:s+6,x:p.x})
   box(g,green,p.x,p.y+.02,p.z,2.88,.035,2.36).rotation.x=-.159
   for(const side of [-1,1])for(const dz of [-.54,.27]){
     box(g,white,p.x+side*.47,p.y+.06+dz*.16,p.z+dz,1.13,.034,.23).rotation.set(-.159,-side*.5,0)
   }
 }
 // The finish gantry is visible several bends before the line.
 const end=course(length)
 for(const side of [-1,1]){
   const x=end.x+side*6.2
   box(g,green,x,end.y+2.74,end.z,.42,5.48,.42)
   egg(g,gold,x,end.y+5.73,end.z,.57)
   for(let j=0;j<4;j++)box(g,white,x,end.y+.69+j*1.1,end.z,.46,.39,.46)
 }
 for(let i=0;i<20;i++)for(let row=0;row<2;row++)
   box(g,(i+row)%2?white:ink,end.x+(i-9.5)*.6,end.y+4.5+row*.6,end.z,.6,.6,.25)
 instances(g)
}
function bowl(a,{box,group,cyl,circle}){
 const g=group(a.root)
 const t=group(a.root);t.piece={extras:[]};a.tiles.push({g:t,b:{},w:28,d:28})
 cyl(g,ink,0,-.47,0,14.55,.93)
 cyl(g,0x46618a,0,0,0,radius,.06)
 for(const r of [2.7,7.8,13.55])circle(0,.05,0,r,r===7.8?gold:white,.06)
 raceRail(g,80,.33,.78,(i,edge)=>{
   const a=turn*(i-.5)/80,r=14.23+edge*.25
   return {x:r*Math.sin(a),z:r*Math.cos(a)}
 },i=>(i&2)?gold:ink)
 for(let i=0;i<80;i++){
   const a=turn*i/80,x=Math.sin(a),z=Math.cos(a)
   if(i%2)box(g,white,x*11,.038,z*11,.21,.03,.69).rotation.y=a+.48
 }
 a.bumpers=[]
 for(let i=0;i<4;i++){
   const angle=turn*(i+.35)/4
   const b=group(a.root,Math.sin(angle)*6,0,Math.cos(angle)*6)
   cyl(b,ink,0,.72,0,1.12,1.4)
   for(const y of [.23,1.11])cyl(b,0xf54552,0,y,0,1.23,.26)
   cyl(b,gold,0,1.43,0,.85,.11)
   for(const s of [-1,1])box(b,white,0,1.52,s*.38,.24,.14,.67).rotation.y=-.63
   a.bumpers.push(b)
 }
 instances(g)
}
function motor(root,{group,box,cyl},color,cart){
 const g=group(root),body=group(g),tires=[]
 const r=cart?.196:.42
 for(const s of [-1,1])for(const z of [-1,1]){
   const w=group(g,(cart?.59:.88)*s,r,z*(cart?.68:.79))
   cyl(w,ink,0,0,0,r,r).rotation.z=Math.PI/2
   cyl(w,white,s*r*.5,0,0,r*.59,.05).rotation.z=Math.PI/2
   box(w,color,s*(r*.5+.03),0,0,.038,r*.75,r*.24)
   tires.push(w)
 }
 if(cart){
   const chrome=0xb6d5e8
   box(body,color,0,.39,0,1.29,.17,1.67)
   for(const s of [-1,1]){
     box(body,color,s*.65,1.21,0,.1,.13,1.79)
     box(body,chrome,s*.59,.88,-.93,.077,.99,.077).rotation.x=-.31
     box(body,color,0,1.21,s*.858,1.36,.13,.1)
     for(let j=-3;j<=3;j++)box(body,chrome,.64*s,.81,.246*j,.054,.83,.044)
     for(let j=-2;j<=2;j++)box(body,chrome,.239*j,.81,.85*s,.058,.8,.049)
     box(body,chrome,s*.64,.83,0,.061,.061,1.71)
     box(body,chrome,0,.83,s*.852,1.28,.061,.061)
   }
   box(body,color,0,1.38,-1.08,1.47,.14,.15)
   box(body,white,0,.84,-.88,.79,.51,.06)
   for(let i=0;i<9;i++)box(body,ink,(i-4)*.078,.85,-.918,i%3?.04:.073,.35,.025)
 }else{
   box(body,ink,0,.5,0,1.68,.54,2.73,.12)
   box(body,color,0,.86,.06,1.81,.58,2.55,.19)
   box(body,ink,0,1.13,-.54,1.1,.64,.27)
   box(body,gold,0,.56,1.41,2.02,.41,.26,.1)
   for(const s of [-1,1]){
     box(body,white,s*.25,1.146,.85,.18,.036,.83)
     box(body,white,s*.56,.92,1.33,.35,.23,.12)
     box(body,0xff391e,s*.52,.89,-1.24,.47,.17,.11)
     box(body,ink,s*.89,.96,-.13,.18,.39,1)
     box(body,ink,s*.68,1.21,-.98,.12,.59,.16)
   }
   box(body,color,0,1.48,-1,2.16,.19,.59)
 }
 instances(body)
 const lamps=[]
 if(!cart)for(let i=0;i<armor;i++)
   lamps.push(box(g,i<3?0xff4933:i<6?gold:0x5dffc1,(i-3.5)*.196,1.59,-1,.14,.054,.4))
 const trail=group(g)
 for(const side of [-1,1])box(trail,cart?green:gold,side*.54,.5,-1.69,.2,.17,1.66)
 trail.visible=false
 return {g,trail,body,tires,r,lamps}
}
export function buildMotors(a,tools,id){
 const cart=id==='carts'
 if(cart)chute(a,tools)
 else bowl(a,tools)
 a.motors=paint.map((color,i)=>{
   const model=motor(a.root,tools,color,cart)
   resetModel(model,i)
   return model
 })
}
function resetModel({g,lamps,body,trail},i){
 const theta=i*turn/4
 if(!lamps.length)g.position.copy(course(0,(i-1.5)*2.22))
 else g.position.set(Math.sin(theta)*11,0,Math.cos(theta)*11)
 g.rotation.set(0,Math.PI+theta,0)
 g.visible=true;trail.visible=false;body.scale.y=1
 for(const lamp of lamps){lamp.visible=true;lamp.position.y=1.59}
}

const go=2.4
const wrapped=a=>Math.atan2(Math.sin(a),Math.cos(a))
const axis={x:0,y:1,z:0}

export function playMotors({m,layout,roster,spawn,controls,finish,fx,actionKey,knockOut}){
 const carts=m.mode==='carts',cars=new Map(),skill=m.skill
 const drivers=roster.map((p,i)=>{
   const theta=i*turn/roster.length
   const c={p,...layout.motors[p.slot],x:carts?(i-(roster.length-1)/2)*2.12:-Math.sin(theta)*11,
     z:carts?start:Math.cos(theta)*11,yaw:carts?0:theta,speed:0,vx:0,vz:0,hop:0,boost:0,
     brake:0,wait:0,flash:0,hp:armor,crashes:0}
   spawn(p,c.x,c.z)
   p.gearHands={[-1]:new T.Vector3(-.32,0,.49),1:new T.Vector3(.32,0,.49)}
   cars.set(p,c);position(c)
   return c
 })
 for(const model of layout.motors)model.g.visible=drivers.some(c=>c.g===model.g)
 function position(c){
   const {p,x,z,g,yaw}=c,y=carts?height(start-z)+c.hop:0
   g.position.set(x,y,z)
   const tilt=carts?.159:c.flash*Math.sin(m.time*32)*.18
   g.rotation.set(tilt,Math.PI-yaw,-c.vx*(carts?.012:0),'YXZ')
   c.body.scale.y=carts?1:.75+.25*c.hp/armor
   c.trail.visible=!!c.boost
   c.lamps.forEach((lamp,i)=>{lamp.visible=i<c.hp;lamp.position.y=1.59*c.body.scale.y})
   p.pos.set(x,y+(carts?1.27:1.04+c.body.scale.y*.24),z)
   p.core.quaternion.setFromAxisAngle(axis,Math.PI-yaw)
   for(const {arm,side,b} of p.limbs){
     const reach=arm?.4:.18,shift=-side*(arm?.35:.19)
     b.position.set(x+shift*Math.cos(yaw)+reach*Math.sin(yaw),p.pos.y-(arm?0:.58),z+shift*Math.sin(yaw)-reach*Math.cos(yaw))
     b.quaternion.copy(p.core.quaternion)
   }
   m.points[p.slot]=carts?Math.min(length,Math.floor(start-z)):c.hp
 }
 function hit(c,power){
   sound(carts?'crate':'thump',.49,.78,c.p.pan)
   fx.burst(c.p.pos,'hit',power)
   c.flash=.49;c.crashes++
 }
 function downhill(c,dt){
   const {p}=c,s=start-c.z,input=controls.get(p)
   let steer=input.x,use=input.use
   if(p.cpu){
     const next=layout.crates.find(k=>k.s>s)
     const strip=layout.strips.find(k=>k.s>s)
     let aim=center(s+4)+Math.sin(s*.11+p.slot)
     if(strip&&strip.s-s<5)aim=strip.x
     if(next&&next.s-s<6){
       if(!skill||c.wait)aim=center(s+4)+(next.x>center(next.s)?-3.1:3.1)
       else use=next.s-s<c.speed*(skill===2?.37:.25)&&!((next.s+p.slot)%4===0&&skill===1)
     }
     steer=(aim-c.x)*.66-c.vx*.052
   }
   if(use&&!c.wait){
     c.wait=1.6;c.lift=7
     sound('swish',.32,1.52,p.pan)
   }
   if(c.lift||c.hop){
     c.lift-=19*dt;c.hop=Math.max(0,c.hop+c.lift*dt)
     if(!c.hop){c.lift=0;sound('bounce',.24,.91,p.pan)}
   }
   const max=p.cpu?[8.5,10.4,11.8][skill]:12
   const target=c.brake?2:c.boost?17:max
   c.speed+=clamp(target-c.speed,-dt*(c.brake?24:7),dt*(c.boost?22:5.8))
   c.vx+=(clamp(steer,-1,1)*9-c.vx)*dt*(c.hop?4:9)
   c.x+=c.vx*dt;c.z-=c.speed*dt
   c.yaw=Math.atan2(c.vx,Math.max(7,c.speed))*.71
   // Resolve crossings once per cart. A missed jump must not keep
   // charging damage while a slow cart clears the same box.
   const crossed=k=>s<k.s&&start-c.z>=k.s
   for(const k of layout.crates)if(crossed(k)&&Math.abs(c.x-k.x)<k.w/2+.5&&c.hop<.87){
     c.speed*=.29;c.boost=0;hit(c,.65)
   }
   for(const k of layout.strips)if(crossed(k)&&Math.abs(c.x-k.x)<1.76&&c.hop<.23){
     c.boost=1.01;sound('whip',.28,1.2,p.pan)
   }
   const offset=c.x-center(start-c.z)
   if(Math.abs(offset)>5.49){
     c.x-=offset-Math.sign(offset)*5.49
     if(!c.flash&&c.speed>6){c.speed*=.67;hit(c,.35)}
     c.vx=-Math.sign(offset)*3.3
   }
 }
 function drive(c,dt){
   const {p}=c,input=controls.get(p)
   let steer=input.x,gas=-input.z,ram=input.use
   if(p.cpu){
     let target,range=Infinity
     for(const rival of drivers){
       if(rival===c||!rival.hp)continue
       const d=Math.hypot(rival.x-c.x,rival.z-c.z)
       if(d<range){target=rival;range=d}
     }
     if(!target)return
     const lead=[0,.14,.29][skill]
     const angle=Math.atan2(target.x+lead*target.vx-c.x,c.z-target.z-lead*target.vz)
     const error=wrapped(angle-c.yaw)
     steer=error*(1.9+skill*.48)
     gas=Math.abs(error)>1?.17:[.57,.82,1][skill]
     ram=range<6+skill*1.6&&Math.abs(error)<.28
   }
   if(ram&&!c.wait){
     c.wait=3.6;c.boost=.46;c.brake=0
     sound('whip',.43,.67,p.pan)
   }
   const f=Math.sin(c.yaw),h=-Math.cos(c.yaw),along=c.vx*f+c.vz*h
   c.yaw+=clamp(steer,-1,1)*dt*(c.boost?1.28:3.23)*(along< -1?-1:1)
   const grip=c.flash>.24?1.8:8
   const slip=(c.vx*h-c.vz*f)*(1-dt*grip)
   const goal=c.brake?0:c.boost?19:clamp(gas,-1,1)*(gas<0?7:12)
   const accel=dt*(c.brake?39:c.boost?58:c.flash>.25?8:19)
   c.speed=along+clamp(goal-along,-accel,accel)
   c.vx=f*c.speed+h*slip;c.vz=h*c.speed-f*slip
   c.x+=c.vx*dt;c.z+=c.vz*dt
   const d=Math.hypot(c.x,c.z)
   if(d>radius-1.22){
     const x=c.x/d,z=c.z/d,impact=c.vx*x+c.vz*z
     c.x=x*(radius-1.22);c.z=z*(radius-1.22)
     if(impact>0){c.vx-=x*impact*1.72;c.vz-=z*impact*1.72}
     if(impact>13)damage(c,1)
   }
   for(const b of layout.bumpers){
     if(!b.visible)continue
     const dx=c.x-b.position.x,dz=c.z-b.position.z,d=Math.hypot(dx,dz)
     if(d>=2.41)continue
     const x=dx/(d||1),z=dz/(d||1)
     c.x=b.position.x+x*2.41;c.z=b.position.z+z*2.41
     c.vx=x*11+z*6;c.vz=z*11-x*6
     damage(c,1)
   }
 }
 function damage(c,n){
   if(c.flash||!n||!c.hp)return
   hit(c,n*.42+.58);c.boost=0
   c.hp=Math.max(0,c.hp-n)
   if(!c.hp){
     knockOut(c.p)
     c.g.visible=false
     sound('crate',.65,.71,c.p.pan)
   }
 }
 function collide(a,b){
   const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),r=carts?1.47:2.55
   if(d>=r||Math.abs(a.hop-b.hop)>.83)return
   const x=d?dx/d:1,z=d?dz/d:0
   const gap=(r-d)*.5
   a.x-=x*gap;b.x+=x*gap
   if(carts){
     a.vx-=x*.77;b.vx+=x*.77
     if(Math.abs(z)>.6){
       const [back,front]=z<0?[a,b]:[b,a]
       if(back.speed>front.speed){
         const shove=(back.speed-front.speed)*.72
         back.speed-=shove;front.speed+=shove
       }
     }
     return
   }
   a.z-=z*gap;b.z+=z*gap
   const va=a.vx*x+a.vz*z,vb=-b.vx*x-b.vz*z
   if(va+vb<0)return
   const force=(va+vb)*.93
   a.vx-=x*force;a.vz-=z*force;b.vx+=x*force;b.vz+=z*force
   // Evaluate both hits before applying either, including simultaneous
   // final blows. A hard T-bone deals more damage than a glancing blow.
   const side=c=>Math.abs(x*Math.sin(c.yaw)-z*Math.cos(c.yaw))<.55
   const blow=(v,car,target)=>v<4?0:1+Number(!!car.boost)+Number(side(target))
   const toA=blow(vb,b,a),toB=blow(va,a,b)
   damage(a,toA);damage(b,toB)
 }
 function update(dt){
   const ready=m.time<go
   if(!carts)layout.bumpers.forEach((g,i)=>{
     // Keep every starting line equally clear of orbiting hazards.
     const count=drivers.length===3?3:4
     g.visible=i<count
     const angle=(i+.35)*turn/count+Math.max(0,m.time-go)*.43
     g.position.set(Math.sin(angle)*6,0,Math.cos(angle)*6)
     g.rotation.y=m.time*6
   })
   for(const c of drivers){
     if(!c.hp||ready)continue
     for(const k of ['brake','boost','flash','wait'])c[k]=Math.max(0,c[k]-dt)
     if(controls.get(c.p).jump)c.brake=.46
     if(carts)downhill(c,dt)
     else drive(c,dt)
     for(const tire of c.tires)tire.rotation.x+=dt*c.speed/c.r
   }
   for(let i=0;i<drivers.length;i++)for(let j=i+1;j<drivers.length;j++){
     const a=drivers[i],b=drivers[j]
     if(a.hp&&b.hp)collide(a,b)
   }
   for(const c of drivers){
     m.points[c.p.slot]=0
     if(!c.hp)continue
     position(c)
     const label=carts?'Hop':'Ram'
     c.p.hint=ready?'Ready… '+Math.ceil(go-m.time):c.boost?(carts?'Speed strip!':'Ram!'):
       c.wait?label+' in '+c.wait.toFixed(1)+'s':actionKey(c.p)+' · '+label
   }
   const alive=drivers.filter(c=>c.hp)
   if(!carts&&alive.length<=1)finish(alive.map(c=>c.p))
   if(carts&&drivers.some(c=>start-c.z>=length))timeout()
 }
 function timeout(){
   const value=c=>carts?-c.z:c.hp
   const best=Math.max(...drivers.map(value))
   finish(drivers.filter(c=>value(c)===best).map(c=>c.p))
 }
 function view(p,camera,yaw,pitch,zoom){
   const c=cars.get(p),a=(carts?c.yaw*.4:c.yaw)-yaw
   const x=Math.sin(a),z=-Math.cos(a)
   const y=carts?height(start-c.z)+c.hop*.48:0
   const reach=(carts?6.6:8.6)*zoom,lift=(carts?5.4:7.7)+pitch*5
   camera.position.set(c.x-x*reach,y+lift*zoom,c.z-z*reach)
   camera.lookAt(c.x+x*3.4,y+(carts?.75:.93),c.z+z*3.4)
 }
 function close(){
   for(const {p} of drivers)p.gearHands=null
   layout.motors.forEach(resetModel)
   for(const b of layout.bumpers||[])b.visible=true
 }
 return {manual:true,cars,update,view,timeout,close,heading:carts?'Meters / '+length:'Armor / '+armor,
   status:()=>m.time<go?'Get ready!':carts?'Steer · Hop over crates · Green arrows boost':'Ram rivals · Dodge red bumpers · Most armor wins'}
}
