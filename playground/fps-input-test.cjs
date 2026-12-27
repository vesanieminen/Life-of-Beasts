// Exercise browser events in the packaged game. Pointerdown only fires for
// the first mouse button. Firing while holding aim needs a real second click.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:720,height:480},hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
     let time=0,queue=[]
     window.requestAnimationFrame=fn=>queue.push(fn)
     window.draw=()=>{
       if(!time)time=performance.now()
       time+=68
       const next=queue
       queue=[]
       next.forEach(fn=>fn(time))
     }
   })
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('../TumbleBay.html','utf8')}))
   await p.goto(url)
   const draw=()=>p.evaluate(()=>window.draw())
   const click=id=>p.evaluate(id=>document.getElementById(id).click(),id)
   const gap=()=>p.evaluate(()=>parseFloat(document.querySelector('.reticle').style.getPropertyValue('--gap')))
   await draw();await click('playMatch')
   await p.evaluate(()=>{
     document.getElementById('level').value='3'
     document.getElementById('cpu').value='1'
     document.getElementById('rules').value='quickdraw'
   })
   await click('begin');await draw();await draw()
   assert.equal(await p.getAttribute('#pov','aria-pressed'),'true')
   assert.equal(await p.locator('.reticle.armed:not([hidden])').count(),1)
   await p.mouse.move(370,242)
   await p.mouse.down({button:'right'});await draw()
   assert.equal(await gap(),5)
   await p.mouse.down({button:'left'});await draw()
   assert(await gap()>9,'recoil with right click held')
   await p.mouse.up({button:'left'});await p.mouse.up({button:'right'})
   await p.mouse.move(406,237);await draw()
   await p.keyboard.press('b');await draw()
   assert.equal(await p.getAttribute('#pov','aria-pressed'),'false')
   await p.setViewportSize({width:360,height:720})
   const box=await p.locator('#pov').boundingBox()
   assert(box&&box.x>=0&&box.x+box.width<=360,'reachable view button')
   await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);await draw()
   assert.equal(await p.getAttribute('#pov','aria-pressed'),'true')
   assert.deepEqual(errors,[])
   console.log('Passed packaged first person, aim and fire together, keyboard toggle and touch toggle')
 }finally{await b.close()}
})()
