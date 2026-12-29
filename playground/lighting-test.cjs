require('./browser-scenarios.cjs')(`
 $('explore').click()
 renderer.setPixelRatio(.4)
 const assertWorld=(v,m)=>{if(!v)throw Error(m)}
 window.gameScenarios={
   waterCulling(){
     // Every cell whose full wave envelope intersects the frustum
     // must survive in the original order, including the stretched rim.
     const sea=scene.getObjectByName('Lagoon'),grid=sea.geometry
     const {widthSegments:n}=grid.parameters,p=grid.attributes.position
     const source=new T.PlaneGeometry(n,n,n,n).index.array
     const eye=new T.PerspectiveCamera(49,1.6,.05,160)
     const frustum=new T.Frustum(),pv=new T.Matrix4(),box=new T.Box3()
     const slots=new Map()
     let kept=0
     for(let i=0;i<48;i++){
       const slot=i%4
       eye.fov=[49,75,46][i%3];eye.aspect=[.7,1.6,2.4,1][slot]
       eye.position.set(825*Math.sin(i),[-.93,2,6,45,95][i%5],843*Math.cos(i))
       eye.rotation.set(-1.5+2*(i%11)/10,i*.73,i%7?0:.24,'YXZ')
       eye.updateProjectionMatrix();eye.updateMatrixWorld()
       bay.seaLife.center(eye)
       sea.onBeforeRender(null,{userData:{viewport:slot}},eye)
       if(slots.has(slot))assertWorld(slots.get(slot)===grid.index,'reused water index')
       slots.set(slot,grid.index)
       frustum.setFromProjectionMatrix(pv.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse))
       const count=grid.drawRange.count
       kept+=count
       let next=0
       for(let j=0;j<source.length;j+=6){
         const a=source[j],b=source[j+4]
         if(next<count&&grid.index.array[next]===a){
           for(let k=0;k<6;k++)assertWorld(grid.index.array[next++]===source[j+k],'water triangle order')
           continue
         }
         box.min.set(p.getX(a),-.235,p.getZ(a)).add(sea.position)
         box.max.set(p.getX(b),.235,p.getZ(b)).add(sea.position)
         assertWorld(!frustum.intersectsBox(box),'visible water omitted')
       }
       assertWorld(next===count,'unexpected water indices')
     }
     assertWorld(new Set(slots.values()).size===4&&kept<source.length*24,'water culling per camera')
   },
   lighting(){
     const p=players[0]
     p.spawn({x:72,z:2,h:0})
     sky.update(bay,'noon','clear',players)
     assertWorld(sun.target.position.distanceTo(p.pos)<.5,'follow a player beyond town')
     const direction=sun.position.clone().sub(sun.target.position)
     sky.update(bay,'sunset','clear',players)
     assertWorld(direction.angleTo(sun.position.clone().sub(sun.target.position))>.5,'sun path')
     let reads=0
     const roofs=bay.buildings.map(b=>({...b,get x(){reads++;return b.x}}))
     sky.update({...bay,buildings:roofs},'night','rain',players)
     assertWorld(reads>0&&reads<roofs.length*8,'first rain avoids a full roof scan per drop')
     const rain=scene.children.find(o=>o.isLineSegments&&o.geometry.attributes.position?.count>20000)
     assertWorld(rain?.visible,'rain covers expanded districts')
     const a=rain.geometry.attributes.position
     const v=a.version
     // Check the original padded eaves against a sample of the same
     // deterministic drops, both in the rain and under roofs.
     const emitted=new Set()
     for(let k=0;k<a.count;k+=2)emitted.add(a.getX(k))
     const frac=x=>x-Math.floor(x)
     let sheltered=0
     for(let i=1;i<=26000;i+=137){
       const x=frac(i*.75487766)*208-104,z=frac(i*.569840296)*222-144
       const covered=bay.buildings.some(b=>Math.abs(x-b.x)<b.w/2+.63&&Math.abs(z-b.z)<b.d/2+.2)
       if(covered)sheltered++
       assertWorld(emitted.has(Math.fround(x))!==covered,'rain coverage at '+x+', '+z)
     }
     assertWorld(sheltered>0,'sample includes sheltered drops')
     assertWorld(a.array.some(x=>x>90)&&a.array.some(x=>x< -90),'eastern rain')
     camera.position.set(72,4,10);camera.lookAt(p.pos.x,p.pos.y,p.pos.z)
     const shaderErrors=[]
     renderer.debug.onShaderError=(gl,program)=>shaderErrors.push(gl.getProgramInfoLog(program))
     sky.center(camera);renderer.render(scene,camera)
     assertWorld(!shaderErrors.length,'weather shader '+shaderErrors.join(' / '))
     const sea=scene.getObjectByName('Lagoon')
     assertWorld(sea.geometry.index.count/3<=24000,'ocean triangle budget')
     const surface=renderer.properties.get(sea.material).uniforms
     assertWorld(surface.night.value===1&&surface.cloud.value>.9,'reflected weather')
     const map=surface.shore.value.image.data,pier=bay.site.at(1,35)
     const uv=surface.shoreDomain.value,pixel=(35-uv.y)*uv.z+1-uv.x
     assertWorld(map[pixel]===255,'dock in foam map')
     wreck.hit(pier.bodies[0],pier.max,pier.g.position);tick()
     assertWorld(!pier.hp&&!map[pixel],'foam clears when dock breaks')
     bay.site.restore(pier)
     assertWorld(map[pixel]===255,'foam map rebuild')
     const coast=(x,z)=>map[(z-uv.y)*uv.z+x-uv.x]
     assertWorld(coast(40,-310)===255&&!coast(382,-310),'rural foam coverage')
     // The new South Beach embankment moves this bank two metres west.
     const bank=bay.site.at(-60,120)
     assertWorld(bank?.floor.terrain&&coast(-61,120)===255,'shore before crater')
     bank.dig({x:-60,z:120},20)
     assertWorld(!coast(-61,120),'eroded coast')
     bay.site.countryside.reset()
     assertWorld(coast(-61,120)===255,'coast restored')
     camera.position.x=-73;sky.center(camera)
     assertWorld(Math.abs(sea.position.x+73)<=1.25&&sea.position.x%2.5===0,'water aligned per viewport')
     tick();sky.update(bay,'night','rain',players)
     assertWorld(a.version===v,'static rain buffer')
     camera.position.y=-3;sky.center(camera)
     assertWorld(!rain.visible,'dry underwater view')
     camera.position.y=3;sky.center(camera)
     assertWorld(rain.visible,'next viewport restores rain')
     sky.update(bay,'noon','clear',players)
     assertWorld(!rain.visible&&scene.fog.far===90,'clear weather')
   },
   fourViews(){
     join(null,true);join();join()
     const {root}=bay,update=root.updateMatrix,draw=renderer.render
     let passes=0,updates=0
     root.updateMatrix=function(){updates++;return update.call(this)}
     renderer.render=function(...args){passes++;return draw.apply(this,args)}
     frame(last)
     assertWorld(passes===4&&updates===1&&scene.matrixWorldAutoUpdate,'four viewports share one transform pass '+passes+'/'+updates)
     freePlay();sky.update(null)
     updates=passes=0
     frame(last)
     assertWorld(passes===4&&!updates&&scene.matrixWorldAutoUpdate,'skip inactive city on the pier')
     root.updateMatrix=update;renderer.render=draw
     assertWorld(sun.position.distanceTo(new T.Vector3(-9,17,7))<.01&&sun.target.position.length()===0,'pier lighting reset')
   }
 }
`)
