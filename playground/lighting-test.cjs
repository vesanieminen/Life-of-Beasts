require('./browser-scenarios.cjs')(`
 $('explore').click()
 renderer.setPixelRatio(.4)
 const assertWorld=(v,m)=>{if(!v)throw Error(m)}
 window.gameScenarios={
   lighting(){
     const p=players[0]
     p.spawn({x:72,z:2,h:0})
     sky.update(bay,'noon','clear',players)
     assertWorld(sun.target.position.distanceTo(p.pos)<.5,'follow a player beyond town')
     const direction=sun.position.clone().sub(sun.target.position)
     sky.update(bay,'sunset','clear',players)
     assertWorld(direction.angleTo(sun.position.clone().sub(sun.target.position))>.5,'sun path')
     sky.update(bay,'night','rain',players)
     const rain=scene.children.find(o=>o.isLineSegments&&o.geometry.attributes.position?.count>20000)
     assertWorld(rain?.visible,'rain covers expanded districts')
     const a=rain.geometry.attributes.position
     const v=a.version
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
     const update=scene.updateMatrixWorld,draw=renderer.render
     let passes=0,updates=0
     scene.updateMatrixWorld=function(...args){updates++;return update.apply(this,args)}
     renderer.render=function(...args){passes++;return draw.apply(this,args)}
     frame(0)
     scene.updateMatrixWorld=update;renderer.render=draw
     assertWorld(passes===4&&updates===1&&scene.matrixWorldAutoUpdate,'four viewports share one transform pass '+passes+'/'+updates)
     freePlay();sky.update(null)
     assertWorld(sun.position.distanceTo(new T.Vector3(-9,17,7))<.01&&sun.target.position.length()===0,'pier lighting reset')
   }
 }
`)
