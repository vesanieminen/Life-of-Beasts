const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const source=fs.readFileSync('game.js','utf8')+`
window.keyTests=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const send=(code,type='keydown')=>dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}))
 const lift=k=>send(k,'keyup')
 const press=k=>{send(k);lift(k)}
 const run=n=>{while(n--)tick()}
 check(keyboard.hint('Hold Q or E')==='Hold 3 or E'&&keyboard.hint('K  Throw')==='8  Throw','hint labels')
 check(keyboard.hud('<i>W A S D</i> Move <i>Space</i> Jump')==='<i>B A S D</i> Move <i>1</i> Jump','footer')
 check(keyboard.hud('<i>A</i> Jump <i>LT / RT</i> Grab')==='<i>A</i> Jump <i>LT / RT</i> Grab','gamepad preserved')
 check($('guide').textContent.includes('gamepad X, A and B')&&$('guide').textContent.includes('gamepad Y'),'gamepad challenge and dash legends do not remap')
 check($('guide').textContent.includes('B A S D')&&$('guide').textContent.includes('3 / E'),'controls guide')
 $('playPier').click();press('Digit2');run(10)
 const [a,b]=players
 check(b.arrows&&keyboard.code('KeyW')==='KeyB'&&keyboard.code('ArrowUp')==='','P1 view swapped and P2 old key cleared')
 const z=[a.pos.z,b.pos.z]
 send('KeyB');send('KeyI')
 check(keys.has('KeyW')&&keys.has('ArrowUp'),'both keyboard inputs')
 run(25);lift('KeyB');lift('KeyI')
 check(!keys.has('KeyW')&&!keys.has('ArrowUp')&&a.pos.z<z[0]-.2&&b.pos.z<z[1]-.2,'independent movement and release')
 run(16);press('Digit1');run(6)
 check(keyboard.code('Space')==='Digit1'&&$('guide').textContent.includes('Space key'),'dash follows remapped key')
 check(a.pos.y>1.15&&b.pos.y<1.1,'jump')
 send('Digit3');send('Digit4')
 check(keys.has('KeyQ')&&keys.has('KeyL'),'grips')
 lift('Digit3');lift('Digit4')
 press('Digit5');press('Digit6')
 check(a.request==='right'&&b.request==='shove','both attacks')
 press('Digit7');check(b.running&&!a.running,'run toggle')
 check(keyboard.code('Digit8')==='KeyK','throw')
 send('Digit9');run(5);check(a.disabled,'tumble');lift('Digit9')
 freePlay(-1);a.spawn({x:9,z:12,h:0});run(8)
 press('Digit0');check(menu.shopper===a,'remapped world action')
 press('Escape');press('Escape');check(menu.open(),'pause remains available')
}
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
const body=fs.readFileSync('shell.html','utf8').replace('SCRIPT','')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:960,height:620}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body}))
   async function load(){await p.goto(url);await p.addScriptTag({content:script})}
   const bind=k=>p.locator('[data-bind="'+k+'"]')
   const press=k=>p.keyboard.press(k)
   const edit=async(k,next)=>{await bind(k).click();await press(next)}
   const open=async()=>{await p.click('#homeSettings');await p.click('#showKeys')}
   await load();await open()
   assert.equal(await p.locator('[data-bind]').count(),38)
   await edit('KeyW','KeyS')
   assert.equal(await bind('KeyS').textContent(),'W')
   await edit('KeyW','KeyW')
   await edit('KeyW','ArrowUp')
   assert.match(await p.textContent('#keyNote'),/P2/)
   for(const k of ['KeyH','KeyR','Tab','Digit2']){
     await press(k);assert.match(await p.textContent('#keyNote'),/Reserved/)
   }
   await press('Escape');assert.equal(await bind('KeyW').textContent(),'W')
   for(const [k,next] of Object.entries({KeyW:'KeyB',ArrowUp:'KeyI',Space:'Digit1',KeyQ:'Digit3',KeyL:'Digit4',
     KeyX:'Digit5',KeyY:'Digit6',ShiftRight:'Digit7',KeyK:'Digit8',KeyG:'Digit9',KeyF:'Digit0'}))await edit(k,next)
   await load();await p.evaluate(()=>keyTests())
   await p.click('#showOptions');await p.click('#showKeys')
   await p.setViewportSize({width:320,height:590})
   assert(await p.locator('article').evaluate(el=>el.clientWidth>=el.scrollWidth))
   await p.click('#keyDefaults button:first-child')
   assert.equal(await bind('KeyW').textContent(),'W')
   assert.equal(await bind('ArrowUp').textContent(),'I')
   await p.click('#keyDefaults button:last-child')
   await press('Escape');assert(await p.isVisible('#options'))
   await press('Escape');assert(await p.isVisible('#pauseActions'))
   await load();await open()
   assert.equal(await bind('ArrowUp').textContent(),'↑')
   await p.evaluate(()=>localStorage.setItem('bay-keys-v1','{"KeyW":"KeyH"}'))
   await load();await open()
   assert.equal(await bind('KeyW').textContent(),'W')
   await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('Storage full')}})
   await edit('KeyW','KeyB');assert.match(await p.textContent('#keyNote'),/session/)
   assert.deepEqual(errors,[])
   console.log('Passed both keyboard layouts, swap and conflict handling, reserved keys, gameplay, hints, mobile menu, saves and resets')
 }finally{await b.close()}
})()
