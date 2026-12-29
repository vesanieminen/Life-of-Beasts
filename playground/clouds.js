import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sound} from './audio.js'

// One shared mesh per puff cluster, with a level walkable top and soft edges.
const shape=mergeGeometries([
 [0,-.84,0,3.35,.93,2.52],[-2,-.81,.15,1.66,.88,1.73],
 [1.9,-.85,.1,1.78,.93,1.86],[-.32,-.87,-1.25,1.83,.87,1.47],
 [.2,-.9,1.3,1.75,.91,1.42]
].map(([x,y,z,w,h,d])=>new T.SphereGeometry(1,12,8).scale(w,h,d).translate(x,y,z)))
const foam=new T.MeshStandardMaterial({color:0xfffaff,roughness:1})
const veil=foam.clone()
veil.transparent=true;veil.opacity=.16;veil.depthWrite=false

export function skyRoute(root,solid,radius,height,count,phase=0){
 const clouds=[]
 for(let i=0;i<count;i++){
   const angle=phase+i*Math.PI*2/count,x=radius*Math.cos(angle),z=radius*Math.sin(angle)
   const top=typeof height==='function'?height(x,z,i):height+(i%2)*1.25
   const g=new T.Mesh(shape,foam)
   root.add(g);g.position.set(x,top,z);g.receiveShadow=true
   const b=solid(x,top-.72,z,5.9,1.44,4.1,g,'cloud',3)
   b.cloud=true
   clouds.push({g,b,w:5.9,d:4.1,cloud:true})
 }
 return clouds
}

// Battle clouds share one countdown across all players. Start on the
// first supporting contact, so jumping in place cannot reset the clock.
const warning=2,drop=3,returnAt=drop+8
function tint(t,alpha){
 // Never change the shared foam or veil, or a second player's view.
 t.mist??=veil.clone()
 t.dim??=veil.clone()
 t.mist.opacity=alpha
 t.dim.opacity=alpha*veil.opacity
 t.g.material=t.mist
}
export function resetBattleClouds(clouds){
 // Called before unmount. The arena remount restores all the colliders.
 for(const t of clouds||[]){
   t.elapsed=t.returning=null
   t.g.position.x=t.b.position.x
   t.g.material=foam;t.g.visible=true
 }
}
// The fighter's normal footing check also handles ragdolls. Crates and
// side impacts never reach this path.
export function standOnCloud(t){
 t.elapsed??=0
 return t.elapsed>=warning
}
export function stepBattleClouds(clouds,world,dt){
 for(const t of clouds){
   const {g,b}=t
   if(t.returning!=null){
     t.returning+=dt
     if(t.returning>=.6){t.returning=null;g.material=foam}
     else tint(t,.18+.82*t.returning/.6)
   }
   if(t.elapsed==null)continue
   t.elapsed+=dt
   const age=t.elapsed+1e-8
   if(age<warning)continue
   if(age<drop){
     g.position.x=b.position.x+.14*Math.sin((age-warning)*52)
     tint(t,(drop-age)**2)
   }else if(b.world){
     world.removeBody(b)
     g.position.x=b.position.x;g.visible=false
     sound('puff',.68,.95)
   }else if(age>=returnAt){
     // Never rebuild a solid platform inside a falling player or crate.
     if(b.aabbNeedsUpdate)b.updateAABB()
     if(world.broadphase.aabbQuery(world,b.aabb).some(q=>q.mass&&q.collisionFilterMask))continue
     world.addBody(b)
     t.elapsed=null;t.returning=0
     g.visible=true;tint(t,.18)
   }
 }
}

// Fade clouds between this camera and its player only. Split views share meshes.
const direction=new T.Vector3(),offset=new T.Vector3()
export function fadeClouds(clouds,camera,player){
 direction.copy(camera.position).sub(player.pos)
 const dist=direction.length()
 direction.normalize()
 for(const t of clouds){
   const {g}=t
   offset.copy(g.position).sub(player.pos);offset.y-=.7
   const dot=offset.dot(direction)
   const close=dot>0&&dot<dist+2&&offset.lengthSq()-dot*dot<10
   const fading=t.returning!=null||t.elapsed>=warning
   g.material=fading?(close?t.dim:t.mist):(close?veil:foam)
 }
}
