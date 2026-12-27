const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')

// Exercise actual pointer capture and the Web Audio graph. The engine is
// synthesized, so this test doesn't need to decode the music or clip bank.
const source=fs.readFileSync('game.js','utf8')+`
window.finishDrive=()=>{freePlay();frame(last)}
window.setupKart=()=>{
 const p=players[0],k=bay.cars.fleet[0]
 p.spawn({x:k.x,z:k.z+2,h:0})
 for(let i=0;i<24;i++)tick()
 if(!visit(p)||k.driver!==p)throw Error('board kart')
 frame(last)
}
window.testSteering=(n,pad=false)=>{
 const p=players[0],k=p.car
 if(pad)p.setPad([false,false,false,false,false,false,true],[.85,-1])
 else {primary.x=.85;primary.z=-1}
 for(let i=0;i<n;i++)tick()
 frame(last)
 return {drift:k.drift,speed:k.speed,grip:primary.held.has('Drift'),angle:k.yaw}
}
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
   await p.evaluate(()=>{
     window.AUDIO_BANK={};window.starts=window.stops=0
     for(const event of ['start','stop']){
       const original=AudioBufferSourceNode.prototype[event]
       AudioBufferSourceNode.prototype[event]=function(...args){
         if(this.loop)window[event+'s']++
         return original.apply(this,args)
       }
     }
   })
   await p.addScriptTag({content:script})
   await p.tap('#explore')
   await p.evaluate(()=>setupKart())
   const drift=p.locator('[data-action=Drift]'),brake=p.locator('[data-action=Space]')
   assert(await drift.isVisible()&&await brake.isVisible())
   const {x,y,width,height}=await drift.boundingBox()
   const client=await p.context().newCDPSession(p)
   const touch=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   await touch('touchStart',[{x:x+width/2,y:y+height/2,id:2}])
   const on=await p.evaluate(()=>testSteering(53))
   assert(on.speed>5&&on.drift>.55&&on.grip&&on.angle<Math.PI,JSON.stringify(on))
   await touch('touchEnd',[])
   const off=await p.evaluate(()=>testSteering(24))
   assert(off.drift<.04&&!off.grip,JSON.stringify(off))
   assert.equal(await p.evaluate(()=>starts),1)
   const trigger=await p.evaluate(()=>testSteering(14,true))
   assert(trigger.drift>.45,JSON.stringify(trigger))
   await p.evaluate(()=>finishDrive())
   assert.equal(await p.evaluate(()=>stops),1)
   assert(await drift.isHidden())
   assert.deepEqual(errors,[])
   console.log('Passed portrait Drift hold and release, controller trigger, single engine loop and mode cleanup')
 }finally{await b.close()}
})()
