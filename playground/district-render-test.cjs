const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// Exercise actual WebGL passes in landscape, including a distant second
// camera and a swimmer who sees a different foreground and fog distance.
const source=fs.readFileSync('game.js','utf8')+`
 $('explore').click()
 const root=bay.root
 camera.aspect=1.6;camera.updateProjectionMatrix()
 sky.update(bay,'noon',false)
 bay.pose(players)
 for(const p of players)p.pose()
 renderer.shadowMap.autoUpdate=false
 const shots={
   town:[0,5,8,0,0,0],east:[82,9,0,0,0,0],west:[-82,10,0,0,0,0],
   north:[-20,12,-32,-20,0,-50],sea:[-47,-2.8,20,-47,-3.8,13]
 }
 const tile=bay.site.at(0,0)
 window.pass=(name,shadow,slot=0)=>{
   scene.userData.viewport=slot
   const [x,y,z,tx,ty,tz]=shots[name]
   camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
   const visible=new Map(),children=new Map()
   root.traverse(m=>{
     if(!m.isInstancedMesh)visible.set(m,m.visible)
     if(m.children.length)children.set(m,m.children)
   })
   renderer.shadowMap.needsUpdate=shadow
   if(name==='sea')bay.seaLife.draw(scene,camera,renderer,surface)
   else renderer.render(scene,camera)
   const {calls,triangles}=renderer.info.render
   const intact=[...visible].every(([m,on])=>m.visible===on)&&[...children].every(([m,list])=>m.children===list)
   const gl=renderer.getContext(),buffer=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
   let pixels=0
   for(const v of buffer)pixels=(pixels*31+v)>>>0
   return {calls,triangles,pixels,intact}
 }
 // Compare the grouped pass with individual mesh culling.
 window.ungroup=()=>{
   for(const g of root.children)delete g.userData.viewRadius
 }
 window.fullUpload=()=>{
   const before=scene.onBeforeRender
   scene.onBeforeRender=function(...args){
     before.apply(this,args)
     // Force the entire CPU copy through WebGL. This exposes stale
     // prefixes and deferred shadow updates in the normal partial path.
     for(const m of root.children)if(m.userData.districtBatch&&m.visible){
       for(const a of [m.instanceMatrix,m.instanceColor]){
         a.clearUpdateRanges()
         a.needsUpdate=true
       }
     }
   }
 }
 // Cross-check against all six faces with the same pose and lighting.
 window.fullFaces=()=>{
   let batches=0
   root.traverse(m=>{
     if(!m.isInstancedMesh||m.geometry.type!=='BoxGeometry'||m.geometry.drawRange.count!==18)return
     batches++
     m.geometry.setDrawRange(0,36)
     m.material.onBeforeCompile=T.Material.prototype.onBeforeCompile
     m.material.needsUpdate=true
   })
   return batches
 }
 window.removeTile=()=>{
   wreck.hit(tile.bodies[0],tile.max,tile.g.position)
   wreck.flush(activeProps,players,bay.broken)
   return !tile.hp
 }
 window.restoreTile=()=>bay.site.restore(tile)
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
const body=fs.readFileSync('shell.html','utf8').replace('SCRIPT','')

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:480,height:300}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
   await p.setContent(body);await p.addScriptTag({content:script})
   const draw=(name,shadow=false,slot=0)=>p.evaluate(args=>pass(...args),[name,shadow,slot])
   const views={}
   for(const name of ['town','east','west','north','sea']){
     const view=views[name]=await draw(name,name==='town')
     if(name==='east')assert.deepEqual(await draw('east'),view,'wrong instances immediately after shadow pass')
     assert(view.intact&&view.calls>5&&view.triangles>1000,'bad pass '+name)
   }
   assert.deepEqual(await draw('town',true),views.town,'visibility leaked between views')
   // Interleave independent GPU buffers, including a swimmer sharing a
   // frame with three dry cameras. Revisit slots without forcing a repack.
   for(const [name,slot] of [['east',1],['west',2],['sea',3],['east',1],['town',0],['town',3]]){
     assert.deepEqual(await draw(name,name==='town',slot),views[name],'scene leaked in slot '+slot)
   }
   assert(await p.evaluate(()=>removeTile()))
   const broken=await draw('town',true)
   assert(broken.triangles<views.town.triangles,'missing damage')
   assert.deepEqual(await draw('town',true,3),broken,'stale damage in fourth view')
   await p.evaluate(()=>restoreTile())
   assert.deepEqual(await draw('town',true),views.town,'incorrect rebuild')
   assert.deepEqual(await draw('town',true,3),views.town,'stale rebuild in fourth view')
   assert.equal(new Set(Object.values(views).map(v=>v.pixels)).size,5,'duplicated view')
   await p.evaluate(()=>ungroup())
   for(const name of Object.keys(views))
     assert.deepEqual(await draw(name,name==='town'),views[name],'model culling mismatch '+name)
   await p.evaluate(()=>fullUpload())
   for(const [name,slot] of [['west',3],['east',3],['north',2],['town',1]])
     assert.deepEqual(await draw(name,name==='town',slot),views[name],'partial upload mismatch '+name)
   assert(await p.evaluate(()=>fullFaces()),'no optimized scenery')
   for(const name of Object.keys(views)){
     const full=await draw(name)
     assert.equal(full.pixels,views[name].pixels,'box face mismatch in '+name)
     if(name==='east'||name==='west')assert(full.triangles>views[name].triangles,'no back faces saved in '+name)
   }
   assert.deepEqual(errors,[])
   console.log('Split views, shadow pass, underwater rendering and rebuilt scenery passed',views)
 }finally{await b.close()}
})()
