const fs=require('fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const page=await b.newPage({viewport:{width:640,height:380}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.evaluate(()=>{
   window.decoded=0;window.played=[]
   const decode=AudioContext.prototype.decodeAudioData
   AudioContext.prototype.decodeAudioData=async function(data){const buf=await decode.call(this,data);decoded++;return buf}
   const start=AudioBufferSourceNode.prototype.start
   AudioBufferSourceNode.prototype.start=function(...args){played.push(this.buffer.duration);return start.apply(this,args)}
 })
 await page.setContent(fs.readFileSync('../TumbleBay.html','utf8'))
await page.locator('#playPier').click()
 await page.keyboard.press('a')
 await page.waitForFunction(()=>decoded===14)
 await page.keyboard.press('z')
 await page.waitForFunction(()=>played.length>1)
 await page.locator('#sound').click()
 assert.equal(await page.locator('#sound').getAttribute('aria-pressed'),'true')
 await page.locator('#pause').click()
 await page.locator('#showOptions').click()
 assert(await page.locator('#surf').isVisible())
 assert.deepEqual(errors,[])
 console.log('Passed bank decode, surf, attack, mute and settings')
 }finally{await b.close()}
})()
