import * as T from 'three'
import {pavementEdges} from './pavement.js'
import {rigidDraw} from './rigid-model.js'

// One matrix carries 16 table indices. Draw 16 cubes at once, but only
// four of the higher polygon shapes to limit padding. Each of those
// four consecutive instances reads one column of the same matrix.
const packet=16
function repeatShape(geo,size){
 const stride=geo.attributes.position.count
 for(const key of ['position','normal','uv']){
   const {array,itemSize}=geo.attributes[key]
   const copies=new Float32Array(array.length*size)
   for(let i=0;i<size;i++)copies.set(array,i*array.length)
   geo.setAttribute(key,new T.BufferAttribute(copies,itemSize))
 }
 const indices=[]
 for(let i=0;i<size;i++)for(const n of geo.index.array)indices.push(i*stride+n)
 geo.clearGroups()
 geo.setIndex(indices)
 if(size===4){
   // The near and distant mesh have different vertex counts but share
   // the material. Keep the shape number independent of tessellation.
   const slots=new Uint8Array(stride*size)
   for(let i=0;i<size;i++)slots.fill(i,stride*i,stride*(i+1))
   geo.setAttribute('shapeSlot',new T.BufferAttribute(slots,1))
 }
}

// The opaque unit boxes are orthogonal, untextured and single-sided.
// At most one face of each opposing pair can face a perspective camera.
// Draw the three positive faces and turn each pair toward the eye in the
// vertex shader. These half-turns reproduce BoxGeometry's original corner
// order, normal and diagonal. The light still gets all six original faces.
function boxFaces(box,material,map){
 const size=map?packet:1
 if(map)repeatShape(box,size)
 // The untextured depth pass needs only positions. The first two faces
 // contain all eight corners. Reuse those vertices for the other four
 // faces, keeping even grazing triangles and their exact winding.
 const indices=box.index.array,order=[...indices]
 const p=box.attributes.position,corner=[]
 for(let i=0;i<24;i++){
   let j=0
   while(p.getX(j)!==p.getX(i)||p.getY(j)!==p.getY(i)||p.getZ(j)!==p.getZ(i))j++
   corner.push(j)
 }
 for(let i=0;i<size;i++)for(const face of [0,2,4]){
   const start=i*36+face*6
   order.push(...indices.subarray(start,start+6))
 }
 for(const i of indices)order.push(i-i%24+corner[i%24])
 box.clearGroups();box.setIndex(order);box.setDrawRange(36*size,18*size)
 material.customProgramCacheKey=()=>'boxFaces'+!!map+box.drawRange.count
 material.onBeforeCompile=shader=>{
   if(map)readTable(shader,map,size)
   const half=box.drawRange.count===18*size
   const turn=half?`
       vec3 axis=mat3(instanceMatrix)*normal;
       vec3 eye=cameraPosition-instanceMatrix[3].xyz;
       vec3 turn=vec3(1.);
       if(dot(axis,eye)<0.)turn=normal.y>.5?vec3(1.,-1.,-1.):vec3(-1.,1.,-1.);
       objectNormal*=turn;`:''
   // Use the selected local face, also when drawing the six-face reference.
   const sides=map?`
       if(walls>0&&abs(objectNormal.y)<.5){
         int side=(abs(objectNormal.x)>.5?1:4)*(objectNormal.x+objectNormal.z>0.?1:2);
         if((walls & side)!=0){gl_Position=vec4(0.,0.,0.,1.);return;}
       }`:''
   shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',
     '#include <beginnormal_vertex>'+turn+sides)
   if(half)shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n transformed*=turn;')
 }
}

// The largest static batches store one affine transform per four float
// texels. The last row carries the tint and buried sides. A
// camera sends one exact index per visible shape via the matrix attribute.
// Restore the original values before lighting, face selection and shadows.
function readTable(shader,map,size){
 shader.uniforms.shapeTable={value:map}
 const slot=size===4?'4*(gl_InstanceID%4)+int(shapeSlot)':'gl_VertexID/24'
 if(size===4)shader.vertexShader='attribute float shapeSlot;\n'+shader.vertexShader
 shader.vertexShader='uniform highp sampler2D shapeTable;\n'+shader.vertexShader.replace('void main() {',`void main() {
     int slot=${slot};
     int id=int(instanceMatrix[slot/4][slot%4]);
     if(id<0){gl_Position=vec4(0.,0.,0.,1.);return;}
     ivec2 base=ivec2((id%512)*4,id/512);
     vec4 x=texelFetch(shapeTable,base,0);
     vec4 y=texelFetch(shapeTable,base+ivec2(1,0),0);
     vec4 z=texelFetch(shapeTable,base+ivec2(2,0),0);
     vec3 tint=vec3(x.w,y.w,z.w);
     mat4 placement=mat4(vec4(x.xyz,0.),vec4(y.xyz,0.),vec4(z.xyz,0.),texelFetch(shapeTable,base+ivec2(3,0),0));
     ${size===packet?'int walls=int(placement[3].w)-1; placement[3].w=1.;':''}
     #define instanceMatrix placement
     #define instanceColor tint
   `)
}

// The selected pieces of a cell fit inside its original bounds even
// after damage. Accept an entire run when the innermost corner clears
// every plane. Leave a margin for the table's float32 rounding.
function containsCell(planes,{min,max}){
 for(let k=0;k<6;k++){
   const {normal:n,constant}=planes[k]
   if(n.x*(n.x<0?max.x:min.x)+n.y*(n.y<0?max.y:min.y)+n.z*(n.z<0?max.z:min.z)+constant<.05)return false
 }
 return true
}

// Cells crossing a frustum boundary can contain hundreds of shapes.
// Test transformed local boxes against the actual light or camera
// planes. Retain uncertain edges and the original draw order.
function clipStream(geometry,map,size,depth){
 if(!geometry.boundingBox)geometry.computeBoundingBox()
 const half=geometry.boundingBox.getSize(new T.Vector3()).multiplyScalar(.5)
 const center=geometry.boundingBox.getCenter(new T.Vector3())
 const box=new T.Box3()
 const previous=new T.Frustum(),result={}
 let buffer,lastSource,lastVersion,lastTotal
 return (frustum,source,total,blocks,tints)=>{
   // A shadow refresh can reuse unchanged scenery. Damage, movement
   // or a new projection invalidates this shortcut. A prefix shrink
   // may change the count without touching the source attribute.
   if(source===lastSource&&lastVersion===source.version&&lastTotal===total&&
      previous.planes.every((p,i)=>p.equals(frustum.planes[i])))return result
   previous.copy(frustum)
   lastSource=source;lastVersion=source.version;lastTotal=total
   const data=map?map.image.data:source.array,ids=map&&source.array
   const capacity=map?Math.ceil(total/packet):total
   if(!buffer||buffer.count<capacity){
     const n=T.MathUtils.ceilPowerOfTwo(capacity)
     buffer=new T.InstancedBufferAttribute(new Float32Array(n*16),16,false,map?packet/size:1)
     buffer.setUsage(T.DynamicDrawUsage)
     // Three uploads geometry attributes before the object's shadow
     // callback. Only the depth draw binds this one as its instance matrix.
     if(depth)geometry.setAttribute('sunInstances',buffer)
     result.matrix=buffer
     if(tints)result.color=new T.InstancedBufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
   }
   const out=buffer.array
   // A moving frustum often covers the same group of shapes.
   // Preserve the unchanged prefix of an indexed list on the GPU.
   let count=0,first=map?Infinity:0
   let blockIndex=0,endOfCell=0
   for(let i=0;i<total;i++){
     if(blocks&&i===endOfCell){
       let block
       do{block=blocks[blockIndex++]}while(!block.count)
       endOfCell+=block.count
       if(block.count>=8&&block.box&&containsCell(frustum.planes,block.box)){
         for(;i<endOfCell;i++,count++){
           if(out[count]!==ids[i]){out[count]=ids[i];first=Math.min(first,count)}
         }
         i--
         continue
       }
     }
     const id=map?ids[i]:i
     if(id<0)continue
     const j=id*16
     if(size===packet&&!data[j+1]&&!data[j+2]&&!data[j+4]&&!data[j+6]&&!data[j+8]&&!data[j+9]){
       // The overwhelmingly common case is a translated, scaled unit
       // box. Its center and extents are already in the static table.
       const x=data[j+12],y=data[j+13],z=data[j+14]
       const dx=Math.abs(data[j])*.5+.025,dy=Math.abs(data[j+5])*.5+.025,dz=Math.abs(data[j+10])*.5+.025
       box.min.set(x-dx,y-dy,z-dz)
       box.max.set(x+dx,y+dy,z+dz)
     }else for(let k=0;k<3;k++){
       const a=data[j+k],b=data[j+4+k],c=data[j+8+k]
       const middle=data[j+12+k]+a*center.x+b*center.y+c*center.z
       const radius=Math.abs(a)*half.x+Math.abs(b)*half.y+Math.abs(c)*half.z+.025
       box.min.setComponent(k,middle-radius)
       box.max.setComponent(k,middle+radius)
     }
     if(!frustum.intersectsBox(box))continue
     if(map){
       if(out[count]!==id){out[count]=id;first=Math.min(first,count)}
     }else{
       for(let k=0;k<16;k++)out[count*16+k]=data[j+k]
       if(tints)for(let k=0;k<3;k++)result.color.array[count*3+k]=tints.array[i*3+k]
     }
     count++
   }
   const end=map?Math.ceil(count/packet)*packet:count*16
   if(map)for(let i=count;i<end;i++){
     if(out[i]!==-1){out[i]=-1;first=Math.min(first,i)}
   }
   if(first<end){
     // A hidden group may still have a pending range. Keep its tail in
     // case the next frame grows back to an already matching suffix.
     const pending=buffer.updateRanges[0]
     const start=Math.min(first,pending?.start??Infinity)
     const stop=pending?Math.max(end,pending.start+pending.count):end
     buffer.clearUpdateRanges()
     buffer.addUpdateRange(start,stop-start)
     buffer.needsUpdate=true
   }
   if(tints&&count){
     const attr=result.color
     attr.clearUpdateRanges()
     attr.addUpdateRange(0,count*3)
     attr.needsUpdate=true
   }
   result.count=count
   return result
 }
}

// One batch per shape and lighting mode. Store a full, immutable copy of
// each piece's transform so rebuilding a wall or changing views is lossless.
function batch(root,geometry,capacity,material=new T.MeshStandardMaterial(),casts=true,map){
 const size=map?(geometry.type==='BoxGeometry'?packet:4):1
 const box=geometry.type==='BoxGeometry'&&geometry.drawRange.count===18*size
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
 mesh.userData.districtBatch=twin.userData.districtBatch=true
 root.add(mesh,twin)
 if(map){
   const data=map.image.data
   const depth=casts?new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking}):null
   if(depth){
     depth.customProgramCacheKey=()=>'shapeDepth'+size
     depth.onBeforeCompile=shader=>readTable(shader,map,size)
   }
   for(const m of [mesh,twin]){
     if(box)m.userData.boxPacket=size
     else m.userData.shapePacket=size
     if(depth)m.customDepthMaterial=depth
     m.onBeforeRender=function(){this.count=Math.ceil(mesh.logicalCount/size)}
     m.onAfterRender=function(){this.count=mesh.logicalCount}
     m.getMatrixAt=function(i,out){
       out.fromArray(data,this.instanceMatrix.array[i]*16)
       out.elements[3]=out.elements[7]=out.elements[11]=0
       out.elements[15]=1
       return out
     }
     m.getColorAt=function(i,out){
       const j=this.instanceMatrix.array[i]*16
       return out.setRGB(data[j+3],data[j+7],data[j+11])
     }
   }
 }
 // The shadow list also includes casters behind the first player.
 mesh.shadowOnly=0
 let filter,depthCount,originalMatrix
 if(casts){
   mesh.onBeforeShadow=twin.onBeforeShadow=function(){
     originalMatrix=this.instanceMatrix
     if(depthCount!==undefined)this.instanceMatrix=geometry.attributes.sunInstances
     this.count=depthCount??Math.ceil((mesh.logicalCount+mesh.shadowOnly)/size)
     if(box)geometry.setDrawRange(54*size,36*size)
   }
   mesh.onAfterShadow=twin.onAfterShadow=function(){
     this.instanceMatrix=originalMatrix
     this.count=mesh.logicalCount
     if(box)geometry.setDrawRange(36*size,18*size)
   }
 }
 mesh.bind=stream=>{
   mesh.source=stream
   if(stream.matrix){
     if(map)stream.matrix.meshPerAttribute=packet/size
     mesh.instanceMatrix=twin.instanceMatrix=stream.matrix
   }
   if(stream.color)mesh.instanceColor=twin.instanceColor=stream.color
   mesh.count=stream.count
   mesh.shadowOnly=stream.shadowOnly
 }
 mesh.select=(second,shadow,clip)=>{
   const active=mesh.count>0||!!shadow&&mesh.shadowOnly>0
   depthCount=undefined
   if(casts&&active&&shadow&&mesh.count+mesh.shadowOnly>=16){
     filter??=clipStream(geometry,map,size,true)
     depthCount=Math.ceil(filter(shadow,mesh.instanceMatrix,mesh.count+mesh.shadowOnly,map&&mesh.source.blocks).count/size)
   }
   // The sun needs the entire source, including the hidden tail.
   // Bind only the surviving camera IDs for upload after selecting
   // casters. Each local viewport retains its own compact buffer.
   // Moving batches include nearby casters behind P1 on sun updates.
   // Their depth list is already independent at this point. Send only
   // the actual camera's transforms and matching tints to the color pass.
   if((map||shadow&&mesh.moving)&&mesh.count>=16){
     const visible=mesh.source.visible??=clipStream(geometry,map,size,false)
     const draw=visible(clip,mesh.instanceMatrix,mesh.count,mesh.source.blocks,mesh.source.color)
     if(draw.color)mesh.instanceColor=twin.instanceColor=draw.color
     mesh.instanceMatrix=twin.instanceMatrix=draw.matrix
     mesh.count=draw.count
   }
   mesh.logicalCount=twin.count=mesh.count
   mesh.visible=!second&&active
   twin.visible=second&&active
 }
 return mesh
}
function upload(mesh){
 const count=mesh.count+mesh.shadowOnly
 if(!count)return
 for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
   attr.clearUpdateRanges()
   attr.addUpdateRange(0,count*attr.itemSize)
   attr.needsUpdate=true
 }
}

// Retain the selected instances in each split view. A camera change no
// longer overwrites the next player's buffers. Grow to the visible set,
// never allocate four copies of the entire city for every detail level.
function writeStream(mesh,stream,blocks,shadowOnly,limit,indexed=false){
 // The cell cache returns the same block until a piece changes or a
 // different detail band is needed. A turn can alter only the distant
 // list or the shadow tail. Leave every matching prefix on the GPU.
 const previous=stream.blocks??=[]
 let total=0,first=0
 while(first<blocks.length&&blocks[first]===previous[first])total+=blocks[first++].count
 let offset=total
 for(let i=first;i<blocks.length;i++)total+=blocks[i].count
 if(total&&(!stream.matrix||total>(indexed?stream.matrix.array.length:stream.matrix.count))){
   first=offset=0
   let size=Math.min(indexed?limit+packet-1:limit,T.MathUtils.ceilPowerOfTwo(total))
   if(indexed)size=Math.ceil(size/packet)*packet
   const attr=n=>new T.InstancedBufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage)
   if(indexed)stream.matrix=new T.InstancedBufferAttribute(new Float32Array(size),packet).setUsage(T.DynamicDrawUsage)
   else{stream.matrix=attr(16);stream.color=attr(3)}
 }
 if(indexed&&total){
   const end=Math.ceil(total/packet)*packet
   // End the last packet with clipped slots, even on a prefix-only shrink.
   if(total!==end)stream.matrix.array.fill(-1,total,end)
   if(total>offset||total!==end){
     const attr=stream.matrix,start=Math.min(offset,attr.updateRanges[0]?.start??Infinity)
     attr.clearUpdateRanges();attr.addUpdateRange(start,end-start);attr.needsUpdate=true
   }
 }else if(total>offset){
   for(const attr of [stream.matrix,stream.color]){
     // A stream containing only casters can skip several frames. Include
     // any range Three hasn't uploaded yet when it becomes visible again.
     const start=Math.min(offset*attr.itemSize,attr.updateRanges[0]?.start??Infinity)
     attr.clearUpdateRanges()
     attr.addUpdateRange(start,total*attr.itemSize-start)
     attr.needsUpdate=true
   }
 }
 for(let i=first;i<blocks.length;i++){
   const block=previous[i]=blocks[i]
   if(!block.count)continue
   if(indexed)stream.matrix.array.set(block.ids,offset)
   else{
     stream.matrix.array.set(block.matrices,offset*16)
     stream.color.array.set(block.colors,offset*3)
   }
   offset+=block.count
 }
 previous.length=blocks.length
 stream.count=total-shadowOnly
 stream.shadowOnly=shadowOnly
 mesh.bind(stream)
}
const padding=Array.from({length:packet},(_,count)=>({count,ids:new Float32Array(count).fill(-1)}))
export function sceneryBatches(root,batches,lamps,lit){
 const scratch=new T.Box3()
 const groups=[]
 for(const [geo,list] of batches){
   const material=new T.MeshStandardMaterial({roughness:.84})
   if([...lamps.values()].includes(geo)){
     material.emissive.setHex(0xffad39);material.emissiveIntensity=0;lit.push(material)
   }
   // Reserve the shared table for large batches. WebGL 2 guarantees
   // at least 2048 texels on each side and highp vertex texture reads.
   const capacity=list.length
   const grouped=geo.type==='SphereGeometry'||geo.type==='CylinderGeometry'
   const indexed=(grouped&&capacity>320||geo.type==='BoxGeometry'&&capacity>4096)&&capacity<=512*2048
   const transforms=new Float32Array((indexed?Math.ceil(capacity/512)*512:capacity)*16)
   const map=indexed?new T.DataTexture(transforms,2048,transforms.length/8192,T.RGBAFormat,T.FloatType):null
   if(map)map.needsUpdate=true
   if(geo.type==='BoxGeometry')boxFaces(geo,material,map)
   else if(map){
     repeatShape(geo,4)
     material.onBeforeCompile=shader=>readTable(shader,map,4)
   }
   const mesh=batch(root,geo,0,material,true,map)
   // Outside the immediate neighborhood, silhouettes need fewer segments.
   // Keep the original close-up geometry and every object's damage owner.
   const coarse=geo.type==='SphereGeometry'?new T.SphereGeometry(1,6,4):
     geo.type==='CylinderGeometry'?new T.CylinderGeometry(1,1,1,6):geo
   // Batches bypass Three's frustum culling. Keep scenery outside the
   // light volume out of the depth pass even when it fills the view.
   if(map&&coarse!==geo)repeatShape(coarse,4)
   const distant=batch(root,coarse,0,material,false,map)
   const tiles=new Map()
   geo.computeBoundingBox()
   let version=0
   // One small reference per breakable piece, with the original detail
   // band stored in the signed byte. Damage changes only the sign.
   class Member{
     constructor(tile,index){this.tile=tile;this.index=index}
     set visible(on){
       const {tile,index}=this,level=tile.levels[index]
       if(!!on===(level>0))return
       tile.levels[index]=-level
       tile.hidden+=on?-1:1
       tile.cache=null
       version++
     }
   }
   for(const entry of list){
     const [matrix,,part]=entry
     const x=Math.floor(matrix.elements[12]/6),z=Math.floor(matrix.elements[14]/6)
     const key=x*1024+z
     if(!tiles.has(key))tiles.set(key,{box:new T.Box3(),items:[],levels:[],index:tiles.size,hidden:0})
     const tile=tiles.get(key)
     scratch.copy(geo.boundingBox).applyMatrix4(matrix)
     tile.box.union(scratch)
     const span=Math.max(scratch.max.x-scratch.min.x,scratch.max.y-scratch.min.y,scratch.max.z-scratch.min.z)
     const maxLevel=span<.22?1:span<.48?2:span<.8?3:4
     part.extras.push(new Member(tile,tile.items.length))
     tile.items.push(entry)
     tile.levels.push(maxLevel)
     tile.detail=Math.min(tile.detail??4,maxLevel)
   }
   // Calculate bounds at construction precision. Keep just the exact
   // floats the GPU uses, ordered by cell, after the city is built.
   const tints=indexed?null:new Float32Array(capacity*3)
   const ids=indexed?new Float32Array(capacity):null
   const edges=indexed&&!grouped?pavementEdges(map):null
   let offset=0
   for(const tile of tiles.values()){
     const start=offset
     for(const [matrix,color,part] of tile.items){
       matrix.toArray(transforms,offset*16)
       edges?.add(offset,matrix.elements,part)
       if(indexed){
         ids[offset]=offset
         transforms[offset*16+3]=color.r
         transforms[offset*16+7]=color.g
         transforms[offset*16+11]=color.b
       }else color.toArray(tints,offset*3)
       offset++
     }
     tile.full=indexed?{box:tile.box,count:offset-start,ids:ids.subarray(start,offset)}:
       {count:offset-start,matrices:transforms.subarray(start*16,offset*16),colors:tints.subarray(start*3,offset*3)}
     tile.levels=Int8Array.from(tile.levels)
     tile.items=null
   }
   edges?.finish()
   // Intact cells already have a contiguous block for their full detail.
   // Pack a filtered copy only for a damaged or distant cell that needs it.
   function pack({full,levels,box},level){
     let count=0
     for(const band of levels)if(band>=level)count++
     if(indexed){
       const ids=new Float32Array(count)
       let n=0
       for(let i=0;i<levels.length;i++)if(levels[i]>=level)ids[n++]=full.ids[i]
       return {ids,count,box}
     }
     const matrices=new Float32Array(count*16),colors=new Float32Array(count*3)
     let n=0
     for(let i=0;i<levels.length;i++)if(levels[i]>=level){
       for(let j=0;j<16;j++)matrices[n*16+j]=full.matrices[i*16+j]
       for(let j=0;j<3;j++)colors[n*3+j]=full.colors[i*3+j]
       n++
     }
     return {matrices,colors,count}
   }
   function contents(tile,level){
     if(!tile.hidden&&level<=tile.detail)return tile.full
     const cache=tile.cache??=[]
     const key=level>tile.detail?level:0
     return cache[key]??=pack(tile,level)
   }
   // Test a block of neighboring cells once. Keep the original iteration
   // order for packing so that coplanar details still draw identically.
   const blocks=new Map()
   for(const tile of tiles.values()){
     const {min,max}=tile.box
     const key=Math.floor((min.x+max.x)/60)*1024+Math.floor((min.z+max.z)/60)
     if(!blocks.has(key))blocks.set(key,{box:new T.Box3(),cells:[],active:0})
     const block=blocks.get(key)
     block.cells.push(tile)
     block.box.union(tile.box)
   }
   const cells=[...tiles.values()],regions=[...blocks.values()]
   const front=[],behind=[],far=[],streams=[]
   let previousLight
   groups.push((view,shadow,second,eye,detail,light,clip,slot,reuse,lightVersion)=>{
     const stream=streams[slot]??={levels:new Int8Array(cells.length),near:{},far:{}}
     const {levels}=stream,bit=1<<slot
     let dirty=stream.version!==version
     // Dynamic shadows still refresh on schedule. Recalculate static
     // coverage only when the sun projection or enabled state changes.
     const refresh=lightVersion!==previousLight
     previousLight=lightVersion
     if(!reuse||dirty||refresh)for(const block of regions){
       if(refresh){
         block.lit=light&&light.intersectsBox(block.box)
         if(block.lit)for(const tile of block.cells)tile.lit=light.intersectsBox(tile.box)
       }
       const seen=view.intersectsBox(block.box)
       if(seen||block.lit)block.active|=bit
       else if(block.active&bit)block.active&=~bit
       else continue
       for(const tile of block.cells){
         const caster=block.lit&&tile.lit
         let level=0
         if(seen&&view.intersectsBox(tile.box)){
           const d=caster?0:tile.box.distanceToPoint(eye)
           level=d>66*detail?4:d>44*detail?3:d>24*detail?2:1
           // Don't repack when only the nominal distance band changed.
           if(level>1&&level<=tile.detail)level=2
         }else if(caster){
           level=!clip.intersectsBox(tile.box)?-1:shadow?1:0
         }
         if(level!==levels[tile.index]){levels[tile.index]=level;dirty=true}
       }
     }
     if(dirty){
       front.length=far.length=behind.length=0
       for(let i=0;i<levels.length;i++){
         const level=levels[i]
         if(level<0)behind.push(contents(cells[i],1))
         else if(level)(level>1?far:front).push(contents(cells[i],level))
       }
       let hidden=0
       if(indexed&&behind.length){
         let n=0
         for(const block of front)n+=block.count
         const group=grouped?4:packet
         hidden=(group-n%group)%group
         if(hidden)front.push(padding[hidden])
       }
       for(const block of behind){front.push(block);hidden+=block.count}
       writeStream(mesh,stream.near,front,hidden,capacity,indexed)
       writeStream(distant,stream.far,far,0,capacity,indexed)
       stream.version=version
     }else{
       mesh.bind(stream.near)
       distant.bind(stream.far)
     }
     mesh.select(second,shadow,clip)
     distant.select(second,null,clip)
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
 const cells=new Map(),index=new Uint32Array(p.count)
 let previous=-1
 for(let i=0;i<p.count;i++){
   const tint=c.getX(i)+c.getY(i)*257+c.getZ(i)*65537
   if(tint!==previous){cells.clear();previous=tint}
   const key=Math.round(p.getX(i)*14)*1048576+Math.round(p.getY(i)*14)*1024+Math.round(p.getZ(i)*14)
   let first=cells.get(key)
   if(first===undefined){first=i;cells.set(key,i)}
   index[i]=first
 }
 let count=0
 for(let i=0;i<index.length;i+=3){
   const a=index[i],b=index[i+1],c=index[i+2]
   if(a!==b&&a!==c&&b!==c){index[count++]=a;index[count++]=b;index[count++]=c}
 }
 const coarse=new T.BufferGeometry()
 for(const [name,attr] of Object.entries(geo.attributes))coarse.setAttribute(name,attr)
 coarse.setIndex(p.count<65535?new T.Uint16BufferAttribute(index.subarray(0,count),1):
   new T.Uint32BufferAttribute(index.subarray(0,count),1))
 coarse.boundingSphere=geo.boundingSphere
 return coarse
}
export function renderDistricts(scene,root,scenery){
 const sun=scene.children.find(m=>m.isDirectionalLight&&m.castShadow)
 const view=new T.Frustum(),clip=new T.Frustum(),pv=new T.Matrix4(),matrix=new T.Matrix4()
 const bounds=new Map()
 const simplified=new Map(),changed=[]
 const bulb=new T.SphereGeometry(1,8,6)
 let boxes=0,balls=0,poles=0
 root.traverse(m=>{
   if(!m.isMesh||m.isInstancedMesh||m.children.length||!m.frustumCulled)return
   const item={m,sphere:new T.Sphere(),shape:null}
   bounds.set(m,item)
   const geo=m.geometry,{width,height,depth,radius,radiusTop,radiusBottom}=geo.parameters||{}
   // Repeated props such as serving trays share the same source geometry.
   if(!geo.index&&m.material.vertexColors&&geo.attributes.color&&geo.attributes.position.count>420&&!simplified.has(geo))
     simplified.set(geo,coarseShell(geo))
   if(!plain(m)){
     if(geo.type==='SphereGeometry'&&radius===1)simplified.set(geo,bulb)
     return
   }
   if(geo.type==='CylinderGeometry'&&radiusTop===radiusBottom&&geo.parameters.radialSegments===32){
     item.shape={pole:true,scale:new T.Vector3(radiusTop,height,radiusTop)}
     poles++
   }
   if(geo.type==='BoxGeometry'||geo.type==='RoundedBoxGeometry'){
     item.shape={scale:new T.Vector3(width,height,depth),rounded:geo.type==='RoundedBoxGeometry'}
     boxes++
   }
   if(geo.type==='SphereGeometry'&&radius===1&&geo.parameters.widthSegments===24){
     item.shape={ball:true}
     balls++
   }
 })
 const box=batch(root,new T.BoxGeometry(),boxes)
 const pole=batch(root,new T.CylinderGeometry(1,1,1,14),poles)
 const round=batch(root,new T.SphereGeometry(1,16,12),balls)
 const distant=batch(root,new T.SphereGeometry(1,10,7),balls)
 const moving=[box,round,distant,pole]
 for(const m of moving)m.moving={matrix:m.instanceMatrix,color:m.instanceColor,count:0,shadowOnly:0}
 // Collect the current pose once for all local cameras. The scene graph
 // remains the source of visibility, including newly spawned debris, broken
 // parts and passengers. Underwater draws change the visible set mid-frame.
 const fields=[],parents=[],draws=[],empty=[]
 let original,second=false,pose,fog
 // A viewRadius covers every pose, attachment and shadow caster of a
 // model directly under the fixed district root. Keep the scene order
 // by grouping the other children into consecutive runs between models.
 const runs=[],selected=[],region=new T.Sphere()
 let count=0
 function nextRun(model){
   const r=runs[count]??={direct:[],candidates:[]}
   r.model=model;r.ready=false
   r.direct.length=r.candidates.length=0
   count++
   return r
 }
 function prepare(update){
   count=fields.length=parents.length=0
   if(update)root.updateWorldMatrix(false,false)
   let common
   for(const m of root.children){
     if(m.userData.viewRadius){
       if(!m.visible)continue
       nextRun(m)
       common=null
     }else collect(m,update,common??=nextRun(null))
   }
   runs.length=count
 }
 function collect(m,update,run){
   // Static batch twins alternate after a shadow draw, even within a frame.
   if(m.userData.districtBatch){run.direct.push(m);return}
   if(!m.visible)return
   // The terrain patch and grass share fixed identity transforms. Keep
   // them together unless another child (for example a crack) was added.
   if(m.userData.fieldBounds&&m.children.length===1&&m.children[0].name==='Verge'){
     fields.push(m)
     return
   }
   if(update)m.updateWorldMatrix(false,false)
   if(m.isMesh||m.isLine||m.isPoints||m.isSprite||m.isLight){
     const item=bounds.get(m)
     if(item&&m.material.fog){
       if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
       item.sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
       run.candidates.push(item)
     }else run.direct.push(m)
     if(m.children.length)parents.push(m,m.children)
   }
   for(const child of m.children)collect(child,update,run)
 }
 // At fixed signals, rails and apartment walls only the material or
 // visibility changes. Keep the world bounds of the original leaf meshes.
 // A new child (e.g. a crack) puts the model back on the normal path.
 const fixed=new Map()
 for(const model of root.children)if(model.userData.fixedModel&&
     model.children.every(m=>bounds.has(m)&&m.material.fog)){
   model.updateWorldMatrix(true,true)
   const items=model.children.map(m=>{
     if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
     const item=bounds.get(m)
     item.sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
     return item
   })
   fixed.set(model,items)
 }
 function intact(model,items){
   if(model.children.length!==items.length)return false
   for(let i=0;i<items.length;i++){
     const m=items[i].m
     if(model.children[i]!==m||m.children.length||!m.visible||!m.material.fog)return false
   }
   return true
 }
 // The other local cameras can stay still while one player turns. The
 // static lists also depend on the sun map and any damage in each batch.
 const cameras=[]
 const lightProjection=new T.Matrix4()
 let lightVersion=0,previousLight
 const previous=scene.onBeforeRender,after=scene.onAfterRender
 scene.onBeforeRender=function(renderer,scene,camera,target){
   previous.call(this,renderer,scene,camera,target)
   if(!root.visible)return
   clip.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
   view.copy(clip)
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
   if(light!==previousLight||light&&!lightProjection.equals(sun.shadow.matrix)){
     if(light)lightProjection.copy(sun.shadow.matrix)
     previousLight=light
     lightVersion++
   }
   const slot=scene.userData.viewport||0
   const state=cameras[slot]??={pv:new T.Matrix4(),eye:new T.Vector3()}
   const far=scene.fog?.isFog?scene.fog.far:null
   const reuse=state.version===lightVersion&&state.light===light&&state.shadow===!!shadow&&
     state.far===far&&state.detail===detail&&state.pv.equals(pv)&&state.eye.equals(camera.position)
   if(!reuse){
     state.version=lightVersion;state.light=light;state.shadow=!!shadow
     state.far=far;state.detail=detail
     state.pv.copy(pv);state.eye.copy(camera.position)
   }
   for(const pack of scenery)pack(view,shadow,second,camera.position,detail,light,clip,slot,reuse,lightVersion)
   for(const m of moving){
     m.moving.count=0
     m.bind(m.moving)
   }
   // Normal standalone renderer calls already updated every matrix.
   // In the game loop, walk only the visible district tree for this pose.
   if(scene.matrixWorldAutoUpdate||pose!==scene.userData.pose||fog!==scene.fog){
     prepare(!scene.matrixWorldAutoUpdate)
     pose=scene.userData.pose;fog=scene.fog
   }
   draws.length=selected.length=0
   for(let i=0;i<count;i++){
     const run=runs[i],model=run.model
     if(model){
       region.set(model.position,model.userData.viewRadius)
       if(!clip.intersectsSphere(region)&&!shadow?.intersectsSphere(region))continue
       const items=fixed.get(model)
       if(items&&intact(model,items)){selected.push(items);continue}
       // A later split camera can be the first to see this model.
       if(!run.ready){collect(model,!scene.matrixWorldAutoUpdate,run);run.ready=true}
     }
     for(const m of run.direct){
       m.userData.selectGlass?.(clip,slot,pv)
       draws.push(m)
     }
     if(run.candidates.length)selected.push(run.candidates)
   }
   for(const field of fields)if(clip.intersectsSphere(field.userData.fieldBounds))draws.push(field)
   for(const candidates of selected){
     for(const {m,sphere,shape} of candidates){
       // The sea follows each local camera independently of the shared pose.
       if(m.name==='Lagoon')sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
       const d=sphere.center.distanceToSquared(camera.position),r=sphere.radius*sphere.radius
       if((view.intersectsSphere(sphere)||m.castShadow&&shadow?.intersectsSphere(sphere))&&
          (d<19*19*area||d<r*34000*area)){
         if(!shape||!plain(m)){
           const lod=d>24*24*area?simplified.get(m.geometry):rigidDraw(m.geometry)
           if(lod){changed.push(m,m.geometry);m.geometry=lod}
           draws.push(m)
           continue
         }
         const far=d>Math.max(13*13,r*880)*area
         if(shape.rounded&&!far){draws.push(m);continue}
         const draw=shape.pole?pole:shape.ball?(far?distant:round):box
         matrix.copy(m.matrixWorld)
         if(shape.scale)matrix.scale(shape.scale)
         draw.setMatrixAt(draw.count,matrix)
         draw.setColorAt(draw.count++,m.material.color)
       }
     }
   }
   for(const mesh of moving){
     mesh.moving.count=mesh.count
     upload(mesh)
     mesh.select(second,shadow,clip)
   }
   // Three only needs the selected renderables and their world matrices.
   // Keep parent links intact and avoid drawing mesh children twice.
   original=root.children
   root.children=draws
   for(let i=0;i<parents.length;i+=2)parents[i].children=empty
 }
 scene.onAfterRender=function(renderer,scene,camera){
   if(original){
     root.children=original;original=null
     for(let i=0;i<parents.length;i+=2)parents[i].children=parents[i+1]
   }
   for(let i=0;i<changed.length;i+=2)changed[i].geometry=changed[i+1]
   changed.length=0
   after.call(this,renderer,scene,camera)
 }
}
