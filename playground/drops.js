import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'

// Reuse the three pier crates. Only live crates belong to the simulation and
// activeProps, so a hidden crate cannot block a punch, grab or another drop.
export function crateDrops(scene,world,props,prepareCrate){
 const probe=new C.RaycastResult()
 const crates=props.filter(o=>o.b.mass>=1)
 const marker=new T.Group()
 scene.add(marker);marker.visible=false
 function ring(inner,outer,color){
   const m=new T.Mesh(new T.RingGeometry(inner,outer,48),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   marker.add(m);m.rotation.x=-Math.PI/2;return m
 }
 ring(.87,1,0xff3a2d)
 ring(1,1.08,0xfff9d1)
 const pulse=ring(.69,.86,0xffd132)
 for(const angle of [-.785,.785]){
   const line=new T.Mesh(new T.BoxGeometry(.14,.02,1.13),pulse.material)
   line.rotation.y=angle;marker.add(line)
 }
 let next,warn,fall,last
 function reset(){
   next=2.7;warn=fall=last=null;marker.visible=false
 }
 function remove(o,live){
   world.removeBody(o.b)
   o.g.visible=false
   live.splice(live.indexOf(o),1)
 }
 function held(o,players){return players.some(p=>p.limbs.some(l=>l.item===o.b))}
 // Once the pool fills, recycle an abandoned crate only. Held, nearby
 // and recently thrown crates stay where players put them.
 function available(live,players){
   return crates.find(o=>!o.b.world)||live.find(o=>!held(o,players)&&o.b.velocity.length()<1.2&&
     players.every(p=>p.pos.distanceTo(o.b.position)>2))
 }
 function update(t,zones,live,players){
   if(t>=next&&!warn&&!fall){
     if(!available(live,players)){next=t+1;return}
     const choices=zones.flatMap(([x,z,h=0])=>(x?[-x,x]:[0]).flatMap(px=>
       (z?[-z,z]:[0]).map(pz=>new T.Vector3(px,h+.075,pz))))
     const supported=v=>world.raycastClosest(new C.Vec3(v.x,v.y+.06,v.z),new C.Vec3(v.x,v.y-.26,v.z),{collisionFilterMask:1},probe)
     const clear=choices.filter(v=>supported(v)&&(!last||last.distanceTo(v)>2)&&live.every(o=>o.b.position.distanceTo(v)>1.65))
     if(!clear.length){next=t+1;return}
     const spot=clear[Math.floor(Math.random()*clear.length)]
     marker.position.copy(spot);marker.visible=true
     warn={spot,release:t+1.25}
     sound('bell',.18,1.55)
   }
   if(!warn&&!fall)return
   pulse.scale.setScalar(.68+.3*Math.cos(t*14))
   if(!warn||t<warn.release)return
   const {spot}=warn
   warn=null
   next=t+4.6+Math.random()*1.5
   // Someone may have picked up the last free crate during the warning.
   const o=available(live,players)
   if(!o){marker.visible=false;next=t+1;return}
   if(o.b.world)remove(o,live)
   prepareCrate(o);o.bumpWait=0
   const b=o.b
   players[0].place(b,spot.x,spot.y+9,spot.z)
   b.cooldown=0;b.collisionFilterMask=-1;b.wakeUp()
   world.addBody(b);live.push(o);o.g.visible=true
   fall=o;last=spot
   sound('swish',.38,.69)
 }
 function finish(live,players,fx){
   if(fall&&!fall.b.world){fall=null;marker.visible=false}
   if(fall){
     const b=fall.b
     if(held(fall,players)||b.position.y<last.y+.54||world.contacts.some(c=>c.bi===b||c.bj===b)){
       marker.visible=false;fall=null
       sound('crate',.73,.79)
       fx.burst(b.position,'land',1.25)
     }
   }
   for(let i=live.length-1;i>=0;i--){
     const o=live[i]
     if(o.b.position.y>=-1.2||held(o,players))continue
     fx.burst(o.b.position,'splash',.67);sound('water',.44,1.12)
     remove(o,live)
   }
 }
 return {reset,update,finish,get target(){return marker.visible?marker.position:null}}
}
