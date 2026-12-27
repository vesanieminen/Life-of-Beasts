require('./browser-scenarios.cjs')(`
 $('explore').click()
 const p=players[0],builder=bay.build
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n--)tick()}
 function ready(p,x=2.5,z=20,h=0,yaw=0){
   keys.clear()
   p.tool='builder';p.spawn({x,z,h,yaw})
   stepN(21)
 }
 function use(p){p.action('KeyT');tick()}
 function next(p){
   check(visit(p),'cycle through F')
 }
 window.gameScenarios={
   ramp(){
     ready(p)
     check(builder.label(p)==='Ramp','defaults to ramp')
     builder.pose(players);use(p)
     const [a]=builder.placed
     check(a?.b.world&&a.g.visible&&a.part.hp===5,'physical ramp '+builder.plan(p).error)
     use(p);check(builder.placed.length===1,'reject overlap')
     keys.add('KeyW');stepN(67);keys.clear()
     check(p.pos.y>1.47&&p.pos.z<18.22,'climb ramp '+p.pos)
     next(p);check(builder.label(p)==='Deck','cycle deck')
     use(p)
     check(builder.placed.length===2,'extend deck '+builder.plan(p).error)
     keys.add('KeyW');stepN(49);keys.clear()
     check(p.pos.y>2&&p.pos.z<15.9,'walk onto deck '+p.pos)
     wreck.hit(a.b,5,a.b.position)
     tick()
     check(!builder.placed.length&&!a.b.world&&!a.g.visible,'dependent deck removed')
   },
   coop(){
     rebuild(true)
     const b=join(null,true)
     ready(p);ready(b,2.5,17.5)
     use(p)
     check(!builder.placed.length,'no construction inside teammate')
     // The busy promenade also contains mobile cargo and pedestrians.
     for(const [x,z] of [[2.5,25],[0,20],[2.5,10],[2.5,5],[0,5]]){
       ready(b,x,z)
       if(!builder.plan(b).error)break
     }
     next(p);next(p)
     check(builder.label(p)==='Wall'&&builder.label(b)==='Ramp','separate tool states')
     check(!builder.plan(p).error,'wall setup '+builder.plan(p).error+' '+p.pos)
     check(!builder.plan(b).error,'other setup '+builder.plan(b).error+' '+b.pos)
     use(p);use(b)
     check(builder.placed.length===2,'second placement '+builder.plan(b).error+' '+b.pos+' '+b.hint)
     const [wall,ramp]=builder.placed
     check(wall.owner===p.slot&&ramp.owner===b.slot&&wall.spec.name==='Wall','shared world')
     keys.add('KeyW');stepN(57);keys.clear()
     check(p.pos.z>17.83,'wall collision')
     next(p);next(p)
     check(builder.label(p)==='Undo','undo mode')
     use(p)
     check(!wall.b.world&&ramp.b.world&&builder.placed.length===1,'own undo only')
     rebuild(true)
     check(!builder.placed.length&&!ramp.b.world,'rebuild cleanup')
     leave(b)
   },
   pillar(){
     rebuild(true);ready(p)
     for(let i=0;i<3;i++)next(p)
     use(p);use(p)
     const [first,second]=builder.placed
     check(second&&second.support===first.part&&Math.abs(second.top-2.5)<.05,'stacked pillar '+builder.plan(p).error)
     freePlay()
     check(!builder.placed.length&&!first.b.world&&!second.b.world&&!first.g.parent,'mode cleanup')
   }
 }
`)
