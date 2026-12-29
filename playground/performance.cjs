// Run from either checkout's playground directory using the same browser.
// Report submission counts separately from the CPU cost of preparing a frame.
// Software WebGL timings include emulation and are unsuitable for GPU FPS.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const source=fs.readFileSync('game.js','utf8')+`
 const start=performance.now()
 $('explore').click()
 const create=performance.now()-start
 // Start on the same simulated clock. Adding 1/60 s to a wall-clock
 // timestamp can put the accumulator just either side of a 90 Hz tick.
 last=0;acc=0
 const render=renderer.render.bind(renderer)
 let calls=0,triangles=0,views=0
 renderer.render=(...args)=>{
   render(...args)
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   views++
 }
 const pixel=new Uint8Array(4)
 const sync=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
 function median(run,n){
   const times=[]
   for(let i=0;i<7;i++){
     const start=performance.now()
     for(let j=0;j<n;j++)run()
     times.push((performance.now()-start)/n)
   }
   return +times.sort((a,b)=>a-b)[3].toFixed(3)
 }
 // Measure intermittent work separately from normal frame preparation.
 // Run last so the collapse cannot affect the route or arena spawns.
 window.cityCosts=()=>{
   freePlay(-1)
   const result={}
   function time(key,run){
     const start=performance.now(),value=run()
     result[key]=+(performance.now()-start).toFixed(2)
     return value
   }
   const sites=Array.from({length:200},(_,i)=>[-39+3*(i%20),-25+6*Math.floor(i/20)])
   const probes=()=>sites.map(([x,z])=>bay.site.occupied(x,z))
   const hits=probes()
   const again=time('placementMs',probes)
   if(again.some((v,i)=>v!==hits[i]))throw Error('unstable placements')
   result.blocked=again.filter(Boolean).length
   time('rainMs',()=>sky.update(bay,'noon','rain',players))
   for(const part of bay.site.pieces.slice(0,450))wreck.hit(part.bodies[0],99,part.bodies[0].position)
   const before=world.bodies.length
   time('collapseMs',()=>wreck.flush(activeProps,players,bay.broken))
   result.removed=before-world.bodies.length
   return result
 }
 window.trial=(name,n,countTransforms)=>{
   while(players.length<n)join(null,players.length===1)
   if(name==='World'){
     const targets=[[0,21],[-16,4],[67,-60],[62,-95]]
     players.forEach((p,i)=>{
       const [x,z]=targets[i]
       p.spawn({x,z,h:0})
     })
   }else if(name==='Pier')freePlay()
   else{
     $('level').value=titles.indexOf(name)
     $('rules').value='smash'
     startMatch()
     if(titles[match.id]!==name)throw Error('wrong arena')
   }
   for(let i=0;i<45;i++)tick()
   frame(last)
   calls=triangles=views=0
   shadowTime=-Infinity
   frame(last)
   sync()
   const result={name,views,calls,triangles}
   if(name==='World'&&n===1)result.buildMs=Math.round(create)
   // Keep projection, matrices, per-view culling, HUD and WebGL buffer
   // updates. Skip rasterization only inside this timed CPU sample.
   const clear=renderer.clear,draws=new Map(),sub=gl.bufferSubData
   const proto=T.Object3D.prototype,update=proto.updateWorldMatrix
   renderer.clear=()=>{}
   for(const method of ['drawArrays','drawArraysInstanced','drawElements','drawElementsInstanced']){
     draws.set(method,gl[method])
     gl[method]=()=>{}
   }
   try{
     const prepare=()=>frame(last)
     for(let i=0;i<12;i++)prepare()
     result.prepareMs=median(prepare,10)
     // Advance simulation and change camera angles at a fixed cadence.
     // Exercise radar, shadows and moving objects without adaptive scaling.
     const play=()=>{
       for(const p of players)p.look(2.5,0)
       frame(last+1000/60)
     }
     for(let i=0;i<10;i++)play()
     // Count dynamic vertex and instance buffer updates across the 70
     // moving frames. Initial allocations, indices and textures are separate.
     result.updateBytes=result.updates=0
     gl.bufferSubData=function(target,offset,data,start=0,count=0){
       if(target===gl.ARRAY_BUFFER){
         result.updates++
         result.updateBytes+=(count||data.length-start)*data.BYTES_PER_ELEMENT
       }
       return sub.apply(this,arguments)
     }
     // Instrumentation changes CPU timings. Use a separate run to count
     // individual matrix updates and check all 70 moving submissions.
     if(countTransforms){
       calls=triangles=result.transforms=0
       proto.updateWorldMatrix=function(...args){
         result.transforms++
         return update.apply(this,args)
       }
       for(let i=0;i<70;i++)play()
       result.movingCalls=calls;result.movingTriangles=triangles
       return result
     }
     result.activeMs=median(play,10)
     result.tickMs=median(tick,20)
   }finally{
     if(countTransforms)proto.updateWorldMatrix=update
     gl.bufferSubData=sub
     renderer.clear=clear
     for(const [method,draw] of draws)gl[method]=draw
   }
   if(renderScale!==1)throw Error('resolution changed')
   return result
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
 // Saving a geometry allocation also saves UUIDs. Keep the sequence of
 // gameplay random numbers independent of Three's resource allocation.
 .replaceAll('Math.random() * 4294967295','uuidRandom() * 4294967295')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:640,height:400}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   await p.addInitScript(()=>{
     const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
     Math.random=rng(677)
     window.uuidRandom=rng(42)
   })
   await p.goto(url)
   await p.addScriptTag({content:script})
   // Optional post-GC memory snapshot at the same point on entry. Keep
   // forced collection separate from the normal timing benchmark.
   if(process.argv.includes('--memory')){
     const cdp=await p.context().newCDPSession(p)
     await cdp.send('HeapProfiler.collectGarbage')
     const {usedSize,backingStorageSize}=await cdp.send('Runtime.getHeapUsage')
     console.log(JSON.stringify({heapBytes:usedSize,backingBytes:backingStorageSize}))
     assert.deepEqual(errors,[])
     return
   }
   const count=process.argv.includes('--transforms')
   const route=[['World',1],['World',4]]
   if(!count)route.push(['Pier',4],['Lantern Heights',4],['Tidal Works',4])
   for(const [name,n] of route){
     const result=await p.evaluate(args=>trial(...args),[name,n,count])
     assert.deepEqual(errors,[])
     assert.equal(result.views,n)
     assert(result.calls>0&&result.triangles>0)
     if(count)assert(result.transforms>0&&result.movingCalls>0&&result.movingTriangles>0)
     console.log(JSON.stringify(result))
   }
   if(count)return
   const costs=await p.evaluate(()=>cityCosts())
   assert.deepEqual(errors,[])
   assert(costs.removed>0&&costs.blocked>0)
   console.log(JSON.stringify(costs))
 }finally{await b.close()}
})()
