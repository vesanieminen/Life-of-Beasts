require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {rescue:r,town,law}=bay,a=players[0],w=town.people[0]
 const run=n=>{while(n-->0)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 function stageAid(x=4,z=25){
   keys.clear();reset()
   a.spawn({x,z:z+1.15,h:0,yaw:0})
   w.g.position.set(x,.05,z);w.wait=99;run(12)
 }
 window.gameScenarios={
   carry(){
     stageAid();keys.add('KeyQ');run(3)
     check(a.citizen===w&&w.carriedBy===a&&w.activity==='Held','one grip '+[w.activity,a.pos,w.g.position.toArray(),a.ride?.b?.piece?.kind,a.citizen?.name,a.disabled,a.hint,a.limbs.map(l=>l.item?.piece?.kind)])
     keys.add('KeyE');run(20);a.pose()
     check(w.activity==='Carried'&&r.patients.get(w).pos.y>1.2&&a.gearHands,'dual grip raises resident')
     const start=w.g.position.z
     keys.add('KeyW');run(40);keys.delete('KeyW')
     check(w.g.position.z<start-.8,'resident moves with player')
     keys.clear();run(80)
     check(!a.citizen&&!w.custody&&!w.injured&&!law.stars(a)&&!a.gearHands,'gentle release '+[!!a.citizen,w.custody,w.injured,law.stars(a),!!a.gearHands,r.patients.get(w)?.b?.velocity,r.patients.get(w)?.pos])
   },
   throw(){
     stageAid()
     const count=world.bodies.length
     keys.add('KeyQ');keys.add('KeyE');run(24)
     a.action('KeyT');run(2);keys.clear()
     const s=r.patients.get(w)
     check(!a.citizen&&s.b.world&&s.b.velocity.z< -6&&w.injured&&law.stars(a)===1,'throw and wanted star')
     run(135)
     check(!s.b&&world.bodies.length===count&&s.pos.z<22&&w.injured,'throw lands and temporary body retires '+s.pos)
   },
   obstacle(){
     stageAid()
     const wall=body(0,4,1,25.64,4,2,.12)
     keys.add('KeyQ');keys.add('KeyE');run(5);keys.clear()
     check(!a.citizen,'wall blocks pickup')
     a.action('KeyZ');run(20)
     check(!w.injured&&!law.stars(a),'wall blocks harm')
     world.removeBody(wall);run(10)
     a.action('KeyZ');run(15)
     check(w.injured&&law.stars(a)===1&&w.relation(a)==='Rival','direct hit')
   },
   rescue(){
     stageAid(0,-4.53)
     const before=bay.neighbors.list(0)[w.i].score
     check(r.hurt(w),'injury');run(30)
     check(interaction(a)?.label.startsWith('Carry')&&visit(a),'F to assist '+interaction(a)?.label)
     run(15);check(a.citizen===w&&r.beacon.visible,'carry and marker')
     keys.add('KeyW');run(73);keys.clear()
     check(!a.citizen&&!w.custody&&!w.injured&&!law.stars(a)&&!r.beacon.visible,'rescue at clinic '+a.pos)
     check(bay.neighbors.list(0)[w.i].score===before+3,'gratitude')
   },
   incident(){
     stageAid();const patient=r.start(players,announce)
     check(patient&&patient.injured&&!r.start(players,announce),'one active incident')
     keys.add('KeyQ');keys.add('KeyE');run(10)
     check(a.citizen===patient,'pickup')
     freePlay();run(2)
     check(!a.citizen&&!patient.custody&&!a.gearHands&&world.constraints.length===4,'clean mode change')
   }
 }
`)
