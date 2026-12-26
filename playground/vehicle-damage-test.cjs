// Feed impacts through the real damage queue. Use normal movement and
// interaction controls, staging only the drive to the service pad.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {cars}=bay,a=players[0],parts=cars.damage.loose
 function start(kind){
   keys.clear();reset()
   const k=cars.fleet.find(k=>k.kind===kind)
   a.spawn({x:k.x+1.93,z:k.z,h:0,yaw:Math.PI/2});advance(23)
   check(visit(a)&&a.car===k,'board '+kind);advance(2)
   return k
 }
 function strike(k,n,x,z){
   wreck.hit(k.b,n,k.b.pointToWorldFrame(V(x,.19,z)));advance(2)
 }
 window.gameScenarios={
   dent(){
     const k=start('pickup'),geo=k.shell.children[0].geometry
     const positions=geo.attributes.position.array,base=positions.slice(),count=world.bodies.length
     strike(k,3,1,.62)
     const door=parts[0],changed=positions.some((n,i)=>n!==base[i])
     check(changed&&door?.b.piece.kind==='vehicle door'&&door.b.world&&!k.doors[1].g.visible,'crumple and door loss')
     const before=door.b.position.clone();advance(18)
     check(door.b.position.distanceTo(before)>.3&&door.b.angularVelocity.length()>.1,'door has no momentum')
     strike(k,3,1,1.3)
     const wheel=parts.find(o=>o.b.piece.kind==='wheel')
     check(wheel&&k.missing===1&&k.wheels.filter(w=>!w.axle.visible).length===1,'wheel loss')
     k.b.position.set(58,k.h/2+.011,0);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true;k.yaw=Math.PI/2
     advance(3);keys.add('KeyW');advance(66);keys.clear()
     check(k.speed>4&&k.speed<k.maxSpeed*.74&&Math.abs(k.yaw-Math.PI/2)>.045,'damaged handling '+k.speed)
     k.b.position.set(18.35,.581,-5.9);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     advance(127)
     check(!k.missing&&!k.drag&&positions.every((n,i)=>n===base[i]),'garage did not fix deformation')
     check(k.doors.every(d=>d.g.visible)&&k.wheels.every(w=>w.axle.visible)&&!parts.length,'replacement parts')
     check(!door.b.world&&!wheel.b.world&&world.bodies.length===count,'leaked parts')
   },
   clear(){
     const k=start('kart')
     strike(k,4,-.79,.65)
     check(parts.length===2,'damage stages')
     const panel=parts[0]
     wreck.hit(panel.b,2,panel.b.position);advance(3)
     check(!panel.b.world&&parts.length===1,'break debris')
     wreck.hit(k.b,k.part.max,k.b.position);advance(3)
     check(!parts.length&&!k.b.world,'destroy vehicle')
     reset();advance(16)
     check(!k.missing&&!k.original&&k.part.hp===k.part.max,'reset deformation')
     strike(k,4,.72,.74);const wheel=parts[1]
     freePlay()
     check(!wheel.b.world&&!parts.length&&!k.b.world,'pier teardown')
     freePlay(-1)
   },
   grip(){
     const k=start('kart'),b=join(null,true)
     b.spawn({x:k.x+1.78,z:k.z,h:0,yaw:Math.PI/2});advance(17)
     keys.add('KeyW');advance(11);keys.add('KeyJ');advance(4)
     check(b.ride?.b===k.b&&!b.car,'missed passing kart '+b.pos)
     keys.add('KeyD');advance(38)
     check(b.ride?.b===k.b&&b.pos.distanceTo(k.b.position)<2.33&&Math.abs(b.face-Math.PI*1.5)>.15,'lost grip on turn')
     b.action('Space');advance(2);keys.clear()
     check(!b.ride&&b.core.velocity.y>5&&Math.hypot(b.core.velocity.x,b.core.velocity.z)>1.5,'exit momentum')
     leave(b)
   },
   wall(){
     const k=start('kart'),b=join(null,true)
     b.spawn({x:k.x+1.86,z:k.z,h:0,yaw:Math.PI/2});advance(19)
     const wall=body(0,k.x+1.19,1,k.z,.128,2,2)
     keys.add('KeyJ');advance(9)
     check(!b.ride,'grip through wall')
     world.removeBody(wall);advance(3)
     check(b.ride?.b===k.b,'grab after removing barrier')
     keys.clear();advance(3);check(!b.ride,'release grip')
     leave(b)
   }
 }
}
`)
