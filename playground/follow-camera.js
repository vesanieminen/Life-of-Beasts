import {Vector3,Ray} from 'three'

// Smooth the framing, never the right stick. Each seat owns its timers
// and offset, including when a second camera spectates the same player.
export function followCamera(){
 const lead=new Vector3()
 let manual=0,clearance=Infinity,extra=0,shoulder=0
 function reset(){
   lead.setScalar(0)
   manual=extra=shoulder=0;clearance=Infinity
 }
 function steer(){manual=1.35}
 function step(p,dt,visiting){
   manual=Math.max(0,manual-dt)
   const car=p.car,v=(car?.b||p.core).velocity
   const speed=Math.hypot(v.x,v.z)
   const looking=manual>0||p.holder||p.captive||p.limp||p.swim||p.haul||p.attraction||p.attack||p.weapon||car?.spray
   const scale=looking?0:Math.min(car ? .15 : .102,(car?2.16:.71)/(speed||1))
   const blend=1-Math.exp(-dt*5.4)
   shoulder+=((visiting?.78:0)-shoulder)*blend
   lead.x+=(v.x*scale-lead.x)*blend
   lead.z+=(v.z*scale-lead.z)*blend
   extra+=((car?Math.min(3.35,speed*.18)+(car.jetliner?2.4:0):0)-extra)*blend
   // Snap in if a wall suddenly appears, ease back as it clears.
   clearance+=dt*8
 }
 function offset(aim,bay,yaw){
   // Move the player's head out of the centre while talking or sharing
   // a meal. Clip the sideways movement against walls just like the boom.
   if(shoulder>.01){
     const dir=new Vector3(Math.cos(yaw),.44,-Math.sin(yaw)).normalize()
     const room=bay.cameraDistance(aim,dir,shoulder+.42)
     aim.addScaledVector(dir,Math.min(shoulder,Math.max(0,room-.42)))
   }
   const length=lead.length()
   if(length<.01)return
   const dir=lead.clone().divideScalar(length)
   const reach=bay.cameraDistance(aim,dir,length+.36)
   aim.addScaledVector(dir,Math.min(length,Math.max(0,reach-.36)))
 }
 return {reset,step,offset,steer,get manual(){return manual>0},get extra(){return extra},
   limit(dist){return clearance=Math.min(clearance,dist)}}
}

// Building bounds are fixed, even when their corresponding walls are
// destroyed. Player construction appends temporary blockers after these.
export function cameraClearance(blocks){
 const cell=x=>Math.floor(x/8)
 const count=blocks.length,grid=new Map()
 for(const entry of blocks){
   const {min,max}=entry.box
   for(let i=cell(min.x);i<=cell(max.x);i++)for(let j=cell(min.z);j<=cell(max.z);j++){
     const key=i*1024+j
     if(!grid.has(key))grid.set(key,[])
     grid.get(key).push(entry)
   }
 }
 const ray=new Ray(),hit=new Vector3()
 return (aim,dir,dist)=>{
   ray.set(aim,dir)
   const endX=aim.x+dir.x*dist,endZ=aim.z+dir.z*dist
   const x0=cell(Math.min(aim.x,endX)),x1=cell(Math.max(aim.x,endX))
   const z0=cell(Math.min(aim.z,endZ)),z1=cell(Math.max(aim.z,endZ))
   function clip({part,box}){
     if(part.hp&&ray.intersectBox(box,hit))dist=Math.min(dist,Math.max(.66,hit.distanceTo(aim)-.22))
   }
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const entries=grid.get(x*1024+z)
     if(entries)for(const entry of entries)clip(entry)
   }
   for(let k=count;k<blocks.length;k++)clip(blocks[k])
   return dist
 }
}
