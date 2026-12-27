// Fixed-tick tests with the town's real traffic, colliders and interaction key.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {transit}=bay,a=players[0],bus=transit.buses[0],k=bus.k
 const central=transit.stops[1],garage=transit.stops[2]
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 function approach(s){
   k.b.position.set(s.x-s.side*1.1,1.18,s.lane)
   k.b.velocity.setZero();k.b.aabbNeedsUpdate=true;k.speed=0
 }
 const stand=(p,dx)=>p.spawn({x:central.x+dx,z:central.z,h:0,yaw:0})
 window.gameScenarios={
   ride(){
     reset()
     const b=join(null,true)
     stand(a,-.75);stand(b,.75);advance(20)
     check(transit.list().length===5&&transit.list()[1].next==='Garage','timetable')
     check(visit(a)&&transit.waiting.has(a),'queue '+interaction(a)?.label+' '+a.pos)
     check(visit(a)&&!transit.waiting.has(a)&&visit(a),'cancel')
     approach(central);advance(74)
     check(a.attraction?.mode==='bus'&&k.transitStop&&bus.doors&&!a.core.collisionFilterMask,'arrived '+[a.pos,k.b.position,bus.doors,interaction(a)?.label])
     check(visit(b)&&transit.riders.size===2,'second rider '+[b.pos,interaction(b)?.label])
     advance(9)
     check(a.pos.distanceTo(b.pos)>.9&&a.pos.y>3,'assigned seats')
     bus.left=.04;advance(48)
     check(!bus.doors&&visit(a)&&a.attraction.request,'request')
     for(let i=0;i<405&&!bus.doors;i++)tick()
     check(bus.current===garage&&!a.attraction&&a.core.collisionFilterMask&&b.attraction,'auto exit '+[a.pos,k.b.position,bus.current?.name])
     check(visit(b)&&!b.attraction&&!transit.riders.size&&b.pos.distanceTo(a.pos)>1,'alight')
     leave(b)
   },
   jumpOff(){
     reset();stand(a,0);approach(central);advance(74)
     check(visit(a)&&transit.riders.has(a),'board for early exit')
     bus.left=.04;advance(48)
     check(!bus.doors&&a.attraction,'between stops')
     a.action('Space');advance(1)
     check(!a.attraction&&a.core.collisionFilterMask&&!transit.riders.has(a)&&a.pos.distanceTo(k.b.position)<5,'jump off between stops')
   },
   stops(){
     reset()
     for(const stop of transit.stops){
       a.spawn({x:stop.x,z:stop.z,h:0,yaw:0})
       advance(13)
       check(visit(a)&&transit.waiting.get(a)===stop,'boarding zone at '+stop.name+' '+a.pos)
     }
   },
   damage(){
     reset();stand(a,0);approach(central);advance(74)
     check(visit(a)&&transit.riders.has(a),'board')
     wreck.hit(k.b,99,k.b.position);advance(5)
     check(!a.attraction&&a.core.collisionFilterMask&&!transit.riders.size,'destroyed bus exit')
     wreck.hit(central.part.bodies[0],99,central.part.bodies[0].position);advance(3)
     check(transit.list()[1].arrival==='Stop closed','stop closed')
     reset();stand(a,0);advance(21)
     check(visit(a)&&transit.waiting.has(a),'service resumes')
     freePlay();tick()
     check(!k.b.world&&!central.part.bodies[0].world&&!transit.waiting.size,'teardown')
     freePlay(-1)
   }
 }
`)
