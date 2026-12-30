// From playground, pass the path to another checkout's playground folder.
// Both versions run in the same Chromium instance with separate storage.
// Keep all images in memory and compare every byte, including the radars.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {buildSync}=require('esbuild')
const frames=`
 $('explore').click()
 while(players.length<4)join(null,players.length===1)
 last=0;acc=0
 const real=renderer.render.bind(renderer),direct=renderer.renderBufferDirect
 let draws=[],casters=0
 renderer.renderBufferDirect=function(camera,scene,geometry,material,obj,...rest){
   if(material.isMeshDepthMaterial)casters++
   return direct.apply(this,arguments)
 }
 renderer.render=(...args)=>{
   casters=0
   real(...args)
   const {calls,triangles,points,lines}=renderer.info.render
   draws.push({calls,triangles,points,lines,casters})
 }
 const encode=b=>{
   let text=''
   for(let j=0;j<b.length;j+=8192)text+=String.fromCharCode(...b.subarray(j,j+8192))
   return btoa(text)
 }
 const tiles=[],facades=[]
 window.snap=(sceneName)=>{
   const place=(...targets)=>players.forEach((p,i)=>{
     const [x,z,yaw,h]=targets[i]
     p.spawn({x,z,yaw,h})
   })
   const settle=n=>{while(n--)tick()}
   const climate=(d,w)=>{$('daylight').value=d;$('weather').value=w}
   const reuse=sceneName.endsWith('-reuse')
   if(sceneName==='start'){
     climate('noon','clear')
     place([0,21],[-16,4],[67,-60],[62,-95])
     settle(24)
   }else if(sceneName==='turn-reuse'){
     for(const [i,p] of players.entries())p.look([85,-47,230,405][i],8)
     settle(3)
   }else if(sceneName==='mix'){
     climate('sunset','clear')
     players[1].toggleView();players[3].toggleView()
     place([152,-6.3,0],[-45,160,1.547],[175,22,.75,45],[8,21,0])
     settle(15)
   }else if(sceneName==='mix-reuse'){
     for(const p of players)p.look(-120,-30)
     settle(3)
   }else if(sceneName==='rain'){
     climate('night','rain')
     players[0].toggleView();players[2].toggleView()
     place([0,21,0],[-16,4,-.9],[67,-60,1.3],[62,-95,.5])
     settle(20)
   }else if(sceneName==='rain-reuse'){
     for(const p of players)p.look(42,8)
     settle(4)
   }else if(sceneName==='town'){
     climate('noon','clear')
     for(const p of players)if(p.firstPerson)p.toggleView()
     place([0,7,0],[6,0,Math.PI/2],[-7,1,-1.3],[0,-6,Math.PI])
     settle(20)
   }else if(sceneName==='damage'){
     for(const z of [-2,0,2])for(const x of [-2,0,2]){
       const t=bay.site.at(x,z)
       if(!t?.hp||tiles.includes(t))continue
       tiles.push(t);wreck.hit(t.bodies[0],t.max,t.g.position)
     }
     wreck.flush(activeProps,players,bay.broken)
     if(!tiles.length||tiles.some(t=>t.hp))throw Error('missing damage')
     settle(4)
   }else if(sceneName==='restore'){
     for(const t of tiles)bay.site.restore(t)
     settle(4)
   }else if(sceneName==='downtown'||sceneName==='downtown-rebuild'){
     if(sceneName==='downtown-rebuild'){
       rebuild(true)
       if(facades.some(t=>t.hp!==t.max||!t.bodies[0].world))throw Error('missing tower repair')
     }
     climate('noon','clear')
     for(const p of players)if(p.firstPerson)p.toggleView()
     place([68,-60,0],[55,-56,.26],[77,-63,-.21],[66,-80,Math.PI])
     settle(45)
   }else if(sceneName==='downtown-turn-reuse'){
     for(const [i,p] of players.entries())p.look([85,-47,76,-90][i],-30)
     settle(3)
   }else if(sceneName==='downtown-rain'){
     climate('night','rain')
     players[1].toggleView();players[2].toggleView()
     settle(10)
   }else if(sceneName==='downtown-damage'){
     // Break the facade next to each entrance, taking its upper panels
     // with it. Both cameras facing the towers are in first person.
     for(const [x,z] of [[54.4,-59.7],[76.6,-68.7]]){
       const t=bay.site.pieces.find(({kind,g:{position:v}})=>kind==='tower glass'&&
         Math.abs(v.x-x)<.01&&Math.abs(v.z-z)<.01&&v.y<2)
       if(!t?.hp)throw Error('missing tower glass')
       facades.push(t)
       wreck.hit(t.bodies[0],t.max,t.g.position)
     }
     wreck.flush(activeProps,players,bay.broken)
     if(facades.some(t=>t.hp||t.bodies[0].world))throw Error('missing tower damage')
     settle(4)
   }else if(sceneName==='training'){
     climate('sunset','clear')
     const [a,b]=bay.boxing.rings
     place([a.x,a.z+1.25,0,a.y],[a.x,a.z-1.25,Math.PI,a.y],
           [b.x,b.z+1.25,0,b.y],[b.x,b.z-1.25,Math.PI,b.y])
     settle(15)
     for(const i of [0,2])if(!visit(players[i]))throw Error('missing boxing prompt')
     settle(20)
   }else if(sceneName==='boxing'){
     for(const i of [1,3])if(!visit(players[i]))throw Error('missing sparring prompt')
     for(let i=0;i<185;i++)bay.boxing.fight(step,fxPool,announce)
     settle(20)
     if(!players.every(p=>bay.boxing.has(p)))throw Error('expected two active bouts')
   }else if(sceneName==='water'){
     place([0,21,0],[490,130,.4,-4],[-45,160,1.547],[530,130,.5,-5])
     settle(8)
     if(!players.some(p=>p.swim&&p.pos.y< -1.6))throw Error('no swimmer')
   }
   draws=[]
   last+=reuse?27:100
   frame(last)
   const width=gl.drawingBufferWidth,height=gl.drawingBufferHeight
   const pixels=new Uint8Array(width*height*4)
   gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   const maps=radars.map(m=>encode(m.getContext('2d').getImageData(0,0,m.width,m.height).data))
   const map=sun.shadow.map
   const depth=new Uint8Array(map.width*map.height*4)
   renderer.readRenderTargetPixels(map,0,0,map.width,map.height,depth)
   if(gl.getError()!==gl.NO_ERROR)throw Error('GL error')
   return {draws,width,height,pixels:encode(pixels),maps,depth:encode(depth)}
 }
`

async function capture(browser,dir,reference){
 const source=fs.readFileSync(path.join(dir,'game.js'),'utf8')+frames
 const script=buildSync({stdin:{contents:source,resolveDir:dir},bundle:true,write:false}).outputFiles[0].text
   .replaceAll('requestAnimationFrame(frame)','void 0')
   // Keep gameplay randomness independent of Three's resource creation.
   .replaceAll('Math.random() * 4294967295','uuidRandom() * 4294967295')
 const p=await browser.newPage({viewport:{width:640,height:400}})
 try{
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync(path.join(dir,'shell.html'),'utf8').replace('SCRIPT','')}))
   await p.addInitScript(()=>{
     const rng=s=>()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)
     Math.random=rng(677)
     window.uuidRandom=rng(42)
   })
   await p.goto(url)
   await p.addScriptTag({content:script})
   assert.deepEqual(errors,[])
   const rendered=new Map()
   let bytes=0
   const scenes=['start','turn-reuse','mix','mix-reuse','rain','rain-reuse','town','damage','restore','water']
   if(process.argv.includes('--boxing'))scenes.push('training','boxing')
   if(process.argv.includes('--downtown'))scenes.push('downtown','downtown-turn-reuse','downtown-rain','downtown-damage','downtown-rebuild')
   for(const scene of scenes){
     const {pixels,maps,depth,...result}=await p.evaluate(scene=>snap(scene),scene)
     assert.equal(result.draws.length,4)
     assert.equal(maps.length,4)
     assert.deepEqual(errors,[])
     const shadow=result.draws.reduce((n,r)=>n+r.casters,0)
     assert.equal(shadow>0,!scene.endsWith('-reuse'))
     const images=[pixels,...maps,depth].map(raw=>Buffer.from(raw,'base64'))
     rendered.set(scene,{result,images})
     if(reference){
       const expected=reference.get(scene)
       if(process.argv.includes('--culling')){
         // Clipped terrain and water can submit fewer triangles. Still
         // check every pixel, shadow submission and non-triangle primitive.
         for(const [i,r] of result.draws.entries()){
           const prev=expected.result.draws[i]
           assert(r.calls<=prev.calls&&r.triangles<=prev.triangles,'More geometry in '+scene+' P'+(i+1))
           for(const key of ['casters','points','lines'])assert.equal(r[key],prev[key],scene+' '+key)
         }
         assert.equal(result.width,expected.result.width)
         assert.equal(result.height,expected.result.height)
       }else assert.deepEqual(result,expected.result,'Draw counts changed in '+scene)
       for(const [i,image] of images.entries()){
         const layer=i===5?'shadow map':i?'P'+i+' radar':'split view'
         assert(image.equals(expected.images[i]),layer+' changed in '+scene)
         bytes+=image.length
       }
     }
   }
   if(reference)console.log('Matched',rendered.size,'four-player frames including all radars and shadow maps,',bytes,'RGBA bytes')
   return rendered
 }finally{await p.close()}
}

;(async()=>{
 assert(process.argv[2],'Usage: node split-visual-test.cjs /path/to/previous/playground [--culling] [--boxing] [--downtown]')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const reference=await capture(b,path.resolve(process.argv[2]))
   await capture(b,process.cwd(),reference)
 }finally{await b.close()}
})()
