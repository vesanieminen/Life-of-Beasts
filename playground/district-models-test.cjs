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
   packets(){
     const map=renderer.shadowMap,auto=map.autoUpdate,needs=map.needsUpdate
     let partial=0,tail=0
     map.autoUpdate=false
     try{
       for(let turn=0;turn<20;turn++){
         scene.userData.viewport=turn%4
         camera.position.set(0,5,8)
         camera.rotation.set(-.3,turn*.49,0)
         camera.updateMatrixWorld()
         map.needsUpdate=turn%3===0
         scene.onBeforeRender(renderer,scene,camera)
         for(const m of root.children){
           const size=m.userData.boxPacket
           if(!m.visible||!size)continue
           const n=m.count,ids=m.instanceMatrix.array
           m.onBeforeRender()
           const end=size*m.count
           check(m.count===Math.ceil(n/size)&&ids.length>=end,'incomplete packet')
           for(let i=0;i<n;i++)check(ids[i]>=0&&Number.isInteger(ids[i]),'invalid box index')
           for(let i=n;i<end;i++)check(ids[i]===-1,'visible stale slot')
           if(end>n)partial++
           m.onAfterRender()
           check(m.count===n,'logical box count')
           if(m.castShadow&&map.needsUpdate){
             m.onBeforeShadow()
             check(m.count*size<=ids.length&&m.geometry.drawRange.count===size*36,'shadow range')
             if(m.count*size>end){
               check(ids[end]>=0,'missing first shadow-only box')
               tail++
             }
             m.onAfterShadow()
             check(m.count===n&&m.geometry.drawRange.count===size*18,'restore color range')
           }
         }
         scene.onAfterRender(renderer,scene,camera)
       }
       check(partial&&tail,'incomplete packet coverage')
     }finally{
       map.autoUpdate=auto;map.needsUpdate=needs
     }
   },
   stationary(){
     const frustum=T.Frustum.prototype,intersects=frustum.intersectsBox
     const auto=renderer.shadowMap.autoUpdate
     renderer.shadowMap.autoUpdate=false
     renderer.shadowMap.needsUpdate=false
     let tests=0
     frustum.intersectsBox=function(box){tests++;return intersects.call(this,box)}
     function view(slot,x){
       scene.userData.viewport=slot
       camera.position.set(x,5,8);camera.lookAt(x,0,0);camera.updateMatrixWorld()
       tests=0
       scene.onBeforeRender(renderer,scene,camera)
       const indexed=root.children.some(m=>m.visible&&m.userData.districtBatch&&m.count&&m.userData.boxPacket===16)
       scene.onAfterRender(renderer,scene,camera)
       check(indexed,'no shared box table in view')
       return tests
     }
     try{
       const first=view(1,0)
       check(first>100&&view(2,15)>100,'initial cell tests missing')
       check(view(1,0)<first/10,'still camera repeated cell tests')
       check(view(2,17)>100,'moving camera kept stale cells')
       const tile=bay.site.at(0,0)
       wreck.hit(tile.bodies[0],tile.max,tile.g.position)
       wreck.flush(activeProps,players,bay.broken)
       check(view(1,0)>100,'damage missed on idle camera')
       bay.site.restore(tile)
       check(view(1,0)>100,'repair missed on idle camera')
     }finally{
       frustum.intersectsBox=intersects
       renderer.shadowMap.autoUpdate=auto
     }
   },
   cameras(){
     const g=root.children.find(m=>m.visible&&m.userData.viewRadius&&!m.userData.fixedModel)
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
