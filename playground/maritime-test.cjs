// Fixed-tick browser checks. Apart from long distances between the lanes
// and stations these use normal boarding, input, reward and physics code.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const {site,cars,maritime:sea,seaLife}=bay,p=players[0]
 const run=n=>{while(n--)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const boat=cars.fleet.find(k=>k.region==='ocean')
 function embark(person=p,d=0){
   person.spawn({x:boat.x+d,z:357.55,yaw:Math.PI})
   run(8)
   check(visit(person)&&person.car===boat,'boat boarding '+person.pos+' '+cars.prompt(person))
 }
 function fresh(){keys.clear();reset();run(7)}
 function stage(kind,partner){
   fresh();embark()
   if(partner)embark(partner,.6)
   const s=sea.ships.find(k=>k.kind===kind)
   boat.b.position.copy(s.b.pointToWorldFrame(V(8,-.38,-5)))
   boat.b.velocity.setZero();boat.b.aabbNeedsUpdate=true
   run(3)
   for(const q of partner?[p,partner]:[p]){
     check(interaction(q)?.label==='Board '+s.name,'offer '+kind+' '+interaction(q)?.label)
     check(visit(q)&&s.crew.has(q)&&!q.car,'join '+kind)
   }
   run(18)
   check(s.stage==='playing'&&p.pos.y>2&&boat.inService,'crew '+kind+' '+s.stage+' '+p.pos)
   return s
 }
 function move(q,s,target){
   const dest=s.b.pointToWorldFrame(V(target.x,2.52,target.z))
   const delta=dest.vsub(q.pos)
   for(const b of [q.core,...q.limbs.map(l=>l.b)]){
     b.position.vadd(delta,b.position);b.aabbNeedsUpdate=true;b.velocity.setZero()
   }
   run(2)
 }
 window.gameScenarios={
   travel(){
     fresh()
     const group=[join(null,true),join(2),join(3)]
     menu.show('Harbor map');$('chartOcean').click()
     check($('townMap').dataset.view==='ocean','ocean chart')
     $('openTravel').click()
     $('cityStops').querySelector('[data-stop="Bluewater Pier"]').click()
     check(!paused,'pier travel '+$('travel').innerText);run(16)
     for(const q of players){
       check(site.at(q.pos.x,q.pos.z)?.floor.pier&&q.pos.y>.75,'landing '+q.pos)
       check(players.every(k=>k===q||k.pos.distanceTo(q.pos)>1.3),'crowded landing')
     }
     group.forEach(leave)
     // A swimmer can catch up to a boat, or climb a ship directly.
     p.spawn({x:boat.x+2.35,z:boat.z,h:-2.06});run(8)
     check(p.swim&&visit(p)&&p.car===boat,'swimming re-entry')
     const s=sea.ships[0],v=s.b.pointToWorldFrame(V(-7.3,0,-8))
     p.spawn({x:v.x,z:v.z,h:-2.07});run(6)
     check(p.swim&&visit(p)&&s.crew.has(p),'board swimming')
     run(18);move(p,s,{x:0,z:5.7})
     const ray=s.b.vectorToWorldFrame(V(0,0,1))
     check(bay.cameraDistance(p.pos,ray,12)<4,'camera through bridge')
     move(p,s,{x:0,z:-11})
     check(visit(p)&&s.stage==='spent','dive overboard');run(10)
     check(p.swim&&!s.crew.size&&!p.car,'swimmer cleanup')
   },
   swimExit(){
     fresh()
     const partner=join(null,true)
     embark();embark(partner,.6)
     boat.b.position.set(380,-.38,514)
     boat.b.velocity.set(0,0,14);boat.b.aabbNeedsUpdate=true
     run(2)
     check(visit(partner)&&!partner.car&&partner.core.collisionFilterMask,'passenger overboard')
     check(boat.driver===p&&boat.b.velocity.z>10,'passenger must not stop driver')
     check(visit(p)&&!p.car&&!boat.driver,'driver leaves at speed away from shore')
     run(8)
     check(p.swim&&partner.swim&&p.pos.distanceTo(partner.pos)>1.4,'swimmers clear hull and each other '+p.pos+' '+partner.pos)
     check(p.pos.distanceTo(boat.b.position)<5,'driver stays at sea')
     leave(partner)
     fresh();embark()
     boat.b.position.set(380,-.38,514);boat.b.aabbNeedsUpdate=true
     run(4);visit(p);run(7)
     check(p.swim&&visit(p)&&p.car===boat,'swim back into the same boat')
   },
   jumpByShip(){
     fresh();embark()
     const s=sea.ships[0]
     boat.b.position.copy(s.b.pointToWorldFrame(V(8,-.38,-5)))
     boat.b.velocity.setZero();boat.b.aabbNeedsUpdate=true;run(3)
     check(interaction(p)?.label==='Board '+s.name,'ship transfer available')
     p.action('Dash');run(3)
     check(!p.car&&p.swim&&!s.crew.has(p),'exit next to ship without boarding')
   },
   pierDamage(){
     fresh()
     const x=1,z=355,tile=site.at(x,z)
     p.spawn({x,z,yaw:0});run(22)
     check(tile.floor.pier&&!p.swim,'standing on the pier')
     wreck.hit(tile.bodies[0],tile.max,tile.g.position);run(74)
     check(!tile.hp&&p.swim&&p.pos.y<0,'swim through broken deck '+p.pos)
     fresh();check(tile.hp,'pier restored')
   },
   dolphins(){
     fresh()
     const partner=join(null,true);embark();embark(partner,.6)
     const dash=sea.dolphins,core=boat.b,before=players.map(p=>p.profile.coins)
     function begin(){
       core.position.set(380,-.38,514);core.velocity.set(0,0,16);core.aabbNeedsUpdate=true
       boat.yaw=0;boat.speed=16
       check(dash.start(boat)&&!dash.start(boat),'one race per boat')
     }
     begin()
     keys.add('KeyW')
     const targets=new Set()
     for(let i=0;i<590&&dash.active(boat);i++){
       const gate=dash.target(boat)
       targets.add(gate)
       const aim=Math.atan2(gate.x-core.position.x,gate.z-core.position.z)-boat.yaw
       keys.delete('KeyA');keys.delete('KeyD')
       if(Math.abs(aim)>.067)keys.add(aim>0?'KeyA':'KeyD')
       tick()
     }
     keys.clear()
     check(targets.size===4&&!dash.active(boat)&&players.every((p,i)=>p.profile.coins===before[i]+18),'race result '+targets.size+' '+p.pos+' '+p.hint)
     begin()
     p.action('KeyT');run(3)
     check(!dash.active(boat)&&p.profile.coins===before[0]+18,'abort on docking')
     leave(partner)
   },
   wrap(){
     fresh()
     const partner=join(null,true);embark();embark(partner,.6)
     const core=boat.b
     for(const [x,z,yaw,axis,side] of [[887.91,583,Math.PI/2,'x',-1],[-887.91,587,-Math.PI/2,'x',1],[475,855.91,0,'z',-1],[480,-919.91,Math.PI,'z',1]]){
       core.position.set(x,-.38,z);core.velocity.set(Math.sin(yaw)*15,0,Math.cos(yaw)*15)
       core.aabbNeedsUpdate=true;boat.yaw=yaw
       keys.add('KeyW');run(3);keys.clear()
       check(core.position[axis]*side>850&&boat.speed>12,'crossing '+core.position+' '+boat.speed)
       for(const q of players)check(q.car===boat&&q.pos.distanceTo(core.position)<2&&q.limbs.every(l=>l.b.position.distanceTo(q.pos)<1),'seat split')
     }
     leave(partner);fresh()
     p.spawn({x:887.82,z:520,h:-2.1,yaw:0});run(3)
     const box=bay.sundries.props.find(o=>o.b.piece.kind==='cooler').b
     box.position.set(887.9,-.85,523);box.velocity.set(3,0,0);box.aabbNeedsUpdate=true;box.wakeUp()
     keys.add('KeyD');run(15);keys.clear()
     check(p.swim&&p.pos.x< -886&&p.limbs.every(l=>l.b.position.distanceTo(p.pos)<1.6),'swimmer '+p.pos)
     check(box.position.x< -886&&box.position.y> -1.5,'cargo '+box.position)
     check(Math.abs(seaLife.level(-888,85)-seaLife.level(888,85))<.000001,'seam waves')
     fresh()
     const plane=cars.fleet.find(k=>k.kind==='airliner')
     p.spawn({x:plane.x,z:plane.z+4.7,h:0});run(18)
     check(visit(p)&&p.car===plane,'pilot')
     plane.b.position.set(650,18,-919.9);plane.b.velocity.set(0,0,-18)
     plane.b.aabbNeedsUpdate=true;plane.airborne=true;run(5)
     check(p.car===plane&&p.pos.z>850&&plane.b.velocity.z< -12,'flight '+p.pos)
   },
   launch(){
     fresh();p.spawn(sea.stop)
     check(site.at(p.pos.x,p.pos.z)?.floor.pier,'intact pier')
     run(81);embark()
     const nearby=sea.ships.find(s=>s.pos.distanceTo(p.pos)<78)
     check(nearby,'no lane by launch')
     const from=nearby.pos.clone()
     keys.add('KeyW')
     for(let i=0;i<350&&!interaction(p)?.label.startsWith('Board');i++)tick()
     keys.clear()
     check(nearby.pos.distanceTo(from)>2,'vessel under way')
     check(visit(p)&&nearby.crew.has(p),'board at sea '+p.pos+' '+nearby.pos)
     run(20)
     check(p.pos.y>2&&nearby.b.velocity.length()<.05,'anchored')
     move(p,nearby,{x:0,z:-11})
     check(visit(p)&&p.car===boat&&!nearby.crew.size&&!boat.inService,'leave early')
     p.action('KeyT');run(8)
     check(Math.abs(boat.b.position.z-boat.z)<.1,'dock at pier')
     check(visit(p)&&!p.car&&site.at(p.pos.x,p.pos.z)?.floor.pier,'return ashore '+p.pos)
   },
   cargo(){
     const q=join(null,true),s=stage('cargo',q),before=players.map(p=>p.profile.coins)
     const g=s.round.game,first=g.crates[0],other=g.crates.find(c=>c.id!==first.id)
     move(p,s,first);check(visit(p),'first crate')
     move(q,s,other);check(visit(q)&&g.lock&&g.score===0,'mismatch')
     run(110)
     for(const id of [0,1,2]){
       const [a,b]=g.crates.filter(c=>c.id===id)
       move(p,s,a);check(visit(p),'open '+id)
       move(q,s,b);check(visit(q),'pair '+id);run(2)
     }
     check(s.stage==='won'&&players.every((p,i)=>p.profile.coins===before[i]+35),'shared wages')
     run(5)
     for(const p of players)check(visit(p)&&p.car===boat,'crew departure')
     check(!boat.inService&&!s.crew.size&&!interaction(p)?.label.startsWith('Board'),'no repeated rewards')
     leave(q)
   },
   trawl(){
     const s=stage('trawl'),g=s.round.game,before=p.profile.coins
     move(p,s,g.point)
     for(let i=0;i<200&&g.ready;i++)tick()
     check(visit(p)&&g.score===0&&g.lock,'miss')
     for(let i=0;i<3;i++){
       for(let n=0;n<260&&!g.ready;n++)tick()
       check(visit(p)&&g.score===i+1,'catch '+i)
       run(2)
     }
     check(s.stage==='won'&&p.profile.coins===before+35,'trawler payout')
   },
   relay(){
     const s=stage('relay'),g=s.round.game,before=p.profile.coins
     for(let i=0;i<g.goal;i++){
       move(p,s,g.target);run(21)
       check(g.score===i+1,'relay '+i+' '+p.pos)
     }
     check(s.stage==='won'&&p.profile.coins===before+35,'beacon payout')
   },
   failure(){
     const s=stage('trawl'),before=p.profile.coins
     s.round.game.time=.02;run(4)
     check(s.stage==='timeout'&&p.profile.coins===before,'timeout')
     check(visit(p)&&p.car===boat,'return after timeout')
     const ship=stage('relay')
     wreck.hit(ship.b,ship.part.max,ship.pos);run(4)
     check(!ship.b.world&&!ship.crew.size&&!boat.inService,'shipwreck cleanup')
     run(66)
     check(p.swim&&p.profile.coins===before,'crew goes overboard')
     rebuild(true);run(6)
     check(sea.ships.every(s=>s.b.world&&s.stage==='idle'&&!s.crew.size),'ship reset')
     freePlay()
     check(sea.ships.every(s=>!s.b.world),'pier teardown')
     freePlay(-1)
   }
 }
}
`)
