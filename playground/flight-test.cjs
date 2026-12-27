require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const p=players[0],{cars}=bay
 const run=n=>{while(n-->0)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 function start(kind){
   reset()
   const k=cars.fleet.find(k=>k.kind===kind)
   p.spawn({x:k.x,z:k.z+(k.jetliner?4.7:-2.1),h:0})
   run(24)
   check(visit(p)&&p.car===k,'pilot')
   p.action('KeyT');run(34)
   return k
 }
 window.gameScenarios={
   rotation(){
     for(const kind of ['plane','airliner']){
       const k=start(kind),v=k.b.position
       check(k.rolling&&!k.airborne&&v.y<1.17&&k.speed>2&&k.speed<8,'runway roll '+kind+' '+v+' '+k.speed)
       run(93)
       check(k.airborne&&k.speed>10&&v.y>1.5&&k.flight.nose>.35,'rotation '+v+' '+k.speed)
       run(171)
       check(v.y>13&&k.speed>11&&Math.hypot(v.x-k.x,v.z-k.z)>29,'takeoff '+v+' '+k.speed)
     }
   },
   controls(){
     const k=start('plane'),v=k.b.position
     run(268)
     const h=v.y,yaw=k.yaw
     keys.add('KeyD');keys.add('KeyW');run(75);keys.clear()
     check(k.flight.bank>.77&&k.yaw<yaw-.32&&v.y>h+3&&k.b.quaternion.z!==0,'bank and pitch '+v)
     const top=v.y
     keys.add('KeyS');run(110);keys.clear()
     check(k.flight.nose<-.5&&v.y<top-4,'descend')
     v.y=85;k.b.aabbNeedsUpdate=true
     keys.add('KeyQ');run(227);keys.clear()
     p.action('Space');run(42)
     check(k.flight.throttle<.05&&k.flight.stall&&k.b.velocity.y< -4,'power-off stall '+v+' '+k.speed)
     keys.add('KeyE');run(197);keys.clear()
     check(k.flight.throttle>.95&&k.speed>10&&!k.flight.stall,'recover')
   },
   goAround(){
     const k=start('plane')
     run(135)
     // Test the same approach as the landing test. The beach after
     // the first climb is obstructed and should reject a landing.
     k.b.position.set(-29,11,24.5);k.b.aabbNeedsUpdate=true
     p.action('KeyT');run(10)
     check(k.landing&&k.landX>k.b.position.x,'forward approach '+[k.b.position,k.b.velocity,k.landing,k.airborne,k.blocked,k.landX,p.hint])
     p.action('KeyT');run(80)
     check(k.airborne&&!k.landing&&k.b.velocity.y>2,'go around')
   },
   passengers(){
     const passenger=join(null,true)
     reset()
     const k=cars.fleet.find(k=>k.jetliner)
     for(const q of [p,passenger]){
       q.spawn({x:k.x,z:k.z+4.7,h:0});run(19)
       check(visit(q)&&q.car===k,'crew boards')
     }
     p.action('KeyT');run(32);visit(passenger)
     check(k.rolling&&passenger.car===k,'passenger cannot abort takeoff')
     run(80)
     check(k.airborne&&k.driver===p,'pilot still in control')
     leave(passenger)
   },
   cockpit(){
     const k=start('plane')
     p.toggleView();run(126);p.view()
     const d=camera.getWorldDirection(new T.Vector3())
     check(d.x>.83&&d.y>.22,'look along climb '+d.toArray())
     keys.add('KeyD');run(65);keys.clear()
     p.view();check(Math.abs(camera.rotation.z)>.3,'bank in cockpit')
     p.toggleView()
   },
   abort(){
     const k=start('plane')
     p.action('KeyT');run(65)
     check(!k.rolling&&!k.airborne&&k.speed<.5,'abort')
   }
 }
}
`)
