require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const advance=n=>{while(n--&&!match.winner)tick()}
 function setup(id){
   $('sport').value=id;$('sport').onchange()
   if($('setup').open)$('begin').click()
   else startMatch()
   tick()
   return match.local
 }
 const a=players[0]
 window.gameScenarios={
   hill(){
     const game=setup('hill'),b=match.bots[0],from=b.pos.clone()
     advance(384);check(b.pos.distanceTo(from)>2&&match.points[b.slot]>=1,'CPU climbs and scores')
     const other=join(null,true);tick()
     const s=match.local
     a.spawn({x:-1,z:0,h:1.55});other.spawn({x:1,z:0,h:1.55})
     advance(105)
     check(match.points[0]===0&&s.heading.includes('Contested'),'contested crown')
     other.spawn({x:8,z:8,h:0});advance(120)
     check(match.points[0]===1,'uncontested seconds '+match.points)
     const first=s.target
     match.time=9;tick();check(s.target!==first,'change hill')
     for(let i=0;i<2&&!match.winner;i++){
       a.spawn({x:s.target.x,z:s.target.z,h:s.target.h});advance(815)
     }
     check(match.winner===a&&match.points[0]===15,'fifteen points '+match.points)
     startMatch();tick();check(!match.winner&&!match.points[0],'rematch')
     leave(other)
   },
   lava(){
     const s=setup('lava'),b=join(null,true);tick()
     const game=match.local
     const hot=arenas.layout.lava.stones.find(t=>!t.cool),cool=game.safe[0]
     a.spawn({x:hot.x,z:hot.z,h:0});b.spawn({x:cool.x,z:cool.z,h:0})
     advance(16);match.time=3.56;advance(15)
     const field=arenas.layout.lava
     check(cool.tile.position.y>field.pool.position.y+.105&&hot.tile.position.y<field.pool.position.y+.105,'safe tile visible through lava')
     check(game.hot&&match.points[0]===2&&match.points[1]===3,'lava takes one life')
     const old=game.safe;match.time=7;tick()
     check(old.length===7&&game.safe.length===6&&game.safe.every(t=>!old.includes(t)),'new refuges')
     for(let i=0;i<2;i++){a.spawn({x:0,z:0,h:-2.7});tick()}
     check(a.out&&match.winner===b,'last survivor')
     startMatch();tick();check(!a.out&&match.points[0]===3,'lava rematch')
     leave(b)
   },
   rotation(){
     for(const id of ['carts','derby','hill','lava','tug','dodgeball','giant','zombies']){
       const g=setup(id);advance(45)
       check(match.mode===id&&g&&match.bots.length&&fighters().every(p=>Number.isFinite(p.pos.x)),id+' solo')
       frame(0)
       check(g.scores((n,c,s)=>n+' '+s).length>3,'scoreboard '+id)
       if(match.limit){match.time=match.limit;tick();check(match.winner,'timed finish '+id)}
       startMatch();tick()
       check(!match.winner&&!players[0].out,'fresh round '+id)
     }
     $('localGames').click();freePlay()
     check(!match&&horizon.visible&&a.scene.visible&&world.constraints.length===4,'practice restored')
   }
 }
`)
