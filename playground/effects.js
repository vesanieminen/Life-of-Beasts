import * as T from 'three'

// Shared world-space pool. Bursts advance once per tick, never per viewport.
export function effects(scene){
 const particles=[],rings=[]
 const drops=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial(),480)
 drops.frustumCulled=false;drops.count=0;scene.add(drops)
 const dummy=new T.Object3D(),color=new T.Color()
 const circle=new T.RingGeometry(.94,1,56)
 for(let i=0;i<24;i++){
   const mesh=new T.Mesh(circle,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}))
   mesh.rotation.x=-Math.PI/2;mesh.visible=false;scene.add(mesh);rings.push(mesh)
 }
 let index=0
 function burst(pos,kind,strength=1){
   const wind=kind==='wind',wet=kind==='splash',hit=kind==='hit',win=kind==='score'
   const y=wet?-.91:pos.y
   const count=wet?82:wind?26:win?38:hit?14:10
   if(!hit&&!win)for(let i=0;i<(wet?3:wind?2:1);i++){
     const mesh=rings[index++%rings.length]
     mesh.position.set(pos.x,y+.01*i,pos.z)
     mesh.material.color.set(i===1?0x89faff:0xffffff)
     mesh.userData={age:-i*.12,life:wet?1.14:.32,size:(wet?2.45:.73)*strength}
   }
   for(let i=0;i<count;i++){
     const angle=i*2.39996+Math.random()*.38
     const radius=(wet?1.1+Math.random()*2.9:hit?3+Math.random()*3:2+Math.random()*1.7)*strength
     const vy=wet?(i%3?4+Math.random()*5:1+Math.random()*2)*strength:hit?Math.random()*7-3:win?Math.random()*6:Math.random()*1.6
     const palette=wind?[0xf8ffff,0x68edff,0xaefbff]:wet?[0xffffff,0x80eaff,0xbefaff]:hit||win?[0xffc628,0xff7146,0xfff9d1]:[0xffedcc,0xffd49a]
     particles.push({x:pos.x,y,z:pos.z,vx:Math.cos(angle)*radius,vz:Math.sin(angle)*radius,vy,
       life:wet?1.12:hit?.21:win?.73:.32,age:0,wet,hit,size:(.04+Math.random()*.097)*strength,color:palette[i%3]||palette[0]})
   }
   if(particles.length>480)particles.splice(0,particles.length-480)
 }
 function update(dt){
   for(const ring of rings){
     const u=ring.userData
     if(!u.life)continue
     const t=(u.age+=dt)/u.life
     ring.visible=t>=0&&t<1
     if(ring.visible){ring.scale.setScalar(.12+u.size*Math.sqrt(t));ring.material.opacity=.95*(1-t)}
     if(t>=1)u.life=0
   }
   let n=0
   for(let i=particles.length-1;i>=0;i--){
     const p=particles[i],t=(p.age+=dt)/p.life
     p.vy-=dt*17;p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt
     if(t>=1||p.y<-.97){particles.splice(i,1);continue}
     const r=p.size*(1-t*t)
     dummy.position.set(p.x,p.y,p.z)
     dummy.scale.set(r,r,p.hit?r*2.3:p.wet?r*1.65:r)
     dummy.lookAt(p.x+p.vx,p.y+p.vy,p.z+p.vz)
     dummy.updateMatrix();drops.setMatrixAt(n,dummy.matrix);drops.setColorAt(n++,color.set(p.color))
   }
   drops.count=n;drops.instanceMatrix.needsUpdate=true
   if(drops.instanceColor)drops.instanceColor.needsUpdate=true
 }
 return {burst,update,get count(){return drops.count}}
}
