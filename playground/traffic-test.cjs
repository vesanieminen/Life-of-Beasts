// Fixed-step browser tests exercising kinematic traffic, collision damage,
// responder routing, moving targets, and cleanup in the normal harbor.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {town}=bay
 function until(test,n){while(!test()&&n-->0)tick()}
 function begin(kind,point){
   keys.clear();reset();advance(3)
   const record=town.dispatch(kind,point)
   check(town.response===record&&record.unit.b.world===world&&record.unit.part.hp,'missing '+kind)
   return record
 }
 window.gameScenarios={
   bumper(){
     reset()
     const bus=town.traffic[0],v=bus.b.position,car=bay.cars.fleet[0].b
     function test(offset){
       car.position.set(v.x+bus.len*.5+.58+offset,car.position.y,v.z+offset)
       car.aabbNeedsUpdate=true
       town.before(1/90)
       return bus.speed
     }
     // Both corners are inside the 1.15 m square. Only the first is
     // inside the actual circular braking distance.
     check(test(.80)===0&&test(.84)>0&&test(.80)===0,'diagonal bumper clearance')
   },
   pursuit(){
     const r=begin('robbery',{x:-18,z:-5})
     check(town.traffic.every(k=>k.driver.parent===k.g),'empty traffic')
     const from=r.target.clone(),cop=r.unit.b.position.clone()
     advance(90)
     check(r.status==='pursuit'&&r.target.distanceTo(from)>7&&r.unit.b.position.distanceTo(cop)>7,'no chase '+[r.status,from,r.target,cop,r.unit.b.position])
     until(()=>r.status==='caught',620)
     check(r.status==='caught'&&r.target.distanceTo(r.unit.b.position)<4.4,'police never closed gap '+r.status)
     advance(280)
     check(r.done&&!r.unit.active&&!r.getaway.active&&!r.unit.b.collisionFilterMask,'retire pursuit')
   },
   impact(){
     reset()
     const driver=players[0],k=bay.cars.fleet[0],q=town.traffic[1]
     driver.spawn({x:k.x,z:k.z+2.01,h:0});advance(26)
     check(visit(driver)&&driver.car===k,'board kart')
     const v=q.b.position
     k.b.position.set(v.x+.5,.49,v.z+4.24);k.b.velocity.set(0,0,-12);k.b.aabbNeedsUpdate=true
     keys.add('KeyW');advance(24);keys.clear()
     check(town.response?.kind==='crash'&&q.stranded,'no response to collision '+[k.b.position,q.part.hp,k.part.hp])
   },
   accident(){
     const q=town.traffic[1],r=begin('crash',q.b.position)
     check(q.stranded&&r.stranded===q&&r.unit.role==='medic','wrong vehicle')
     const initial=q.b.position.clone()
     until(()=>r.status==='on scene',380)
     check(q.part.hp<q.part.max&&initial.distanceTo(q.b.position)<.2&&r.status==='on scene','no aid '+r.status)
     advance(616)
     check(r.done&&!q.stranded&&q.b.position.distanceTo(initial)>1,'traffic did not resume')
   },
   emergency(){
     const r=begin('fire',{x:-16,y:1,z:-5})
     until(()=>r.status==='on scene',360)
     check(r.unit.role==='engine'&&r.unit.b.position.distanceTo(r.target)<7&&r.status==='on scene','engine never arrived')
     wreck.hit(r.unit.b,99,r.unit.b.position);advance(4)
     check(r.done&&!r.unit.b.world&&!r.unit.g.visible,'vehicle did not break')
     const e=begin('collapse',{x:40,z:-5})
     until(()=>e.status==='on scene',360)
     check(e.status==='on scene'&&e.unit.b.position.distanceTo(e.target)<7,'no rescue crew')
     reset();advance(2)
     check(e.done&&!town.response&&!e.unit.active&&e.unit.part.hp===e.unit.part.max,'reset during response')
     freePlay()
     check(!e.unit.b.world,'responder left behind')
   }
 }
}
`)
