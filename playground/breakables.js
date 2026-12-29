import * as T from 'three'
import {Body,GSSolver,NaiveBroadphase,World} from 'cannon-es'

// The harbor grid owns immovable bodies for collision and ray tests. Only
// integrate active actors, kinematic traffic and loose props. Keep Cannon's
// original body indices for contact ordering. The game queues all removals
// and rebuilds until outside the fixed physics step.
export class SceneryWorld extends World{
 // Cannon 0.20 scans the entire body list for every insert and removal.
 // Its body.index already gives an exact membership check. Keep its
 // initialization, collision matrix and event order on both paths.
 addBody(body){
   const {bodies}=this
   if(bodies[body.index]===body)return
   body.index=bodies.length
   bodies.push(body)
   body.world=this
   body.initPosition.copy(body.position)
   body.initVelocity.copy(body.velocity)
   body.timeLastSleepy=this.time
   body.initAngularVelocity.copy(body.angularVelocity)
   body.initQuaternion.copy(body.quaternion)
   this.collisionMatrix.setNumObjects(bodies.length)
   this.addBodyEvent.body=body
   this.idToBodyMap[body.id]=body
   this.dispatchEvent(this.addBodyEvent)
 }
 removeBody(body){
   const {bodies}=this,i=body.index
   if(bodies[i]!==body)return
   body.world=null
   bodies.splice(i,1)
   for(let j=i;j<bodies.length;j++)bodies[j].index=j
   this.collisionMatrix.setNumObjects(bodies.length)
   this.removeBodyEvent.body=body
   delete this.idToBodyMap[body.id]
   this.dispatchEvent(this.removeBodyEvent)
 }
 internalStep(dt){
   const {mobile}=this.broadphase
   if(!mobile)return super.internalStep(dt)
   const all=this.bodies
   this.bodies=Array.from(mobile)
   try{super.internalStep(dt)}
   finally{this.bodies=all}
 }
}

// Cannon's solver otherwise revisits every house, tree and road tile
// three times per tick. Only the bodies in this step's equations can
// receive impulses. Preserve the original equation and contact order.
export class ScenerySolver extends GSSolver{
 solve(dt,world){
   if(!world.broadphase.mobile)return super.solve(dt,world)
   const active=new Set()
   for(const e of this.equations){active.add(e.bi);active.add(e.bj)}
   return super.solve(dt,{bodies:[...active]})
 }
}

// Detach a map or a destruction cascade in one pass. Removing the bodies
// individually in Cannon would renumber all the others after every tile.
// Retain player order and notify the same removeBody listeners.
export function unmountScenery(world,bodies){
 if(bodies.length===1)return world.removeBody(bodies[0])
 const leaving=new Set(bodies)
 let next=0
 for(const b of world.bodies){
   if(leaving.has(b))continue
   b.index=next
   world.bodies[next++]=b
 }
 world.bodies.length=next
 world.collisionMatrix.setNumObjects(next)
 for(const b of bodies)if(b.world===world){
   b.world=null
   delete world.idToBodyMap[b.id]
   world.dispatchEvent({type:'removeBody',body:b})
 }
}

// Static panels never collide with each other. Preserve Cannon's pair order
// for everything that moves, without testing every pair of street tiles.
// The harbor is the only scene with thousands of immovable panels. Index
// their full bounding spheres, including tiles spanning a cell boundary.
// Removed bodies stay indexed so rebuilding a wall needs no grid update.
function cells(b,visit){
 const {x,z}=b.position,r=b.boundingRadius
 const right=Math.floor((x+r)/4),bottom=Math.floor((z+r)/4)
 for(let i=Math.floor((x-r)/4);i<=right;i++)
   for(let j=Math.floor((z-r)/4);j<=bottom;j++)visit(i*1024+j)
}
export class SceneryBroadphase extends NaiveBroadphase{
 setWorld(world){
   this.world=world
   // Cannon appends new bodies and keeps the remaining order on removal.
   // Mirror just the unindexed bodies, including new player constructions.
   world.addEventListener('addBody',({body})=>{
     if(this.mobile&&!this.fixed.has(body)){this.mobile.add(body);this.sweep=null}
   })
   world.addEventListener('removeBody',({body})=>{
     if(this.mobile?.delete(body))this.sweep=null
   })
 }
 setHarbor(bodies){
   this.sweep=null
   this.fixed=new Set()
   this.grid=new Map()
   for(const b of bodies)if(b.type===Body.STATIC){
     this.fixed.add(b)
     cells(b,key=>{
       if(!this.grid.has(key))this.grid.set(key,[])
       this.grid.get(key).push(b)
     })
   }
   this.mobile=bodies.length&&this.world?new Set(this.world.bodies.filter(b=>!this.fixed.has(b))):null
 }
 // A grip, a repair and a suspension probe all use short local rays.
 // Query only nearby scenery, then preserve Cannon's normal hit order.
 aabbQuery(world,aabb,result=[]){
   if(!this.mobile||this.world!==world)return super.aabbQuery(world,aabb,result)
   const {lowerBound:l,upperBound:h}=aabb
   const x0=Math.floor(l.x/4),z0=Math.floor(l.z/4),x1=Math.floor(h.x/4),z1=Math.floor(h.z/4)
   if(!((x1-x0+1)*(z1-z0+1)<640))return super.aabbQuery(world,aabb,result)
   const matches=[],seen=new Set()
   const test=b=>{
     if(b.aabbNeedsUpdate)b.updateAABB()
     if(b.aabb.overlaps(aabb))matches.push(b)
   }
   for(const b of this.mobile)test(b)
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
     const list=this.grid.get(x*1024+z)
     if(list)for(const b of list)if(b.world===world&&!seen.has(b)){
       seen.add(b);test(b)
     }
   }
   matches.sort((a,b)=>a.index-b.index)
   for(const b of matches)result.push(b)
   return result
 }
 candidates(world){
   if(!this.fixed?.size)return world.bodies
   const near=new Set()
   const include=key=>{
     const list=this.grid.get(key)
     if(list)for(const b of list)if(b.world===world)near.add(b)
   }
   for(const b of world.bodies){
     if(this.fixed.has(b))continue
     near.add(b)
     if(b.type!==Body.STATIC)cells(b,include)
   }
   // The solver is sensitive to pair order, particularly in a pile-up.
   return [...near].sort((a,b)=>a.index-b.index)
 }
 harborPairs(world,first,second){
   // Each door, bus and vehicle sees its own neighborhood. Comparing
   // every mover with the union of all their neighborhoods would test
   // most of the city on each tick. Order only the overlapping pairs.
   // Cannon only tests kinematic/static and kinematic/kinematic pairs
   // for overlap events. No impulses are solved between them. Keep those
   // pairs if a listener needs them, including the first tick of a trigger.
   // Cannon 0.20's hasAnyEventListener stays true after removal since
   // the empty array survives. Test the actual subscriber counts.
   const listeners=world._listeners
   const events=listeners&&(listeners.beginContact?.length||listeners.endContact?.length||
     listeners.beginShapeContact?.length||listeners.endShapeContact?.length)
   // Sweep the mobile sphere intervals only. This includes sleeping loads
   // and new static construction, without testing pairs across the island.
   // Resort the nearly ordered copy, never the integration or query order.
   const moving=this.mobile?(this.sweep??=[...this.mobile]):world.bodies.filter(b=>!this.fixed.has(b))
   moving.sort((a,b)=>(a.position.x-a.boundingRadius)-(b.position.x-b.boundingRadius))
   const hi=[],lo=[]
   // A fixed body keeps its index in the complete scene even while
   // SceneryWorld is integrating only the much smaller mobile set.
   const size=this.mobile?this.fixed.size+this.mobile.size:world.bodies.length
   if(!this.seen||this.seen.length<size)this.seen=new Uint32Array(size+64)
   const seen=this.seen.fill(0)
   for(let i=0;i<moving.length;i++){
     const a=moving[i],active=a.type===Body.DYNAMIC
     // Seated players keep their bodies in the world with collisions
     // disabled. Avoid searching every limb's neighborhood until exit.
     if(!a.collisionFilterMask)continue
     const end=a.position.x+a.boundingRadius
     for(let j=i+1;j<moving.length;j++){
       const b=moving[j]
       if(b.position.x-b.boundingRadius>end)break
       if(!active&&!events&&b.type!==Body.DYNAMIC)continue
       if(Math.abs(b.position.z-a.position.z)>a.boundingRadius+b.boundingRadius)continue
       if(!this.needBroadphaseCollision(a,b))continue
       if(a.index>b.index)this.intersectionTest(a,b,hi,lo)
       else this.intersectionTest(b,a,hi,lo)
     }
     if(!active&&!events||a.type===Body.STATIC||a.sleepState===Body.SLEEPING)continue
     cells(a,key=>{
       const list=this.grid.get(key)
       if(!list)return
       for(const b of list){
         if(b.world!==world||seen[b.index]===i+1)continue
         seen[b.index]=i+1
         const reach=a.boundingRadius+b.boundingRadius
         if(Math.abs(b.position.x-a.position.x)>reach||Math.abs(b.position.z-a.position.z)>reach||
            Math.abs(b.position.y-a.position.y)>reach)continue
         if(!this.needBroadphaseCollision(a,b))continue
         if(a.index>b.index)this.intersectionTest(a,b,hi,lo)
         else this.intersectionTest(b,a,hi,lo)
       }
     })
   }
   const order=hi.map((_,i)=>i)
   order.sort((i,j)=>hi[i].index-hi[j].index||lo[i].index-lo[j].index)
   for(const i of order){first.push(hi[i]);second.push(lo[i])}
 }
 collisionPairs(world,first,second){
   if(this.fixed?.size)return this.harborPairs(world,first,second)
   const moving=[],bodies=world.bodies
   for(let i=0;i<bodies.length;i++){
     const a=bodies[i],fixed=a.type===Body.STATIC
     const previous=fixed?moving:bodies
     // Small arenas have few movers. Reject separated sphere intervals
     // in place, keeping Cannon's pair order without sorting the arena.
     const {x,z}=a.position,r=a.boundingRadius
     const count=fixed?moving.length:i
     for(let j=0;j<count;j++){
       const b=previous[j],reach=r+b.boundingRadius
       if(Math.abs(b.position.x-x)>reach||Math.abs(b.position.z-z)>reach)continue
       if(this.needBroadphaseCollision(a,b))this.intersectionTest(a,b,first,second)
     }
     if(!fixed)moving.push(a)
   }
 }
}

// Free-play scenery shares the battle damage queue. Keep the original pieces
// separately from the live bodies so an area can always be rebuilt.
export function breakables(world,root,body){
 const pieces=[],land=[],loose=[],ground=new Map()
 // Damage can come from saved worlds and upgrades as well as a hit.
 // Track transitions here so all readers see them, including direct writes.
 const changed=new Set()
 let damageVersion=0,ordered=[]
 class Piece{
   constructor(kind,g,b,material,hp){
     this.kind=kind;this.g=g;this.bodies=[b];this.material=material
     this.health=this.capacity=hp;this.extras=[];this.order=pieces.length
   }
   get hp(){return this.health}
   set hp(value){
     if(value===this.health)return
     this.health=value;this.track()
   }
   get max(){return this.capacity}
   set max(value){
     if(value===this.capacity)return
     this.capacity=value;this.track()
   }
   track(){
     damageVersion++
     const size=changed.size
     if(this.health===this.capacity)changed.delete(this)
     else changed.add(this)
     if(changed.size!==size)ordered=null
   }
 }
 function add(kind,b,g,material='wood',hp=4){
   if(!g){
     g=new T.Group();root.add(g);g.position.copy(b.position)
   }
   const part=new Piece(kind,g,b,material,hp)
   b.piece=part;pieces.push(part)
   return part
 }
 function floor(kind,b,g,w,d,color,material='wood',hp=4){
   const part=add(kind,b,g,material,hp)
   part.floor={g,w,d,color}
   land.push(part)
   // Static walkable tiles overlap along seams. Retain creation order so
   // path checks, repairs and respawns agree even on a broken boundary.
   const {x,z}=g.position
   for(let i=Math.floor((x-w/2-.0001)/4);i<=Math.floor((x+w/2+.0001)/4);i++)
     for(let j=Math.floor((z-d/2-.0001)/4);j<=Math.floor((z+d/2+.0001)/4);j++){
       const key=i*1024+j
       if(!ground.has(key))ground.set(key,[])
       ground.get(key).push(part)
     }
   return part
 }
 function at(x,z){
   return ground.get(Math.floor(x/4)*1024+Math.floor(z/4))?.find(({floor:{w,d,g}})=>Math.abs(g.position.x-x)<=w/2+.0001&&Math.abs(g.position.z-z)<=d/2+.0001)||site.countryside?.at(x,z)
 }
 function height(x,z){
   const part=at(x,z)
   if(!part?.hp)return
   return part.floor.terrain?site.countryside.height(x,z):part.g.position.y
 }
 function support(part,base=at(part.g.position.x,part.g.position.z)){
   if(base){
     (base.fixtures??=[]).push(part.bodies[0])
     // Keep the reverse link for repairs. Bridging walls and roofs already
     // list every alternative in part.supports.
     if(!part.supports)part.base=base
   }
   return part
 }
 function cargo(o,kind){
   const part=add(kind,o.b,o.g,kind==='ball'?'rubber':'wood',kind==='ball'?3:4)
   part.cargo=o;loose.push(part)
 }
 function cloud(x,y,z,w,h,d,g,material,hp){
   const b=body(0,x,y,z,w,h,d)
   add('cloud',b,g,material,hp).floor={g,w,d,cloud:true}
   return b
 }
 function restore(part){
   part.hp=part.max;part.g.visible=true;part.wait=null
   if(part.mark)part.mark.visible=false
   for(const extra of part.extras)extra.visible=true
   for(const b of part.bodies){
     b.piece=part
     if(!b.world)world.addBody(b)
   }
 }
 function reset(){
   site.countryside?.reset()
   for(const part of pieces)restore(part)
 }
 // City planning needs clearance checks before the harbor mounts and
 // while it is still growing. Index new obstacles on demand. Test doors
 // and other moving obstacles at their current location, and always read
 // live health so that breaking or restoring scenery needs no index edit.
 const obstacles=new Map(),moving=[]
 let indexed=0
 function occupied(x,z,radius=.55){
   while(indexed<pieces.length){
     const q=pieces[indexed++]
     if(q.floor||q.cargo)continue
     if(q.bodies.some(b=>b.type!==Body.STATIC))moving.push(q)
     else for(const b of q.bodies)cells(b,key=>{
       if(!obstacles.has(key))obstacles.set(key,[])
       obstacles.get(key).push(q)
     })
   }
   const y=height(x,z)??0
   const blocked=q=>q.hp&&q.bodies.some(b=>{
     if(b.aabbNeedsUpdate)b.updateAABB()
     const {lowerBound:l,upperBound:u}=b.aabb
     return l.y<y+2.2&&u.y>y+.06&&l.x<x+radius&&u.x>x-radius&&l.z<z+radius&&u.z>z-radius
   })
   const right=Math.floor((x+radius)/4),bottom=Math.floor((z+radius)/4)
   for(let i=Math.floor((x-radius)/4);i<=right;i++)
     for(let j=Math.floor((z-radius)/4);j<=bottom;j++)
       if(obstacles.get(i*1024+j)?.some(blocked))return true
   return moving.some(blocked)
 }
 // Only physical arrivals need space apart or can restore emergency ground.
 // Markers and scrap wait if there is nowhere left to put them.
 function safe(x,z,arriving,radius=.55){
   if(arriving&&(!changed.size||land.every(part=>part.hp)))return {x,z}
   const nearby=[]
   if(arriving)for(const b of world.broadphase.mobile||world.bodies){
     if(b!==arriving&&b.type===Body.DYNAMIC&&
       (arriving.collisionFilterGroup===1||b.collisionFilterGroup!==arriving.collisionFilterGroup)&&
       b.position.y>-.25&&b.position.y<2.1)nearby.push(b)
   }
   function clear(a,b){
     return !nearby.some(({position:v})=>Math.abs(v.x-a)<1.17&&Math.abs(v.z-b)<1.17)&&!occupied(a,b,radius)
   }
   if(at(x,z)?.hp&&clear(x,z)&&(!arriving||[
     [x-.55,z],[x+.55,z],[x,z-.55],[x,z+.55]
   ].every(([a,b])=>at(a,b)?.hp)))return {x,z}
   const distance=({g:{position:v}})=>(v.x-x)**2+(v.z-z)**2
   const intact=land.filter(part=>part.hp).sort((a,b)=>distance(a)-distance(b))
   for(const {g:{position:v}} of intact)if(clear(v.x,v.z))return {x:v.x,z:v.z}
   if(!arriving)return null
   // After complete demolition several players and loose props may return
   // together. Use spare corners before rebuilding another landing panel.
   for(const {g:{position:v},floor:{w,d}} of intact){
     for(const i of [-1,1])for(const j of [-1,1]){
       const a=v.x+i*(w/2-.65),b=v.z+j*(d/2-.65)
       if(clear(a,b))return {x:a,z:b}
     }
   }
   const spare=land.filter(part=>!part.hp).sort((a,b)=>distance(a)-distance(b))
     .find(({g:{position:v}})=>clear(v.x,v.z))
   if(!spare)return {x,z}
   restore(spare)
   return {x:spare.g.position.x,z:spare.g.position.z}
 }
 function replenish(dt,active,place,parcel){
   for(const part of loose){
     if(part.hp)continue
     part.wait=(part.wait??6)-dt
     if(part.wait>0)continue
     const o=part.cargo
     restore(part);active.push(o)
     o.b.cooldown=o.bumpWait=0
     if(o.b===parcel?.item)parcel.recall(place)
     else{
       const {x,z}=safe(o.x,o.z,o.b)
       place(o.b,x,.65,z)
     }
   }
 }
 const site={pieces,land,add,floor,at,height,support,cargo,cloud,restore,reset,safe,occupied,replenish,
   get damageVersion(){return damageVersion},
   // Preserve the original tie-breaks for repairs and stable save order.
   get damaged(){return ordered??=[...changed].sort((a,b)=>a.order-b.order)}
 }
 return site
}
