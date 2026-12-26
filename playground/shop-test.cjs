const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// A real origin keeps saves across pages. Stage the players by the city
// entrance or the dash gates, but use the actual reward and checkout paths.
const source=fs.readFileSync('game.js','utf8')+`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const team=()=>profiles.map(p=>p.coins)
 const stand=(p,x,z)=>p.spawn({x,z,h:0})
 const pads=[]
 navigator.getGamepads=()=>pads
 window.testShop={
   team,
   join(){
     join(null,true)
     for(const i of [1,3]){
       pads[i]={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
       join(i)
     }
   },
   approach(slot){
     players.forEach(p=>p.spawn())
     stand(pool[slot],9,12.5);advance(20);frame(0)
   },
   runJob(){
     reset()
     const jobs=bay.jobs
     while(jobs.offer.id!=='dash')jobs.next()
     for(const {pos} of jobs.pins.slice()){
       stand(players[0],pos.x,pos.z);advance(4)
     }
     if(jobs.done!==1)throw Error('dash did not finish')
     return team()
   },
   pad(i,n){
     pads[i].buttons[n].pressed=true;poll(100)
     pads[i].buttons[n].pressed=false;poll(110)
   },
   damage(key){
     const piece=bay.shop[key]
     wreck.hit(piece.bodies[0],piece.max,piece.g.position)
     advance(2)
     return bay.shop.open
   },
   repair(){rebuild(true);return bay.shop.open},
   leaveOthers(){players.slice(1).forEach(leave);pads.length=0;freePlay();freePlay(-1)},
   looks(){return profiles.map(p=>p.look)},
   gate(){return profiles[1].wear([7,7,7,6,5])}
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:980,height:640},hasTouch:true})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   const boot=()=>p.addScriptTag({content:script})
   const click=id=>p.locator('#'+id).click()
   const press=key=>p.keyboard.press(key)
   const run=(key,...args)=>p.evaluate(([key,args])=>testShop[key](...args),[key,args])
   const label=id=>p.textContent('#'+id)
   await p.goto(url)
   await p.evaluate(()=>{
     localStorage.setItem('bay-wardrobe-v1',JSON.stringify([[1,1,1,1,0],[9,9,9,8,7]]))
     localStorage.setItem('bay-player-v1-3','broken')
     localStorage.setItem('bay-player-v1-4',JSON.stringify({coins:-1,look:[90],owned:['unknown']}))
   })
   await boot()
   const plain=[0,0,0,0,0]
   assert.deepEqual(await run('looks'),[[1,1,1,1,0],plain,plain,plain])
   assert.deepEqual(await run('team'),[0,0,0,0])
   await press('f');assert(await p.locator('aside').isHidden())
   await run('approach',0);await press('f')
   assert(await p.isDisabled('#checkout'))
   assert.equal(await label('balance'),'0 coins')
   await press('ArrowRight')
   assert.equal(await label('rackName'),'Hats')
   await press('Escape')
   assert.deepEqual((await run('looks'))[0],[1,1,1,1,0])
   await run('join')
   assert.deepEqual(await run('runJob'),[45,45,45,45])
   await run('approach',1);await press('n')
   assert.equal(await label('shopper'),'Player 2')
   await press('ArrowRight');await click('checkout')
   assert.deepEqual(await run('team'),[45,25,45,45])
   assert(await p.isDisabled('#checkout'))
   assert.equal(await run('gate'),false)
   await press('ArrowLeft')
   assert.equal(await p.textContent('#merch button:first-child span'),'55 coins')
   await press('Escape')
   await run('approach',3);await run('pad',3,13)
   assert.equal(await label('shopper'),'Player 4')
   await run('pad',1,15);assert.equal(await label('rackName'),'Costumes')
   await run('pad',3,14);assert.equal(await label('rackName'),'Back gear')
   await run('pad',3,13);await run('pad',3,13)
   assert.equal(await p.textContent('#merch [aria-pressed=true] strong'),'Jetpack')
   await run('pad',3,0)
   assert.equal(await p.evaluate(()=>document.activeElement.id),'checkout')
   await run('pad',3,0)
   assert.deepEqual(await run('team'),[45,25,45,20])
   await run('pad',3,1)
   await run('leaveOthers')
   assert.deepEqual(await run('runJob'),[90,25,45,20])
   await run('approach',0)
   await p.locator('.visitShop').first().tap()
   await click('checkout')
   assert.deepEqual(await run('team'),[15,25,45,20])
   await press('Escape')
   for(const key of ['till','entrance']){
     assert.equal(await run('damage',key),false)
     assert.equal(await run('repair'),true)
   }
   await p.reload();await boot()
   const pirate=[7,7,7,6,5]
   assert.deepEqual(await run('team'),[15,25,45,20])
   assert.deepEqual(await run('looks'),[pirate,[7,0,0,0,0],plain,[0,0,0,0,6]])
   await press('Escape');await click('showWardrobe');await click('clearLook')
   await p.locator('[data-category=costume]').focus()
   await press('ArrowLeft')
   assert.equal(await p.textContent('[data-category=costume] strong'),'Buccaneer')
   await click('clearLook');await click('panelBack');await click('resume')
   await run('approach',0);await press('f')
   assert.equal(await label('checkout'),'Wear now')
   await click('checkout')
   assert.deepEqual(await run('team'),[15,25,45,20])
   assert.deepEqual((await run('looks'))[0],pirate)
   await press('Escape')
   await run('join');await run('runJob');await run('approach',1);await press('n')
   assert.equal(await label('checkout'),'Buy & wear · 55 coins')
   await click('checkout')
   assert.deepEqual(await run('team'),[60,15,90,65])
   await p.reload();await boot()
   assert.deepEqual(await run('team'),[60,15,90,65])
   assert.deepEqual((await run('looks'))[1],pirate)
   // A storage failure must be visible. The previous complete record
   // remains intact and the player can keep playing in memory.
   await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}})
   await run('runJob');await run('approach',0);await press('f')
   assert.match(await label('buyTip'),/Session only/)
   await p.reload();await boot()
   assert.deepEqual(await run('team'),[60,15,90,65])
   assert.deepEqual(errors,[])
   console.log('Passed old saves, damaged data, four wallets, job bonuses, shop access, preview, locks, partial sets, pad, touch, teardown, reload and free re-equipping')
 }finally{await b.close()}
})()
