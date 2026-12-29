const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code=fs.readFileSync('game.js','utf8')+`
window.battleOptionsTests=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 const stand=(p,x,z,h=0)=>{
   p.spawn({x,z,h})
   p.turnWith(p,Math.PI-p.face)
   if(p.cpu)p.cpu.yaw=Math.atan2(x,z)
 }
 const a=players[0],wins=()=>profiles.map(p=>p.stats.win)
 const before=wins()
 run(2);frame(0)
 check(players.length===1&&fighters().length===4&&match.bots.length===3&&$('slot1').hidden,'one human viewport')
 check(world.gravity.y===-10&&arenas.tiles.every(t=>t.g.piece.hp===1),'moon gravity and fragile platforms')
 check(battleScores().includes('P1 + CPU 2')&&match.bots[0].team===a.team,'paired roster')
 check(weapons.rack.length===5&&weapons.rack.some(r=>r.toy.name==='Plunger'),'new toys')
 const b=join(null,true);run(1)
 check(b.team===a.team&&match.bots.length===2&&world.constraints.length===16,'human takes CPU seat')
 leave(a);run(1)
 check(fighters().some(p=>p.slot===0&&p.cpu)&&players[0]===b&&world.constraints.length===16,'CPU replaces P1')
 check(join()===a,'P1 returns')
 players.sort((l,r)=>l.slot-r.slot);run(1)
 check(fighters().every(p=>p.core.world===world)&&world.constraints.length===16,'unique physics bodies')
 // Knock out one human. Both humans share the point, including the spectator.
 knockOut(b)
 for(const q of match.bots)knockOut(q)
 run(1)
 check(match.winner===a&&match.points[0]===1&&match.points[1]===1,'last team wins')
 check(wins()[0]===before[0]+1&&wins()[1]===before[1]+1,'team credit')
 reset()
 knockOut(a);knockOut(b);run(1)
 check(match.winner.cpu&&wins()[2]===before[2]&&wins()[3]===before[3],'no bot profile rewards')
 reset()
 const c=join(1),d=join(2);run(1)
 check(!match.bots.length&&world.constraints.length===16,'four humans reclaim all slots')
 function setup(options){
   for(const [key,value] of Object.entries(options))$(key).value=value
   startMatch()
 }
 setup({gear:'classic',rules:'crown',gravity:16,decks:2,danger:'off'})
 check(arenas.tiles.every(t=>t.g.piece.hp===8),'double strength')
 stand(a,0,4);stand(b,0,2.7);stand(c,0,0);stand(d,-6,5)
 a.request='left';run(14)
 check(!b.flash&&!grapple(a,players,true,true,false,false),'no melee or grip against teammate')
 a.attack=null
 const equip=(p,name)=>{
   const {toy}=weapons.rack.find(r=>r.toy.name===name)
   p.weapon={toy,ammo:toy.ammo};p.action('KeyT');weapons.tick(0,players)
   return weapons.shots.filter(s=>s.mesh.visible)
 }
 equip(a,'Pop pistol')
 for(let i=0;i<15;i++)weapons.tick(step,players)
 check(!b.flash&&c.flash,'projectile skips teammate')
 party.current.owner=a;party.current.lock=0
 party.steal(b,a);check(party.current.owner===a,'no friendly crown steals')
 party.current.owner=b;party.current.times[0]=11.999
 run(1);check(match.winner===b&&match.teamPoints[1]===1,'shared crown time')
 setup({rules:'bomb',gear:'off',decks:1,danger:'both'})
 check(!weapons.rack.length&&arenas.tiles.every(t=>t.g.piece.hp===4),'normal platforms, empty pads')
 stand(a,0,3);stand(b,0,1.8);stand(c,0,-6);stand(d,0,6)
 party.current.owner=a;party.step(players,[],2,step)
 check(party.current.owner===a,'bomb cannot pass to ally')
 match.time=4;battles.prepare(match,players,step)
 check(party.status().includes('tide')&&party.status().includes('Bomb'),'hazard warning keeps fuse')
 stand(b,0,-3,3);match.time=5+1/.7;battles.prepare(match,players,step)
 check(a.limp&&!b.limp&&b.core.velocity.x>0,'jump the surge and feel the wind')
 leave(c);leave(d)
 setup({teams:0,cpu:0,gear:'mix',rules:'smash',danger:'off'})
 stand(a,0,4);stand(b,0,0)
 const pellets=equip(a,'Foam fan')
 check(pellets.length===5&&pellets.some(s=>s.dir.x>.2)&&pellets.some(s=>s.dir.x<-.2),'five-way fan')
 reset();stand(a,0,4);stand(b,0,0)
 equip(a,'Plunger');for(let i=0;i<21;i++)weapons.tick(step,players)
 check(b.core.velocity.z>6,'plunger pulls rival')
 reset();stand(a,5,6);stand(b,-5,6)
 const [disc]=equip(a,'Skip disc')
 for(let i=0;i<13;i++)weapons.tick(step,players)
 check(disc.bounces===1&&disc.dir.z>0,'disc banks off a container')
 leave(b)
 setup({cpu:1,cpuSkill:2,gear:'off'})
 const bot=match.bots[0]
 stand(a,0,3);stand(bot,0,-3)
 let engaged=false
 for(let i=0;i<190;i++){tick();if(a.flash||a.holder)engaged=true}
 check(engaged,'CPU closes and fights')
 setup({cpu:3,gear:'shuffle'})
 knockOut(a);run(2);frame(10)
 check($('hint').textContent.includes('Spectating CPU'),'solo spectator follows a CPU')
 for(let i=1;i<=18;i++){
   setup({level:i});run(30)
   check(weapons.rack.every(r=>r.spot)&&fighters().length===4&&
     fighters().every(p=>Number.isFinite(p.pos.x)&&!p.out),'CPU arena '+i)
 }
 freePlay();run(2)
 check(!match&&world.gravity.y===-16&&!a.team&&fighters().length===1&&world.constraints.length===4,'return to pier')
 check(weapons.rack[0].toy.name==='Pop pistol'&&weapons.rack.length===5,'classic free-play pickups')
}`
const bundle=require('esbuild').buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false})
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:960,height:620}}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
   await p.addScriptTag({content:bundle.outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')})
   const click=id=>p.locator('#'+id).click()
   await click('playMatch')
   for(const [width,height] of [[960,620],[320,568],[844,390]]){
     await p.setViewportSize({width,height})
     const fits=()=>p.locator('#setup').evaluate(el=>el.clientWidth>=el.scrollWidth)
     assert(await fits())
     assert(await p.locator('#battlePresets button').evaluateAll(buttons=>
       buttons.length===2&&buttons.every(b=>b.scrollWidth<=b.clientWidth&&b.clientWidth>=100)))
     await click('matchExtras')
     assert(await fits())
     await p.keyboard.press('Escape')
     assert(await p.isVisible('#setup')&&await p.isVisible('#begin'))
   }
   await p.setViewportSize({width:960,height:620})
   assert(await p.isDisabled('#decks'))
   assert.equal(await p.getAttribute('#standardPreset','aria-pressed'),'true')
   await click('mayhemPreset')
   assert(await p.isEnabled('#decks'))
   await p.selectOption('#level','7');await p.selectOption('#goal','1')
   await click('matchExtras')
   for(const [key,value] of Object.entries({teams:'1',gear:'mix',danger:'both',gravity:'10',decks:'0'}))
     await p.selectOption('#'+key,value)
   await click('modDone')
   assert(await p.isDisabled('#cpu'))
   await click('begin')
   await p.evaluate(()=>battleOptionsTests())
   assert.deepEqual(errors,[])
   console.log('Passed CPU combat and seat changes, all 18 arenas, single viewport, team points, crown and bomb, friendly fire, hazards, modifiers, new weapons and resets')
 }finally{await b.close()}
})()
