import * as T from 'three'

// One batch per shape and lighting mode. Store a full, immutable copy of
// each piece's transform so rebuilding a wall or changing views is lossless.
function batch(root,geometry,capacity,material=new T.MeshStandardMaterial(),casts=true){
 const mesh=new T.InstancedMesh(geometry,material,capacity)
 mesh.setColorAt(0,new T.Color())
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 mesh.instanceColor.setUsage(T.DynamicDrawUsage)
 mesh.castShadow=casts;mesh.receiveShadow=true
 mesh.frustumCulled=false // the list itself is culled below, per camera
 mesh.count=0;mesh.visible=false
 // Three's shadow pass marks the caster updated for the next render
 // frame. Alternate two draw objects over the same instance buffers so
 // the next player's viewport never reuses a stale GPU upload.
 const twin=new T.InstancedMesh(geometry,material,0)
 twin.instanceMatrix=mesh.instanceMatrix;twin.instanceColor=mesh.instanceColor
 twin.castShadow=casts;twin.receiveShadow=true;twin.frustumCulled=twin.visible=false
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
   // Outside the immediate neighborhood, silhouettes need fewer segments.
   // Keep the original close-up geometry and every object's damage owner.
   const coarse=geo.type==='SphereGeometry'?new T.SphereGeometry(1,6,4):
     geo.type==='CylinderGeometry'?new T.CylinderGeometry(1,1,1,6):geo
   // Batches bypass Three's frustum culling. Keep scenery outside the
   // light volume out of the depth pass even when it fills the view.
   const distant=batch(root,coarse,list.length,material,false)
   const tiles=new Map()
   geo.computeBoundingBox()
   let dirty=true
   for(const [matrix,color,part] of list){
     const x=Math.floor(matrix.elements[12]/6),z=Math.floor(matrix.elements[14]/6)
     const key=x*1024+z
     if(!tiles.has(key))tiles.set(key,{box:new T.Box3(),items:[]})
     const tile=tiles.get(key)
     scratch.copy(geo.boundingBox).applyMatrix4(matrix)
     tile.box.union(scratch)
     const span=Math.max(scratch.max.x-scratch.min.x,scratch.max.y-scratch.min.y,scratch.max.z-scratch.min.z)
     const maxLevel=span<.22?1:span<.48?2:span<.8?3:4
     const item={matrix,color,visible:true,maxLevel}
     tile.items.push(item)
     tile.detail=Math.min(tile.detail??4,maxLevel)
     part.extras.push({set visible(on){
       if(on!==item.visible){item.visible=on;tile.cache=null;dirty=true}
     }})
   }
   // The contents of most cells do not change between cameras. Cache
   // contiguous blocks, so a second view copies floats instead of walking
   // tens of thousands of individual scene objects.
   function pack(tile){
     const matrices=new Float32Array(tile.items.length*16),colors=new Float32Array(tile.items.length*3)
     let n=0
     for(const item of tile.items)if(item.visible&&item.maxLevel>=tile.level){
       item.matrix.toArray(matrices,n*16)
       item.color.toArray(colors,n*3);n++
     }
     return {matrices:matrices.subarray(0,n*16),colors:colors.subarray(0,n*3),count:n}
   }
   groups.push((view,shadow,second,eye,detail,light)=>{
     for(const tile of tiles.values()){
       // Reuse the last light volume between shadow refreshes so a
       // stationary view never alternates between two detail levels.
       const caster=light?.intersectsBox(tile.box)
       const included=shadow&&caster||view.intersectsBox(tile.box)
       const d=included&&!caster?tile.box.distanceToPoint(eye):0
       const level=!included?0:d>66*detail?4:d>44*detail?3:d>24*detail?2:1
       if(level!==tile.level){tile.level=level;dirty=true}
     }
     if(dirty){
       mesh.count=distant.count=0
       for(const tile of tiles.values())if(tile.level){
         if(!tile.cache)tile.cache=[]
         const k=tile.level>tile.detail?tile.level:0
         const data=tile.cache[k]??=pack(tile)
         const draw=tile.level>1?distant:mesh
         draw.instanceMatrix.array.set(data.matrices,draw.count*16)
         draw.instanceColor.array.set(data.colors,draw.count*3)
         draw.count+=data.count
       }
       upload(mesh)
       upload(distant)
       dirty=false
     }
     mesh.select(second)
     distant.select(second)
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
// Merged vehicle and resident shells contain thousands of tiny bevels.
// Beyond 24 m collapse vertices in the same 7 cm cell, retaining each
// color boundary. Only the index changes, so paint edits reach both levels.
function coarseShell(geo){
 const {position:p,color:c}=geo.attributes
 const cells=new Map(),index=[]
 let previous=-1
 for(let i=0;i<p.count;i++){
   const tint=c.getX(i)+c.getY(i)*257+c.getZ(i)*65537
   if(tint!==previous){cells.clear();previous=tint}
   const key=Math.round(p.getX(i)*14)*1048576+Math.round(p.getY(i)*14)*1024+Math.round(p.getZ(i)*14)
   if(!cells.has(key))cells.set(key,i)
   index.push(cells.get(key))
 }
 let count=0
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   if(a!==b&&a!==c&&b!==c){index[count++]=a;index[count++]=b;index[count++]=c}
 }
 index.length=count
 const coarse=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(geo.attributes))coarse.setAttribute(name,attr)
 coarse.setIndex(index);coarse.boundingSphere=geo.boundingSphere
 return coarse
}
export function renderDistricts(scene,root,scenery){
 const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
 const view=new T.Frustum(),pv=new T.Matrix4(),sphere=new T.Sphere(),matrix=new T.Matrix4()
 const shapes=new Map(),restored=[]
 const candidates=[],simplified=new Map(),changed=[]
 const bulb=new T.SphereGeometry(1,8,6)
 let boxes=0,balls=0,poles=0
 root.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.frustumCulled)return
   candidates.push(m)
   const geo=m.geometry,{width,height,depth,radius,radiusTop,radiusBottom}=geo.parameters||{}
   if(!geo.index&&m.material.vertexColors&&geo.attributes.color&&geo.attributes.position.count>420)
     simplified.set(geo,coarseShell(geo))
   if(!plain(m)){
     if(geo.type==='SphereGeometry'&&radius===1)simplified.set(geo,bulb)
     return
   }
   if(geo.type==='CylinderGeometry'&&radiusTop===radiusBottom&&geo.parameters.radialSegments===32){
     shapes.set(m,{pole:true,scale:new T.Vector3(radiusTop,height,radiusTop)})
     poles++
   }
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
 const pole=batch(root,new T.CylinderGeometry(1,1,1,14),poles)
 const round=batch(root,new T.SphereGeometry(1,16,12),balls)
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
   const detail=scene.userData.sceneryDetailScale||1
   const area=detail*detail
   const light=map.enabled&&sun?.shadow.map?sun.shadow.getFrustum():shadow
   for(const pack of scenery)pack(view,shadow,second,camera.position,detail,light)
   box.count=round.count=distant.count=pole.count=0
   for(const m of candidates){
     if(!m.visible||!m.material.fog)continue
     let parent=m.parent
     while(parent&&parent!==root&&parent.visible)parent=parent.parent
     if(parent!==root)continue
     if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
     sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
     const d=sphere.center.distanceToSquared(camera.position),r=sphere.radius*sphere.radius
     if((view.intersectsSphere(sphere)||m.castShadow&&shadow?.intersectsSphere(sphere))&&
        (d<19*19*area||d<r*34000*area)){
       const shape=shapes.get(m)
       if(!shape||!plain(m)){
         const lod=simplified.get(m.geometry)
         if(lod&&d>24*24*area){changed.push([m,m.geometry]);m.geometry=lod}
         continue
       }
       const far=d>Math.max(13*13,r*880)*area
       if(shape.rounded&&!far)continue
       const draw=shape.pole?pole:shape.ball?(far?distant:round):box
       matrix.copy(m.matrixWorld)
       if(shape.scale)matrix.scale(shape.scale)
       draw.setMatrixAt(draw.count,matrix)
       draw.setColorAt(draw.count++,m.material.color)
     }
     m.visible=false;restored.push(m)
   }
   for(const mesh of [box,round,distant,pole]){upload(mesh);mesh.select(second)}
 }
 scene.onAfterRender=function(renderer,scene,camera){
   for(const m of restored)m.visible=true
   for(const [m,geo] of changed)m.geometry=geo
   restored.length=changed.length=0
   after.call(this,renderer,scene,camera)
 }
}
