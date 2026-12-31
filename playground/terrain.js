import * as T from 'three'
import {ridgeRoute} from './ridge-bridge.js'
import {verges} from './verges.js'
import {Heightfield,Body,Vec3} from 'cannon-es'
import {bounds,cell,side,inner,index,countryside,bridgeY,riverX,crossings,span,stripeOffset} from './countryside.js'

// Normals span the whole island, including the edges between physics
// patches. Road markings are shaded on the actual surface. There is no
// layer of road panels to snag wheels or flicker through on a bend.
function groundMaterial(city){
 // Compute curbs, sidewalk seams and paint directly on the heightfield.
 // They follow craters and never add wheel-catching collision seams.
 const {plaza}=city
 // The ridge deck ends exactly at the district boundary. Carry its
 // approach paint one metre underneath it so a pixel straddling this
 // edge never samples the heather on the far side of the border.
 const [ridgeX,ridgeZ]=ridgeRoute.at(-1)
 const blocks=city.districts.map(({x,z,w,d,xs,zs})=>{
   const apron=z+d/2===ridgeZ?`||all(lessThan(abs(p-vec2(${ridgeX},${ridgeZ})),vec2(3.1,1.)))`:''
   return `if(all(lessThan(abs(p-vec2(${x},${z})),vec2(${w/2},${d/2})))${apron})origin=vec2(${xs[0]},${zs[0]});`
 }).join('\n')
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94})
 material.onBeforeCompile=shader=>{
   shader.vertexShader='attribute vec4 lane; varying vec4 road; varying vec2 ground;\n'+shader.vertexShader
     .replace('#include <begin_vertex>','#include <begin_vertex>\n road=lane; ground=position.xz;')
   shader.fragmentShader='varying vec4 road; varying vec2 ground;\n'+shader.fragmentShader
     .replace('#include <color_fragment>',`#include <color_fragment>
       vec2 p=ground;
       float grain=sin(p.x*2.7+sin(p.y*4.))*sin(p.y*3.1-p.x);
       float mottling=sin(p.x*.62+sin(p.y*.59))*cos(p.y*.86);
       diffuseColor.rgb*=1.+grain*.022+mottling*.052;
       float edge=road.z;
       float aa=clamp(fwidth(edge)*.62,.038,.46);
       float gravel=1.-smoothstep(3.55,4.52,edge+grain*.08+mottling*.14);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.59,.412,.234),gravel*.82);
       float dash=length(road.xy);
       float along=abs(fract(road.w/4.)-.5);
       float stripe=(1.-smoothstep(.067,.093+aa,dash))*(1.-smoothstep(.21,.29,along));
       float sides=1.-smoothstep(.046,.068+aa,abs(edge-${stripeOffset}));
       vec3 paving=mix(vec3(.115,.161,.226)*(1.+grain*.024),vec3(.99,.677,.142),stripe);
       paving=mix(paving,vec3(.99,.945,.748),sides);
       diffuseColor.rgb=mix(diffuseColor.rgb,paving,1.-smoothstep(3.53-aa,3.54+aa,edge));
       vec2 lot=abs(p-vec2(${plaza.x},${plaza.z}));
       if(lot.x<${plaza.w/2}. && lot.y<${plaza.d/2}.){
         bool paved=p.y>31.8 && p.y<46.5 && p.x<254.;
         diffuseColor.rgb=paved ? vec3(.118,.17,.23) : vec3(.676,.61,.48);
         if(p.y>29. && p.x>255. || p.y>47.) diffuseColor.rgb=vec3(.21,.56,.14);
       }
       vec2 origin=vec2(1000.);
       ${blocks}
       float pixel=clamp(length(fwidth(p))*.38,.015,.32);
       if(origin.x<500.){
         vec2 cell=abs(mod(p-origin+vec2(20.,18.),vec2(40.,36.))-vec2(20.,18.));
         float curb=min(cell.x,cell.y),corner=max(cell.x,cell.y);
         float dash=abs(fract((cell.x<cell.y?p.y:p.x)*.25)-.5);
         float mark=(1.-smoothstep(.07,.1+pixel,curb))*(1.-smoothstep(.20,.25,dash))*step(7.,corner);
         float line=(1.-smoothstep(.04,.08+pixel,abs(curb-3.66)))*step(6.6,corner);
         vec2 slab=abs(fract(p*.5)-.5);
         float join=smoothstep(.472-pixel*.35,.498,max(slab.x,slab.y));
         vec3 walk=vec3(.69,.65,.56)*(1.-.14*join+.014*grain);
         vec3 asphalt=mix(vec3(.095,.132,.178)*(1.+grain*.025),vec3(.98,.62,.045),mark);
         asphalt=mix(asphalt,vec3(.93,.92,.79),line);
         float bend=max(0.,6.-corner);
         float lip=curb-.18*bend*bend;
         walk=mix(walk,vec3(.95,.90,.78),1.-smoothstep(.1,.14+pixel,abs(lip-4.1)));
         vec3 city=mix(asphalt,walk,smoothstep(3.99-pixel,4.+pixel,lip));
         diffuseColor.rgb=mix(city,vec3(.28,.58,.158)*(1.+mottling*.06),smoothstep(6.91,7.+pixel,curb));
       }
     `)
 }
 return material
}

// Cannon's default heightfield AABB is infinite, and its ray cell test
// only considers two opposite vertices. Bound our unscaled, axis-aligned
// patches by all four corners instead, including on cross slopes.
class Patch extends Heightfield{
 calculateWorldAABB(p,q,low,high){
   low.set(p.x,p.y+this.minValue,p.z-(this.data[0].length-1)*cell)
   high.set(p.x+(this.data.length-1)*cell,p.y+this.maxValue,p.z)
 }
 getAabbAtIndex(i,j,{lowerBound,upperBound}){
   const a=this.data[i],b=this.data[i+1]
   lowerBound.set(i*cell,j*cell,Math.min(a[j],a[j+1],b[j],b[j+1]))
   upperBound.set((i+1)*cell,(j+1)*cell,Math.max(a[j],a[j+1],b[j],b[j+1]))
 }
}
const size=32
export function terrain({world,site,root,normal}){
 const land=countryside(),material=groundMaterial(land.city),patches=new Map()
 const {values,dist,colors,arc,rx,rz}=land
 const plant=verges(land)
 const key=(x,z)=>Math.floor((x-bounds.left)/size)*1024+Math.floor(z/size)
 const at=(x,z)=>patches.get(key(x,z))
 // Patches with the same dimensions share their immutable triangles.
 // Heights, normals and the Cannon columns remain local to each patch.
 const grids=new Map()
 const clip=new T.Frustum(),pv=new T.Matrix4(),strip=new T.Box3()
 let viewFrame=-1
 function gridIndex(nx,nz){
   const key=nx+':'+nz
   if(!grids.has(key)){
     const tri=[]
     for(let j=0;j<nz-1;j++)for(let i=0;i<nx-1;i++){
       const k=i+j*nx
       tri.push(k,k+1,k+nx,k+nx+1,k+nx,k+1)
     }
     grids.set(key,new T.Uint16BufferAttribute(tri,1))
   }
   return grids.get(key)
 }
 const tint=new T.Color()
 function patch(x,z,w,d){
   const nx=w/cell+1,nz=d/cell+1,n=nx*nz
   let top=-6,low=Infinity
   const data=[]
   for(let i=0;i<nx;i++){
     const column=new Float32Array(nz)
     for(let j=0;j<nz;j++){
       const y=values[index(x+i*cell,z+d-j*cell)]
       top=Math.max(top,y);low=Math.min(low,y)
       column[j]=y
     }
     data.push(column)
   }
   if(top< -3)return
   const geo=new T.BufferGeometry(),pos=new Float32Array(3*n),norm=new Float32Array(3*n)
   const color=new Float32Array(3*n),lane=new Float32Array(4*n)
   for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
     const a=x+i*cell,b=z+d-j*cell,k=i+j*nx,q=index(a,b)
     pos[k*3]=a;pos[k*3+2]=b
     tint.setHex(colors[q]).toArray(color,k*3)
     const river=Math.abs(a-riverX)<span/2&&crossings.some(v=>Math.abs(v-b)<9)
     lane[4*k]=rx[q];lane[4*k+1]=rz[q];lane[4*k+2]=river?10:dist[q];lane[4*k+3]=arc[q]
   }
   geo.setAttribute('position',new T.BufferAttribute(pos,3))
   geo.setAttribute('normal',new T.BufferAttribute(norm,3))
   geo.setAttribute('color',new T.BufferAttribute(color,3))
   geo.setAttribute('lane',new T.BufferAttribute(lane,4))
   geo.setIndex(gridIndex(nx,nz))
   const g=new T.Mesh(geo,material)
   g.receiveShadow=true;g.name='Countryside';root.add(g)
   // The shared grid index runs from south to north. Trim invisible
   // strips at either end without splitting the draw or moving vertices.
   // The grass has its own bounds and can extend beyond this hillside.
   const heights=new Float32Array(2*nz),stride=6*(nx-1),margin=.025
   function visibleRow(j){
     const i=2*j,b=z+d-j*cell
     strip.min.set(x,Math.min(heights[i],heights[i+2]),b-cell)
     strip.max.set(x+w,Math.max(heights[i+1],heights[i+3]),b)
     return clip.intersectsBox(strip.expandByScalar(margin))
   }
   g.onBeforeRender=(renderer,scene,camera)=>{
     // Three increments this counter for each split viewport.
     if(viewFrame!==renderer.info.render.frame){
       viewFrame=renderer.info.render.frame
       clip.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
     }
     if(!clip.intersectsBox(geo.boundingBox))return geo.setDrawRange(0,0)
     let start=0,end=nz-1
     while(start<end&&!visibleRow(start))start++
     while(end>start&&!visibleRow(end-1))end--
     geo.setDrawRange(start*stride,(end-start)*stride)
   }
   g.onAfterRender=()=>geo.setDrawRange(0,Infinity)
   const field=new Patch(data,{elementSize:cell,minValue:low-4,maxValue:top})
   const b=new Body({mass:0,material:normal,shape:field,position:new Vec3(x,0,z+d)})
   b.quaternion.setFromAxisAngle(new Vec3(1,0,0),-Math.PI/2)
   b.aabbNeedsUpdate=true;b.terrain=true
   world.addBody(b)
   const part=site.add('hillside',b,g,'stone',1000)
   part.floor={g,w,d,terrain:true}
   const direction=new T.Vector3(),regrow=plant(g,x,z,w,d)
   function sync(){
     for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
       const k=i+j*nx,q=index(x+i*cell,z+d-j*cell)
       pos[k*3+1]=data[i][j]=values[q]
       heights[2*j]=i?Math.min(heights[2*j],data[i][j]):data[i][j]
       heights[2*j+1]=i?Math.max(heights[2*j+1],data[i][j]):data[i][j]
       const dx=(values[q-1]??values[q])-(values[q+1]??values[q])
       const dz=(values[q-side]??values[q])-(values[q+side]??values[q])
       direction.set(dx,2*cell,dz).normalize().toArray(norm,3*k)
     }
     geo.attributes.position.needsUpdate=geo.attributes.normal.needsUpdate=true
     geo.computeBoundingBox()
     geo.boundingBox.expandByScalar(margin)
     geo.computeBoundingSphere()
     field.update();regrow?.()
   }
   sync()
   patches.set(key(x,z),{part,sync})
 }
 for(let z=bounds.top;z<bounds.bottom;){
   const edge=Math.min(bounds.bottom,(Math.floor(z/size)+1)*size)
   for(let x=bounds.left;x<bounds.right;x+=size){
     if(!inner(x+size/2,(z+edge)/2))patch(x,z,size,edge-z)
   }
   z=edge
 }
 // Impacts sculpt a small bowl in the local grid, including neighboring
 // patches. Treating a whole physics patch as one slab would erase a hill.
 const original=values.slice(),edits=new Map(),dirty=new Set()
 function change(q,depth){
   if(!Number.isInteger(q)||q<0||q>=values.length||!Number.isInteger(depth)||depth<0||depth>400)return
   const x=bounds.left+q%side*cell,z=bounds.top+Math.floor(q/side)*cell
   if(inner(x,z)||depth===(edits.get(q)||0))return
   if(depth)edits.set(q,depth)
   else edits.delete(q)
   land.editVersion++
   values[q]=original[q]-depth/100
   land.shore?.(x,z)
   for(const a of [-cell,cell])for(const b of [-cell,cell]){
     const p=at(x+a,z+b)
     if(p)dirty.add(p)
   }
 }
 function update(){
   for(const p of dirty)p.sync()
   if(dirty.size)land.refreshScenery?.(dirty)
   dirty.clear()
 }
 function dig({x,z},amount){
   const r=2.7+Math.min(1.7,amount*.22)
   const cx=Math.round(x/cell)*cell,cz=Math.round(z/cell)*cell
   for(let i=cx-4;i<=cx+4;i+=cell)for(let j=cz-4;j<=cz+4;j+=cell){
     const f=1-((x-i)**2+(z-j)**2)/(r*r)
     if(f<=0||i<bounds.left||i>bounds.right||j<bounds.top||j>bounds.bottom)continue
     const q=index(i,j)
     change(q,Math.min(400,(edits.get(q)||0)+Math.round(Math.min(134,amount*17)*f*f)))
   }
   update()
   // Sleeping cargo normally wakes on support removal. Here the patch
   // remains in place even as its surface sinks under a vehicle or load.
   for(const b of world.broadphase.mobile||[]){
     if(b.sleepState===Body.SLEEPING&&Math.hypot(b.position.x-x,b.position.z-z)<r+b.boundingRadius)b.wakeUp()
   }
 }
 for(const p of patches.values())p.part.dig=dig
 function reset(){
   for(const q of edits.keys())change(q,0)
   update()
 }
 land.at=(x,z)=>land.height(x,z)!==undefined?at(x,z)?.part:undefined
 Object.assign(land,{edits,editVersion:0,change,update,reset})
 site.countryside=land
 return land
}
