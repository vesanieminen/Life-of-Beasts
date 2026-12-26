import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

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

// Fade clouds between this camera and its player only. Split views share meshes.
const direction=new T.Vector3(),offset=new T.Vector3()
export function fadeClouds(clouds,camera,player){
 direction.copy(camera.position).sub(player.pos)
 const dist=direction.length()
 direction.normalize()
 for(const {g} of clouds){
   offset.copy(g.position).sub(player.pos);offset.y-=.7
   const dot=offset.dot(direction)
   g.material=dot>0&&dot<dist+2&&offset.lengthSq()-dot*dot<10?veil:foam
 }
}
