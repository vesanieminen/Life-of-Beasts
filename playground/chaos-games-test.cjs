require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const modes=['sumo','avalanche','wrecking','mayhem'],a=players[0]
 const check=(v,m)=>{if(!v)throw Error(m)}
 function advance(n){while(n-->0&&!match.winner)tick()}
 function setup(id){
   $('sport').value=id;$('sport').onchange()
   if($('setup').open)$('begin').click()
   else startMatch()
   tick()
   check(match.mode===id&&!match.winner,'start '+id)
   return match.local
 }
 window.gameScenarios={
   solo(){
     for(const id of modes){
       const g=setup(id),p=match.bots[0],v=p.pos.clone()
       advance(462)
       check(match.bots.length===1&&p.pos.distanceTo(v)>.2,'CPU movement '+id)
       if(id==='wrecking'||id==='mayhem')check(match.points[p.slot]>0,'CPU score '+id)
       check(g.status()&&g.scores((n,c,s)=>n+s).length>4,'HUD '+id)
       frame(0)
       match.time=match.limit;tick();check(match.winner,'timed result '+id)
       startMatch();tick();check(!match.winner&&fighters().every(p=>!p.out),'rematch '+id)
     }
   },
   sumo(){
     const b=join(null,true),g=setup('sumo'),initial=g.radius
     match.time=18;tick()
     check(g.radius<initial&&arenas.layout.mat.scale.x===g.radius,'ring shrinks')
     a.spawn({x:7.6,z:0,h:2.1});advance(8);check(match.points[0]===3,'airborne save')
     for(let i=0;i<3;i++){
       a.spawn({x:7.6,z:0,h:0});advance(28)
       check(match.points[0]===2-i,'ring out '+match.points)
       match.time+=1.3
     }
     check(a.out&&match.winner===b,'last survivor')
     startMatch();tick();check(!a.out&&match.points[0]===3&&match.local.radius===initial,'fresh ring')
     leave(b)
   },
   avalanche(){
     const b=join(null,true),g=setup('avalanche'),lanes=arenas.layout.lanes
     const hot=lanes.find(l=>l.active),safe=lanes.find(l=>!l.active)
     check(hot.warning.visible&&!hot.ball.visible&&!safe.warning.visible,'warning')
     a.spawn({x:hot.x,z:0,h:0});b.spawn({x:safe.x,z:0,h:0})
     match.time=g.at+11.33/9.22;tick()
     check(hot.ball.visible&&match.points[0]===2&&match.points[b.slot]===3,'dodge lane '+match.points)
     match.time+=2;tick();check(g.wave===2,'second wave')
     const target=lanes.find(l=>l.active&&l.radius<1)
     a.spawn({x:target.x,z:0,h:2.4});match.time=g.at+11.33/9.94;tick()
     check(match.points[0]===2,'jump over a small ball')
     for(let i=0;i<2;i++){a.spawn({x:0,z:0,h:-3});tick()}
     check(a.out&&match.winner===b,'last player')
     leave(b)
   },
   wrecking(){
     const b=join(null,true),g=setup('wrecking'),towers=arenas.layout.towers
     b.spawn({x:10,z:10,h:0})
     advance(70);a.pose();g.pose()
     const s=g.shots.get(a)
     check(s.cannon.visible&&a.gearHands,'cannon drawn')
     a.action('KeyT');tick()
     const muzzle=new T.Vector3(0,0,.592).applyQuaternion(s.cannon.quaternion).add(s.cannon.position)
     check(s.ball.visible&&s.ball.position.distanceTo(muzzle)<.32,'fired from barrel')
     advance(104)
     startMatch();tick();b.spawn({x:10,z:10,h:0})
     for(const t of towers)for(const v of t.supports){
       match.time+=1.11
       a.spawn({x:v.x,z:v.z+1.01,h:0,yaw:0})
       advance(2);a.action('KeyT');advance(5)
       check(!v.g.visible&&v.b.collisionFilterMask===0,'pillar hit '+[v.x,v.z,match.points,a.hint])
     }
     advance(80)
     check(match.winner===a&&match.points[0]===48,'24 supports and 8 crowns '+match.points)
     startMatch();tick()
     check(!match.points[0]&&towers.every(t=>t.cap.visible&&t.supports.every(v=>v.g.visible&&v.b.collisionFilterMask)),'rebuilt')
     leave(b)
   },
   mayhem(){
     const b=join(null,true),g=setup('mayhem'),field=g.field
     match.time=g.change;tick()
     check(g.field!==field,'field changed')
     for(let i=0;i<11;i++){
       const c=arenas.layout.cells.find(c=>c.visible)
       a.spawn({x:c.position.x,z:c.position.z,h:0});tick()
       if(!i){a.spawn({x:0,z:0,h:-3});tick();check(!match.points[0],'fall penalty')}
       if(!match.winner){match.time+=.81;tick()}
     }
     check(match.winner===a&&match.points[0]===10,'ten cells '+match.points)
     leave(b)
   },
   pace(){
     const results=[]
     for(const pace of [.85,1.18]){
       $('sportPace').value=String(pace)
       const ring=setup('sumo')
       match.time=27;tick()
       const snow=setup('avalanche'),lab=setup('mayhem')
       const castle=setup('wrecking')
       match.time=1;tick();a.action('KeyT');tick()
       results.push([ring.radius,snow.at,lab.change,castle.shots.get(a).ready])
     }
     check(results[0].every((v,i)=>v>results[1][i]),'hazards speed up '+results)
     $('sportPace').value='1'
     const b=join(null,true)
     setup('sumo');match.time=match.limit;tick()
     check(match.winner===true,'equal lives draw')
     leave(b)
   },
   crew(){
     const b=join(null,true),c=join(2)
     for(const n of [3,4]){
       if(n===4)join(3)
       for(const id of modes){
         const g=setup(id);advance(90)
         check(fighters().length===n&&match.bots.length===0&&players.every(p=>Number.isFinite(p.pos.y)),'players '+n+' '+id)
         match.points.fill(2);match.time=match.limit;tick()
         check(match.winner,'timeout '+n+' '+id)
       }
     }
     leave(players[3]);leave(c);leave(b);freePlay()
     check(!match&&horizon.visible&&a.scene.visible&&world.constraints.length===4,'cleanup')
   }
 }
`)
