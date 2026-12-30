import * as T from 'three'

// Join consecutive cross sections edge to edge, including the closing seam.
// Overlapping boxes made the two paint colors fight on top and along the
// straights. Use separate vertices for hard corners and crisp color changes.
export function raceRail(root,count,y,height,section,paint,closed=true){
 const points=[],colors=[],indices=[]
 function ring(i){
   const a=section(i,-1),b=section(i,1)
   const center=(a.y??0)+y,top=center+height/2,bottom=a.floor??center-height/2
   return [[a.x,top,a.z],[b.x,top,b.z],[b.x,bottom,b.z],[a.x,bottom,a.z]]
 }
 function face(a,b,c,d){
   const k=points.length/3
   points.push(...a,...b,...c,...d)
   for(let q=0;q<4;q++)colors.push(color.r,color.g,color.b)
   indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 const first=ring(0),color=new T.Color()
 let from=first
 for(let i=0;i<count;i++){
   const to=closed&&i+1===count?first:ring(i+1)
   for(let j=0;j<4;j++){
     color.setHex(paint(i,j))
     const next=(j+1)%4
     face(from[j],from[next],to[next],to[j])
   }
   if(!closed&&i===0)face(from[3],from[2],from[1],from[0])
   if(!closed&&i+1===count)face(...to)
   from=to
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geometry.setIndex(indices);geometry.computeVertexNormals()
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true}))
 mesh.castShadow=mesh.receiveShadow=true
 root.add(mesh)
}
