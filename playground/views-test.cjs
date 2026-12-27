// Fixed pose, simulated local inputs and real WebGL. Track submitted geometry
// instead of treating a shared cloud software renderer as a hardware FPS test.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const source=fs.readFileSync('game.js','utf8')+`
 $('explore').click()
 const measure=renderer.render.bind(renderer)
 let draws=[]
 renderer.render=(...args)=>{
   measure(...args)
   const {calls,triangles}=renderer.info.render
   draws.push({calls,triangles})
 }
 const avg=(a,k)=>a.reduce((n,r)=>n+r[k],0)
 // Optional profiling keeps the GPU readback outside the timed physics
 // loop. Measure a warmed-up world, including traffic, NPCs and contacts.
 window.physicsTrial=()=>{
   const pixel=new Uint8Array(4)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   for(let i=0;i<70;i++)tick()
   const start=performance.now()
   for(let i=0;i<360;i++)tick()
   return {views:players.length,msPerTick:(performance.now()-start)/360}
 }
 // Measure frame preparation independently of GPU speed. Keep traversal,
 // per-camera packing, projection and HUD work, with no simulation steps,
 // shadow refreshes or draw calls. The real WebGL checks run unmodified.
 window.preparationTrial=()=>{
   const draw=renderer.renderBufferDirect,pixel=new Uint8Array(4)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   renderer.renderBufferDirect=()=>{}
   try{
     shadowTime=last
     for(let i=0;i<5;i++)frame(last)
     const times=[]
     for(let i=0;i<5;i++){
       const start=performance.now()
       for(let j=0;j<10;j++)frame(last)
       times.push((performance.now()-start)/10)
     }
     return {views:players.length,msPerPreparation:times.sort((a,b)=>a-b)[2]}
   }finally{renderer.renderBufferDirect=draw}
 }
 window.resolutionTrial=()=>{
   const initial=renderer.getPixelRatio()
   for(let i=0;i<120;i++)tuneResolution(true,50)
   const reduced=renderer.getPixelRatio()
   for(let i=0;i<720;i++)tuneResolution(true,16)
   const recovered=renderer.getPixelRatio()
   for(let i=0;i<120;i++)tuneResolution(true,50)
   tuneResolution(false,0)
   return [reduced/initial,recovered/initial,renderer.getPixelRatio()/initial]
 }
 window.sample=n=>{
   while(players.length<n)join(null,players.length===1)
   const targets=[[0,21],[-16,4],[67,-60],[62,-95]]
   players.forEach((p,i)=>{
     const [x,z]=targets[i]
     p.spawn({x,z,h:0})
   })
   for(let i=0;i<24;i++)tick()
   frame(last)
   draws=[]
   frame(last)
   return {views:draws.length,calls:avg(draws,'calls'),triangles:avg(draws,'triangles'),draws}
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:960,height:600}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,200))})
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   // Reproduce the same starting job, props and city on each run.
   await p.addInitScript(()=>{
     let seed=677
     Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
   })
   await p.goto(url)
   await p.addScriptTag({content:script})
   for(const n of [1,4]){
     const sample=await p.evaluate(n=>window.sample(n),n)
     console.log(JSON.stringify(sample))
     assert.equal(sample.views,n)
     assert(sample.draws.every(r=>r.calls>0&&r.triangles>0))
     if(n===4){
       assert(await p.evaluate(()=>Array.from(document.querySelectorAll('.badge')).every((b,i)=>{
         const rect=b.getBoundingClientRect(),x=i%2*innerWidth/2,y=Math.floor(i/2)*innerHeight/2
         return rect.width>0&&rect.left>=x&&rect.right<=x+innerWidth/2&&rect.top>=y&&rect.bottom<=y+innerHeight/2&&b.textContent.includes('coins')
       })),'wallet in each viewport')
       assert.equal(await p.locator('.radar:visible').count(),4)
       assert(await p.locator('#job').isVisible())
     }
     if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+n+'.png'})
     if(process.argv.includes('--profile')){
       console.log(await p.evaluate(()=>preparationTrial()))
       console.log(await p.evaluate(()=>physicsTrial()))
     }
   }
   const scales=await p.evaluate(()=>resolutionTrial())
   assert(Math.abs(scales[0]-.7)<.001&&scales[1]>.99&&scales[2]===1,'adaptive Open World resolution '+scales)
   assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
