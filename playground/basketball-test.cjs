// Fixed 90 Hz steps with real player controls and ball flight on Sunset Court.
require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 $('sport').value='basketball';$('sport').onchange();$('begin').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 const key=(code,held)=>window.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{code}))
 const a=players[0],b=join(null,true),meter=$('shotMeter')
 function collect(p,z,x=0){
   keys.clear();startMatch();tick()
   const other=p===a?b:a
   other.spawn({x:5,z:0,h:0})
   p.spawn({x:0,z:.53,h:0});run(52)
   const ball=match.local.state
   check(ball.owner===p,'pick up')
   p.spawn({x,z,h:0});run(5)
   return ball
 }
 function release(p,hold,feedback){
   const code=p===a?'KeyT':'KeyK'
   key(code,true);run(hold)
   check(match.local.state.owner===p,'still aiming')
   key(code,false);tick()
   check(match.local.state.shot,'ball released')
   frame(0)
   check(!meter.hidden&&meter.textContent===feedback,feedback+' feedback '+meter.textContent)
 }
 window.gameScenarios={
   timing(){
     let ball=collect(a,-5)
     release(a,0,'Too early')
     const short=ball.v.z
     run(95)
     check(match.teamPoints[1]===0&&ball.pos.z> -8.5&&ball.pos.y<3.13,'tap falls short '+ball.pos)
     run(69);check(!match.teamPoints[1],'no tap score')
     ball=collect(a,-5)
     release(a,95,'Too late')
     check(ball.v.z<short,'late shot travels farther')
     run(116)
     check(!ball.shot&&ball.v.y>0&&match.teamPoints[1]===0,'long shot rebounds from rim')
     run(62)
     check(!match.teamPoints[1]&&!ball.owner,'live rebound')
     a.spawn({x:ball.pos.x,z:ball.pos.z,h:0});run(4)
     check(ball.owner===a,'recover a miss')
     collect(a,-5)
     release(a,52,'Perfect!');run(150)
     check(match.teamPoints[1]===2,'timed shot scores from the same spot')
   },
   baseline(){
     // Facing the backboard can put the dribble beyond the end line.
     // Neither a tap nor an on-time release should reverse off the wall.
     for(const hold of [0,39]){
       const ball=collect(a,-10.3)
       a.turnWith(a,Math.PI-a.face)
       release(a,hold,hold?'Perfect!':'Too early')
       check(ball.pos.z>=-10.62,'release inside baseline')
       run(140)
       check(match.teamPoints[1]===(hold?2:0),'baseline shot '+hold)
     }
   },
   range(){
     collect(a,-6.5)
     release(a,56,'Good release');run(146)
     check(match.teamPoints[1]===2,'close shot forgives a tenth of a second')
     collect(a,-1.5)
     release(a,74,'Too late');run(146)
     check(!match.teamPoints[1],'deep shot needs tighter timing')
     const ball=collect(a,1)
     release(a,67,'Out of range')
     check(!ball.shot.inRange,'outside attacking half')
     run(162);check(!match.teamPoints[1],'no out of range score')
   },
   split(){
     const ball=collect(b,3,3)
     check(b.hint.includes('Hold K'),'P2 prompt')
     key('KeyK',true);run(32);frame(0)
     check(!meter.hidden&&meter.getBoundingClientRect().left>innerWidth/2&&meter.textContent==='Release in green','only P2 sees meter')
     key('KeyT',true);run(5);key('KeyT',false);run(25)
     check(ball.owner===b&&!b.hint,'P1 cannot release P2 shot')
     key('KeyK',false);run(150);frame(0)
     check(meter.hidden&&match.teamPoints[2]===3,'blue scores from the wing')
   },
   interrupt(){
     const ball=collect(a,-5)
     key('KeyT',true);run(40);pauseGame(true);pauseGame(false);tick()
     check(ball.owner===a&&!ball.shot,'pause cancels')
     key('KeyT',true);run(40);window.dispatchEvent(new Event('blur'));tick()
     check(ball.owner===a&&!ball.shot,'focus loss cancels')
     key('KeyT',true);run(40);a.flash=.2;tick();key('KeyT',false);frame(0)
     check(!ball.owner&&!ball.shot&&meter.hidden,'hit interrupts aiming')
   },
   pad(){
     const ball=collect(a,-5)
     const pad={connected:true,axes:[],buttons:Array.from({length:16},()=>({pressed:false}))}
     navigator.getGamepads=()=>[pad]
     pad.buttons[2].pressed=true;poll(0);run(52);frame(0)
     check(ball.owner===a&&!meter.hidden&&!a.hint,'controller holds')
     pad.buttons[2].pressed=false;poll(1);run(150)
     check(match.teamPoints[1]===2,'controller releases')
     navigator.getGamepads=()=>[];poll(2)
   },
   computer(){
     if(players.includes(b))leave(b)
     startMatch();tick()
     const bot=match.bots[0],ball=match.local.state
     a.spawn({x:6,z:0,h:0})
     bot.spawn({x:0,z:-.4,h:0})
     run(55);check(ball.owner===bot,'CPU pickup')
     let wait=0
     while(!ball.shot&&wait<360){tick();wait++}
     check(ball.shot?.inRange&&wait>45,'CPU takes time to shoot '+wait+' '+bot.pos)
     join(null,true);tick()
   },
   cleanup(){
     const ball=collect(a,-5)
     key('KeyT',true);run(32);frame(0)
     check(!meter.hidden,'meter visible')
     freePlay();key('KeyT',false);tick()
     check(meter.hidden&&!ball.owner,'cleanup')
   }
 }
`)
