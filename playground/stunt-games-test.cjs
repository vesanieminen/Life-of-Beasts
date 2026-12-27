require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const a=players[0],advance=n=>{while(n--&&!match.winner)tick()}
 function setup(id,count=0){
   keys.clear()
   $('sport').value=id;$('sport').onchange();$('sportCPU').value=count;$('sportTime').value='45'
   startMatch();tick()
   check(match.mode===id&&match.local&&match.limit===45,'start '+id)
   return match.local
 }
 function finishClock(local){
   match.time=44.997;tick()
   check(match.winner&&$('result').textContent.includes('rematch'),'timeout '+match.mode)
 }
 window.gameScenarios={
   robbery(){
     const game=setup('robbery')
     advance(213)
     check(!game.owned.size&&!match.points.some(Boolean),'no early bag')
     match.time=2.7
     a.spawn({x:0,z:0,h:0});advance(3)
     check(game.owned.has(a),'pickup')
     a.fall(.45);advance(2)
     check(!game.owned.has(a)&&game.bags.some(b=>b.dropped),'drop on knockdown')
     a.spawn({x:2.32,z:0,h:0});advance(4)
     check(game.owned.has(a),'reclaim')
     a.spawn({x:0,z:10.72,h:0});advance(3)
     check(!game.owned.has(a)&&match.points[a.slot]===1,'deposit')
     finishClock(game)
     check(match.winner===a,'most gold')
     const next=setup('robbery')
     check(!next.owned.size&&!match.points.some(Boolean),'no rematch carryover')
     advance(4100)
     check(match.winner?.cpu&&match.points[match.winner.slot]===5,'CPU cannot rob '+[match.points,match.bots[0].pos,match.time])
   },
   trucks(){
     const game=setup('trucks',3),c=game.cars.get(a)
     check(game.manual&&game.cars.size===4,'4 trucks')
     advance(180);check(c.s===0,'countdown')
     match.time=2.8
     keys.add('KeyD');advance(23);keys.clear()
     check(c.lane> -4.23&&c.speed>1,'steer')
     a.action('KeyT');advance(39)
     check(c.boost&&!c.nitro&&c.speed>10,'nitro')
     Object.assign(c,{lane:3.54,s:17.81,speed:14,side:0})
     advance(13);check(c.height>1.5&&c.lift>0,'ramp launch '+[c.s,c.height,c.lane])
     advance(114);check(c.nitro&&!c.lift,'landing')
     a.action('Space');advance(24)
     check(c.brake&&c.speed<9,'brake')
     finishClock(game)
     setup('trucks');advance(4100)
     check(match.winner?.cpu&&match.time<45,'CPU race '+[match.time,match.points])
   },
   pirates(){
     const game=setup('pirates'),c=game.cars.get(a),b=match.bots[0],enemy=game.cars.get(b)
     advance(210)
     check(!game.shells.length,'premature salvo')
     match.time=2.72
     a.action('KeyT');tick()
     const ball=game.shells.find(q=>q.c===c)
     check(ball&&ball.g.position.z<c.z-2.39,'muzzle')
     advance(111)
     check(enemy.hp===4&&c.hp===4,'volley '+[enemy.hp,c.hp])
     Object.assign(c,{x:0,z:0,dx:0,dz:0,speed:0});tick()
     check(c.hp===5&&!arenas.layout.kegs[1].visible,'barrel')
     keys.add('KeyW');advance(47);keys.clear()
     check(c.speed>3,'sail')
     a.action('Space');advance(18)
     check(c.brake&&!c.speed,'anchor')
     c.hp=5;enemy.hp=2;finishClock(game)
     check(match.winner===a,'timeout hull')
     setup('pirates');advance(4100)
     check(match.winner?.cpu&&a.out,'CPU sink '+[match.points,match.time])
     const again=setup('pirates')
     check(!a.out&&again.cars.get(a).hp===5&&arenas.layout.shots.every(b=>!b.visible),'rematch')
   },
   couch(){
     for(let i=1;i<=4;i++){
       for(const mode of ['trucks','pirates','robbery']){
         const g=setup(mode)
         check(players.length===i&&fighters().length===Math.max(2,i),'roster')
         match.time=3
         if(i===2&&mode!=='robbery'){
           players[1].action('KeyT');tick()
           const b=g.cars.get(players[1]),first=g.cars.get(a)
           check(mode==='trucks'?b.boost&&!first.boost:b.wait&&!first.wait,'seat controls')
         }
         advance(8);finishClock(g)
       }
       if(i!==4)join(i)
     }
     freePlay();tick()
     check(players.every(p=>!p.out&&!p.gearHands)&&world.constraints.length===16,'cleanup')
   }
 }
`)
