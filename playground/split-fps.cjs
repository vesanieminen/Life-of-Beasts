// node split-fps.cjs [path/to/previous/playground] [--frames 8]
// A sample includes four views, simulation, HUD and a blocking WebGL read.
// This measures completed rendering on the reported device, excluding vsync
// and browser presentation. The fixed game clock keeps both routes in sync.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {parseArgs}=require('node:util')
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const {positionals,values}=parseArgs({allowPositionals:true,options:{frames:{type:'string',default:'8'}}})
const frames=Number(values.frames)
assert(Number.isSafeInteger(frames)&&frames>0&&positionals.length<=1,'Expected a positive frame count and at most one reference folder')

const driver=`
 $('explore').click()
 while(players.length<4)join(null,players.length===1)
 last=0;acc=0
 const pixel=new Uint8Array(4),render=renderer.render.bind(renderer)
 let calls,triangles,views,shadow
 renderer.render=(...args)=>{
   if(renderer.shadowMap.needsUpdate)shadow=true
   render(...args)
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   views++
 }
 window.sample=()=>{
   calls=triangles=views=0;shadow=false
   const start=performance.now()
   for(const p of players)p.look(2.5,0)
   frame(last+1000/60)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   const ms=performance.now()-start
   if(views!==4||!triangles||!renderer.shadowMap.enabled||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)
     throw Error('Incomplete four-player WebGL frame')
   if(renderScale!==1||gl.drawingBufferWidth!==640||gl.drawingBufferHeight!==400)
     throw Error('Unexpected resolution')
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

function report(route,{build,device,samples}){
 const times=samples.map(s=>s.ms).sort((a,b)=>a-b)
 const total=times.reduce((a,b)=>a+b,0),mid=Math.floor(frames/2)
 const median=(times[mid]+times[Math.floor((frames-1)/2)])/2
 const sum=key=>samples.reduce((n,s)=>n+s[key],0)
 const round=n=>+n.toFixed(3)
 console.log(JSON.stringify({route,build,device,frames,fps:round(frames*1000/total),
   meanMs:round(total/frames),medianMs:round(median),p95Ms:round(times[Math.ceil(.95*frames)-1]),
   shadowFrames:sum('shadow'),colorCalls:sum('calls'),colorTriangles:sum('triangles')}))
}

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const errors=[],runs=[]
   if(positionals.length)runs.push(await load(b,path.resolve(positionals[0]),'reference',errors))
   runs.push(await load(b,process.cwd(),'current',errors))
   const routes={
     separated:[[0,21],[-16,4],[67,-60],[62,-95]],
     town:[[0,7],[6,0,Math.PI/2],[-7,1,-1.3],[0,-6,Math.PI]]
   }
   for(const [route,targets] of Object.entries(routes)){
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
