const assert=require('node:assert/strict')
const {chromium}=require('playwright')

;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage({viewport:{width:840,height:550}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const click=id=>page.locator('#'+id).click()
   const wait=selector=>page.waitForSelector(selector,{state:'visible'})
   const press=key=>page.keyboard.press(key)
   // Give storage a stable origin without requiring a separate web server.
   const url='http://127.0.0.1:3000/'
   await page.route(url,r=>r.fulfill({path:'../TumbleBay.html',contentType:'text/html'}))
   await page.goto(url)
   await wait('#explore')
   await click('localNote')
   await click('arrows')
   await wait('#seats div:nth-child(2)')
   await click('arrows')
   await page.waitForFunction(()=>document.querySelectorAll('#seats div').length===1)
   await click('panelBack')
   await press('Enter')
   await wait('.bay #job')
   await press('Tab')
   await wait('#townMap')
   assert.equal(await page.locator('#route').textContent(),'Promenade  →  Rescue')
   assert.equal(await page.locator('#scrapCount').textContent(),'0 / 3')
   await press('Tab')
   await press('Escape');await click('rebuild')
   await page.waitForFunction(()=>document.querySelector('aside').hidden)
   await press('Escape')
   await click('showOptions')
   await click('shadows')
   assert.equal(await page.locator('#shadows').isChecked(),false)
   await click('panelBack')
   await click('toMenu')
   await click('playMatch')
   assert.equal(await page.locator('#level option').count(),20)
   assert.equal(await page.locator('#rules option').count(),4)
   for(const [mode,label] of [['crown','crown'],['bomb','bomb'],['smash','kicks'],['meteor','Meteors']]){
     await page.selectOption('#rules',mode)
     assert((await page.locator('#ruleTip').textContent()).includes(label))
   }
   await click('arenaNext')
   assert.equal(await page.locator('#level').inputValue(),'-2')
   assert.equal(await page.locator('#arenaName').textContent(),'Cargo Clash')
   assert(await page.locator('#arenaDrop').isVisible())
   await click('arenaPrev')
   assert.equal(await page.locator('#arenaName').textContent(),'All arenas')
   await page.evaluate(()=>{
     const picker=document.getElementById('level')
     for(let id=1;id<=18;id++){
       picker.value=id;picker.dispatchEvent(new Event('change'))
       const title=document.getElementById('arenaName').textContent
       if(!picker.selectedOptions[0].textContent.startsWith(title))throw Error('preview '+id)
     }
   })
   await page.selectOption('#level','11')
   assert.equal(await page.locator('#arenaName').textContent(),'Rush Hour')
   assert(await page.locator('#arenaDrop').isHidden())
   await page.selectOption('#level','5')
   await click('begin')
   await wait('.competition #slot1')
   assert.match(await page.locator('#bar').textContent(),/Tidal Works/)
   await click('match')
   await page.selectOption('#level','1')
   await click('begin')
   // Exercise the bell with Web Audio enabled in the actual bundle.
   await page.waitForFunction(()=>document.getElementById('bar').textContent.includes('Crate incoming!'),null,{timeout:60000})
   assert.match(await page.locator('#bar').textContent(),/Beacon Spin/)
   await click('pause');assert(await page.locator('#rebuild').isHidden());await click('toMenu')
   await click('playPier')
   await wait('body:not(.competition):not(.home) #bar')
   assert.match(await page.locator('#points').textContent(),/Hoops/)
   await click('pause');await click('rebuild')
   await page.waitForFunction(()=>document.querySelector('aside').hidden)
   await page.reload()
   await click('homeSettings')
   assert.equal(await page.locator('#shadows').isChecked(),false)
   await click('panelBack')
   await page.evaluate(()=>{
     window.pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
     navigator.getGamepads=()=>[window.pad]
   })
   async function button(i,pressed){
     await page.evaluate(async([i,pressed])=>{
       pad.buttons[i].pressed=pressed
       await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     },[i,pressed])
   }
   await button(13,true);await button(13,false)
   assert.equal(await page.evaluate(()=>document.activeElement.id),'explore')
   await button(0,true);await button(0,false)
   await wait('.bay #job')
   await button(12,true);await button(12,false)
   await wait('#townMap')
   await button(1,true);await button(1,false)
   await button(9,true)
   await wait('#resume')
   assert.deepEqual(errors,[])
   console.log('Passed local roster, title, harbor map, settings persistence, arena previews, Beacon Spin warning, mode changes and pad menus')
 }finally{await browser.close()}
})()
