const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const source=`
 import {makeMenu} from './menu.js'
 import {makeKeyboard} from './keys.js'
 import {makeTrophies} from './trophies.js'
 import {makeSaves} from './saves.js'
 import {loadPlayers,importedProfile} from './progress.js'
 import {roles} from './shift-roles.js'
 const check=(v,s)=>{if(!v)throw Error(s)}
 const profiles=loadPlayers(),[a,b,c]=profiles
 const team=profiles.map((profile,slot)=>({slot,profile}))
 const shifts={
   off(){this.active=null},
   start(id,leader,crew){
     if(!crew.includes(leader))return false
     this.active={id,leader}
     this.task='Get ready'
     return true
   }
 }
 const menu=makeMenu({renderer:{shadowMap:{}},map(){},pause(){},saves:makeSaves(profiles,()=>{}),
   keyboard:makeKeyboard(),trophies:makeTrophies(profiles),getPlayers:()=>team,getBay:()=>({shifts})})
 window.pad=n=>{const btn=[];btn[n]=true;menu.pad(0,btn,[],[]);menu.pad(0,[],btn,[])}
 window.active=()=>[shifts.active?.id,shifts.active?.leader.slot]
 window.prepare=()=>{
   check(roles.length===10&&roles.every(r=>a.rank(r.id)===1),'starting ranks')
   const before=a.snapshot()
   for(const [id,n] of [['__proto__',1],['unknown',1],['police',null],['police',1.2],['police',-1]])
     check(!a.payShift(id,n),'invalid payout')
   check(JSON.stringify(before)===JSON.stringify(a.snapshot()),'invalid counts')
   for(const shifts of [null,[],'bad',{ghost:1},{pilot:0},{pilot:1.5},{pilot:-1},{pilot:1e18}])
     check(!importedProfile({...before,shifts},5),'invalid backup')
   let updates=0
   b.onProgress(()=>updates++)
   for(const [amount,rank] of [[40,2],[50,2],[50,3],[60,3]]){
     check(b.payShift('firefighter',amount)===amount&&b.rank('firefighter')===rank,'upgrade')
   }
   check(updates===4&&b.coins===200&&!b.stats.completed,'single payout')
   b.payShift('pilot',0)
   b.payShift('train',90)
   check(!a.shifts('firefighter')&&b.rank('pilot')===2&&b.coins===290,'separate slots and bonus')
   const again=loadPlayers()[1]
   check(again.shifts('firefighter')===4&&again.rank('pilot')===2&&again.shifts('train')===1,'reload')
   const save=again.snapshot()
   check(c.replace(importedProfile(save,5))&&c.rank('firefighter')===3,'portable ranks')
   save.shifts.firefighter=1
   check(c.shifts('firefighter')===4,'copy')
   delete save.shifts
   check(!importedProfile(save,5)&&c.replace(importedProfile(save,4))&&c.rank('firefighter')===1&&c.coins===290,'legacy import')
   b.rename('Captain Pepper')
   menu.show('Harbor map')
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
   const p=await browser.newPage(),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   await p.goto(url);await p.addScriptTag({content:script})
   await p.evaluate(()=>prepare())
   await p.click('#openCareers')
   assert.equal(await p.textContent('#shiftPay'),'40 coins')
   await p.evaluate(()=>pad(15))
   assert.equal(await p.textContent('#shiftPay'),'60 coins')
   assert.match(await p.textContent('#shiftRank'),/4 shifts · Rank 3/)
   for(const [width,height] of [[980,640],[320,568],[375,667],[512,360],[568,320]]){
     await p.setViewportSize({width,height})
     const fits=await p.evaluate(()=>{
       const card=document.querySelector('article')
       return [...document.querySelectorAll('#shiftChoices button,#shiftCard,#shiftActions,article')].every(e=>e.scrollWidth<=e.clientWidth+1&&
         (e===card||e.scrollHeight<=e.clientHeight+1))
     })
     assert.ok(fits,'overflow at '+width+'×'+height)
     if(process.env.SHIFT_SCREENSHOTS)await p.screenshot({path:process.env.SHIFT_SCREENSHOTS+width+'.png'})
   }
   await p.evaluate(()=>{pad(0);pad(0);pad(0)})
   assert.deepEqual(await p.evaluate(()=>active()),['firefighter',1])
   await p.evaluate(()=>document.getElementById('job').click())
   await p.click('#openCareers')
   assert.equal(await p.textContent('#startShift'),'Resume')
   assert.ok(await p.isDisabled('#shiftLeader'))
   await p.click('#leaveShift')
   await p.click('#openCareers')
   await p.click('#shiftChoices button:last-child')
   assert.equal(await p.textContent('#shiftPay'),'90 coins')
   await p.click('#startShift')
   assert.deepEqual(await p.evaluate(()=>active()),['train',1])
   assert.deepEqual(errors,[])
   console.log('Shift ranks, pay, backups, legacy imports, player isolation, controller and small-screen careers passed')
 }finally{await browser.close()}
})()
