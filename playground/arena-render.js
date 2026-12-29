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
function prepare(root,depth){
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
   const view=attribute(16),normal=attribute(9),shadow=castShadow?attribute(16):null
   function shape(){
     const g=new T.BufferGeometry()
     g.index=geometry.index
     g.attributes={...geometry.attributes,arenaView:view,arenaNormal:normal}
     if(shadow)g.attributes.arenaShadow=shadow
     return g
   }
   const copy=source.clone()
   copy.onBeforeCompile=shade
   const draw=new T.InstancedMesh(shape(),copy,members.length)
   draw.instanceMatrix.setUsage(T.DynamicDrawUsage)
   // Three marks casters as updated in the *next* render frame. Alternate
   // draw objects over the same buffers so each split view gets a fresh upload.
   const twin=new T.InstancedMesh(shape(),copy,0)
   twin.instanceMatrix=draw.instanceMatrix
   const pack={members,source,geometry,draw,twin,view,normal,shadow,colors:0,depths:0}
   for(const mesh of [draw,twin]){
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
 const view=new T.Frustum(),sphere=new T.Sphere()
 const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
 const hidden=[],mounted=[],visible=[]
 const before=scene.onBeforeRender,after=scene.onAfterRender
 function project(root,camera,shadow){
   if(!root.visible||root.parent!==scene)return
   if(!cache.has(root))cache.set(root,prepare(root,depth))
   const batch=cache.get(root)
   scene.add(batch.group);mounted.push(batch.group)
   batch.second=!batch.second
   for(const pack of batch.packs){
     const {members,draw,twin,source,geometry}=pack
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
       sphere.copy(geometry.boundingSphere).applyMatrix4(m.matrixWorld)
       if(pack.shadow&&shadow?.intersectsSphere(sphere)){
         mv.multiplyMatrices(sun.shadow.camera.matrixWorldInverse,m.matrixWorld).toArray(pack.shadow.array,16*d++)
       }
       if(view.intersectsSphere(sphere)){
         item.z=sphere.center.applyMatrix4(pv).z
         visible.push(item)
       }
       m.visible=false;hidden.push(m)
     }
     visible.sort(nearFirst)
     const n=visible.length
     for(let i=0;i<n;i++){
       const {matrixWorld}=visible[i].m
       mv.multiplyMatrices(camera.matrixWorldInverse,matrixWorld).toArray(pack.view.array,16*i)
       normal.getNormalMatrix(mv).toArray(pack.normal.array,9*i)
       mesh.setMatrixAt(i,matrixWorld)
     }
     visible.length=0
     // The shared sun and the current player have independent frusta.
     mesh.count=pack.colors=n;pack.depths=d
     mesh.castShadow=d>0;mesh.visible=n+d>0
     if(d)pack.shadow.needsUpdate=true
     if(n)pack.view.needsUpdate=pack.normal.needsUpdate=mesh.instanceMatrix.needsUpdate=true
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
   for(const rig of rigs)project(rig,camera,shadow)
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
