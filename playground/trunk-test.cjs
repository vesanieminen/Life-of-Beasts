require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const {cars,site}=bay,a=players[0],car=cars.fleet.find(k=>k.kind==='wagon'),lid=car.trunk
 const cargo=bay.cargo.find(o=>o.b.mass===2)
 const point=(x,z)=>car.b.pointToWorldFrame(new C.Vec3(x,.049,z))
 const stage=()=>{
   keys.clear();reset()
   a.spawn({x:car.x,z:car.z+3.16,h:0,yaw:0});advance(21)
 }
 const use=prefix=>{
   const label=interaction(a)?.label
   check(label?.startsWith(prefix)&&visit(a),'expected '+prefix+', got '+label+' at '+a.pos)
 }
 const bring=()=>{
   const p=point(1.09,-2.62)
   a.place(cargo.b,p.x,.563,p.z);advance(7)
 }
 window.gameScenarios={
   trunk(){
     stage();use('Open trunk');advance(23)
     check(lid.open&&lid.g.rotation.x>1.3,'lid hinge')
     use('Close trunk');advance(25)
     check(lid.g.rotation.x===0,'lid latch')
     bring();use('Open trunk');use('Store crate');advance(20)
     check(!lid.open&&car.load===cargo.b&&cargo.b.loadedBy===car&&!cargo.b.collisionFilterMask&&!cargo.g.visible,'secured cargo')
     a.spawn({x:car.x+2.01,z:car.z,h:0});advance(16);use('Drive wagon')
     keys.add('KeyW');advance(39);keys.clear()
     check(cargo.b.position.distanceTo(car.b.position)<1.76&&car.speed>7,'travel with load')
     a.action('Space');advance(58)
     use('Exit wagon');advance(17)
     const v=point(.84,-3.22)
     a.spawn({x:v.x,z:v.z,h:0});advance(16)
     use('Open trunk');advance(23)
     check(cargo.g.visible&&cargo.g.scale.x<.8,'show contents')
     use('Take crate');advance(15)
     check(!car.load&&!cargo.b.loadedBy&&cargo.b.collisionFilterMask===-1&&cargo.g.visible&&cargo.g.scale.x===1,'original crate returned')
   },
   suspension(){
     stage()
     a.spawn({x:car.x+2.03,z:car.z,h:0});advance(17)
     const start=car.b.position.y
     use('Drive wagon');advance(60)
     const normal=car.b.position.y
     check(car.axles===4&&normal>start+.067&&car.wheels.every(w=>w.force>0&&w.travel<-.06),'ride height '+start+' '+normal+' '+car.axles)
     const rear=car.wheels.find(w=>w.front<0),v=car.b.pointToWorldFrame(rear.axle.position)
     const tile=site.at(v.x,v.z)
     wreck.hit(tile.bodies[0],tile.max,tile.g.position);advance(22)
     check(!rear.force&&rear.travel<-.2&&car.axles<4&&car.grip<1&&car.b.position.y<normal-.012,'road contact independent')
     site.restore(tile);advance(55)
     check(car.axles===4&&car.grip===1&&Math.abs(normal-car.b.position.y)<.01,'springs settle')
   },
   damage(){
     stage();bring();use('Open trunk');use('Store crate');advance(8)
     wreck.hit(car.b,4,point(0,-1.85));advance(2)
     check(!lid.g.visible&&cars.damage.loose.some(q=>q.b.piece.kind==='trunk lid'),'physical broken lid')
     check(!cargo.b.loadedBy&&cargo.b.collisionFilterMask===-1&&cargo.g.visible&&!car.load,'spill on impact')
     check(!cars.luggage(a,players,announce),'no detached hatch prompt')
     site.restore(car.part);advance(2)
     check(lid.g.visible&&!lid.open&&!cars.damage.loose.length,'repair')
     stage();bring();use('Open trunk');use('Store crate');advance(13)
     freePlay();tick()
     check(!cargo.b.loadedBy&&!cargo.b.world&&cargo.g.visible&&!car.load,'map exit')
   }
 }
}
`)
