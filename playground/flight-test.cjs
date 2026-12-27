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
   helicopterTrigger(){
     reset()
     const k=cars.fleet.find(k=>k.rotor)
     p.spawn({x:k.x+2.03,z:k.z,h:0});run(24)
     const pads=primary.pads,pad={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
     primary.pads=()=>[pad]
     let now=0
     function press(index,held,ticks){
       pad.buttons[index].pressed=held
       poll(now+=16);run(ticks)
     }
     press(13,true,2);press(13,false,2)
     check(p.controller===0&&k.driver===p&&!k.airborne,'board grounded helicopter with gamepad')
     const floor=k.b.position.y
     press(6,true,18);press(6,false,2)
     check(!k.airborne,'lower trigger alone cannot start flight')
     press(7,true,100)
     check(k.airborne&&!k.landing&&!k.flight.auto&&k.b.position.y>floor+6,'right trigger alone lifts and climbs')
     press(7,false,120)
     const hover=k.b.position.y
     run(55)
     check(k.airborne&&Math.abs(k.b.position.y-hover)<.15,'hover on release')
     press(6,true,40);press(6,false,2)
     check(k.b.position.y<hover-1.6,'lower trigger still descends')
     const {toy}=weapons.rack[0]
     p.weapon={toy,ammo:toy.ammo};p.toggleView()
     press(7,true,6)
     check(!k.landing&&p.weapon.ammo===toy.ammo,'first-person collective never fires or requests landing')
     p.toggleView();p.weapon=null
     press(2,true,1);press(2,false,250)
     check(!k.airborne&&k.ground&&k.driver===p,'X lands without a held trigger relaunching')
     press(7,false,2);press(7,true,38)
     check(k.airborne&&k.b.position.y>floor+1,'fresh trigger relaunches')
     press(7,false,1)
     primary.pads=pads;poll(now+16)
   },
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
     check(k.rolling&&!passenger.car&&passenger.core.collisionFilterMask,'passenger jumps out without aborting takeoff')
     run(80)
     check(k.airborne&&k.driver===p,'pilot still in control')
     leave(passenger)
   },
   bailOut(){
     const partner=join(null,true)
     reset()
     const k=cars.fleet.find(k=>k.rotor)
     for(const q of [p,partner]){
       q.spawn({x:k.x+2.03,z:k.z,h:0});run(19)
       check(visit(q)&&q.car===k,'crew boards helicopter')
     }
     p.action('KeyT');run(91)
     k.b.position.set(340,22,510);k.b.aabbNeedsUpdate=true;run(3)
     check(k.airborne&&visit(p)&&!p.car&&p.pos.y>18,'jump at altitude over water')
     check(k.driver===partner&&!k.landing&&partner.car===k,'pilot handoff without auto-landing')
     run(6)
     check(!k.landing&&k.airborne&&visit(partner)&&!partner.car,'last pilot jumps immediately')
     for(const q of [p,partner])check(q.core.collisionFilterMask&&q.limbs.every(l=>l.b.collisionFilterMask),'restore full rig')
     run(196)
     check(p.swim&&partner.swim&&!k.airborne,'both pilots fall into sea while empty aircraft recovers')
     leave(partner)
     const plane=start('plane')
     run(156)
     check(plane.airborne&&visit(p)&&!p.car&&p.pos.y>6,'bail from moving airplane')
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
