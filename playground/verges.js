import * as T from 'three'

// A tuft is one small fan of triangular leaves. Cluster these in irregular
// drifts, with taller rushes near water and sparse sun-bleached dune grass.
// Instances share the terrain patch's lifetime and follow any excavation.
export function verges(land){
 const time={value:0},gust={value:0}
 const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 const geo=new T.BufferGeometry(),vertices=[],colors=[],normals=[]
 for(let i=0;i<6;i++){
   const a=i*2.39,x=Math.cos(a),z=Math.sin(a),w=.064,r=.115+.06*Math.sin(i*9.3)
   const u=x*r,v=z*r
   vertices.push(u-w*z,-.11,v+w*x,u+w*z,-.11,v-w*x,u*2.42,.29+.135*Math.sin(i*4.44),v*2.42)
   colors.push(.42,.51,.34,.42,.51,.34,1.28,1.15,.85)
   normals.push(0,1,0,0,1,0,0,1,0)
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
 material.onBeforeCompile=shader=>{
   shader.uniforms.windTime=time;shader.uniforms.gust=gust
   shader.vertexShader='uniform float windTime,gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 field=instanceMatrix[3].xyz;
     float growth=1.-smoothstep(27.,48.,distance(cameraPosition,field));
     vec3 transformed=position*growth;
     float breeze=sin(field.x*.62+field.z*.31+windTime*2.5);
     transformed.x+=max(0.,transformed.y)*(.24*breeze+gust*(.39+.22*breeze));
   `)
 }
 const tint=new T.Color(),pen=new T.Object3D()
 let seed=953
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function plant(g,x,z,w,d){
   const blades=[]
   const nearby=land.lots.filter(q=>q.x>x-8&&q.z>z-9&&q.x<x+w+8&&q.z<z+d+8)
   for(let k=0;k<w*d/26;k++){
     const a=x+random()*w,b=z+random()*d,h=land.height(a,b)
     if(h==null||h>24||land.roadDistance(a,b)<5.2)continue
     if(land.city.areas.some(q=>Math.abs(a-q.x)<q.w/2+2&&Math.abs(b-q.z)<q.d/2+2))continue
     if(nearby.some(q=>Math.abs(a-q.x)<8.6&&Math.abs(b-q.z)<8.3))continue
     const c=land.color(a,b),dry=(c>>16)>(c>>8&255)*1.12
     if(dry&&random()<.58)continue
     const tall=h<1.6&&!dry
     const gold=dry||random()<.09
     const shade=gold?0xe4b65d:tall?0x558848:(c&255)>(c>>8&255)?0x9b69af:random()<.68?0x5ca548:0xa0c845
     const radius=1.15+1.15*random()
     for(let i=0;i<7;i++){
       const px=a+Math.cos(i*2.37)*radius*random(),pz=b+Math.sin(i*2.37)*radius*.56*random()
       const y=land.height(px,pz)
       if(y==null||y<-.58||land.roadDistance(px,pz)<4.26)continue
       blades.push({x:px,y,z:pz,r:random()*6.28,s:(.48+random()*.72)*(tall?1.82:1),shade})
     }
   }
   if(!blades.length)return
   const mesh=new T.InstancedMesh(geo,material,blades.length)
   // These vertices and their parent hillside are in world coordinates.
   // Keep one conservative bound for rejecting the pair before projection.
   const bounds=g.userData.fieldBounds=new T.Sphere()
   mesh.onBeforeRender=(renderer,scene,camera)=>{
     mesh.count=mesh.boundingSphere.distanceToPoint(camera.position)<48?blades.length:0
   }
   mesh.receiveShadow=true;mesh.name='Verge';g.add(mesh)
   for(let i=0;i<blades.length;i++)mesh.setColorAt(i,tint.setHex(blades[i].shade))
   return ()=>{
     for(let i=0;i<blades.length;i++){
       const {x,y,z,s,r}=blades[i]
       const height=land.height(x,z)
       pen.position.set(x,height??y,z)
       pen.scale.setScalar(height>=y-.08?s:0)
       pen.rotation.y=r;pen.updateMatrix();mesh.setMatrixAt(i,pen.matrix)
     }
     mesh.instanceMatrix.needsUpdate=true
     // The last camera may have suppressed distant blades. Recompute the
     // sphere from all instances on regrowth, including off-screen edits.
     mesh.count=blades.length
     mesh.computeBoundingSphere()
     bounds.copy(g.geometry.boundingSphere).union(mesh.boundingSphere)
   }
 }
 land.wind=(t,wind)=>{time.value=t;gust.value=wind}
 return plant
}
