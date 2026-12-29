// Stage obstacles and players, then exercise the actual controls, solver,
// damage queue and map teardown. No vehicle physics are stubbed.
const source=`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const press=code=>{
   for(const action of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(action,{code}))
 }
 const {cars}=bay,[car,blueKart]=cars.fleet
 const a=players[0]
 const near=(p,k)=>p.spawn({x:k.x,z:k.z+2.01,h:0})
 const masks=(p,seated)=>[p.core,...p.limbs.map(l=>l.b)].every(b=>b.collisionFilterMask===(seated?0:~b.collisionFilterGroup))
 function ready(){
   keys.clear();reset();near(a,car);advance(31)
   check(cars.prompt(a)==='Drive kart','missing drive interaction')
 }
 function board(){
   ready();press('KeyF');advance(1)
   check(a.car===car&&car.driver===a&&masks(a,true)&&a.disabled,'driver setup')
 }
 function boardWork(kind){
   const k=cars.fleet.find(k=>k.kind===kind)
   keys.clear();reset()
   const p={x:k.x+2.03,z:k.z,h:0}
   if(k.water){p.x=25.8;p.z=k.z}
   if(kind==='fire')p.x=k.x-2.03
   if(kind==='plane'){p.x=k.x;p.z=k.z-2.1}
   a.spawn(p);advance(24)
   press('KeyF');advance(2)
   check(a.car===k&&k.driver===a&&masks(a,true),kind+' could not board at '+a.pos)
   return k
 }
 function moveFor(key,n){
   keys.add(key);advance(n);keys.clear()
   press('Space');advance(52)
 }
 window.gameScenarios={
   contacts(){
     ready()
     // Let Cannon produce a live contact list before the parked cars sleep.
     for(const k of cars.fleet)k.b.wakeUp()
     advance(1)
     const contacts=world.contacts,iterate=contacts[Symbol.iterator]
     const expected=new Map()
     for(const k of cars.fleet){
       k.b.wakeUp()
       let support=null
       for(const c of contacts){
         const first=c.bi===k.b
         if(!first&&c.bj!==k.b)continue
         const other=first?c.bj:c.bi
         if((first?1:-1)*c.ni.y<-.65&&other.type===C.Body.STATIC&&other.piece?.floor)support=other
       }
       if(support)expected.set(k,support)
     }
     let scans=0
     contacts[Symbol.iterator]=function(){scans++;return iterate.call(this)}
     try{cars.update(players,step,fxPool,announce,wreck)}
     finally{delete contacts[Symbol.iterator]}
     check(scans===1&&expected.size>1,'scan contacts once for the fleet '+[scans,expected.size])
     for(const [k,support] of expected)check(k.support===support,'changed support order')
   },
   passenger(){
     const k=boardWork('pickup'),b=join(null,true),c=join(0)
     b.spawn({x:k.x+2.25,z:k.z,h:0})
     c.spawn({x:k.x-1.99,z:k.z,h:0})
     advance(21);press('KeyN');advance(1)
     check(k.driver===a&&k.passenger===b&&b.car===k&&masks(b,true)&&!cars.use(c),'passenger seat ownership')
     check(b.pos.distanceTo(a.pos)>.96,'separate seats')
     keys.add('ArrowUp');advance(19);keys.clear()
     check(Math.abs(k.speed)<.25,'passenger overrode driver')
     leave(c);moveFor('KeyW',18)
     press('KeyF');advance(2)
     check(!a.car&&masks(a,false)&&k.driver===b&&!k.passenger&&b.car===k,'driver handoff')
     leave(b)
     check(!k.driver&&masks(b,false),'last occupant leaves')
   },
   freight(){
     const k=boardWork('pickup'),box=bay.cargo.find(o=>o.x===25).b
     for(let i=0;i<10;i++){
       press('KeyT');advance(2)
       check(k.load===box&&box.loadedBy===k&&!box.collisionFilterMask,'secure pickup cargo '+i)
       const z=box.position.z
       moveFor(i%2?'KeyS':'KeyW',16)
       check(Math.abs(box.position.z-z)>.27&&box.position.y>1.3,'cargo shifted '+i)
       press('KeyT');advance(6)
       check(!k.load&&!box.loadedBy&&box.collisionFilterMask===-1&&box.position.y<.75,'pickup unload '+i+' '+box.position)
     }
     press('KeyT');advance(1)
     wreck.hit(k.b,k.part.max,k.b.position);advance(1)
     check(!box.loadedBy&&box.collisionFilterMask===-1&&!k.load,'cargo released on destruction')
     const lift=boardWork('forklift')
     moveFor('KeyW',23)
     press('KeyT');advance(49)
     const crate=lift.load
     check(crate&&crate.position.y>2&&lift.forks.position.y>1,'forklift raised crate')
     press('KeyT');advance(32)
     check(!lift.load&&!crate.loadedBy&&crate.position.y<.7,'lower and release')
   },
   water(){
     const k=boardWork('boat')
     moveFor('KeyW',39)
     check(k.b.position.z>k.z+1.6&&Math.abs(k.b.position.y+.38)<.09,'powered boat floats')
     press('KeyT');advance(10)
     check(Math.abs(k.b.position.z-k.z)<.1,'return to dock')
     press('KeyF');advance(19)
     check(!a.car&&masks(a,false)&&a.pos.y>.7&&bay.site.at(a.pos.x,a.pos.z)?.hp,'safe disembarkation '+a.pos)
     const engine=boardWork('fire')
     press('KeyT');advance(2)
     check(engine.spray,'no hose stream')
     const aim=engine.spray.start.clone()
     a.look(157,0);advance(3)
     check(engine.spray.start.distanceTo(aim)>.67,'hose did not swivel')
     const {start,end}=engine.spray
     const v=end.vsub(start).unit()
     const wall=body(0,start.x+v.x*1.25,2.4,start.z+v.z*1.25,.84,1.68,.84)
     advance(3)
     check(engine.spray.end.distanceTo(start)<1.4,'hose through a wall')
     world.removeBody(wall)
     press('KeyF');advance(25)
     check(!engine.spray,'spray after exit '+engine.b.velocity+' '+a.hint)
   },
   flight(){
     for(const kind of ['helicopter','plane']){
       const k=boardWork(kind)
       press('KeyT');advance(k.rotor?116:245)
       check(k.airborne&&k.b.position.y>8&&k.spin>.85,kind+' did not take off '+k.b.position)
       const start=k.b.position.clone()
       keys.add('KeyW');advance(29);keys.clear()
       check(k.b.position.distanceTo(start)>.8,kind+' powered flight')
       if(!k.rotor){
         // Approach along the long axis of the runway, with room to flare.
         k.b.position.set(-29,11,24.5);k.b.aabbNeedsUpdate=true
       }
       press('KeyT');advance(300)
       check(!k.airborne&&k.ground&&k.b.position.y<.8,kind+' did not land '+k.b.position+' '+a.hint)
       press('KeyF');advance(22)
       check(!a.car&&masks(a,false),kind+' could not exit')
     }
   },
   recovery(){
     const k=boardWork('helicopter')
     press('KeyT');advance(68)
     check(k.airborne,'helicopter launch')
     k.b.position.set(44,8,35);k.b.aabbNeedsUpdate=true
     a.spawn();advance(3)
     check(!k.driver&&!k.airborne&&k.b.position.x===k.x&&k.b.position.z===k.z,'empty aircraft recovery')
   },
   service(){
     for(const kind of ['bike','scooter']){
       const k=boardWork(kind)
       const start=k.b.position.clone()
       keys.add('KeyW');advance(21);keys.clear();a.pose()
       check(k.b.position.distanceTo(start)>.35&&k.wheels[0].wheel.rotation.x>.8,kind+' failed to move')
     }
     const k=boardWork('pickup')
     k.b.position.set(18.35,.581,-5.9);k.b.aabbNeedsUpdate=true
     wreck.hit(k.b,4,k.b.position);advance(19)
     check(k.part.hp===k.part.max-4&&k.service>0,'service did not start')
     advance(108)
     check(k.part.hp===k.part.max&&!k.part.mark.visible,'garage repair')
     reset();advance(22)
     const bike=cars.fleet.find(v=>v.kind==='bike')
     check(cars.recall(a,'bike').includes('license'),'unlicensed call')
     a.profile.earn(1000)
     check(a.profile.purchase('vehicles','bike'),'license purchase')
     check(cars.recall(a,'bike').includes('nearby')&&bike.b.position.distanceTo(a.pos)<8.1,'licensed call')
   },

   boxedIn(){
     for(const sealed of [false,true]){
       board()
       const walls=[]
       for(const side of [-1,1]){
         walls.push(body(0,car.x+side*1.52,1.5,car.z,.2,3,5))
         walls.push(body(0,car.x,1.5,car.z+side*1.83,5,3,.2))
       }
       if(sealed)walls.push(body(0,car.x,2.38,car.z,4,.2,4))
       press('KeyF');advance(2)
       check(!a.car&&!car.driver&&masks(a,false),'stuck in boxed-in kart')
       const distance=Math.hypot(a.pos.x-car.x,a.pos.z-car.z)
       if(sealed)check(distance>2.6,'trapped under ceiling '+a.pos)
       else check(distance<.5&&a.pos.y>car.b.aabb.upperBound.y+.75,'failed to climb onto kart '+a.pos)
       walls.forEach(w=>world.removeBody(w))
     }
   },
   drive(){
     ready()
     const wall=body(0,car.x,1,car.z+1.39,3,2,.1)
     check(!cars.prompt(a)&&!cars.use(a),'entry through a wall')
     world.removeBody(wall)
     a.limbs[0].item=bay.item
     check(!cars.use(a),'boarding with cargo')
     a.limbs[0].item=null
     board()
     const walls=[[1.8,0],[-1.8,0],[0,2.1],[0,-2.1]].map(([x,z])=>body(0,car.x+x,1,car.z+z,.54,2,.54))
     press('KeyF');advance(2)
     check(!a.car&&masks(a,false)&&a.pos.distanceTo(car.b.position)<3.7,'exit with all four doors blocked')
     check(walls.every(w=>a.pos.distanceTo(w.position)>.75),'exit inside a wall')
     walls.forEach(w=>world.removeBody(w))
     board()
     const arm=a.limbs.find(l=>l.arm),leg=a.limbs.find(l=>!l.arm)
     a.pose();a.view()
     const start=camera.position.clone()
     check(Math.abs(arm.hand.position.y-a.pos.y)<.12&&leg.boot.position.z>.4,'seated wrists and knees')
     a.setPad([],[0,0,1,0]);advance(18);a.view()
     check(start.distanceTo(camera.position)>1&&Math.abs(car.yaw-Math.PI)<.001,'camera orbit steered the kart')
     a.setPad([],[]);keys.add('KeyW');advance(70)
     check(car.speed>9&&car.b.position.z<car.z-3&&Math.abs(a.pos.z-car.b.position.z)<.25,'forward motion '+car.speed)
     keys.add('KeyD');advance(22);keys.clear()
     check(car.yaw<Math.PI-.15&&car.b.velocity.x>1,'steer right')
     press('Space');advance(42)
     check(Math.abs(car.speed)<.5,'stop '+car.speed)
     advance(12);keys.add('KeyS');advance(45);keys.clear()
     check(car.speed< -4,'reverse '+car.speed)
     press('KeyF')
     check(!a.car&&!car.driver&&masks(a,false),'instant exit while reversing')
     advance(34)
     check(!a.car&&!car.driver&&masks(a,false)&&a.pos.y>.7,'safe exit '+a.pos+' '+a.hint+' '+masks(a,false))
     advance(27);a.pose()
     check(leg.boot.position.y< -.6&&arm.hand.position.y<a.pos.y-.14,'restored gait')
   },
   slots(){
     board()
     const b=join(null,true),c=join(0),d=join(1)
     b.spawn({x:car.x+1.6,z:car.z,h:0});advance(25)
     check(!cars.use(b)&&!b.car&&car.driver===a,'double booking')
     near(b,blueKart);near(c,cars.fleet[2]);near(d,cars.fleet[3]);advance(26)
     press('KeyN');cars.use(c);cars.use(d)
     check(players.every((p,i)=>p.car===cars.fleet[i]&&p.car.driver===p),'four seats')
     keys.add('ArrowUp');c.setPad([],[0,-1]);advance(40);keys.clear()
     check(blueKart.speed>4&&c.car.speed>4&&Math.abs(car.speed)<.2,'independent controls')
     leave(d);leave(c)
     check(!cars.fleet[3].driver&&!cars.fleet[2].driver&&masks(d,false)&&masks(c,false),'disconnect')
     rebuild(true);advance(25)
     check(!a.car&&!b.car&&masks(a,false)&&masks(b,false),'rebuild')
     board();b.spawn({x:car.x,z:car.z-6,h:0});advance(25)
     keys.add('KeyW')
     for(let i=0;i<115&&!b.limp;i++)tick()
     keys.clear()
     check(b.limp&&b.core.velocity.z< -5&&b.core.velocity.y>2,'impact knockback '+b.core.velocity)
     leave(b)
   },
   taxi(){
     board()
     const {cab}=cars
     const b=join(null,true)
     near(b,blueKart);advance(25);press('KeyN')
     function arrive(k,stop=cab.stop){
       k.b.position.set(stop.x,.49,stop.z);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
       advance(17)
     }
     const initial=a.profile.coins,other=b.profile.coins
     const from=cab.stop
     car.b.position.set(from.x,.47,from.z);car.b.velocity.set(0,0,-8);car.b.aabbNeedsUpdate=true
     advance(6);check(!cab.ride,'unsafe moving pickup')
     arrive(car)
     check(cab.ride===car&&cab.stop!==from,'taxi pickup')
     const first=cab.stop
     arrive(blueKart)
     check(cab.ride===car&&b.profile.coins===other,'other driver claimed fare')
     press('KeyF');advance(3)
     check(!a.car&&!cab.ride&&cab.stop===from&&a.profile.coins===initial,'ride canceled on exit')
     press('KeyF');advance(3)
     check(cab.ride===car,'reboard')
     const tile=bay.site.at(first.x,first.z)
     wreck.hit(tile.bodies[0],tile.max,tile.g.position);advance(2)
     check(cab.ride===car&&cab.stop!==first,'reroute when road lost')
     const stops=new Set()
     let expected=initial
     for(let i=1;i<=5;i++){
       const dest=cab.stop
       stops.add(dest);expected+=20+a.profile.bonus('taxi')
       arrive(car);advance(20)
       check(!cab.ride&&cab.stop!==dest&&a.profile.coins===expected&&b.profile.coins===other,'driver payout once '+[i,dest.name,cab.stop?.name,!!cab.ride,a.profile.coins,expected,b.profile.coins,other,car.b.position,a.hint])
       arrive(car)
       check(cab.ride===car,'next passenger')
     }
     check(stops.size>1,'new taxi routes')
     rebuild(true);check(!cab.ride&&a.profile.coins===expected,'rebuild cancels ride')
     leave(b)
   },
   damage(){
     board()
     const wall=body(0,car.x,1,car.z-7.5,4,2,.25)
     wall.piece={bodies:[wall],hp:6,max:6,material:'metal',g:new T.Group()}
     keys.add('KeyW');advance(108);keys.clear()
     check(car.part.hp<car.part.max&&wall.piece.hp<6&&car.b.position.z>wall.position.z,'chassis collision')
     world.removeBody(wall)
     wreck.hit(car.b,car.part.max,car.b.position);advance(1)
     check(!a.car&&a.limp&&masks(a,false)&&!car.b.world&&!car.g.visible,'eject and break')
     a.spawn({x:car.x,z:car.z,h:0});advance(560)
     check(!car.b.world,'respawned on a player')
     a.spawn();advance(100)
     check(car.b.world===world&&car.part.hp===car.part.max&&car.g.visible,'repair')
     board();car.b.position.set(48,-2,10);car.b.aabbNeedsUpdate=true;advance(15)
     check(!a.car&&!car.b.world&&a.pos.z>21&&masks(a,false),'swimming recovery')
     advance(550);check(car.b.world===world&&car.g.visible,'sunk kart returned')
     board();freePlay()
     check(!a.car&&masks(a,false)&&cars.fleet.every(k=>!k.b.world),'pier teardown')
     freePlay(-1);advance(20)
     check(cars.fleet.every(k=>k.b.world===world&&!k.driver&&k.g.visible),'remount')
   }
 }
`
require('./browser-scenarios.cjs')(source)
