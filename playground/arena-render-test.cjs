const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// A/B render the actual meshes at the same pose. Two consecutive cameras
// exercise the sun update followed by a split view reusing those shadows.
const install='batchArena(scene,surface,horizon,pier,arenas,rigs)'
const source=fs.readFileSync('game.js','utf8').replace(install,
 'const original=[scene.onBeforeRender,scene.onAfterRender];'+install)+`
 $('playPier').click()
 const batched=[scene.onBeforeRender,scene.onAfterRender]
 renderer.shadowMap.autoUpdate=false
 sky.update(null,'noon',false)
 for(const p of fighters())p.pose()
 const direct=renderer.renderBufferDirect
 let casts=0,depth=0
 const uploads=new Map(),sub=gl.bufferSubData
 const verified={color:0,depth:0,partial:0}
 gl.bufferSubData=function(target,offset,array,start=0,count=0){
   if(target===gl.ARRAY_BUFFER)uploads.set(array,count||array.length-start)
   return sub.apply(this,arguments)
 }
 window.checkRanges=()=>verified
 renderer.renderBufferDirect=function(camera,scene,geometry,material,obj,...rest){
   // Compare actual WebGL update lengths with the instance count of
   // each pass. Initial allocations use bufferData and have no range.
   if(obj.arenaSource&&obj.instanceMatrix?.isInterleavedBufferAttribute&&obj.count){
     const key=material.isMeshDepthMaterial?'depth':'color'
     const attr=key==='depth'?geometry.attributes.arenaShadow:obj.instanceMatrix.data
     const count=uploads.get(attr.array)
     if(count!==undefined){
       if(count!==obj.count*(attr.stride||attr.itemSize))throw Error(key+' upload exceeds live instances')
       verified[key]++
       if(count<attr.array.length)verified.partial++
     }
   }
   if(material.isMeshDepthMaterial){
     casts++
     depth+=(geometry.index?.count||geometry.attributes.position.count)/3*(obj.isInstancedMesh?obj.count:1)
   }
   return direct.call(this,camera,scene,geometry,material,obj,...rest)
 }
 function renderView(position,shadow){
   camera.position.set(...position);camera.lookAt(0,0,0);sky.center(camera)
   renderer.shadowMap.needsUpdate=shadow
   casts=depth=0
   uploads.clear()
   renderer.render(scene,camera)
   const {calls,triangles}=renderer.info.render
   const pixels=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   return {calls,triangles,casts,depth,pixels}
 }
 window.compare=(id,positions,time,damage)=>{
   if(id==='crew'){
     while(players.length<4)join(null,players.length===1)
     players.forEach((p,i)=>{
       p.spawn({x:i*2-3,z:2,h:0})
       if(i===1)costumes.dress(p.scene,i,[1,1,1,1,1])
       p.pose()
     })
   }else if(id!==null)setMap(id)
   if(time)arenas.step(time)
   if(damage){
     const tile=arenas.tiles[0]
     if(!wreck.hit(tile.b,damage,tile.b.position))throw Error('Missing floor')
     wreck.flush(activeProps,players)
   }
   const visible=new Map()
   scene.traverse(m=>visible.set(m,m.visible))
   function capture(hooks){
     scene.onBeforeRender=hooks[0];scene.onAfterRender=hooks[1]
     return positions.map((position,i)=>renderView(position,i===0))
   }
   const a=capture(original)
   // The game updates one shared world pose for all split cameras.
   scene.updateMatrixWorld()
   scene.userData.pose=(scene.userData.pose||0)+1
   scene.matrixWorldAutoUpdate=false
   const b=capture(batched)
   scene.matrixWorldAutoUpdate=true
   scene.traverse(m=>{if(visible.get(m)!==m.visible)throw Error('Leaked scene state')})
   if(gl.getError()!==gl.NO_ERROR)throw Error('WebGL error')
   return b.map(({pixels,...stats},i)=>{
     const {pixels:ref,...base}=a[i]
     let changed=0,largest=0
     for(let k=0;k<pixels.length;k+=4){
       let diff=0
       for(let j=k;j<k+4;j++)diff=Math.max(diff,Math.abs(pixels[j]-ref[j]))
       if(diff)changed++
       largest=Math.max(largest,diff)
     }
     return {base,stats,changed,largest}
   })
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:440,height:270}}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,240))})
   await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
   await p.addScriptTag({content:script})
   const front=[0,7,12],high=[0,36,39],side=[-12,9,13]
   async function check(name,...args){
     const views=await p.evaluate(args=>compare(...args),args)
     for(const {base,stats,changed,largest} of views){
       const tag=name+' '+JSON.stringify({base,stats,changed,largest})
       assert.equal(stats.triangles,base.triangles,tag)
       assert.equal(stats.depth,base.depth,tag)
       assert(stats.calls<base.calls*.65&&stats.casts<=base.casts,tag)
       // Same-material parts can trade a few antialiased edge samples.
       assert(changed<=24&&largest<=32,tag)
     }
     const {base,stats}=views[0]
     console.log(name,base.calls,'→',stats.calls,'color draws,',base.casts,'→',stats.casts,'shadow draws')
     return stats
   }
   await check('Pier',0,[[0,15,20]])
   await check('Four fighters','crew',[front,side])
   const full=await check('Beacon Spin',1,[front,side],1)
   await check('Cracked panel',null,[front],1,1)
   const broken=await check('Broken panel',null,[front],1,99)
   assert(broken.triangles<full.triangles)
   await check('Lantern Heights',4,[high,side],2.7)
   await check('Bowling','bowling',[front])
   const reset=await check('Rematch',1,[front],1)
   assert.equal(reset.triangles,full.triangles)
   const ranges=await p.evaluate(()=>checkRanges())
   assert(ranges.color&&ranges.depth&&ranges.partial,'bounded color and shadow uploads')
   console.log('Verified WebGL upload ranges',ranges)
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
