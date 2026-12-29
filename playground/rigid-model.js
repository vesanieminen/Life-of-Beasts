import * as T from 'three'

// Reuse exact source vertices for drawing. Keep the expanded CPU copy
// for dents, which can give adjacent triangles independent normals.
const draws=new WeakMap()
export function rigidDraw(geo){
 const draw=draws.get(geo)
 if(!draw||geo.attributes.position.version||geo.attributes.normal.version)return
 draw.boundingSphere=geo.boundingSphere
 return draw
}

// All rigid pieces use untextured primitives with a single vertex tint.
// Bake into the final non-indexed arrays in triangle order. Keep private
// copies for vehicle dents and paint, including the original UVs.
export function rigidGeometry(g,world=false){
 let parts=g.children
 if(world){
   parts=[]
   g.updateMatrixWorld(true)
   g.traverse(o=>{if(o.isMesh)parts.push(o)})
 }
 let count=0,max=0
 for(const {geometry} of parts){
   const n=geometry.attributes.position.count
   count+=geometry.index?geometry.index.count:n
   if(geometry.index)max=Math.max(max,n)
 }
 const positions=new Float32Array(count*3),normals=new Float32Array(count*3)
 const colors=new Float32Array(count*3),uvs=new Float32Array(count*2)
 const v=new T.Vector3(),normalMatrix=new T.Matrix3()
 // Cache the first expanded vertex for each source index. Store its
 // offset plus one so that all entries from previous parts are stale.
 const first=new Uint32Array(max)
 const indices=max&&count>420?new (count<65535?Uint16Array:Uint32Array)(count):null
 let offset=0
 for(const m of parts){
   if(!world)m.updateMatrix()
   const matrix=world?m.matrixWorld:m.matrix
   normalMatrix.getNormalMatrix(matrix)
   const {position,normal,uv}=m.geometry.attributes
   const index=m.geometry.index?.array,color=m.material.color
   const start=offset,n=index?index.length:position.count
   for(let i=0;i<n;i++,offset++){
     const j=index?index[i]:i,k=offset*3
     if(indices)indices[offset]=index&&first[j]>start?first[j]-1:offset
     if(index&&first[j]>start){
       const src=(first[j]-1)*3
       positions[k]=positions[src];positions[k+1]=positions[src+1];positions[k+2]=positions[src+2]
       normals[k]=normals[src];normals[k+1]=normals[src+1];normals[k+2]=normals[src+2]
     }else{
       v.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(positions,k)
       v.fromBufferAttribute(normal,j).applyNormalMatrix(normalMatrix).toArray(normals,k)
       if(index)first[j]=offset+1
     }
     uvs[offset*2]=uv.getX(j);uvs[offset*2+1]=uv.getY(j)
     color.toArray(colors,k)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(positions,3))
 geo.setAttribute('normal',new T.BufferAttribute(normals,3))
 geo.setAttribute('uv',new T.BufferAttribute(uvs,2))
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 if(indices){
   const draw=new T.BufferGeometry()
   draw.attributes={...geo.attributes}
   draw.setIndex(new T.BufferAttribute(indices,1))
   draws.set(geo,draw)
 }
 return geo
}

export function bakeRigid(g,world=false){
 const model=new T.Mesh(rigidGeometry(g,world),new T.MeshStandardMaterial({vertexColors:true}))
 model.castShadow=model.receiveShadow=true
 g.clear().add(model)
}
