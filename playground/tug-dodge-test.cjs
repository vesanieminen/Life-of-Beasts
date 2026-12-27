require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const a=players[0]
 const run=n=>{while(n-->0&&!match.winner)tick()}
 function setup(id,cpu=0){
   keys.clear()
   $('tugChallenge').value='timing'
   $('sport').value=id;$('sportCPU').value=cpu
   $('sport').onchange()
   if(!match)$('begin').click()
   else startMatch()
   tick()
   check(match.mode===id&&match.local,'local game '+id)
   return match.local
 }
 function playTug(game,list,n=2400){
   while(n-->0&&!match.winner){
     if(Math.abs(game.state.beat-match.time)<.008)for(const p of list)p.action('KeyT')
     tick()
   }
 }
 window.gameScenarios={
   tug(){
     let game=setup('tug')
     const wins=a.profile.stats.win
     check(match.bots.length===1&&game.manual,'automatic rival')
     run(18);frame(0)
     playTug(game,[a])
     check(match.winner===a&&a.profile.stats.win===wins+1,'rhythmic pulls win '+match.teamPoints)
     game=setup('tug');run(1500)
     check(match.winner?.cpu&&match.teamPoints[2]===2,'bot wins two rounds')
     const b=join(null,true);run(1)
     game=setup('tug')
     playTug(game,[a,b],380)
     check(Math.abs(game.state.shift)<.01,'balanced rope')
     playTug(game,[b])
     check(match.winner===b,'second keyboard pulls')
     leave(b);tick()
   },
   dodgeball(){
     const b=join(null,true)
     const d=setup('dodgeball')
     keys.add('KeyW');run(35);keys.clear();run(15)
     check(d.hands.get(a).ball,'collect a ball on foot '+a.pos.toString())
     a.action('KeyT');tick()
     const ball=d.ammo[0]
     check(ball.flight?.team===1&&!ball.owner,'live throw')
     let steps=120
     while(ball.flight&&ball.g.position.z>b.pos.z+2.6&&steps-->0)tick()
     b.action('KeyT');run(19)
     check(match.teamPoints[2]===1&&d.hands.get(b).ball===ball,'catch scores and transfers ball '+match.teamPoints)
     b.action('KeyT');run(65)
     check(match.teamPoints[2]===2&&!ball.flight,'hit scores '+match.teamPoints)
     keys.add('KeyW');run(180);keys.clear()
     check(a.pos.z>.6&&a.pos.z<1.6,'center line '+a.pos.toString())
     match.time=match.limit;tick();check(match.winner===b,'timed leader')
     leave(b);tick()
     setup('dodgeball');run(3900)
     check(match.winner?.cpu&&match.teamPoints[2]===5,'CPU collects and throws '+match.teamPoints)
   },
   four(){
     const game=setup('dodgeball',3)
     run(250);frame(0)
     check(game.ammo.length===4&&game.hands.size===4,'four-player balls')
     const t=setup('tug',3)
     run(280);frame(16)
     check(t.pulls.size===4&&match.bots.length===3,'two against two')
     freePlay();tick()
     check(!match&&players.length===1&&!a.team&&world.constraints.length===4,'team game teardown')
   }
 }
`)
