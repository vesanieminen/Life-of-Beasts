const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// Run the actual game with a deterministic clock and a persistent origin.
const source=fs.readFileSync('game.js','utf8')+`
 import {racks} from './progress.js'
 window.collectionTest={
   state:()=>profiles.map(p=>({...p.stats,coins:p.coins,look:p.look,saved:p.saved})),
   collect(){
     join(null,true)
     for(let i=0;i<2;i++){
       reset()
       players[0].spawn({x:0,z:6,h:0})
       tick()
     }
     award(players,25,'delivery')
   },
   finish(){
     const p=profiles[0]
     p.earn(500,'delivery')
     for(const id of ['recycle','ducks','fire','dash','hoops','ball','taxi','fish','move','rescue','food','build','pet','crash','garbage','ambulance','demolition','tow','farm','mail','animals'])p.earn(30,id)
     for(const item of racks[0].items)p.buy(item)
     for(let i=-1;i<=15;i++)p.star(i)
     const car=bay.cars.fleet[0]
     players[0].spawn({x:car.x+1.9,z:car.z,h:0})
     for(let i=0;i<25;i++)tick()
     visit(players[0]);visit(players[0])
     p.record('repair')
     startMatch()
     match.goal=1
     knockOut(players[1])
     matchTick();matchTick()
   },
   full(){
     Storage.prototype.setItem=()=>{throw Error('Storage full')}
     profiles[1].record('repair')
   }
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
const font=fs.readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2').toString('base64')
const body=fs.readFileSync('shell.html','utf8').replace('SCRIPT','').replace('FONTDATA',font)

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:960,height:620}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body}))
   const boot=()=>p.addScriptTag({content:script})
   const run=id=>p.evaluate(id=>collectionTest[id](),id)
   const click=id=>p.locator('#'+id).click()
   await p.goto(url)
   await p.evaluate(()=>{
     localStorage.setItem('bay-player-v1-1',JSON.stringify({coins:20,look:[1,1,1,1,0]}))
     localStorage.setItem('bay-player-v1-4',JSON.stringify({stars:[1,1,-1,15,'a'],jobs:['ball','ball','bogus'],win:-3}))
   })
   await boot()
   const before=await run('state')
   assert.deepEqual(before[0].look,[1,1,1,1,0])
   assert.deepEqual(before[3].stars,[1])
   assert.deepEqual(before[3].jobs,['ball'])
   assert.equal(before[3].win,0)
   await click('explore')
   await run('collect')
   const team=await run('state')
   assert.deepEqual(team.map(s=>s.stars),[[0],[0],[],[1]])
   assert.deepEqual(team.map(s=>s.coins),[45,25,0,0])
   assert.match(await p.textContent('#trophyToast'),/P1 \+ P2 · First shift/)
   await click('pause');await click('showTrophies')
   assert.equal(await p.locator('.prize.won').count(),1)
   await click('panelBack');await click('resume')
   await run('finish')
   const after=await run('state')
   assert.deepEqual(after.map(s=>s.win),[1,0,0,0])
   assert.deepEqual(after.map(s=>s.drive),[1,0,0,0])
   assert.equal(after[0].completed,23)
   assert.equal(after[0].jobs.length,22)
   assert.equal(after[0].pieces,25)
   assert.deepEqual(after[0].look,[11,11,11,10,9])
   assert.equal(after[0].stars.length,15)
   await p.reload();await boot()
   assert.deepEqual(await run('state'),after)
   assert(await p.locator('#trophyToast').isHidden())
   await click('homeTrophies')
   for(const [width,height] of [[960,620],[320,568],[568,320],[390,844],[844,390]]){
     await p.setViewportSize({width,height})
     for(const [i,n] of [8,15,22,1,0].entries()){
       await click('trophyPages button:nth-child('+(i+1)+')')
       assert.equal(await p.locator('.prize.won').count(),n)
       const fits=await p.locator('article').evaluate(a=>a.scrollWidth===a.clientWidth&&a.scrollHeight===a.clientHeight)
       assert(fits,'Collection at '+width+'×'+height+', page '+i)
     }
   }
   await click('trophyPages button:nth-child(3)')
   await click('trophyPlayers button:nth-child(2)')
   assert.equal(await p.locator('.prize.won').count(),1)
   await run('full')
   assert.match(await p.textContent('#collection'),/Unsaved/)
   assert.deepEqual(errors,[])
   console.log('Trophy profiles, shared rewards, match winner, kart, reload and responsive menus passed')
 }finally{await b.close()}
})()
