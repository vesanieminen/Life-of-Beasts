// Feed the real driver controller at a fixed 90 Hz. Stage initial speed
// and heading explicitly to compare the same steering input at each speed.
require('./browser-scenarios.cjs')(`
 import {roadGrip as testGrip,resetHandling as resetTires} from './vehicle-handling.js'
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {site,cars}=bay,p=players[0],k=cars.fleet[0]
 function start(){
   keys.clear();reset()
   p.spawn({x:k.x,z:k.z+2,h:0});advance(21)
   check(visit(p)&&k.driver===p,'driver')
   advance(24)
 }
 function drive(x,z,n=1,brake=false){
   while(n-->0){
     cars.drive(p,x,z,brake,step,false)
     brake=false
   }
 }
 function at(speed){
   k.b.velocity.set(0,0,speed)
   k.steer=k.yaw=0
   drive(1,-speed/k.maxSpeed,23)
   return Math.abs(k.yaw)
 }
 window.gameScenarios={
   steering(){
     start()
     check(at(0)===0,'spinning at rest')
     const low=at(2),corner=at(7),fast=at(14)
     check(low>0&&low<corner&&fast<corner*.83,'speed sensitive steering '+[low,corner,fast])
     check(k.b.velocity.x< -1.35&&Math.abs(k.slip)<2.33,'cornering grip')
     drive(0,-1,22)
     check(Math.abs(k.steer)<.007,'return to center')
     check(at(-5)>.22&&k.yaw>0,'reverse steering')
   },
   traction(){
     start()
     const corner=(handbrake,x=k.x,z=k.z)=>{
       resetTires(k);k.b.position.set(x,site.height(x,z)+.48,z)
       k.b.aabbNeedsUpdate=true;k.yaw=0;k.b.velocity.set(0,0,14)
       for(let i=0;i<32;i++)cars.drive(p,1,-1,false,step,false,false,0,handbrake)
       return {slip:Math.abs(k.slip),angle:Math.abs(k.yaw),speed:k.speed}
     }
     const normal=corner(false)
     const grass=corner(false,262,44)
     check(k.surfaceGrip<.83&&grass.slip>normal.slip,'loose ground '+JSON.stringify([grass,normal]))
     check(testGrip(site,V(232,5,36))===1&&testGrip(site,V(172,5,0))===1,'entrance and city road')
     const drift=corner(true)
     check(k.drift>.8&&drift.slip>normal.slip*1.6&&drift.angle>normal.angle&&drift.speed<normal.speed,
       'controllable drift '+JSON.stringify([drift,normal]))
     const peak=k.yaw
     drive(-1,-1,17)
     check(k.yaw>peak&&k.drift<.15,'catch slide with opposite lock')
     drive(0,-1,43)
     check(Math.abs(k.slip)<.2&&k.speed>12,'recover grip '+[k.slip,k.speed])
     k.b.velocity.set(0,0,11);k.yaw=0
     keys.add('KeyQ');keys.add('KeyD');keys.add('KeyW');advance(9);keys.clear()
     check(k.drift>.45&&p.hint.includes('Drift'),'hold grip to drift '+p.hint)
     advance(23);check(k.drift<.05,'released handbrake')
   },
   shifts(){
     start();k.yaw=0;k.b.velocity.set(0,0,10)
     drive(0,1,31)
     check(k.speed===0&&k.lamp.visible&&k.shift,'neutral before reverse '+[k.speed,k.shift])
     drive(0,1,28)
     check(k.speed< -2&&!k.lamp.visible&&p.hint.includes('R ·'),'reverse')
     drive(0,-1,4)
     check(k.speed<0&&k.lamp.visible,'braking out of reverse')
     drive(0,0,58,true)
     check(!k.speed&&!k.brake&&!k.lamp.visible,'brake release')
     drive(0,-1,37)
     check(k.speed>7,'drive again')
   },
   landing(){
     start()
     k.b.position.set(71.45,3.8,17);k.b.aabbNeedsUpdate=true
     k.b.velocity.set(.5,-3,-1.5)
     advance(21)
     check(!k.ground&&k.airTime>.17&&!k.touchdown,'airborne')
     for(let i=0;i<80&&!k.touchdown;i++)tick()
     check(k.touchdown>.1&&k.ground&&k.axles,'hard landing')
     keys.add('KeyW');advance(24);keys.clear()
     check(k.speed>4&&Math.abs(k.b.velocity.y)<.8,'responsive after landing')
   },
   runway(){
     reset()
     const plane=cars.fleet.find(c=>c.kind==='airliner')
     p.spawn({x:plane.x,z:plane.z+4.7,h:0});advance(21)
     check(visit(p)&&p.car===plane,'pilot')
     plane.b.position.y=7;plane.airborne=true;plane.b.velocity.set(0,0,-18);plane.b.aabbNeedsUpdate=true
     p.action('KeyT');advance(3)
     check(plane.landing&&plane.landZ<plane.z-5&&plane.b.velocity.z< -5,'forward descent')
     const z=plane.landZ
     advance(237)
     check(!plane.airborne&&plane.ground&&Math.abs(plane.b.position.z-z)<.1,'runway lock '+plane.b.position)
   },
   recovery(){
     start()
     check(visit(p)&&!p.car,'park');advance(3)
     check(visit(p)&&p.car===k,'reboard during suspension settling')
     const land=site.at(k.x,k.z)
     wreck.hit(k.b,99,k.b.position);wreck.hit(land.bodies[0],99,land.g.position);advance(3)
     check(!k.b.world&&!land.hp,'missing road')
     k.wait=.013;advance(12)
     const {x,z}=k.b.position
     check(k.b.world&&site.at(x,z)?.hp&&Math.hypot(x-k.x,z-k.z)>3,'alternate parking '+k.b.position)
   }
 }
`)
