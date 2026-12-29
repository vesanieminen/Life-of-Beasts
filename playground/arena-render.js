import * as T from 'three'

// Match the model-view and inverse-transpose normal matrices Three computes
// on the CPU. Multiplying two float matrices in GLSL instead loses precision
// at the seams of adjacent planks and painted markings.
function projection(shader,name){
 shader.vertexShader='attribute mat4 '+name+';\n'+shader.vertexShader.replace(
   '#include <project_vertex>', 'vec4 mvPosition='+name+'*vec4(transformed,1.0);gl_Position=projectionMatrix*mvPosition;')
}
function shade(shader){
 projection(shader,'arenaView')
 shader.vertexShader='attribute mat3 arenaNormal;\n'+shader.vertexShader.replace(
   '#include <defaultnormal_vertex>', 'vec3 transformedNormal=arenaNormal*objectNormal;')
}
// Three's opaque sort, using the original material ID for each batch.
function order(a,b){
 return a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
   (a.object.arenaSource||a.material).id-(b.object.arenaSource||b.material).id||a.z-b.z||a.id-b.id
}
function nearFirst(a,b){return a.z-b.z||a.m.id-b.m.id}

const shapes=new Set(['BoxGeometry','RoundedBoxGeometry','CylinderGeometry','ConeGeometry','SphereGeometry'])
function plain(a){
 return a.isMeshStandardMaterial&&!a.transparent&&!a.map&&!a.vertexColors&&
   !a.emissive.r&&!a.emissive.g&&!a.emissive.b&&a.side===T.FrontSide&&!a.flatShading&&a.fog
}
// Upload only the prefix consumed by this camera. Each upload starts at
// zero, so it supersedes the last range even if a hidden draw skipped it.
function upload(attribute,count){
 attribute.clearUpdateRanges()
 attribute.addUpdateRange(0,count)
 attribute.needsUpdate=true
}
const stride=16+16+9 // world, model-view, normal
function prepare(root,depth,scenery){
 const group=new T.Group(),buckets=new Map(),packs=[]
 root.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.frustumCulled||!m.receiveShadow||
      m.renderOrder||!shapes.has(m.geometry.type)||!plain(m.material))return
   const key=m.geometry.id+':'+m.material.id+':'+m.castShadow
   if(!buckets.has(key))buckets.set(key,[])
   buckets.get(key).push({m,z:0})
 })
 for(const members of buckets.values()){
   if(members.length<4)continue
   const {geometry,castShadow,material:source}=members[0].m
   if(!geometry.boundingSphere)geometry.computeBoundingSphere()
   const attribute=size=>new T.InstancedBufferAttribute(new Float32Array(size*members.length),size).setUsage(T.DynamicDrawUsage)
   // Scenery can contain hundreds of parts, of which only a handful
   // enter a split-screen camera. Pack their three color matrices in one
   // upload. Small, independently animated rigs retain their own buffers.
   const stream=scenery?new T.InstancedInterleavedBuffer(new Float32Array(stride*members.length),stride).setUsage(T.DynamicDrawUsage):null
   const view=stream?new T.InterleavedBufferAttribute(stream,16,16):attribute(16)
   const normal=stream?new T.InterleavedBufferAttribute(stream,9,32):attribute(9)
   const shadow=castShadow?attribute(16):null
   if(stream)for(const item of members)item.bound=new T.Sphere()
   function shape(){
     const g=new T.BufferGeometry()
     g.index=geometry.index
     g.attributes={...geometry.attributes,arenaView:view,arenaNormal:normal}
     if(shadow)g.attributes.arenaShadow=shadow
     return g
   }
   const copy=source.clone()
   copy.onBeforeCompile=shade
   const draw=new T.InstancedMesh(shape(),copy,stream?0:members.length)
   if(stream)draw.instanceMatrix=new T.InterleavedBufferAttribute(stream,16,0)
   else draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
   // Three marks casters as updated in the *next* render frame. Alternate
   // draw objects over the same buffers so each split view gets a fresh upload.
   const twin=new T.InstancedMesh(shape(),copy,0)
   twin.instanceMatrix=draw.instanceMatrix
   const pack={members,source,geometry,draw,twin,stream,view,normal,shadow,colors:0,depths:0}
   for(const mesh of [draw,twin]){
     // The CPU bounding sphere also reads world matrices for depth sorting.
     if(stream)mesh.getMatrixAt=(i,target)=>target.fromArray(stream.array,i*stride)
     mesh.arenaSource=source
     mesh.receiveShadow=true;mesh.frustumCulled=false
     mesh.customDepthMaterial=depth
     mesh.onBeforeShadow=function(){this.count=pack.depths}
     mesh.onAfterShadow=function(){this.count=pack.colors}
     group.add(mesh)
   }
   packs.push(pack)
 }
 return {group,packs,second:false}
}

export function batchArena(scene,surface,horizon,pier,arenas,rigs){
 const cache=new WeakMap(),depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
 depth.onBeforeCompile=shader=>projection(shader,'arenaShadow')
 const mv=new T.Matrix4(),normal=new T.Matrix3(),pv=new T.Matrix4()
 const view=new T.Frustum(),sphere=new T.Sphere(),projected=new T.Vector3()
 const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
 const hidden=[],mounted=[],visible=[]
 const before=scene.onBeforeRender,after=scene.onAfterRender
 function project(root,camera,shadow,scenery=true){
   if(!root.visible||root.parent!==scene)return
   if(!cache.has(root))cache.set(root,prepare(root,depth,scenery))
   const pose=scene.matrixWorldAutoUpdate?null:scene.userData.pose
   const batch=cache.get(root)
   scene.add(batch.group);mounted.push(batch.group)
   batch.second=!batch.second
   for(const pack of batch.packs){
     const {members,draw,twin,source,geometry,stream}=pack
     const mesh=batch.second?twin:draw
     draw.visible=twin.visible=false
     if(!source.visible||!plain(source))continue
     mesh.material.color.copy(source.color)
     let d=0
     for(const item of members){
       const {m}=item
       // Damage, flashing tiles, new attachments and hidden parents must
       // take effect immediately, even halfway through a cached round.
       if(!m.visible||m.children.length||m.material!==source||m.geometry!==geometry||
          m.castShadow!==!!pack.shadow||!m.receiveShadow||!m.layers.test(camera.layers))continue
       let p=m.parent
       while(p&&p!==root&&p.visible)p=p.parent
       if(p!==root)continue
       // Local cameras share a pose. Standalone renders can change the
       // transforms at any time and always need a fresh bound.
       const bound=item.bound||sphere
       if(!stream||pose==null||pose!==item.pose){
         bound.copy(geometry.boundingSphere).applyMatrix4(m.matrixWorld)
         item.pose=pose
       }
       if(pack.shadow&&shadow?.intersectsSphere(bound)){
         mv.multiplyMatrices(sun.shadow.camera.matrixWorldInverse,m.matrixWorld).toArray(pack.shadow.array,16*d++)
       }
       if(view.intersectsSphere(bound)){
         item.z=projected.copy(bound.center).applyMatrix4(pv).z
         visible.push(item)
       }
       m.visible=false;hidden.push(m)
     }
     visible.sort(nearFirst)
     const n=visible.length
     for(let i=0;i<n;i++){
       const {matrixWorld}=visible[i].m
       mv.multiplyMatrices(camera.matrixWorldInverse,matrixWorld)
       normal.getNormalMatrix(mv)
       if(stream){
         matrixWorld.toArray(stream.array,i*stride)
         mv.toArray(stream.array,i*stride+16)
         normal.toArray(stream.array,i*stride+32)
       }else{
         mv.toArray(pack.view.array,16*i)
         normal.toArray(pack.normal.array,9*i)
         mesh.setMatrixAt(i,matrixWorld)
       }
     }
     visible.length=0
     // The shared sun and the current player have independent frusta.
     mesh.count=pack.colors=n;pack.depths=d
     mesh.castShadow=d>0;mesh.visible=n+d>0
     if(stream){
       if(d)upload(pack.shadow,d*16)
       if(n)upload(stream,n*stride)
     }else{
       if(d)pack.shadow.needsUpdate=true
       if(n)pack.view.needsUpdate=pack.normal.needsUpdate=mesh.instanceMatrix.needsUpdate=true
     }
   }
 }
 scene.onBeforeRender=function(renderer,scene,camera,target){
   before.call(this,renderer,scene,camera,target)
   const root=arenas.layout?.root||pier
   view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   let shadow
   const map=renderer.shadowMap
   if(sun&&map.enabled&&(map.autoUpdate||map.needsUpdate)){
     if(!sun.shadow.map)sun.shadow.camera.updateProjectionMatrix()
     sun.shadow.updateMatrices(sun)
     shadow=sun.shadow.getFrustum()
   }
   if(root.visible){
     project(surface,camera,shadow)
     project(horizon,camera,shadow)
     project(root,camera,shadow)
   }
   // The independently posed limbs of each active rig share a material.
   // First-person cameras hide their own rig before this pass.
   for(const rig of rigs)project(rig,camera,shadow,false)
   if(mounted.length)renderer.setOpaqueSort(order)
 }
 scene.onAfterRender=function(renderer,scene,camera){
   if(mounted.length)renderer.setOpaqueSort(null)
   for(const m of hidden)m.visible=true
   for(const group of mounted)scene.remove(group)
   hidden.length=mounted.length=0
   after.call(this,renderer,scene,camera)
 }
}
