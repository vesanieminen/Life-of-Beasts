const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const page=await browser.newPage()
   await page.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
   const game=fs.readFileSync('game.js','utf8')+`
   window.testRepair=()=>{
     const check=(v,m)=>{if(!v)throw Error(m)}
     freePlay(-1)
     const {repair,recycle,site,shop}=bay
     const a=players[0],b=join(null,true),count=world.bodies.length
     const lamps=site.pieces.filter(t=>t.kind==='lamp')
     function hit(part,damage=part.max){
       wreck.hit(part.bodies[0],damage,part.g.position)
       wreck.flush(activeProps,players,bay.broken)
     }
     function stand(p,x,z){
       p.spawn({x,z,h:0});p.turnWith(p,Math.PI-p.face)
     }
     function collect(part){
       const {x,z}=part.g.position
       hit(part);stand(b,x,z)
       recycle.update(players,0,fxPool,announce)
     }
     const use=p=>repair.use(p,fxPool,announce)
     const press=code=>dispatchEvent(new KeyboardEvent('keydown',{code}))
     const tile=site.at(7,1)
     const empty=site.land.filter(t=>!t.g.children.length)
     check(empty.length>0&&empty.every(t=>!t.g.parent),'batched street needs no empty nodes')
     check(!tile.g.parent,'intact street anchor detached')
     check(!site.damaged.includes(tile),'intact tile excluded from damage index')
     hit(tile,1);stand(a,7,2.4)
     check(tile.g.parent===bay.root&&tile.mark.parent===tile.g&&site.damaged.includes(tile),'attached crack and damage index')
     check(tile.mark.visible&&repair.prompt(a).includes('scrap')&&!use(a),'cannot spend missing scrap')
     lamps.slice(0,3).forEach(collect)
     check(recycle.ready&&bay.recyclingTrip,'full bin')
     bay.pose(players)
     check(interaction(a).label.includes('Fix'),'rendered action label')
     press('KeyF')
     check(tile.hp===tile.max&&!tile.mark.visible&&a.profile.stats.repair===1,'F patches cracked panel once')
     check(!site.damaged.includes(tile),'repaired piece removed from index')
     check(recycle.stock===2&&!bay.recyclingTrip&&!use(a),'one debit cancels trip')
     hit(tile)
     a.place(bay.item,7,-.25,1)
     check(!use(a)&&!tile.hp&&recycle.stock===2,'cargo blocks ground repair')
     a.place(bay.item,0,.58,14)
     check(use(a)&&tile.bodies[0].world===world&&tile.g.visible,'street collision and visuals')
     hit(shop.till)
     stand(a,9,9.25);stand(b,9,7.45)
     check(!shop.open&&!use(a)&&recycle.stock===1,'cannot trap another player')
     stand(b,9,5.25)
     check(use(a)&&shop.open&&!use(b)&&recycle.stock===0,'repair Bay Threads counter once')
     check(!recycle.coins,'no repair payout')
     reset()
     lamps.slice(0,3).forEach(collect)
     const lamp=lamps[3],base=lamp.base
     hit(base)
     const {x,z}=lamp.g.position
     stand(b,x,z+1.6)
     check(!lamp.hp,'fixture collapses')
     press('KeyN')
     check(base.hp&&!lamp.hp&&b.profile.stats.repair===1&&a.profile.stats.repair===1,'N repairs support and credits P2')
     check(use(b)&&lamp.hp&&recycle.stock===1,'reattach fixture')
     hit(base)
     check(!lamp.hp,'next support collapse still works')
     rebuild(true)
     check(recycle.stock===1&&!repair.prompt(b)&&world.bodies.length===count,'rebuild retains scrap without duplicate solids')
     lamps.slice(0,2).forEach(collect)
     const stop=recycle.zone.position
     stand(b,stop.x,stop.z);recycle.update(players,0,fxPool,announce)
     check(recycle.coins===30&&!recycle.stock,'normal recycle payout')
     reset()
     const left=site.at(-1,5),right=site.at(1,5)
     hit(right);hit(left)
     const affected=site.pieces.filter(t=>t.hp!==t.max)
     check(site.damaged.length===affected.length&&affected.every((p,i)=>site.damaged[i]===p),'damage order independent of hit order')
     stand(a,0,5);a.turnWith(a,-Math.PI/2-a.face)
     collect(lamps[0]);repair.pose(players,0)
     check(use(a)&&left.hp&&!right.hp,'face a specific gap')
     const damagedCount=world.bodies.length
     freePlay();freePlay(-1)
     check(left.hp&&!right.hp&&!lamps[0].hp&&damagedCount<count&&world.bodies.length===damagedCount,'mode switch retains only existing gaps')
     check(!repair.prompt(a)&&!recycle.stock&&!recycle.coins,'mode switch clears repair previews and scrap')
     rebuild(true)
     check(right.hp&&lamps[0].hp&&world.bodies.length===count,'explicit rebuild restores missing bodies')
     freePlay();freePlay(-1)
     check(!repair.prompt(a)&&!recycle.stock&&!recycle.coins&&world.bodies.length===count,'mode switch cleanup')
   }`
   const bundle=require('esbuild').buildSync({stdin:{contents:game,resolveDir:process.cwd()},bundle:true,write:false})
   await page.addScriptTag({content:bundle.outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')})
   await page.evaluate(()=>{document.getElementById('playPier').click();testRepair()})
   console.log('Passed targeted repairs, shared spending, foundations, occupied sites, shop reopening, bin payout and resets')
 }finally{await browser.close()}
})()
