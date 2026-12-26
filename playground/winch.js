import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'

// A slack line exerts no force. A taut line pulls both bodies along the
// cable until it reaches its length. Footing lets a player brace or walk.
export function makeWinch({scene,world,announce}){
 const lines=new Map(),pool=[],ray=new C.RaycastResult()
 const cable=new T.CylinderGeometry(.038,.038,1,6)
 const up=new T.Vector3(0,1,0),d=new T.Vector3()
 function create(){
   const rope=new T.Group()
   for(let i=0;i<8;i++)rope.add(new T.Mesh(cable,new T.MeshBasicMaterial({color:i%2?0x36334b:0xffdf53})))
   scene.add(rope)
   return rope
 }
 function clear(p){
   if(!p){for(const k of lines.keys())clear(k);return}
   const l=lines.get(p)
   if(l){
     if(l.car&&!l.car.driver&&!l.car.towedBy)l.b.material=l.normal
     l.rope.visible=false;pool.push(l.rope);lines.delete(p)
   }
 }
 function visible(p,b){
   return !world.raycastClosest(p.pos,b.position,{collisionFilterMask:1},ray)||ray.body===b
 }
 function valid(b,car){
   return b.world&&b.type===C.Body.DYNAMIC&&!b.loadedBy&&!car?.driver&&!car?.towedBy&&!car?.tow&&!car?.reserved
 }
 function cast(p,yaw,cars,cargo){
   let best=Infinity,chosen
   const aim=(b,car)=>{
     if(!valid(b,car)||[...lines.values()].some(t=>t.b===b))return
     const v=b.position.vsub(p.pos),distance=v.length()
     const projection=-Math.sin(yaw)*v.x-Math.cos(yaw)*v.z
     if(distance>15||projection<1||projection<distance*.83)return
     const score=distance+(distance-projection)*3
     if(score<best&&visible(p,b)){best=score;chosen={b,car,normal:cars.normal,length:distance}}
   }
   for(const car of cars.fleet)aim(car.b,car)
   for(const o of cargo)aim(o.b,null)
   if(!chosen){announce('Face a loose crate or parked vehicle within 15 m');return}
   const rope=pool.pop()||create()
   rope.visible=true
   lines.set(p,{...chosen,rope})
   sound('clang',.54,1.3,p.pan)
 }
 function step(p,pressed,yaw,cars,cargo,dt){
   const l=lines.get(p)
   if(!l){if(pressed)cast(p,yaw,cars,cargo);return}
   const {b,car}=l
   const diff=b.position.vsub(p.pos),dist=diff.normalize()
   if(!valid(b,car)||dist>19||!visible(p,b)||pressed&&l.reel){
     clear(p);sound('swish',.32,1.14,p.pan);return
   }
   if(pressed){l.reel=true;sound('whip',.5,1.25,p.pan)}
   if(l.reel)l.length=Math.max(car?2.45:1.55,l.length-5*dt)
   // Release the parking brake only while the line is loaded.
   if(car)b.material=dist>l.length?cars.tires:l.normal
   if(dist>l.length){
     const speed=diff.dot(b.velocity.vsub(p.core.velocity))
     const force=Math.min(62,Math.max(0,38*(dist-l.length)+8*speed))
     const pull=force*dt
     b.wakeUp()
     b.velocity.addScaledVector(-pull,diff,b.velocity)
     const recoil=force*dt*Math.min(.65,b.mass/p.core.mass)
     p.core.velocity.addScaledVector(recoil,diff,p.core.velocity)
   }
 }
 function pose(){
   for(const [p,{b,length,rope}] of lines){
     const a=p.pos,z=b.position,slack=Math.min(.52,Math.max(0,length-a.distanceTo(z))*.45)
     for(let i=0;i<8;i++){
       const m=rope.children[i],t=(i+.5)/8
       m.position.lerpVectors(a,z,t);m.position.y+=.08-slack*4*t*(1-t)
       d.subVectors(z,a);d.y+=slack*4*(2*t-1)
       m.scale.y=d.length()/8+.008
       m.quaternion.setFromUnitVectors(up,d.normalize())
     }
   }
 }
 return {step,pose,clear,active:p=>lines.get(p),label:p=>!lines.has(p)?'Latch':lines.get(p).reel?'Cut':'Reel'}
}
