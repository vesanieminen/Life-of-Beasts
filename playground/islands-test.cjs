// Fixed-tick play in real Chromium. Stage players near an interaction and use
// their normal controls, including prompts, collision filters and fixed steps.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const a=players[0],{west,haul,seaLife,trouble}=bay,{park,yard}=west
 const stand=(p,x,z,h=0,yaw=0)=>p.spawn({x,z,h,yaw})
 const start=()=>{keys.clear();reset();a.running=false}
 function use(p,label){
   check(interaction(p)?.label===label,'Wanted '+label+' at '+p.pos+' got '+interaction(p)?.label)
   check(visit(p),'interact '+label)
 }
 window.gameScenarios={
   travel(){
     start()
     const others=[join(null,true),join(2),join(3)]
     for(let i=1;i<=10;i++){
       menu.show('Harbor map')
       $('openTravel').click()
       $('travel').querySelectorAll('button')[i].click()
       check(!paused,'travel '+i+' '+$('travel').innerText)
       advance(12)
       for(const p of players){
         check(bay.site.at(p.pos.x,p.pos.z)?.hp&&p.pos.y>.68,'valid landing '+i+' '+p.pos)
         check(players.every(q=>p===q||p.pos.distanceTo(q.pos)>1),'landing spacing')
       }
     }
     others.forEach(leave)
     menu.show('Harbor map');$('pickWork').click();$('nextDistrict').click()
     check($('contracts').querySelectorAll('[data-id]').length===7,'east cards')
     $('contracts').querySelector('[data-id=mail]').click()
     check(!paused&&bay.work.active?.id==='mail','east job via menu')
     bay.work.off()
   },
   supports(){
     start()
     const b=haul.loads[0].b
     advance(80)
     check(b.sleepState===C.Body.SLEEPING,'unattended cargo settles')
     for(const tile of bay.site.land){
       const v=tile.g.position
       if(Math.abs(v.x-b.position.x)<2.8&&Math.abs(v.z-b.position.z)<1.9)
         wreck.hit(tile.bodies[0],tile.max,v)
     }
     advance(21)
     check(b.position.y<.39&&b.sleepState!==C.Body.SLEEPING,'unsupported load falls '+b.position)
   },
   warehouse(){
     start()
     stand(a,-70.63,-7.95);use(a,'Open shutter');advance(140)
     check(yard.gate.b.position.y>6,'door rises')
     const crate=bay.cargo.find(o=>o.x===-82)
     stand(a,-79,-12);use(a,'Start belt');advance(93)
     check(yard.running&&crate.b.position.x> -80,'crate on belt '+crate.b.position)
     use(a,'Stop belt')
     stand(a,-80.2,-25.5);advance(18);use(a,'Raise lift');advance(183)
     check(a.pos.y>4.65,'lift passenger '+a.pos)
     use(a,'Lower lift');advance(183)
     check(a.pos.y<1.37&&a.pos.y>.87,'lowered lift '+a.pos)
   },
   rides(){
     start()
     const normal=a.core.collisionFilterMask
     stand(a,-61,22.58)
     use(a,'Ride sky wheel')
     check(a.attraction&&a.core.collisionFilterMask===0,'mounted')
     advance(500)
     check(a.pos.y>7&&a.pos.distanceTo(a.attraction.point)<.02,'wheel rotates '+a.pos)
     a.action('Space');advance(2)
     check(!a.attraction&&a.core.collisionFilterMask===normal,'exit restores collisions')
     start()
     stand(a,-80,5.94);use(a,'Board coaster');advance(430)
     check(a.attraction&&Math.abs(a.pos.z-4)>4,'train moves '+a.pos)
     wreck.hit(park.station.bodies[0],50,park.station.g.position);advance(2)
     check(!a.attraction&&a.core.collisionFilterMask===normal,'ride destroyed')
     start()
     stand(a,-83,17.1);use(a,'Drive bumper')
     keys.add('KeyD');advance(96);keys.clear()
     check(a.pos.x> -80,'drivable bumper '+a.pos)
     advance(30)
     check(park.bumpers[1].b.position.x> -74,'bumper impulse '+park.bumpers[1].b.position)
     use(a,'Hop off')
   },
   ropes(){
     start()
     stand(a,-57,-17.8);use(a,'Climb ladder');advance(211)
     check(!a.attraction&&a.pos.y>8,'ladder top '+a.pos)
     use(a,'Ride zip line');advance(260)
     check(!a.attraction&&a.pos.z>10,'zip end '+a.pos)
     stand(a,-60.5,2);use(a,'Grab swing')
     keys.add('KeyS');advance(45);keys.clear()
     check(a.pos.z>5,'swing travel '+a.pos)
     a.action('Space');advance(1)
     check(!a.attraction&&a.core.velocity.z>3,'swing launch')
     for(const [code,dir] of [['KeyW',-1],['KeyS',1]]){
       start();advance(1);stand(a,-60.5,2);use(a,'Grab swing')
       const swing=yard.swing
       keys.add(code)
       let loops=0
       for(let i=0;i<630;i++){
         const before=swing.angle
         tick()
         if(dir*(before-swing.angle)>5)loops++
       }
       keys.clear()
       check(loops>=2&&a.attraction===swing,'warehouse loops '+code+' '+loops)
       const out=swing.out()
       use(a,'Hop off')
       check(Math.hypot(a.core.velocity.y-out.y,a.core.velocity.z-out.z)<.01,'launch direction')
     }
   },
   freight(){
     start()
     const b=join(null,true),box=haul.loads[0].b
     stand(a,-88.4,-5);stand(b,-83.58,-5)
     use(a,'Grab handle');advance(32)
     check(box.position.y<.72,'solo cannot lift')
     keys.add('KeyA');advance(54);keys.clear()
     check(a.haul&&box.position.x< -86.3,'solo drag '+box.position)
     start();stand(a,-88.4,-5);stand(b,-83.58,-5)
     use(a,'Grab handle');use(b,'Grab handle');advance(60)
     check(box.position.y>1.17&&a.haul&&b.haul,'two person lift '+box.position)
     keys.add('KeyW');keys.add('ArrowUp');advance(40);keys.clear()
     check(a.haul&&b.haul&&box.position.z< -5.42,'team carry '+box.position)
     a.action('KeyT');advance(2)
     check(!a.haul&&!b.haul&&box.velocity.z< -9&&box.velocity.y>4,'team throw '+box.velocity)
     check(box.collisionFilterMask===-1,'no stale team masks')
     leave(b)
   },
   swim(){
     start()
     const b=join(null,true)
     for(const [x,z] of seaLife.reefs){
       stand(a,x,z,-2.14);advance(4)
       check(a.swim,'water entry '+a.pos)
       keys.add('KeyG');advance(112);keys.clear()
       check(a.pos.y< -4.5&&a.pos.y> -5.8,'submerged '+a.pos)
     }
     for(const id of ['reef','wreck','lens'])check(a.profile.discovered(id)&&b.profile.discovered(id),'shared underwater pearl '+id)
     const fog=scene.fog
     frame(0)
     check(surface.visible&&scene.fog===fog&&!b.swim,'split view restored')
     a.action('Space');advance(114)
     check(a.swim&&a.pos.y> -1.4,'surface '+a.pos)
     keys.add('KeyS');a.action('Space');advance(70);keys.clear()
     check(!a.swim&&a.pos.z> -56&&a.pos.y>0,'reach shore '+a.pos)
     leave(b)
   },
   spreadOrder(){
     start()
     const {pieces}=bay.site
     const [first,source,third]=pieces.filter(p=>p.kind==='packing pallet')
     // A repaired body now follows the others in the physics world.
     world.removeBody(first.bodies[0]);bay.site.restore(first)
     const center=source.bodies[0].position
     const cargo=pieces.find(p=>p.cargo&&p.material==='wood'&&p.bodies[0].world)
     const b=cargo.bodies[0],home=b.position.clone()
     b.position.copy(center);b.aabbNeedsUpdate=true
     const expected=pieces.filter(p=>p!==source&&p.hp&&!p.floor&&p.material==='wood'&&
       p.bodies[0].position.distanceTo(center)<=2.24).slice(0,16)
     trouble.ignite(source,1);trouble.broken(source,center)
     const actual=[...trouble.fires.keys()]
     check(expected.includes(cargo)&&expected.includes(first)&&expected.includes(third),'repair and moved cargo in range')
     check(actual.length===expected.length&&actual.every((p,i)=>p===expected[i]),'fire keeps site order after a repair')
     b.position.copy(home);b.aabbNeedsUpdate=true
     start()
   },
   embers(){
     start()
     const [first,second,third]=bay.site.pieces.filter(p=>p.kind==='packing pallet')
     trouble.ignite(first,1)
     wreck.hit(first.bodies[0],first.max,first.g.position)
     advance(2)
     check(!trouble.fires.has(first)&&trouble.fires.has(second),'burning splinters spread to the next stack')
     wreck.hit(second.bodies[0],second.max,second.g.position)
     advance(2)
     check(!trouble.fires.has(third),'burning splinters respect the spread limit')
   },
   chain(){
     start()
     const first=trouble.barrels[0]
     const smash=part=>wreck.hit(part.bodies[0],part.max,part.g.position)
     smash(first);advance(73)
     check(trouble.barrels.slice(0,3).every(p=>!p.hp),'chain reaction')
     const wood=[...trouble.fires.keys()]
     check(wood.length>0,'wood ignited')
     advance(102)
     check([...trouble.fires.keys()].some(p=>!wood.includes(p)),'fire spread')
     const engine=bay.cars.fleet.find(c=>c.kind==='fire')
     const v=wood[0].g.position
     engine.spray={start:v.clone(),end:v.clone().add(new T.Vector3(0,2,0))}
     for(let i=0;i<30;i++)trouble.update(players,step,fxPool,bay.cars,bay.town,bay.work)
     engine.spray=null
     check(!trouble.fires.has(wood[0]),'hose extinguishes fire')
     const walker=bay.town.people[0],at=walker.g.position
     smash(bay.site.at(at.x+2,at.z));advance(2)
     check(walker.fright>0,'pedestrian alarm')
     advance(180);check(!walker.fright,'alarm subsides')
     start();check(!trouble.fires.size&&trouble.barrels.every(p=>p.hp),'clear hazards on rebuild')
   }
 }
`)
