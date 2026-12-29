import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'

const palette=[0xff625a,0xffb524,0x039596,0xfffded,0x9062db,0x439bdc,0xdc4775]
const axis=new Vec3(0,1,0)
const clamp=(v,n)=>Math.max(-n,Math.min(v,n))

// Precompute metre-based lane coordinates. Every approach has a stop
// line before the zebra crossing and a release point beyond the far curb.
function circuit(grid,left,right,top,bottom,reverse){
 const route=[]
 for(let i=left;i<right;i++)route.push(grid[top][i])
 for(let i=top;i<bottom;i++)route.push(grid[i][right])
 for(let i=right;i>left;i--)route.push(grid[bottom][i])
 for(let i=bottom;i>top;i--)route.push(grid[i][left])
 if(reverse)route.reverse()
 const path=new T.CurvePath(),gates=[]
 const direction=(a,b)=>new T.Vector2(b.x-a.x,b.z-a.z).normalize()
 const at=(a,u,d)=>new T.Vector2(a.x+u.x*d-u.y*1.94,a.z+u.y*d+u.x*1.94)
 let previous,first
 for(const [i,j] of route.entries()){
   const u=direction(route.at(i-1),j),v=direction(j,route[(i+1)%route.length])
   const start=at(j,u,-8.84),end=at(j,v,8.84)
   if(previous)path.add(new T.LineCurve(previous,start))
   else first=start
   const gate={j,axis:u.x?'x':'z',start:path.getLength()||0,turn:u.x!==v.x}
   if(gate.turn){
     const reach=8.84-1.94*(u.x*v.y-u.y*v.x)
     path.add(new T.CubicBezierCurve(start,start.clone().addScaledVector(u,reach*.66),
       end.clone().addScaledVector(v,-reach*.66),end))
   }else path.add(new T.LineCurve(start,end))
   gate.end=path.getLength();gates.push(gate)
   previous=end
 }
 path.add(new T.LineCurve(previous,first))
 return samples(path,gates)
}
function samples(path,gates){
 const length=path.getLength(),n=Math.ceil(length*3)
 const points=Array.from({length:n},(_,i)=>path.getPoint(i/n))
 return {length,gates,at(t){
   const f=(t%length)*n/length,i=Math.floor(f),p=points[i],q=points[(i+1)%n]
   return {x:p.x+(q.x-p.x)*(f-i),z:p.y+(q.y-p.y)*(f-i)}
 }}
}
// Short office shuttle between the waterfront and the port, with
// turnaround circles clear of the downtown travel stop and lifts.
function downtownLine(j){
 const path=new T.CurvePath(),gates=[]
 const point=(x,z)=>new T.Vector2(x,z)
 for(const dir of [1,-1]){
   const x=68+1.63*dir,z=dir===1?-48:-79,to=dir===1?-79:-48
   const start=point(x,j.z+dir*6),end=point(x,j.z-dir*6)
   path.add(new T.LineCurve(point(x,z),start))
   const gate={j,axis:'z',start:path.getLength()}
   path.add(new T.LineCurve(start,end))
   gate.end=path.getLength();gates.push(gate)
   const far=68-1.63*dir
   path.add(new T.LineCurve(end,point(x,to)))
   path.add(new T.CubicBezierCurve(point(x,to),point(x,to-dir*3.35),point(far,to-dir*3.35),point(far,to)))
 }
 return samples(path,gates)
}
export function streetTraffic({site,shuttle,box,cars,signals}){
 const fleet=[]
 let players=[]
 function add(track,y,seed){
   const id=fleet.length
   // Start on an open mid-block stretch. Avoid the crossing itself to
   // ensure that the first movement obeys its current signal.
   const gates=track.gates,gate=gates[seed%gates.length]
   const origin=gate.end+5+(id%3)*1.6,p=track.at(origin)
   const k=shuttle(p.x,p.z,0,false,palette[id%palette.length],'commuter')
   const lights=[]
   for(const s of [-1,1]){
     const lamp=box(k.g,0xff3034,s*.63,-.06,-1.69,.34,.22,.038)
     lamp.material=new T.MeshBasicMaterial({color:0xff414d})
     lights.push(lamp)
   }
   Object.assign(k,{id,track,origin,y,lights,rate:6.25+.41*(id%4)})
   fleet.push(k)
 }
 add(downtownLine(signals.downtown),0,1)
 function populate(d,grid){
   const r=d.xs.length-1,b=d.zs.length-1
   const loop=(a,c,f,g,reverse,seed)=>add(circuit(grid,a,c,f,g,reverse),d.y,seed)
   loop(0,r,0,b,false,0);loop(0,r,0,b,true,2)
   if(b>1){
     loop(0,1,0,b,false,2);loop(1,r,0,b,true,6)
     loop(0,r,0,2,true,1);loop(0,r,1,3,false,5)
     loop(0,r,2,b,true,3)
   }else{
     loop(0,Math.ceil(r/2),0,1,false,1)
     loop(Math.floor(r/2),r,0,1,true,3)
   }
 }
 function advance(k,dt){
   const {b,track,y}=k
   const here=track.at(k.travel),ahead=track.at(k.travel+.53)
   const dx=ahead.x-here.x,dz=ahead.z-here.z
   const yaw=Math.atan2(dx,dz)
   b.quaternion.setFromAxisAngle(axis,yaw)
   if(!dt){b.position.set(here.x,y+.78,here.z);b.velocity.setZero()}
   else b.velocity.set((here.x-b.position.x)/dt,0,(here.z-b.position.z)/dt)
   b.aabbNeedsUpdate=true
 }
 function reset(){
   players=[]
   for(const k of fleet){
     const {g,b}=k
     Object.assign(k,{travel:k.origin,speed:0,waiting:'',dwell:0,crossing:null,horn:0})
     advance(k,0)
     g.position.copy(b.position);g.quaternion.copy(b.quaternion)
     for(const m of k.lights)m.visible=false
   }
 }
 // Keep braking priority in registration order. Each slot points at a
 // live position, so only a change of band or count needs a new index.
 const bands=new Map(),slots=[]
 let count=0,dirty=false
 function register(q,width,reach,why){
   const slot=slots[count++]??={}
   const left=Math.floor((q.x-10)/20)
   if(slot.left!==left){slot.left=left;dirty=true}
   slot.q=q;slot.width=width;slot.reach=reach;slot.why=why
 }
 function rebuildBands(){
   for(const band of bands.values())band.count=0
   // A 10 m window overlaps at most two of these 20 m bands.
   for(const slot of slots)for(let side=0;side<2;side++){
     const i=slot.left+side
     let band=bands.get(i)
     if(!band){band={items:[],count:0};bands.set(i,band)}
     band.items[band.count++]=slot
   }
   dirty=false
 }
 function before(dt,time,walkers){
   count=0
   for(const p of players)if(!p.car&&!p.ride)register(p.pos,1.45,3.54,'Pedestrian')
   for(const w of walkers)if(w.g.visible)register(w.g.position,1.29,3.1,'Pedestrian')
   for(const k of fleet)if(k.part.hp)register(k.b.position,1.85,4.76,'Queue')
   for(const c of cars.fleet)if(c.b.world&&c.part.hp)register(c.b.position,1.94,4.67,'Obstacle')
   if(dirty||count!==slots.length){slots.length=count;rebuildBands()}
   for(const k of fleet)drive(k,dt,time)
 }
 function drive(k,dt,time){
   const {b,track}=k
   if(!k.part.hp){
     if(k.crossing)k.crossing.j.owner=null
     k.crossing=null;k.speed=0;b.velocity.setZero();return
   }
   const v=b.position
   const rush=(12+time/20)%24
   let target=k.rate*(rush<6||rush>22?.82:1),reason=''
   const brake=(s,why)=>{if(s<target){target=s;reason=why}}
   const ahead=track.at(k.travel+2.03)
   const road=site.height(ahead.x,ahead.z)
   if(!Number.isFinite(road)||Math.abs(road-k.y)>.49||!site.at(v.x,v.z)?.hp)brake(0,'Road closed')
   const look=track.at(k.travel+1.72),dx=(look.x-v.x)/1.72,dz=(look.z-v.z)/1.72
   const band=bands.get(Math.floor(v.x/20))
   for(let i=0;i<band.count;i++){
     const {q,width,reach,why}=band.items[i]
     const a=q.x-v.x,c=q.z-v.z
     if(Math.abs(a)>10||Math.abs(c)>10||Math.abs(q.y-v.y)>2.38)continue
     const fwd=dx*a+dz*c
     if(fwd<.3||Math.abs(a*dz-c*dx)>width)continue
     brake(Math.sqrt(17*Math.max(0,fwd-reach)),why)
   }
   let allowed=Infinity
   if(k.crossing){
     if(k.crossing.turn)brake(4.85,'')
   }else{
     const gate=track.gates.find(g=>g.start>=k.travel)||track.gates[0]
     const j=gate.j,delta=(gate.start-k.travel+track.length)%track.length
     if(delta<13){
       const aspect=gate.axis==='x'?j.xLight:j.zLight
       const stop=!j.live&&(j.full||j.single||j.major&&j.major!==gate.axis)
       const busy=j.owner&&j.owner!==k
       if(delta<.25&&k.speed<.31)k.dwell+=dt
       const red=j.live&&aspect!==2
       if(red||busy||stop&&k.dwell<.64){
         brake(Math.sqrt(14*delta),red?'Signal':busy?'Yield':'Stop sign')
       }else if(gate.turn)brake(4.85+delta*.4,'')
       if(delta<k.speed*dt+.13){
         if(red||busy||stop&&k.dwell<.64)brake(0,red?'Signal':busy?'Yield':'Stop sign')
         else if(target>0){
           j.owner=k;k.crossing=gate;k.dwell=0
           k.clearIn=delta+gate.end-gate.start
         }
       }
       if(!k.crossing)allowed=delta/dt
     }
   }
   k.waiting=reason
   k.horn=Math.max(0,k.horn-dt)
   if(!k.horn&&reason==='Obstacle'&&k.speed<.25){
     const driver=players.find(p=>p.car&&p.pos.distanceTo(v)<9)
     if(driver){sound('pop',.3,.57,driver.pan);k.horn=5.5}
   }
   const previous=k.speed
   k.speed+=clamp(target-k.speed,dt*(target<k.speed?13.5:3.8))
   k.speed=target===0?0:Math.min(k.speed,allowed)
   for(const light of k.lights)light.visible=k.speed<.5||k.speed<previous-.01
   k.travel+=k.speed*dt
   if(k.crossing&&(k.clearIn-=k.speed*dt)<=0){
     k.crossing.j.owner=null;k.crossing.j.pass++;k.crossing=null
   }
   k.travel%=track.length
   advance(k,dt)
 }
 function update(team,time,fx){
   players=team
   for(const k of fleet){
     if(!k.part.hp)continue
     const {b,g}=k
     g.position.copy(b.position);g.quaternion.copy(b.quaternion)
     k.driver.rotation.y=Math.sin(time*1.85+k.id)*.15
     // A pedestrian running into the lane after braking distance can
     // still be bumped. Contact is always local to the moving bumper.
     for(const p of team){
       if(p.car||p.disabled||p.holder||p.bumpWait||p.ride||k.speed<3.6||Math.abs(p.pos.y-b.position.y)>1.21)continue
       const local=b.pointToLocalFrame(p.pos)
       if(Math.abs(local.x)>1.45||local.z<1.53||local.z>2.27)continue
       p.releaseProps();p.fall(.45);p.doll.launch(b.velocity.x*1.25,4,b.velocity.z*1.25,3)
       p.bumpWait=.55;fx.burst(p.pos,'hit');sound('thump',.49,.87,p.pan)
     }
   }
 }
 return {fleet,populate,reset,update,before}
}
