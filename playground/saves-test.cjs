const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

const source=`
 import {makeMenu} from './menu.js'
 import {makeKeyboard} from './keys.js'
 import {makeTrophies} from './trophies.js'
 import {makeSaves} from './saves.js'
 import {loadPlayers,racks} from './progress.js'
 const profiles=loadPlayers()
 window.applied=[]
 const saves=makeSaves(profiles,i=>applied.push([i,profiles[i].look]))
 const menu=makeMenu({renderer:{shadowMap:{}},pause(){},saves,keyboard:makeKeyboard(),trophies:makeTrophies(profiles)})
 addEventListener('keydown',e=>menu.key(e))
 window.state=()=>profiles.map(p=>p.snapshot())
 window.prepare=()=>{
   const p=profiles[0]
   p.earn(630,'delivery')
   p.payShift('pilot',0);p.payShift('train',90)
   if(p.tune('bike','motor')||p.purchase('businesses','bad'))throw Error('invalid purchase')
   p.purchase('homes','lemon');p.purchase('furniture','lemon:arcade');p.purchase('vehicles','bike')
   p.purchase('upgrades','lemon:tank');p.repaint('bike',4,1)
   if(!p.tune('bike','motor')||p.tune('bike','motor')||!p.tuned('bike','motor')||
     !p.purchase('businesses','market')||!p.ownsBusiness('market')||p.purchase('businesses','market'))throw Error('duplicate debit')
   p.style(3,10);p.pearl('nest')
   p.buy(racks[0].items[4]);p.star(0);p.star(14)
   p.record('drive');p.record('win');p.record('repair')
   profiles[1].earn(20,'taxi')
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
const body=fs.readFileSync('shell.html','utf8').replace('SCRIPT','')

;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
   const p=await b.newPage({viewport:{width:375,height:667}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body}))
   await p.goto(url)
   await p.evaluate(()=>localStorage.setItem('bay-player-v1-3',JSON.stringify({coins:57,owned:['hat:7'],look:[7,1,1,1,0]})))
   const boot=()=>p.addScriptTag({content:script})
   const state=()=>p.evaluate(()=>window.state())
   const click=id=>p.locator('#'+id).click()
   const upload=async(data,name='player.json')=>{
     const buffer=Buffer.from(typeof data==='string'?data:JSON.stringify(data))
     await p.setInputFiles('#saveFile',{name,mimeType:'application/json',buffer})
     await p.waitForFunction(()=>document.getElementById('saveNote').textContent!=='Reading save…')
   }
   const download=async()=>{
     const [file]=await Promise.all([p.waitForEvent('download'),click('saveExport')])
     const name=file.suggestedFilename()
     assert.match(name,/^Wobble-Bois-P[1-4]\.json$/)
     assert.equal(await p.textContent('#saveNote'),'Check your downloads for '+name)
     return JSON.parse(fs.readFileSync(await file.path(),'utf8'))
   }
   await boot()
   await p.evaluate(()=>prepare())
   await click('homeSettings');await click('showSaves')
   await p.fill('#profileName','<unsafe>');await click('saveName')
   assert.equal((await state())[0].details.name,'')
   await p.fill('#profileName','Mäx 2');await click('saveName')
   const before=await state()
   assert.equal(before[0].details.name,'Mäx 2')
   assert.deepEqual(before[0].details.paint,{bike:[4,1]})
   const data=await download()
   assert.equal(data.format,'tumble-bay-player')
   assert.equal(data.version,5)
   assert.deepEqual(data.profile.shifts,{pilot:1,train:1})
   assert.deepEqual(data.profile.details.businesses,['market'])
   assert.deepEqual(data.profile.details.tuning,{bike:['motor']})
   assert.deepEqual(data.profile,before[0])
   assert.deepEqual(Object.keys(data).sort(),['format','profile','version'])
   await click('saveSlots button:nth-child(3)')
   const old=await download()
   assert.equal(old.profile.coins,57)
   assert.deepEqual(old.profile.look,[7,1,1,1,0])
   await click('saveSlots button:nth-child(2)')
   await upload(data,'Tumble-Bay-P1.json')
   assert.match(await p.textContent('#saveIncoming'),/150 coins/)
   assert.match(await p.textContent('#saveIncoming'),/2 shifts/)
   assert.equal(await p.textContent('#saveReplace'),'Replace P2')
   assert(await p.locator('#saveSlots button').first().isDisabled())
   await click('saveCancel')
   assert.deepEqual(await state(),before)
   const v4=structuredClone(data.profile)
   delete v4.shifts
   await upload({...data,version:4,profile:v4})
   assert.match(await p.textContent('#saveIncoming'),/0 shifts/)
   await click('saveCancel')
   const v3=structuredClone(v4)
   delete v3.details.tuning;delete v3.details.businesses
   await upload({...data,version:3,profile:v3})
   assert.match(await p.textContent('#saveIncoming'),/Mäx 2/)
   assert.match(await p.textContent('#saveIncoming'),/0 businesses · 0 vehicle upgrades/)
   await click('saveCancel')
   const v2={...old.profile};delete v2.details;delete v2.shifts
   await upload({...old,version:2,profile:v2})
   assert.match(await p.textContent('#saveIncoming'),/57 coins/)
   await click('saveCancel')
   const noCareer={...v2};delete noCareer.career
   await upload({...old,version:1,profile:noCareer})
   assert.match(await p.textContent('#saveIncoming'),/57 coins/)
   await click('saveCancel')
   for(const invalid of ['bad JSON','x'.repeat(16385),{...data,version:999},{...data,format:'other'},null,
       {...data,version:3},{...data,profile:v3},{...data,version:4},{...data,profile:v4},
       ...[
         {career:{...data.profile.career,homes:[]}},
         {career:{...data.profile.career,runs:{other:1}}},
         {career:{...data.profile.career,vehicles:['unknown']}},
         {career:{...data.profile.career,homes:['lemon','lemon']}},
         {look:[12,12,12,11,10]},{look:[15,0,0,0,0]},{look:[0,0,0,0,13]},
         ...[{shape:9},{color:-1},{name:'<script>'},{name:' Name '},{pearls:['reef','reef']},{pearls:['fake']},
           {paint:{bike:[21,0]}},{paint:{bike:[1,9]}},{paint:{boat:[1,1]}},{upgrades:['mint:pad']},
           {upgrades:['lemon:tv']},{businesses:['fake']},{businesses:['market','market']},
           {tuning:null},{tuning:[]},{tuning:{bike:[]}},{tuning:{bike:['fake']}},{tuning:{boat:['motor']}},
           {tuning:{bike:['motor','motor']}},{tuning:{bike:'motor'}}].map(d=>({details:{...data.profile.details,...d}})),
         {coins:-1},{coins:1.2},{stars:[0,0]},{stars:[15]},{jobs:['bad']},{completed:0},
         {owned:[]},{owned:['hat:123']},{look:[0,0]},{extra:'unknown'}].map(patch=>({...data,profile:{...data.profile,...patch}}))]){
     await upload(invalid)
     assert.match(await p.textContent('#saveNote'),/unchanged|too large/)
     assert(await p.locator('#saveReplace').isHidden())
   }
   await upload(data)
   await p.keyboard.press('Escape')
   assert(await p.locator('#saveReplace').isHidden())
   assert(await p.locator('#saves').isVisible())
   assert.deepEqual(await state(),before)
   await upload(data);await click('saveReplace')
   assert.deepEqual(await p.evaluate(()=>applied),[[0,before[0].look],[1,before[0].look]])
   const expected=before.slice();expected[1]=before[0]
   assert.deepEqual(await state(),expected)
   await p.evaluate(v3=>localStorage.setItem('bay-player-v1-4',JSON.stringify(v3)),v3)
   expected[3]={...v3,shifts:{},details:{...v3.details,businesses:[],tuning:{}}}
   await p.reload();await boot()
   assert.deepEqual(await state(),expected)
   await click('homeSettings');await click('showSaves')
   await p.evaluate(()=>{Storage.prototype.setItem=()=>{throw Error('quota')}})
   await upload(old);await click('saveReplace')
   assert.match(await p.textContent('#saveNote'),/unchanged/)
   assert.deepEqual(await state(),expected)
   assert.deepEqual(await p.evaluate(()=>applied),[])
   assert.deepEqual(errors,[])
   console.log('Player file export, legacy saves, preview, cancel, validation, slot isolation, reload and storage failure passed')
 }finally{await b.close()}
})()
