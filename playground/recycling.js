import {rotation,difficulty,payRange} from './harbor-jobs.js'
import * as T from 'three'
import {sound} from './audio.js'

// One shared recycling run. The green drop zone is an objective like the
// parcel ring, so it remains usable even if the team smashes the machine.
export function recycling({root,site,group,mesh,award}){
 const lime=0x9bfd43,green=0x007454,white=0xfaffdf
 const garage={name:'Garage',x:14.7,z:-5.45}
 const stops=[garage,{name:'Market',x:-26,z:-5},{name:'Surf Club',x:23,z:14},{name:'West Dock',x:-21,z:31}]
 let stop=garage,draw
 const zone=group(root,stop.x,.085,stop.z)
 function band(inner,outer,color){
   const ring=mesh(zone,new T.RingGeometry(inner,outer,48),color,0,0,0)
   ring.rotation.x=-Math.PI/2;ring.castShadow=false
 }
 band(1.37,1.53,green);band(1.53,1.84,lime);band(1.84,1.92,white)
 // A chunky six-sided nut, with a bright beveled face and a through hole.
 const hex=new T.Shape()
 for(let i=0;i<6;i++)hex[i?'lineTo':'moveTo'](.4*Math.sin(i*Math.PI/3),.4*Math.cos(i*Math.PI/3))
 hex.closePath()
 const hole=new T.Path()
 hole.absarc(0,0,.175,0,Math.PI*2,false);hex.holes.push(hole)
 const nut=new T.ExtrudeGeometry(hex,{depth:.13,bevelSize:.038,bevelThickness:.045,bevelSegments:2})
 nut.center()
 function token(parent){
   const g=group(parent)
   mesh(g,nut,lime,0,0,0)
   for(const side of [-1,1])mesh(g,lip,green,0,0,side*.11)
   return g
 }
 const lip=new T.TorusGeometry(.20,.026,6,20)
 const marker=token(zone)
 marker.scale.setScalar(1.2)
 const pool=Array.from({length:16},()=>{
   const g=token(root);g.visible=false;return g
 })
 let stock=0,runs=0
 const pending=[]
 function spend(){
   if(!stock)return false
   stock--
   return true
 }
 function reset(keep){
   if(!keep){stock=runs=0;stop=garage;draw=rotation(stops,garage)}
   pending.length=0;zone.visible=true;zone.position.set(stop.x,.085,stop.z)
   for(const g of pool)g.visible=false
 }
 function broken(part,point){
   if(['cloud','islet','parcel'].includes(part.kind)||pending.length>=pool.length)return
   pending.push(point.clone())
 }
 function update(players,time,fx,announce){
   const tier=difficulty(players,'recycle')
   // Find intact ground only after the complete support cascade has finished.
   if(pending.length||!zone.visible){
     for(const pos of pending){
       const g=pool.find(g=>!g.visible)
       if(!g)break
       // A small scrap nut fits closer to a wall than a full player.
       const v=site.safe(pos.x,pos.z,null,.28)
       if(!v)continue
       g.position.set(v.x,.73,v.z);g.visible=true
     }
     pending.length=0
     for(const g of [zone,...pool]){
       const {x,z}=g.position
       if(g!==zone&&!g.visible)continue
       if(site.at(x,z)?.hp){g.visible=true;continue}
       const v=site.safe(x,z)
       g.visible=!!v
       if(v){g.position.x=v.x;g.position.z=v.z}
     }
   }
   for(const g of pool){
     if(!g.visible)continue
     g.position.y=(site.height(g.position.x,g.position.z)??0)+.78+.12*Math.sin(time*4+g.position.x)
     g.rotation.y=time*2.7
     if(stock>=3||!players.some(p=>p.pos.y>.1&&p.pos.distanceTo(g.position)<1.55-tier*.11))continue
     stock++;g.visible=false
     sound('bell',.18,1+stock*.13);fx.burst(g.position,'wind',.65)
     announce(stock===3?'Scrap ready · Visit '+stop.name:'Scrap collected · '+stock+' / 3')
   }
   marker.position.y=stock===3?1.8+.15*Math.sin(time*4):.68
   marker.rotation.y=time*1.6
   zone.scale.x=zone.scale.z=1-.055*tier
   if(zone.visible&&stock===3&&players.some(p=>p.pos.y>.1&&p.pos.y<2&&Math.hypot(p.pos.x-zone.position.x,p.pos.z-zone.position.z)<1.9*zone.scale.x)){
     stock=0;runs++
     const rewards=award(players,30,'recycle')
     sound('bell',.36,1.5);fx.burst(zone.position,'score',2)
     announce('Recycled!  +'+payRange(rewards)+' coins')
     stop=draw()
     zone.position.set(stop.x,.085,stop.z);zone.visible=false
   }
 }
 function radar(dot){
   for(const g of pool)if(g.visible)dot(g.position,1.16,'#bdff49')
   if(!zone.visible)return
   dot(zone.position,2.4,'#00624a');dot(zone.position,1.65,'#a8ff37')
 }
 return {reset,broken,update,radar,spend,zone,pool,get stop(){return stop.name},get ready(){return stock===3},get stock(){return stock},get coins(){return runs*30}}
}
