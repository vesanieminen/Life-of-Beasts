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
 const putPlayer=(p,{x,z},h=0)=>p.spawn({x,z,h})
 window.gameScenarios={
   bots(){
     for(const id of ['chicken','escape','potato']){
       const game=setup(id),bot=match.bots[0],start=bot.pos.clone()
       advance(110)
       check(bot.pos.distanceTo(start)>1,id+' CPU moving')
       if(id==='potato'){
         advance(680)
         check(match.points[0]+match.points[1]===3,'CPU round fuse')
       }else{
         advance(2220)
         check(match.points[bot.slot]>0,id+' CPU scores '+match.points+' '+JSON.stringify(bot.pos))
       }
     }
   },
   chicken(){
     const b=join(null,true),g=setup('chicken'),field=arenas.layout.chase
     putPlayer(a,field.hen.position);tick()
     check(g.owner===a,'catch')
     g.hit(b,a);tick()
     check(!g.owner,'drop on hit')
     for(let i=0;i<3;i++){
       putPlayer(a,{x:2,z:8});advance(100)
       putPlayer(a,field.hen.position);tick()
       check(g.owner===a,'catch '+i)
       putPlayer(a,g.goal);tick()
       check(match.points[0]===i+1,'nest '+i)
     }
     check(match.winner===a,'chicken win')
     startMatch();tick();check(!match.local.owner&&!match.points[0],'fresh hen')
     leave(b)
   },
   potato(){
     const b=join(null,true),g=setup('potato')
     advance(85)
     const first=g.owner,other=first===a?b:a,before=g.fuse
     putPlayer(first,{x:0,z:0});putPlayer(other,{x:1.2,z:0});tick()
     check(g.owner===other&&g.fuse<before,'tag without reset')
     advance(12);check(g.owner===other,'pass protection')
     putPlayer(first,{x:0,z:7})
     match.time+=g.fuse;tick()
     check(match.points[other.slot]===1&&g.owner===first,'fuse passes')
     other.spawn({x:0,z:0,h:-3});tick()
     check(other.out&&match.winner===first,'fall and elimination')
     startMatch();tick()
     check(!other.out&&match.points[other.slot]===2,'restore lives')
     leave(b)
   },
   escape(){
     const b=join(null,true),g=setup('escape'),field=arenas.layout.chase
     const {guards,pads}=field
     putPlayer(a,pads[1]);tick();check(!match.points[0],'keys in order')
     putPlayer(a,pads[0]);tick()
     putPlayer(a,guards[1].g.position);tick()
     check(match.points[0]===1&&a.pos.z===6,'caught at checkpoint')
     putPlayer(a,guards[1].g.position,2);tick();check(a.pos.z<4,'jump avoids beam')
     for(const t of pads.slice(1)){putPlayer(a,t);tick()}
     check(match.winner===a&&match.points[0]===4,'first through gate')
     leave(b)
   },
   pace(){
     $('sportPace').value='0.85'
     const slow=setup('potato').fuse
     $('sportPace').value='1.18'
     const fast=setup('potato').fuse
     check(slow>8&&fast<6.2,'hazard speed adjusts fuse')
     $('sportCPU').value='3'
     for(const id of ['escape','chicken','potato']){
       setup(id)
       advance(92)
       check(match.bots.length===3&&match.bots.every(p=>Number.isFinite(p.pos.x)&&Number.isFinite(p.pos.z)),id+' full CPU crew')
     }
     $('sportPace').value='1';$('sportCPU').value='0'
   },
   rotation(){
     for(let n=1;n<=4;n++){
       if(n>1)join(null,true)
       for(const id of ['chicken','potato','escape']){
         const g=setup(id)
         advance(26)
         check(match.mode===id&&match.roster.length===n,'players '+id+n)
         check(g.scores((n,c,s)=>n+' '+s).length>3,'scoreboard '+id)
         if(n===4)frame(0)
         match.time=match.limit;tick();check(match.winner,'timed finish '+id)
         startMatch();tick();check(!match.winner&&!a.out,'rematch')
       }
     }
     for(const b of players.slice(1))leave(b)
     freePlay()
     check(!match&&horizon.visible&&a.scene.visible&&world.constraints.length===4,'clean exit')
   }
 }
`)
