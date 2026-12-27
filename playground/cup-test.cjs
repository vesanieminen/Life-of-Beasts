require('./browser-scenarios.cjs')(`
 $('playMatch').click()
 $('localGames').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-->0)tick()}
 function choose(id,count,score){
   $('sport').value=id;$('sport').onchange()
   $('cupLength').value=String(count);$('cupLength').onchange()
   $('cupScore').value=score
   $('sportTime').value='45';$('sportSpeed').value='1.18'
   if($('setup').open)$('begin').click()
   else startMatch()
   stepN(3)
 }
 function whistle(team){
   if(team)match.teamPoints[team]=1
   match.time=45;tick()
   check(match.winner&&!$('cupResult').hidden,'end screen')
 }
 window.gameScenarios={
   scoring(){
     choose('soccer',-3,'double')
     const cup=match.cup,win=players[0].profile.stats.win
     check(cup&&match.speed===1.18&&match.limit===45,'rules')
     whistle(1);stepN(8)
     check(cup.table.get(0).points===3&&players[0].profile.stats.win===win+1,'score once')
     $('cupNext').click();tick()
     check(cup.index===1&&match.mode==='soccer'&&$('cupResult').hidden,'advance')
     reset();tick()
     check(match.cup===cup&&cup.index===1,'retry current round')
     whistle(0)
     check(cup.table.get(0).points===4&&cup.table.get(1).points===1,'draw')
     window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyR'}));tick()
     check(cup.final()&&match.cup===cup,'keyboard next')
     whistle(2)
     check(cup.table.get(1).points===7&&$('cupTitle').textContent.includes('CPU 2'),'final bonus')
     reset();tick()
     check(match.cup!==cup&&match.cup.index===0&&!match.cup.table.size,'fresh replay')
   },
   shuffle(){
     choose('soccer',26,'points')
     const cup=match.cup
     check(cup.order[0]==='soccer'&&new Set(cup.order).size===26,'shuffle')
     // The first team game ends with three players and a fourth bot.
     const b=join(null,true),c=join(2);stepN(4)
     whistle(1)
     check(cup.table.size===4&&cup.table.get(2).points===3,'team credit')
     leave(c);leave(b);stepN(3)
     check(match.cup===cup&&cup.index===0,'scores retained on roster change')
     // Exercise the score screen and callbacks when switching game families.
     for(const id of ['hide','zombies','demolition']){
       const i=cup.order.indexOf(id)
       const n=cup.index+1
       ;[cup.order[n],cup.order[i]]=[cup.order[i],cup.order[n]]
       reset();stepN(3)
       check(match.mode===id&&match.limit===45&&match.cup===cup,'next '+id)
       if(id==='demolition')match.points[0]=4
       match.time=46;tick()
       check(match.winner&&cup.table.size===4,'enemy wave excluded')
     }
     check(cup.table.get(0).points===9,'shared and individual wins')
     freePlay();tick()
     check($('cupResult').hidden&&!match&&world.constraints.length===4,'cleanup')
   },
   marathon(){
     for(let count=1;count<=4;count+=3){
       if(count===4){join(null,true);join(2);join(3)}
       choose('chicken',26,'points')
       const cup=match.cup
       for(const [i,id] of cup.order.entries()){
         check(match.cup===cup&&match.mode===id&&match.roster.length===count,'cup stage '+id)
         stepN(7);match.local.pose?.();match.local.status();battleScores()
         check(fighters().every(p=>Number.isFinite(p.pos.x+p.pos.y+p.pos.z)),'finite '+id)
         if(match.limit){match.time=match.limit;tick()}
         else{
           // Untimed finals use their own completion tests. Exercise their transition here.
           cup.finish(fighters(),[players[0]],'Finished',fighterName)
           match.winner=players[0]
         }
         check(match.winner&&!$('cupResult').hidden,'end of '+id)
         if(i<25)$('cupNext').click()
       }
       freePlay();tick()
       check(world.constraints.length===4*count,'cleanup for '+count)
     }
   },
   rules(){
     choose('basketball',-3,'wins')
     whistle(0);check(match.cup.table.get(0).points===0,'wins only')
     reset();tick();whistle(1);check(match.cup.table.get(0).points===1,'one per win')
     choose('kart',3,'points')
     check(!match.limit,'untimed opening')
     const cup=match.cup
     cup.finish(fighters(),[players[0]],'Lap complete',fighterName)
     cup.order[1]='soccer'
     check(cup.advance()&&cup.rules().limit===45,'timer restored')
     choose('soccer',0,'points')
     check(!match.cup&&$('cupResult').hidden,'single game')
   }
 }
`)
