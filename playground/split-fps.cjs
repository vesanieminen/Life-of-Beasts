// node split-fps.cjs [path/to/previous/playground] [--frames 8] [--route separated|town|downtown] [--samples]
// A sample includes four views, simulation, HUD and a blocking WebGL read.
// This measures completed rendering on the reported device, excluding vsync
// and browser presentation. The fixed game clock keeps both builds in sync.
// --shadow-mode full forces one sun redraw each frame with an extra blocking
// read. --shadow-mode only measures the same pass with color draws skipped.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {parseArgs}=require('node:util')
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const {positionals,values}=parseArgs({allowPositionals:true,options:{
 frames:{type:'string',default:'8'},route:{type:'string'},samples:{type:'boolean'},'shadow-mode':{type:'string'}
}})
const mode=values['shadow-mode']
assert(mode===undefined||mode==='full'||mode==='only','Expected --shadow-mode full or --shadow-mode only')
const frames=Number(values.frames)
assert(Number.isSafeInteger(frames)&&frames>0&&positionals.length<=1,'Expected a positive frame count and at most one reference folder')
const routes={
 separated:[[0,21],[-16,4],[67,-60],[62,-95]],
 town:[[0,7],[6,0,Math.PI/2],[-7,1,-1.3],[0,-6,Math.PI]],
 // The legacy town route is the central harbor. Downtown starts at
 // the travel stop and looks along the avenue and at both office towers.
 downtown:[[68,-60,0],[55,-56,.26],[77,-63,-.21],[66,-80,Math.PI]]
}
assert(values.route===undefined||Object.hasOwn(routes,values.route),'Expected --route separated, town or downtown')

const driver=`
 $('explore').click()
 while(players.length<4)join(null,players.length===1)
 last=0;acc=0
 const pixel=new Uint8Array(4),render=renderer.render.bind(renderer)
 let calls,triangles,views,shadow
 const mode=${JSON.stringify(mode??null)}
 let depthCalls,depthTriangles,passMs,refreshes
 if(mode){
   const map=renderer.shadowMap,pass=map.render,direct=renderer.renderBufferDirect
   let inPass=false
   renderer.renderBufferDirect=function(){
     if(!inPass){
       if(mode!=='only')return direct.apply(this,arguments)
       return
     }
     // Three counts the actual clamped draw range times the number of
     // instances. Count here, before onAfterShadow restores mesh counts.
     const stats=this.info.render,c=stats.calls,t=stats.triangles
     direct.apply(this,arguments)
     depthCalls+=stats.calls-c
     depthTriangles+=stats.triangles-t
   }
   map.render=function(){
     if(!map.needsUpdate)return pass.apply(this,arguments)
     const start=performance.now()
     inPass=true
     try{pass.apply(this,arguments)}finally{inPass=false}
     // This WebGL read waits for the actual sun target. The measured
     // interval starts after camera preparation and ends before color.
     renderer.readRenderTargetPixels(sun.shadow.map,0,0,1,1,pixel)
     passMs=performance.now()-start
     refreshes++
   }
 }
 renderer.render=(...args)=>{
   if(renderer.shadowMap.needsUpdate)shadow=true
   render(...args)
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   views++
 }
 window.sample=()=>{
   calls=triangles=views=0;shadow=false
   if(mode){
     depthCalls=depthTriangles=passMs=refreshes=0
     shadowTime=-Infinity
   }
   const start=performance.now()
   for(const p of players)p.look(2.5,0)
   frame(last+1000/60)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const ms=performance.now()-start
   if(views!==4||(mode!=='only'&&!triangles)||!renderer.shadowMap.enabled||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)
     throw Error('Incomplete four-player WebGL frame')
   if(renderScale!==1||gl.drawingBufferWidth!==640||gl.drawingBufferHeight!==400)
     throw Error('Unexpected resolution')
   if(mode){
     const map=sun.shadow.map
     if(!shadow||refreshes!==1||!depthCalls||!depthTriangles||map.width!==shadowSize||map.height!==shadowSize)
       throw Error('Incomplete shared sun redraw')
     const depth={passMs,depthCalls,depthTriangles,shadowSize}
     return mode==='only'?depth:{ms,calls,triangles,...depth}
   }
   return {ms,calls,triangles,shadow}
 }
 window.prepare=targets=>{
   players.forEach((p,i)=>{
     const [x,z,yaw=0]=targets[i]
     p.spawn({x,z,yaw,h:0})
   })
   for(let i=0;i<45;i++)tick()
   // Warm the shaders, buffers and shadow map before either timed run.
   shadowTime=-Infinity
   window.sample();window.sample()
   shadowTime=-Infinity
 }
 window.device=info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
`

async function load(browser,dir,build,errors){
 const source=fs.readFileSync(path.join(dir,'game.js'),'utf8')+driver
 const script=buildSync({stdin:{contents:source,resolveDir:dir},bundle:true,write:false}).outputFiles[0].text
   .replaceAll('requestAnimationFrame(frame)','void 0')
   .replaceAll('Math.random() * 4294967295','uuidRandom() * 4294967295')
 const page=await browser.newPage({viewport:{width:640,height:400}})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
 const url='http://127.0.0.1:3000/'
 await page.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(dir,'shell.html'),'utf8').replace('SCRIPT','')}))
 await page.addInitScript(()=>{
   const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
   Math.random=rng(677)
   window.uuidRandom=rng(42)
 })
 await page.goto(url)
 await page.addScriptTag({content:script})
 assert.deepEqual(errors,[])
 const device=await page.evaluate(()=>window.device)
 return {page,build,device}
}

function timings(samples,key='ms'){
 const n=samples.length
 if(!n)return null
 const times=samples.map(s=>s[key]).sort((a,b)=>a-b)
 const total=times.reduce((a,b)=>a+b,0)
 const median=(times[Math.floor(n/2)]+times[Math.floor((n-1)/2)])/2
 const p95=times[Math.ceil(.95*n)-1]
 const round=n=>+n.toFixed(3)
 return {fps:key==='ms'?round(n*1000/total):undefined,meanMs:round(total/n),medianMs:round(median),
   p95Ms:round(p95),maxMs:round(times[n-1]),spreadMs:round(p95-median)}
}

function report(route,{build,device,samples}){
 const sum=key=>samples.reduce((n,s)=>n+s[key],0)
 if(mode){
   const fullFrame=mode==='full'?{...timings(samples),colorCalls:sum('calls'),colorTriangles:sum('triangles')}:undefined
   console.log(JSON.stringify({route,build,device,frames,shadowMode:mode,shadowSize:samples[0].shadowSize,
     shadowPass:timings(samples,'passMs'),depthCalls:sum('depthCalls'),depthTriangles:sum('depthTriangles'),
     fullFrame,samples:values.samples?samples:undefined}))
   return
 }
 const refreshed=samples.filter(s=>s.shadow),reused=samples.filter(s=>!s.shadow)
 // Keep samples in playback order so the same index pairs across builds.
 console.log(JSON.stringify({route,build,device,frames,...timings(samples),
   shadowFrames:refreshed.length,reusedFrames:reused.length,
   shadowRefresh:timings(refreshed),shadowReuse:timings(reused),
   colorCalls:sum('calls'),colorTriangles:sum('triangles'),samples:values.samples?samples:undefined}))
}

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const errors=[],runs=[]
   if(positionals.length)runs.push(await load(b,path.resolve(positionals[0]),'reference',errors))
   runs.push(await load(b,process.cwd(),'current',errors))
   for(const [route,targets] of Object.entries(routes)){
     if(values.route?values.route!==route:route==='downtown')continue
     for(const run of runs){
       run.samples=[]
       await run.page.evaluate(points=>window.prepare(points),targets)
     }
     // Alternate the first build in each pair. A readback completes its
     // GPU work before the second build can begin the corresponding frame.
     for(let i=0;i<frames;i++){
       for(const run of i%2?[...runs].reverse():runs)
         run.samples.push(await run.page.evaluate(()=>window.sample()))
     }
     assert.deepEqual(errors,[])
     for(const run of runs)report(route,run)
   }
 }finally{await b.close()}
})()
