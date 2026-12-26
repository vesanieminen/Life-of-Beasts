const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

const source=fs.readFileSync('game.js','utf8')+`
 import {costumes as presets} from './costumes.js'
 import {jobNames} from './progress.js'
 window.careerTest={
   state:()=>profiles.map(p=>p.snapshot()),
   ready(){
     const p=profiles[0]
     p.earn(1000)
     $('explore').click()
     return bay.homes.rooms.filter(r=>r.part.hp||r.b.world||r.part.g.visible).length
   },
   audit(){
     const h=bay.homes
     return h.rooms.filter(r=>r.part.hp&&r.part.g.visible&&r.b.world).map(r=>r.id)
   },
   nearby(){return bay.homes.near(players[0])},
   break(){
     const r=bay.homes.rooms[0]
     wreck.hit(r.b,r.part.max,r.b.position)
     wreck.flush(activeProps,players,bay.broken)
     bay.homes.sync()
     return !r.part.hp&&!r.b.world&&!r.part.g.visible
   },
   rebuild(){rebuild(true)},
   careers(){
     const p=profiles[0],other=profiles[1]
     const check=(v,m)=>{if(!v)throw Error(m)}
     check(!p.wear(presets.Dragon)&&!p.wear(presets.Starbound),'early outfits')
     for(let i=0;i<5;i++)p.star(i)
     check(p.owns(3,11)&&!p.owns(4,10),'first collectible')
     for(let i=5;i<10;i++)p.star(i)
     check(p.owns(4,10)&&!p.wear(presets.Starbound),'second collectible')
     for(let i=10;i<15;i++)p.star(i)
     for(const id of jobNames.keys()){
       for(let n=0;n<21;n++){
         const level=n<3?1:n<7?2:n<12?3:n<20?4:5
         check(p.level(id)===level,'wrong level '+id)
         const coins=p.coins
         check(p.earn(25,id)===25+(level-1)*5&&p.coins===coins+25+(level-1)*5,'wrong pay '+id)
       }
       check(other.level(id)===1,'cross-slot progress')
     }
     check(!other.ownsVehicle('bike')&&!other.ownsHome('lemon'),'cross-slot ownership')
     check(!other.purchase('vehicles','bike')&&!p.purchase('vehicles','bike'),'wallet and duplicate')
     check(!p.purchase('furniture','mint:plant')&&!p.purchase('homes','bogus'),'invalid furnishing')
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
   const p=await b.newPage({viewport:{width:980,height:700}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body}))
   const boot=()=>p.addScriptTag({content:script})
   const run=id=>p.evaluate(id=>careerTest[id](),id)
   const click=selector=>p.locator(selector).click()
   const choose=id=>click('#careerBody [data-choice="'+id+'"]')
   const tab=n=>click('#careerTabs button:nth-child('+n+')')
   await p.goto(url);await boot()
   assert.equal(await run('ready'),0)
   await click('#pause');await click('#showCareer');await choose('buy')
   for(const id of ['bed','lamp','plant','arcade']){await choose(id);await choose('buy')}
   assert.equal((await run('state'))[0].coins,780)
   assert.equal((await run('audit')).length,4)
   await choose('visit')
   assert(await run('nearby'))
   assert(await run('break'))
   await run('rebuild')
   assert.equal((await run('audit')).length,4)
   await tab(2);await choose('buy')
   assert.equal((await run('state'))[0].coins,740)
   await choose('call')
   assert.doesNotMatch(await p.textContent('#careerNote'),/Buy a garage/)
   await run('careers')
   await tab(4);await choose(2)
   assert.deepEqual((await run('state'))[0].look,[12,12,12,11,10])
   await choose(3)
   const expected=await run('state')
   assert.deepEqual(expected[0].look,[13,13,13,12,11])
   await p.reload();await boot()
   assert.deepEqual(await run('state'),expected)
   await click('#homeSettings');await click('#homeCareer')
   for(const [width,height] of [[980,700],[390,844],[320,568],[568,320],[840,550]]){
     await p.setViewportSize({width,height})
     for(let n=1;n<=4;n++){
       await tab(n)
       const fits=await p.locator('article').evaluate(a=>a.scrollWidth===a.clientWidth&&a.scrollHeight===a.clientHeight)
       assert(fits,'Career menu overflow at '+width+'×'+height+', page '+n)
     }
   }
   assert.deepEqual(errors,[])
   console.log('Home travel, furniture, rebuilding, personal garage, job ranks, collectible outfits and saves passed')
 }finally{await b.close()}
})()
