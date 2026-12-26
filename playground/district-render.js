import * as T from 'three'

// One batch per shape and lighting mode. Store a full, immutable copy of
// each piece's transform so rebuilding a wall or changing views is lossless.
function batch(root,geometry,capacity,material=new T.MeshStandardMaterial()){
 const mesh=new T.InstancedMesh(geometry,material,capacity)
 mesh.setColorAt(0,new T.Color())
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.castShadow=mesh.receiveShadow=true
 mesh.frustumCulled=false // the list itself is culled below, per camera
 mesh.count=0;mesh.visible=false
 // Three's shadow pass marks the caster updated for the next render
 // frame. Alternate two draw objects over the same instance buffers so
 // the next player's viewport never reuses a stale GPU upload.
 const twin=new T.InstancedMesh(geometry,material,0)
 twin.instanceMatrix=mesh.instanceMatrix;twin.instanceColor=mesh.instanceColor
 twin.castShadow=twin.receiveShadow=true;twin.frustumCulled=twin.visible=false
 root.add(mesh,twin)
 mesh.select=second=>{
   twin.count=mesh.count
   mesh.visible=!second&&mesh.count>0
   twin.visible=second&&mesh.count>0
 }
 return mesh
}
function upload(mesh){
 if(!mesh.count)return
 for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,mesh.count*attr.itemSize)
   attr.needsUpdate=true
 }
}

export function sceneryBatches(root,batches,lamps,lit){
 const scratch=new T.Box3()
 const groups=[]
 for(const [geo,list] of batches){
   const material=new T.MeshStandardMaterial({roughness:.84})
   if([...lamps.values()].includes(geo)){
     material.emissive.setHex(0xffad39);material.emissiveIntensity=0;lit.push(material)
   }
   const mesh=batch(root,geo,list.length,material)
   const tiles=new Map()
   geo.computeBoundingBox()
   let dirty=true
   for(const [matrix,color,part] of list){
     const x=Math.floor(matrix.elements[12]/9),z=Math.floor(matrix.elements[14]/9)
     const key=x*1024+z
     if(!tiles.has(key))tiles.set(key,{box:new T.Box3(),items:[]})
     const tile=tiles.get(key)
     tile.box.union(scratch.copy(geo.boundingBox).applyMatrix4(matrix))
     const item={matrix,color,visible:true}
     tile.items.push(item)
     part.extras.push({set visible(on){
       if(on!==item.visible){item.visible=on;dirty=true}
     }})
   }
   // Repack only when crossing a tile boundary, turning the camera or
   // damaging scenery. A stationary player can reuse the previous upload.
   groups.push((view,shadow,second)=>{
     for(const tile of tiles.values()){
       const included=view.intersectsBox(tile.box)||!!shadow?.intersectsBox(tile.box)
       if(included!==tile.included){tile.included=included;dirty=true}
     }
     if(!dirty)return mesh.select(second)
     mesh.count=0
     for(const tile of tiles.values())if(tile.included){
       for(const item of tile.items)if(item.visible){
         mesh.setMatrixAt(mesh.count,item.matrix)
         mesh.setColorAt(mesh.count++,item.color)
       }
     }
     upload(mesh);mesh.select(second)
     dirty=false
   })
 }
 return groups
}

// Keep simulation visibility and object ownership intact. Only opaque,
// untextured leaves with the game's shared material can share a draw.
function plain(m){
 const a=m.material
 return m.castShadow&&m.receiveShadow&&a.isMeshStandardMaterial&&!a.map&&!a.transparent&&
   a.visible&&!a.vertexColors&&!a.emissive.r&&!a.emissive.g&&!a.emissive.b&&a.roughness===1&&a.metalness===0&&a.side===T.FrontSide
}
export function renderDistricts(scene,root,scenery){
 const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
 const view=new T.Frustum(),pv=new T.Matrix4(),sphere=new T.Sphere(),matrix=new T.Matrix4()
 const shapes=new Map(),restored=[]
 const candidates=[]
 let boxes=0,balls=0
 root.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.frustumCulled)return
   candidates.push(m)
   if(!plain(m))return
   const geo=m.geometry,{width,height,depth,radius}=geo.parameters||{}
   if(geo.type==='BoxGeometry'||geo.type==='RoundedBoxGeometry'){
     shapes.set(m,{scale:new T.Vector3(width,height,depth),rounded:geo.type==='RoundedBoxGeometry'})
     boxes++
   }
   if(geo.type==='SphereGeometry'&&radius===1&&geo.parameters.widthSegments===24){
     shapes.set(m,{ball:true})
     balls++
   }
 })
 const box=batch(root,new T.BoxGeometry(),boxes)
 const round=batch(root,new T.SphereGeometry(1,24,16),balls)
 const distant=batch(root,new T.SphereGeometry(1,10,7),balls)
 let second=false
 const previous=scene.onBeforeRender,after=scene.onAfterRender
 scene.onBeforeRender=function(renderer,scene,camera,target){
   previous.call(this,renderer,scene,camera,target)
   if(!root.visible)return
   view.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   // Linear fog uses camera-space depth. A radial cutoff would make
   // scenery pop at the left and right edges of wide split-screen views.
   if(scene.fog?.isFog){
     view.planes[4].setComponents(0,0,1,scene.fog.far).applyMatrix4(camera.matrixWorld)
   }
   // The first player updates the shared sun map for every viewport.
   // Preserve all its casters, including objects behind that player.
   let shadow
   const map=renderer.shadowMap
   if(sun&&map.enabled&&(map.autoUpdate||map.needsUpdate)){
     if(!sun.shadow.map)sun.shadow.camera.updateProjectionMatrix()
     sun.shadow.updateMatrices(sun)
     shadow=sun.shadow.getFrustum()
   }
   second=!second
   for(const pack of scenery)pack(view,shadow,second)
   box.count=round.count=distant.count=0
   for(const m of candidates){
     if(!m.visible||!m.material.fog)continue
     let parent=m.parent
     while(parent&&parent!==root&&parent.visible)parent=parent.parent
     if(parent!==root)continue
     if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
     sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
     if(view.intersectsSphere(sphere)||m.castShadow&&shadow?.intersectsSphere(sphere)){
       const shape=shapes.get(m)
       if(!shape||!plain(m))continue
       const far=sphere.center.distanceToSquared(camera.position)>Math.max(28*28,sphere.radius*sphere.radius*2000)
       if(shape.rounded&&!far)continue
       const draw=shape.ball?(far?distant:round):box
       matrix.copy(m.matrixWorld)
       if(shape.scale)matrix.scale(shape.scale)
       draw.setMatrixAt(draw.count,matrix)
       draw.setColorAt(draw.count++,m.material.color)
     }
     m.visible=false;restored.push(m)
   }
   for(const mesh of [box,round,distant]){upload(mesh);mesh.select(second)}
 }
 scene.onAfterRender=function(renderer,scene,camera){
   for(const m of restored)m.visible=true
   restored.length=0
   after.call(this,renderer,scene,camera)
 }
}
