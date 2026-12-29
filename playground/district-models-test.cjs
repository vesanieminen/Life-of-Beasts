// The district skips whole models only when their bounds exclude both
// the current camera and the shared shadow pass. Check the actual geometry,
// including moving parts, then exercise the lazy update across local views.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const root=bay.root
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 window.gameScenarios={
   bounds(){
     const sphere=new T.Sphere()
     for(let step=0;step<7;step++){
       for(let i=0;i<35;i++)tick()
       bay.pose(players)
       root.updateMatrixWorld(true)
       let models=0,meshes=0
       for(const g of root.children){
         const radius=g.userData.viewRadius
         if(!radius)continue
         models++
         g.traverse(m=>{
           if(!m.geometry)return
           check(m.frustumCulled,'uncullable child '+m.name)
           if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
           sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
           const reach=sphere.center.distanceTo(g.position)+sphere.radius
           check(reach<=radius,'outside model '+[g.name,g.position.toArray(),m.name,reach,radius])
           meshes++
         })
       }
       check(models>250&&meshes>1500,'insufficient model coverage '+[models,meshes])
     }
   },
   cameras(){
     const g=root.children.find(m=>m.visible&&m.userData.viewRadius)
     const update=g.updateWorldMatrix
     let calls=0
     g.updateWorldMatrix=function(...args){calls++;return update.apply(this,args)}
     scene.updateMatrixWorld(true)
     scene.matrixWorldAutoUpdate=false
     renderer.shadowMap.autoUpdate=false
     function view(slot,away,shadow=false){
       camera.position.copy(g.position)
       camera.position.z+=away?-40:20
       camera.rotation.set(0,0,0)
       camera.updateMatrixWorld()
       renderer.shadowMap.needsUpdate=shadow
       scene.userData.viewport=slot
       scene.onBeforeRender(renderer,scene,camera)
       scene.onAfterRender(renderer,scene,camera)
     }
     scene.userData.pose=1
     view(0,true)
     check(calls===0,'updated an unseen model')
     view(1,false)
     check(calls===1,'second camera missed model')
     view(2,true);view(3,false)
     check(calls===1,'duplicate pose work')
     scene.userData.pose++
     g.position.copy(sun.target.position)
     view(0,true,true)
     check(calls===2,'first camera lost an off-screen shadow caster')
     view(1,false)
     check(calls===2,'shadow pose was not reused')
   }
 }
`)
