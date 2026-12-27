const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('playwright')
const code=fs.readFileSync('game.js','utf8')+`
window.arcadeTests=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0&&!match.winner)tick()}
 const a=players[0],wins=()=>profiles.map(p=>p.stats.win)
 const setup=(mode,n=0)=>{
   keys.clear()
   $('sport').value=mode;$('sport').onchange()
   $('sportCPU').value=n
   startMatch();tick()
   check(match.mode===mode&&match.local,'starts '+mode)
   check(!weapons.rack.length,'no weapon pads '+mode)
   check(arenas.current.name===games[mode].venue,'dedicated venue '+mode)
   return match.local
 }
 const stand=(p,x,z)=>{
   p.spawn({x,z,h:0});p.turnWith(p,Math.PI-p.face)
   if(p.cpu)p.cpu.yaw=Math.atan2(x,z)
 }
 check(players.length===1&&fighters().length===2&&match.mode==='soccer','solo gets an opponent')
 const cpu=match.bots[0],initial=wins()
 run(18);frame(0)
 check($('slot1').hidden&&a.team!==cpu.team,'no CPU viewport')
 const b=join(null,true);run(1)
 check(!match.bots.length&&b.team===2&&a.team===1,'keyboard takes the second slot')
 function score(mode,distance,points){
   const s=setup(mode)
   stand(b,5,-4)
   stand(a,0,.53);run(52)
   check(s.state.owner===a,'collect '+mode)
   stand(a,0,-distance);run(4)
   keys.add('KeyT');a.action('KeyT')
   if(mode==='basketball'){
     run(points===2?52:62)
     check(s.state.owner===a&&!s.state.shot,'hold to aim')
   }
   keys.delete('KeyT');tick()
   check(!s.state.owner&&s.state.shot?.inRange,'shoot '+mode)
   run(142)
   check(match.teamPoints[1]===points&&match.points[0]===points,mode+' awards '+points+' actual '+match.teamPoints)
   match.time=match.limit;tick()
   check(match.winner===a&&$('result').textContent.includes('wins'),'timed lead '+mode)
 }
 score('soccer',5,1)
 score('basketball',5,2)
 score('basketball',2.3,3)
 check(wins()[0]===initial[0]+3&&wins()[1]===initial[1],'one win per game')
 const flag=setup('flags')
 stand(a,0,-10);stand(b,4,0);run(5)
 check(flag.posts[1].owner===a,'flag pickup')
 a.flash=.2;run(1)
 check(!flag.posts[1].owner&&flag.posts[1].dropped,'flag drops on a hit')
 run(25);check(flag.posts[1].owner===a,'recover loose flag')
 stand(a,0,10);run(2)
 check(match.teamPoints[1]===1&&!flag.posts[1].owner,'capture once at own ring')
 const hide=setup('hide')
 keys.add('KeyW');run(34)
 check(hide.blind(a)&&Math.abs(a.pos.z-9.8)<.03,'seeker counts blind and stays put')
 keys.clear();match.time=8
 stand(a,4.55,2.56);stand(b,4.55,6.42);a.view()
 check(!b.scene.visible,'seeker cannot see through a hedge')
 b.view();check(b.scene.visible,'hider visible on own screen')
 stand(a,0,1.3);stand(b,0,0);run(1)
 check(!hide.blind(a)&&b.out&&match.winner===a,'tag after countdown')
 const demo=setup('demolition')
 stand(a,0,7.17);run(20);a.action('KeyC');run(36)
 check(match.points[0]===1&&demo.status().includes('40 targets'),'kick breaks a real crate and scores')
 match.time=match.limit;tick();check(match.winner===a,'destruction contest adjudicated')
 const bowling=setup('bowling')
 const lanes=bowling.lanes,ball=lanes.get(a)
 check(lanes.size===2&&ball.pins.length===10&&ball.pins.every(pin=>pin.b.world),'ten dynamic pins per lane')
 a.action('KeyT');run(1)
 check(ball.rolling&&ball.b.velocity.z< -9,'throw launches bowling ball')
 run(226)
 check(match.points[0]>0&&match.points[0]<=15,'actual pin collisions score '+match.points[0])
 const laneBodies=[ball.b,...ball.pins.map(pin=>pin.b)]
 const kart=setup('kart')
 check(laneBodies.every(b=>!b.world),'lane bodies removed')
 const car=kart.cars.get(a)
 match.time=3;keys.add('KeyA');const old=car.yaw
 a.action('KeyT');run(14)
 check(car.yaw<old&&car.speed>0&&!car.fuel&&car.boost,'steering and boost')
 keys.clear();a.action('Space');run(5)
 check(car.brake>0&&car.speed<10,'kart brake')
 car.brake=0;car.speed=11;keys.add('KeyD');keys.add('KeyE');run(19)
 check(car.drift>.65&&car.steer>.4&&car.slip<-.65,'kart tire slip '+[car.drift,car.steer,car.slip])
 keys.clear();run(37)
 check(car.drift<.02,'kart handbrake release')
 reset()
 run(100)
 check(!match.points.some(Boolean),'no lap award at start')
 const c=join(1),d=join(2);run(1)
 check(match.local.cars.size===4&&players.length===4,'mid-race expansion')
 const wave=setup('survival')
 check(match.bots.length===4&&fighters().filter(p=>!p.out).length===7,'first wave scales with party')
 check(new Set(fighters().map(p=>p.core.collisionFilterGroup)).size===8,'unique collision layers for guests')
 const before=wins()
 const foe=match.bots[0]
 stand(a,0,2);stand(foe,0,.78);a.request='left';run(14)
 check(wave.hp.get(foe)===2,'damage by normal melee contact')
 for(let i=1;i<=3;i++){
   check(wave.wave===i,'wave '+i)
   for(const p of match.bots)if(!p.out)p.pos.y=-2
   run(3)
   if(i!==3)run(189)
 }
 check(match.winner===a&&players.every(p=>wins()[p.slot]===before[p.slot]+1),'shared co-op victory')
 setup('survival')
 for(const p of players)p.pos.y=-2
 run(2)
 check(match.winner&&$('result').textContent.includes('Crew down'),'survival defeat')
 setup('flags')
 check(players.every(p=>p.team===1+p.slot%2&&!p.out),'four-player flag teams')
 leave(c);leave(d);leave(b);run(2)
 check(players.length===1&&match.bots.length===1,'rivals refill vacant slots')
 setup('kart')
 run(4500)
 check(match.winner?.cpu&&match.points[match.winner.slot]===3,'CPU drives three full laps')
 $('localGames').click()
 $('cpu').value='1';$('rules').value='smash';$('level').value='1'
 startMatch();run(2)
 check(!match.local&&match.id===1&&weapons.rack.length===5&&fighters().length===2,'return to normal battle')
 freePlay();tick()
 check(!match&&players.length===1&&world.constraints.length===4&&!a.team,'clean exit')
}
`
const script=require('esbuild').buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:920,height:600}}),errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
   await p.addScriptTag({content:script.replaceAll('requestAnimationFrame(frame)','void 0')})
   await p.click('#playMatch');await p.click('#localGames')
   assert.equal(await p.locator('#sport option').count(),26)
   assert.equal(await p.locator('#level option').count(),20)
   for(const [width,height,game] of [[320,568,'hide'],[844,390,'kart'],[920,600,'soccer']]){
     await p.setViewportSize({width,height})
     await p.selectOption('#sport',game)
     assert(await p.locator('#setup').evaluate(el=>el.clientWidth>=el.scrollWidth))
     assert(await p.isVisible('#begin')&&await p.isVisible('#sportSkill'))
   }
   await p.click('#begin')
   await p.evaluate(()=>arcadeTests())
   assert.deepEqual(errors,[])
   console.log('Passed 26-game picker, original eight local games, arena previews, scoring, CPU racing, co-op waves, joining and teardown')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
