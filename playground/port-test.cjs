require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const {cars,port,site}=bay,{ships,crane,load}=port,a=players[0]
 const stand=(p,x,z)=>p.spawn({x,z,h:0,yaw:0})
 window.gameScenarios={
   airliner(){
     const k=cars.fleet.find(c=>c.kind==='airliner')
     const extra=[join(null,true),join(0),join(1)]
     for(const p of [a,...extra]){
       stand(p,70,-24.6);advance(19)
       check(visit(p)&&p.car===k&&p.core.collisionFilterMask===0,'boarding '+p.slot+' at '+p.pos+' '+cars.prompt(p))
     }
     check(k.driver===a&&k.passengers.length===3&&k.passenger===extra[0],'seat assignments')
     a.action('KeyT');advance(287)
     check(k.airborne&&k.b.position.y>14&&k.b.position.z< -60,'takeoff '+k.b.position)
     for(const q of players)for(const p of players)if(p!==q)
       check(p.pos.distanceTo(q.pos)>1&&p.pos.distanceTo(k.b.position)<3,'separate seats')
     extra[1].spawn();advance(2)
     check(k.passengers.length===2&&k.passengers[1]===extra[2]&&extra[1].core.collisionFilterMask,'passenger slot release')
     a.spawn();advance(2)
     check(k.driver===extra[0]&&k.passenger===extra[2]&&k.airborne,'pilot handoff')
     k.b.position.set(70,13,-29.3);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     k.driver.action('KeyT');advance(315)
     check(!k.airborne&&k.ground,'landing '+k.b.position)
     check(visit(extra[2])&&!extra[2].car,'passenger disembarks')
     check(visit(extra[0])&&!k.driver,'pilot disembarks')
     for(const p of extra)leave(p)
   },
   gangways(){
     check(ships.length===2&&site.at(62,-95)?.hp,'port spawn')
     for(const ship of ships){
       stand(a,ship.x,-112.8);advance(20);keys.add('KeyW');advance(124);keys.clear()
       check(a.pos.z< -117&&a.pos.y>.68&&!a.swim,'board '+ship.name+' '+a.pos)
     }
   },
   crane(){
     stand(a,51,-108.53);advance(20)
     check(visit(a)&&crane.busy,'crane control '+interaction(a)?.label)
     advance(140)
     check(load.b.position.y>4.95&&load.b.position.z< -107,'lift phase '+load.b.position)
     advance(365)
     check(!crane.busy&&crane.aboard&&Math.abs(load.b.position.z+120)<.02,'transfer '+load.b.position)
     check(visit(a),'unload')
     const partner=join(null,true);stand(partner,54,-107);advance(417)
     check(crane.blocked&&load.b.position.y>4,'safety stop')
     leave(partner);advance(168)
     check(!crane.busy&&!crane.aboard&&Math.abs(load.b.position.z+107)<.02,'returned to berth')
     wreck.hit(crane.beam.bodies[0],crane.beam.max,crane.beam.g.position)
     wreck.flush(activeProps,players,bay.broken)
     check(!port.interaction(a)&&!load.b.world,'destroyed crane still working')
     reset();advance(10)
     check(load.b.world&&load.part.hp&&crane.beam.hp,'rebuild')
     freePlay();tick()
     check(!load.b.world&&ships.every(s=>!s.gangway.bodies[0].world),'port teardown')
   }
 }
}
`)
