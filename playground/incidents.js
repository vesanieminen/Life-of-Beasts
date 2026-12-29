import {AABB} from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'
import {unlink} from './combat.js'

export function incidents({root,world,site,solid,block,post,group,egg,wreck}){
 const barrels=[],blasts=[],alerts=[],fires=new Map(),pool=[]
 for(const [x,z] of [[-54,-9],[-64, -5],[60,-9],[-25,8.4]]){
   for(let i=0;i<3;i++){
     const a=x+(i%2)*.94,d=z+i*1.52
     const drum=solid('fuel drum',a,.71,d,1,1.42,1,'metal',2)
     barrels.push(drum)
     post(0xee312f,a,.71,d,.52,1.42)
     for(const y of [.13,1.29])post(0x263e60,a,y,d,.55,.13)
     post(0xffbe30,a,.72,d,.531,.48)
     for(const s of [-1,1]){
       block(0x233d57,a,.8,d+s*.54,.089,.2,.04)
       block(0x233d57,a,.61,d+s*.54,.089,.062,.04)
     }
   }
   for(let i=0;i<3;i++){
     const a=x+(x>0?1:-1)*(2+i*1.63)
     solid('packing pallet',a,.49,z,1.32,.98,1.32,'wood',4)
     for(let j=0;j<4;j++)block(0xd48b49,a,.13+j*.24,z,1.32,.207,1.32)
     for(const s of [-1,1])block(0xffca5f,a+s*.37,.5,z,.1,1,1.37)
   }
 }
 function visual(){
   const g=group(root)
   egg(g,0xff6530,-.16,.41,0,.33,.79,.37)
   egg(g,0xffb521,.23,.22,.07,.29,.71,.29)
   egg(g,0xffe569,0,.11,.21,.31,.52,.28)
   egg(g,0x596275,.07,1.65,-.13,.34,.39,.39)
   return g
 }
 function remove(part){
   const f=fires.get(part)
   if(f){f.g.visible=false;pool.push(f.g);fires.delete(part)}
 }
 function ignite(part,hops){
   if(!part?.hp||part.floor||part.material!=='wood'||fires.has(part)||fires.size>=16)return
   const g=pool.pop()||visual()
   g.visible=true;g.position.copy(part.bodies[0].position)
   fires.set(part,{g,hops,age:0,next:1,wet:0})
 }
 // One hit per site piece, in original order even after repairs have
 // reinserted bodies. That order decides which 16 fires get to burn.
 const area=new AABB()
 function nearby({x,y,z},radius){
   area.lowerBound.set(x-radius,y-radius,z-radius)
   area.upperBound.set(x+radius,y+radius,z+radius)
   const result=[]
   for(const b of world.broadphase.aabbQuery(world,area)){
     const p=b.piece
     if(p?.hp&&!p.floor&&p.bodies[0]===b&&site.pieces[p.order]===p)result.push(p)
   }
   return result.sort((a,b)=>a.order-b.order)
 }
 function spread(part,hops){
   if(hops<=0)return
   const v=part.bodies[0].position
   for(const other of nearby(v,2.24)){
     if(other===part||other.bodies[0].position.distanceTo(v)>2.24)continue
     if(other.kind==='fuel drum')wreck.hit(other.bodies[0],2,other.g.position)
     else ignite(other,hops-1)
   }
 }
 function broken(part,point){
   const f=fires.get(part)
   remove(part)
   // Breaking burning timber scatters its embers even if shrapnel
   // breaks it before the first second of the normal fire cycle.
   if(f?.next===1)spread(part,f.hops)
   if(alerts.length<24)alerts.push(point.clone())
   if(barrels.includes(part))blasts.push({v:part.g.position.clone(),t:.19})
 }
 function reset(){
   alerts.length=blasts.length=0
   for(const p of fires.keys())remove(p)
 }
 function scatter(town,v,r){
   for(const npc of town.people){
     const x=npc.g.position.x-v.x,z=npc.g.position.z-v.z,d=Math.hypot(x,z)
     if(d>r||npc.fright>.9)continue
     npc.fright=1.65;npc.fleeX=d?x/d:1;npc.fleeZ=d?z/d:0
   }
 }
 function explode(v,players,town,fx){
   fx.burst(v,'hit',3.3);fx.burst(v,'wind',2.2);sound('boom',.94,.69)
   wreck.scatter(v)
   scatter(town,v,12)
   for(const p of players){
     if(p.car||p.swim||p.attraction||p.pos.distanceTo(v)>5.6)continue
     const d=p.pos.vsub(v),f=1-d.length()/6
     unlink(p);p.releaseProps();p.fall(.31+f*.56)
     d.y=.3;d.normalize()
     p.doll.launch(d.x*f*16,3+6*f,d.z*f*16,4*f)
   }
   for(const part of nearby(v,4.65)){
     const b=part.bodies[0],d=b.position.distanceTo(v)
     if(d>4.65||!b.world)continue
     if(b.mass&&!b.loadedBy){
       const dir=b.position.vsub(v);dir.normalize()
       b.wakeUp();b.velocity.addScaledVector((5-d)*2.5,dir,b.velocity);b.velocity.y=5
     }
     if(d<3.36&&part.material==='wood')ignite(part,3)
     if(part.kind==='fuel drum'||d<2.6)wreck.hit(b,2,b.position)
   }
 }
 const line=new T.Line3(),nearest=new T.Vector3()
 function update(players,dt,fx,cars,town,work){
   for(const a of alerts)scatter(town,a,7)
   alerts.length=0
   for(const car of cars.fleet)if(car.driver&&car.b.position.y<2.5&&car.b.velocity.length()>6)scatter(town,car.b.position,4.6)
   if(work.active?.id==='crash')scatter(town,work.target,5.5)
   for(let i=blasts.length-1;i>=0;i--){
     if((blasts[i].t-=dt)>0)continue
     const [{v}]=blasts.splice(i,1)
     if(site.at(v.x,v.z)?.hp)explode(v,players,town,fx)
   }
   if(!fires.size)return
   const hose=cars.fleet.find(c=>c.spray)?.spray
   if(hose)line.set(hose.start,hose.end)
   for(const [part,f] of fires){
     const {g}=f,b=part.bodies[0],v=b.position
     if(!part.hp||!b.world||v.y<-.3){remove(part);continue}
     f.age+=dt;g.position.copy(v);g.position.y+=.39
     g.rotation.y+=dt*2
     g.scale.y=.98+Math.sin(f.age*16)*.24
     if(hose&&line.closestPointToPoint(g.position,true,nearest).distanceTo(g.position)<1.9&&(f.wet+=dt)>.22){
       fx.burst(v,'splash',.8);remove(part);continue
     }
     if(f.age<f.next)continue
     scatter(town,v,5)
     if(f.next===1)spread(part,f.hops)
     wreck.hit(b,1,v)
     if(++f.next>6)remove(part)
   }
 }
 return {update,broken,reset,ignite,extinguish:remove,barrels,fires,blasts}
}
