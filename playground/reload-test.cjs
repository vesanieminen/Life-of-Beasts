// Real document reloads trigger pagehide before the next game reads the shared harbor.
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await b.newPage({viewport:{width:980,height:600}})
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 const harness=`
 $('explore').click()
 const counter=bay.trade.stores.get('market').counter,profile=profiles[1]
 window.checkWorld={
   buy(){
     profile.earn(1000)
     for(const [type,id] of [['businesses','market'],['homes','reef'],['furniture','reef:lamp'],['vehicles','bike']])
       if(!profile.purchase(type,id))throw Error('Purchase failed '+type)
     bay.homes.sync()
     wreck.hit(counter.bodies[0],counter.max,counter.g.position);tick()
     return profile.coins
   },
   audit(){
     return [profile.coins,profile.ownsVehicle('bike'),profile.furnished('reef','lamp'),profile.ownsBusiness('market'),bay.trade.open('market'),counter.hp>0,profiles[0].ownsHome('reef')]
   },
   clear(){rebuild(true)}
 }`
 const code=require('esbuild').buildSync({stdin:{contents:fs.readFileSync('game.js','utf8')+harness,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
 const url='http://127.0.0.1:3000/'
 await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
 await p.goto(url)
 await p.addScriptTag({content:code})
 const coins=await p.evaluate(()=>checkWorld.buy())
 for(const repaired of [false,true]){
   await p.reload()
   await p.addScriptTag({content:code})
   assert.deepEqual(await p.evaluate(()=>checkWorld.audit()),[coins,true,true,true,repaired,repaired,false])
   await p.evaluate(()=>checkWorld.clear())
 }
 assert.deepEqual(errors,[])
 console.log('Passed two real reloads with P2 purchases, shop shutdown, restoration and P1 isolation')
 }finally{await b.close()}
})()
