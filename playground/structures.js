import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'
import {unlink} from './combat.js'

// A roof span is the number of joined panels between a piece and a load
// bearing wall. Derive the designed span from the intact building itself.
// Connect edges, never diagonals. A single missing bay can be bridged.
function framing(buildings,probes){
 const groups=new Map()
 for(const {part,x,z,w,d,c} of buildings){
   if(!part.supports)continue
   const frame=groups.get(part.supports)||[]
   groups.set(part.supports,frame)
   frame.push({part,x,z,w,d,c,adjacent:[],anchors:[],strain:0})
 }
 for(const [walls,frame] of groups){
   for(const a of frame){
     for(const b of frame){
       if(a===b)continue
       const x=Math.abs(a.x-b.x)-(a.w+b.w)/2,z=Math.abs(a.z-b.z)-(a.d+b.d)/2
       if(x<.06&&z<.06&&Math.min(x,z)<-.08)a.adjacent.push(b)
     }
     for(const wall of walls){
       const b=wall.bodies[0],h=b.shapes[0].halfExtents,v=b.position
       if(v.y+h.y<a.part.g.position.y-.45)continue
       if(Math.abs(a.x-v.x)<=a.w/2+h.x+.05&&Math.abs(a.z-v.z)<=a.d/2+h.z+.05)a.anchors.push(wall)
     }
   }
   measure(frame)
   for(const a of frame){
     a.limit=a.span+1
     // A crew may rebuild outward from a supported edge. A fully repaired
     // wall elsewhere cannot anchor a detached roof over an empty wing.
     a.part.canSupport=()=>{
       // A hypothetical repair changes the cached spans. Survey the
       // actual load path next time even if the player cancels.
       probes.add(frame)
       measure(frame,a)
       return Number.isFinite(a.span)&&!a.overload
     }
   }
 }
 return [...groups.values()]
}

function strength(p){
 if(!p.hp)return 0
 const own=p.hp/p.max
 if(p.supports?.length){
   // A wall block can bridge between neighboring masonry, but one weak
   // remaining leg cannot carry the same load as the intact course.
   const load=p.supports.reduce((n,q)=>n+strength(q),0)
   return own*Math.min(1,load/Math.min(2,p.supports.length))
 }
 return own*(p.base?.kind==='cladding'?strength(p.base):1)
}
function measure(frame,repair){
 const queue=[]
 let mounts=0,live=0
 for(const a of frame){
   a.span=Infinity
   if(!a.part.hp&&a!==repair)continue
   if(!a.anchors.length)continue
   mounts++
   if(a.anchors.some(p=>strength(p)>=.35)){
     a.span=0;live++;queue.push(a)
   }
 }
 for(let i=0;i<queue.length;i++){
   const a=queue[i]
   for(const b of a.adjacent)if((b.part.hp||b===repair)&&b.span>a.span+1){
     b.span=a.span+1;queue.push(b)
   }
 }
 for(const a of frame){
   // As most of the perimeter fails, even a normal cantilever starts
   // to pull loose. Intact corners can survive a partial collapse.
   a.overload=a.span>a.limit||a.span>0&&live<mounts*.39
 }
}

export function structuralSupport({root,world,wreck,buildings,site}){
 const probes=new Set(),frames=framing(buildings,probes),panels=new Map(),strained=new Set()
 for(const frame of frames)for(const a of frame)panels.set(a.part,a)
 const rubble=fallingPanels(root,world)
 const stripes=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({transparent:true,opacity:.8,depthWrite:false}),480)
 stripes.frustumCulled=false;stripes.visible=false;root.add(stripes)
 const pen=new T.Object3D(),color=new T.Color()
 let time=0,next=0,lastWarning=-5,surveyed=-1
 function reset(){
   surveyed=-1;probes.clear()
   for(const a of strained)a.strain=0
   strained.clear();rubble.reset();stripes.visible=false
   time=next=0;lastWarning=-5
 }
 function broken(part){
   const a=panels.get(part)
   if(a){
     a.strain=0;strained.delete(a)
     rubble.queue(part,a.c)
   }else if(part.kind==='roof truss'||
     (part.kind==='wall'||part.kind==='cladding')&&part.bodies[0].position.y>2.25&&
       (part.supports?!part.supports.some(p=>p.hp):!part.base?.hp)){
     rubble.queue(part,part.kind==='wall'?0xffd9a1:0x7094b8)
   }
 }
 function update(dt,players,fx,announce){
   time+=dt
   rubble.update(dt,players,fx)
   if(time>=next){
     next=time+.16
     // Geometry and support links are fixed. Only a health change or
     // a repair probe can change the previous survey. Existing strain
     // still advances below on every fixed tick, even between surveys.
     for(const frame of surveyed===site.damageVersion?probes:frames){
       measure(frame)
       for(const a of frame){
         if(a.part.hp&&a.overload)strained.add(a)
         else {strained.delete(a);a.strain=0}
       }
     }
     surveyed=site.damageVersion
     probes.clear()
   }
   stripes.visible=!!strained.size
   if(!strained.size)return
   stripes.count=0
   function mark(x,y,z,w,h,d){
     if(stripes.count>=stripes.instanceMatrix.count)return
     pen.position.set(x,y,z);pen.scale.set(w,h,d);pen.updateMatrix()
     stripes.setMatrixAt(stripes.count,pen.matrix);stripes.setColorAt(stripes.count++,color)
   }
   for(const a of strained){
     const {part,x,z,w,d}=a,v=part.g.position
     if(!part.hp)continue
     const severity=a.span===Infinity?2:Math.min(1.7,1+.16*Math.max(0,a.span-a.limit))
     a.strain+=dt*severity/4.5
     if(a.strain>=1){
       // A player may just have braced the wall since the last survey.
       if(!part.canSupport())wreck.hit(part.bodies[0],part.max,v)
       strained.delete(a);a.strain=0;continue
     }
     if(time>lastWarning+4&&players.some(p=>p.pos.distanceSquared(v)<12*12)){
       lastWarning=time;sound('crack',.41,.7);announce?.('Roof failing · Clear the red panels!')
     }
     const pulse=.5+.5*Math.sin(time*(7+a.strain*6))
     color.setHex(0xff2918);color.g=.04+.26*pulse*(1-a.strain)
     // A warning projects onto the footprint and wraps over the top
     // surface, so it is readable from the street and on the roof.
     const y=v.y+(part.bodies[0].shapes.length>1?.87:.42)
     for(const s of [-1,1]){
       mark(x,y,z+s*d*.45,w,.1,.135)
       mark(x+s*w*.45,y,z,.135,.1,d)
     }
     mark(x,.12,z,w*.94,.045,d*.94)
     mark(x,y,z,w*a.strain,.12,.17)
   }
   if(stripes.count)stripes.instanceMatrix.needsUpdate=stripes.instanceColor.needsUpdate=true
 }
 return {reset,broken,update,frames,strained,get falling(){return rubble.active}}
}

// Short-lived physical slabs are separate from the repairable sources.
// Keep them outside scenery layer 1 so they never award scrap or turn into
// grip targets. A bounded pool also handles a simultaneous district collapse.
function fallingPanels(root,world){
 const limit=24,waiting=[],active=[],pool=[]
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial(),limit*2)
 mesh.visible=false;mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true
 root.add(mesh)
 const pen=new T.Object3D(),color=new T.Color()
 const queue=(part,c)=>{if(waiting.length<limit*2)waiting.push({part,c})}
 function retire(i){
   const [s]=active.splice(i,1)
   if(s.b.world)world.removeBody(s.b)
   pool.push(s)
 }
 function reset(){
   waiting.length=0
   while(active.length)retire(active.length-1)
   mesh.visible=false
 }
 function drop(part,c){
   const source=part.bodies[0],h=source.shapes[0].halfExtents
   const n=Math.ceil(Math.max(h.x,h.z)/1.2)
   for(let i=0;i<n&&active.length<limit;i++){
     const s=pool.pop()||{b:new C.Body({mass:3,shape:new C.Box(new C.Vec3(1,.2,1)),
       collisionFilterGroup:512,collisionFilterMask:~512})}
     const b=s.b,shape=b.shapes[0],size=shape.halfExtents
     size.set(.89*h.x/n,.89*h.y,.89*h.z)
     shape.updateConvexPolyhedronRepresentation();shape.updateBoundingSphereRadius()
     b.position.copy(source.position);b.position.x+=2*h.x*((i+.5)/n-.5)
     b.quaternion.set(0,0,0,1);b.aabbNeedsUpdate=true
     b.updateBoundingRadius();b.updateMassProperties()
     b.velocity.set(0,-.8,0)
     b.angularVelocity.set(Math.sin(b.position.x)*.69,.13,Math.cos(b.position.z)*.74)
     b.wakeUp();world.addBody(b)
     Object.assign(s,{c,part,age:0,velocity:0});active.push(s)
   }
 }
 function draw(s){
   const h=s.b.shapes[0].halfExtents
   pen.position.copy(s.b.position);pen.quaternion.copy(s.b.quaternion)
   pen.scale.set(h.x*2,h.y*2,h.z*2);pen.updateMatrix()
   mesh.setMatrixAt(mesh.count,pen.matrix);mesh.setColorAt(mesh.count++,color.setHex(s.c))
   pen.scale.set(h.x*2.013,h.y*.49,h.z*2.013);pen.updateMatrix()
   mesh.setMatrixAt(mesh.count,pen.matrix);mesh.setColorAt(mesh.count++,color.setHex(0x314d6b))
 }
 function update(dt,players,fx){
   if(!active.length&&!waiting.length)return
   for(let i=active.length-1;i>=0;i--){
     const s=active[i],b=s.b
     s.age+=dt
     let impact=false
     if(s.velocity< -3)for(const c of world.contacts){
       if(c.bi!==b&&c.bj!==b)continue
       const other=c.bi===b?c.bj:c.bi
       const p=players.find(q=>q.core.collisionFilterGroup===other.collisionFilterGroup)
       if(!p&&(c.bi===b?c.ni.y:-c.ni.y)>-.36)continue
       impact=true
       if(p&&!p.car&&!p.attraction&&!p.swim&&p.pos.y<b.position.y&&!p.flash){
         unlink(p);p.releaseProps();p.fall(.58);p.flash=.3;p.stagger=.21
         fx.burst(p.pos,'hit',1.14)
       }
     }
     if(impact){
       fx.burst(b.position,'land',1.3)
       if(players.some(p=>p.pos.distanceSquared(b.position)<18*18))sound('thump',.44,.78)
     }
     s.velocity=b.velocity.y
     if(impact||s.age>1.7||s.part.hp||b.position.y< -1.6)retire(i)
   }
   // Add bodies after the damage queue drains. Never apply contacts
   // from the previous physics step to a newly reused slab.
   for(const {part,c} of waiting)if(!part.hp&&players.some(p=>p.pos.distanceSquared(part.g.position)<60*60))drop(part,c)
   waiting.length=0
   mesh.count=0
   for(const s of active)draw(s)
   mesh.visible=!!mesh.count
   if(mesh.count)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
 return {queue,active,update,reset}
}
