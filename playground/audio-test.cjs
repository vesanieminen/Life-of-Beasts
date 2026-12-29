const {chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage({viewport:{width:640,height:380}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
   window.decoded=0;window.played=[]
   const decode=AudioContext.prototype.decodeAudioData
   AudioContext.prototype.decodeAudioData=async function(data){const buf=await decode.call(this,data);decoded++;return buf}
   const connect=AudioNode.prototype.connect
   AudioNode.prototype.connect=function(node,...args){this.output=node;return connect.call(this,node,...args)}
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){
     played.push(this.buffer.duration)
     if(this.buffer.duration>40)window.song=this
     else if(this.loop)window.sea=this
     return start.apply(this,args)
   }
 })
 const url='http://127.0.0.1:3000/'
 await page.route(url,r=>r.fulfill({path:'../TumbleBay.html',contentType:'text/html'}))
 await page.goto(url)
 const click=id=>page.locator('#'+id).click()
 const track=title=>page.waitForFunction(title=>document.getElementById('nowPlaying').textContent===title,title)
 const level=v=>page.waitForFunction(v=>window.song&&Math.abs(song.output.output.gain.value-v)<.002,v)
 await click('playPier')
 await page.keyboard.press('a')
 await page.waitForFunction(()=>decoded===15&&window.song&&window.sea)
 await level(.35)
 await page.keyboard.press('z')
 await page.waitForFunction(()=>played.some(d=>d<3))
 await click('sound')
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
 await click('sound')
 await click('pause');await level(0)
 await click('showOptions');await level(.35)
 assert(await page.locator('#surf').isVisible())
 await track('Boardwalk Bounce')
 // Exercise the older-browser decoder on a full track, including its end event.
 await page.evaluate(()=>{Uint8Array.fromBase64=undefined})
 await click('skipTrack');await track('Whirlwind Swing')
 await click('skipTrack');await track('Skyline Surf')
 // Let Web Audio dispatch an actual ended event, then check playlist wrap.
 await page.evaluate(()=>song.stop())
 await track('Boardwalk Bounce')
 await page.locator('#music').evaluate(e=>{e.value=12;e.dispatchEvent(new Event('input'))})
 await level(.12)
 await click('musicMute');await level(0)
 await page.keyboard.press('Escape');await page.keyboard.press('Escape')
 await page.waitForFunction(()=>sea.output.gain.value>.01)
 await level(0)
 await page.reload()
 await click('homeSettings')
 await track('Boardwalk Bounce')
 await level(0)
 assert.equal(await page.locator('#music').inputValue(),'12')
 assert.equal(await page.locator('#musicMute').getAttribute('aria-pressed'),'true')
 await click('musicMute');await level(.12)
 assert.deepEqual(errors,[])
 console.log('Passed 14 effects and ambience clips, all 3 songs, skip, wrap, pause, independent music volume, mute and persistence')
 }finally{await b.close()}
})()
