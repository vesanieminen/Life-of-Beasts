// Test the actual lazy layouts before Three batches them for a camera.
// Adjacent panels and opposite faces of touching solids are allowed.
// Look for overlapping flat patches of different paints facing the same way.
require('./browser-scenarios.cjs')(`
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 function faces(root,label){
   const planes=new Map(),eps=.0001
   function add(geo,matrix,color){
     const cylinder=geo.type==='CylinderGeometry'
     if(!cylinder&&geo.type!=='BoxGeometry'&&geo.type!=='RoundedBoxGeometry')return
     const {width,height,depth,radius=0,radiusTop,radiusBottom}=geo.parameters
     const center=new T.Vector3().setFromMatrixPosition(matrix)
     const axes=[0,1,2].map(i=>new T.Vector3().setFromMatrixColumn(matrix,i))
     const size=[width,height,depth].map((w,i)=>w*axes[i].length()*.5)
     const flat=axes.map((v,i)=>size[i]-radius*v.length())
     for(const axis of axes)axis.normalize()
     for(const k of cylinder?[1]:[0,1,2])for(const side of [-1,1]){
       const n=axes[k].clone().multiplyScalar(side)
       const key=n.toArray().map(x=>Math.round(x/eps)).join()
       if(!planes.has(key))planes.set(key,[])
       const j=(k+1)%3,l=(k+2)%3
       // Use the central square inside a cap, excluding its polygonal rim.
       const cap=(side>0?radiusTop:radiusBottom)*.69
       const w=cylinder?cap:flat[j],h=cylinder?cap:flat[l]
       if(w>eps&&h>eps)planes.get(key).push({
         center,color,u:axes[j],v:axes[l],w,h,d:center.dot(n)+size[k]
       })
     }
   }
   const visible=root.visible
   root.visible=true
   root.updateMatrixWorld(true)
   root.traverseVisible(m=>{
     if(!m.isMesh||!m.material?.color||!m.material.visible)return
     if(!m.isInstancedMesh)return add(m.geometry,m.matrixWorld,m.material.color.getHex())
     const matrix=new T.Matrix4(),color=new T.Color()
     for(let i=0;i<m.count;i++){
       m.getMatrixAt(i,matrix)
       if(m.instanceColor)m.getColorAt(i,color)
       else color.copy(m.material.color)
       add(m.geometry,matrix.premultiply(m.matrixWorld),color.getHex())
     }
   })
   root.visible=visible
   for(const group of planes.values()){
     group.sort((a,b)=>a.d-b.d)
     for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++){
       const a=group[i],b=group[j]
       if(b.d-a.d>eps)break
       if(a.color===b.color)continue
       const delta=new T.Vector3().subVectors(b.center,a.center)
       const separated=axis=>{
         const span=f=>Math.abs(axis.dot(f.u))*f.w+Math.abs(axis.dot(f.v))*f.h
         return Math.abs(delta.dot(axis))>=span(a)+span(b)-eps
       }
       if(![a.u,a.v,b.u,b.v].some(separated))
         throw Error(label+' overlapping paints at '+a.center.toArray()+' and '+b.center.toArray())
     }
   }
 }
 window.gameScenarios={
   flatPaint(){
     faces(pier,'Practice Pier')
     faces(horizon,'Horizon')
     for(const id of Object.keys(arenas.maps))if(id!=='0')
       faces(arenas.load(id).root,arenas.maps[id].name)
   },
   raceCourses(){
     const roads=[]
     for(const [id,count] of Object.entries({kart:2,trucks:6,carts:2,derby:1})){
       let rails=0
       const root=arenas.load(id).root
       root.traverse(m=>{
         if(!m.isMesh||!m.geometry.index||m.geometry.type!=='BufferGeometry')return
         const {position,normal}=m.geometry.attributes
         if(!m.material.vertexColors){
           if(id==='kart'&&m.parent===root&&m.material.side===T.DoubleSide)roads.push(position)
           return
         }
         // Every directed triangle edge on a solid rail has one reverse
         // counterpart, even at a color seam or an open rail's end cap.
         rails++
         const edges=new Set(),pts=[]
         for(let i=0;i<position.count;i++)pts.push([position.getX(i),position.getY(i),position.getZ(i)].join())
         const idx=m.geometry.index.array
         for(let i=0;i<idx.length;i++){
           const a=pts[idx[i]],b=pts[idx[i%3===2?i-2:i+1]]
           if(!edges.delete(b+' '+a)){
             check(!edges.has(a+' '+b),id+' duplicate rail edge')
             edges.add(a+' '+b)
           }
         }
         check(!edges.size&&normal.getY(0)>.9,id+' rail seam or winding')
       })
       check(rails===count,id+' missing rails')
     }
     check(roads.length===3,'kart road and edge paint '+roads.map(r=>r.count))
     for(const side of [0,1])for(let i=0;i<roads[0].count;i+=2){
       const a=new T.Vector3().fromBufferAttribute(roads[0],i+side)
       const b=new T.Vector3().fromBufferAttribute(roads[1+side],i)
       check(a.equals(b),'kart asphalt and paint seam')
     }
   }
 }
`)
