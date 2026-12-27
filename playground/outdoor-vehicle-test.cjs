// Fixed-tick tests with the actual heightfield, local vehicle garage,
// cargo constraints, landing checks and swimmer controls.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const {site,cars,seaLife}=bay,p=players[0]
 const advance=n=>{while(n--)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const ground=v=>site.height(v.x,v.z),stand=(x,z)=>p.spawn({x,z,yaw:0})
 function drive(id,x,z){
   keys.clear();reset()
   stand(x,z);advance(20)
   if(!p.profile.ownsVehicle(id)){
     p.profile.earn(500)
     check(p.profile.purchase('vehicles',id),'license '+id)
   }
   const answer=cars.recall(p,id)
   check(answer.includes('nearby'),answer)
   const k=cars.fleet.find(k=>k.kind===id&&Math.abs(k.b.position.x-x)<9)
   check(k?.b.position.y>3,'recalled at wrong altitude')
   stand(k.b.position.x+2.06,k.b.position.z);advance(41)
   check(visit(p)&&k.driver===p,'board '+id+' '+p.pos+' '+k.b.position+' '+cars.prompt(p))
   return k
 }
 window.gameScenarios={
   climb(){
     const k=drive('pickup',4,-143),v=k.b.position
     const freight=bay.cargo.find(o=>o.x===25).b
     freight.position.set(v.x,site.height(v.x,v.z+2.9)+.58,v.z+2.9)
     freight.aabbNeedsUpdate=true;freight.wakeUp()
     p.action('KeyT');advance(5)
     check(k.load===freight,'load on incline '+freight.position+' '+v)
     const start=v.clone()
     keys.add('KeyW');advance(169);keys.clear()
     check(v.z<start.z-14&&v.y>start.y+2.3&&k.axles>=2,'uphill drive '+start+' to '+v+' / '+k.axles)
     check(Math.abs(k.g.quaternion.z)>.02,'chassis pitch')
     p.action('Space');advance(62)
     p.action('KeyT');advance(8)
     check(!k.load&&freight.position.y>ground(freight.position)+.28,'hill unload '+freight.position)
     check(visit(p)&&!p.car,'park '+v+' '+k.b.velocity)
     advance(21)
     check(p.pos.y>ground(p.pos)+.6&&visit(p)&&p.car===k,'reboard '+p.pos+' '+v)
     keys.add('KeyS');advance(87);keys.clear()
     check(k.speed< -4&&k.ground&&k.axles>=2,'reverse downhill '+v+' '+k.b.velocity+' '+k.axles)
   },
   fly(){
     const k=drive('helicopter',40,-306),v=k.b.position
     p.action('KeyT');advance(185)
     check(k.airborne&&v.y>ground(v)+9,'mountain takeoff '+v)
     p.action('KeyT');advance(243)
     check(!k.airborne&&k.ground&&Math.abs(v.y-ground(v)-k.h/2)<.3,'high landing '+v)
     check(visit(p)&&!p.car&&p.pos.y>ground(p.pos)+.73,'disembark '+p.pos)
     advance(27)
     check(visit(p)&&p.car===k,'return to cockpit')
     p.action('KeyT');advance(5)
     v.set(64,site.height(64,-223)+10,-223)
     k.b.velocity.set(0,0,-14);k.b.aabbNeedsUpdate=true
     keys.add('KeyW')
     for(let i=0;i<220;i++){
       tick()
       check(k.airborne&&v.y>ground(v)+4,'climb over high ridge '+v)
     }
     keys.clear()
     check(v.z< -253&&v.y>41,'mountain overflight '+v)
   },
   river(){
     keys.clear();reset()
     const k=cars.fleet.find(c=>c.water),v=k.b.position
     stand(25.8,k.z);advance(24)
     check(visit(p)&&k.driver===p,'boat')
     v.set(-68,-.38,128);k.b.aabbNeedsUpdate=true
     keys.add('KeyW');advance(118);keys.clear()
     seaLife.pose(4)
     check(v.z>139&&Math.abs(v.y+.38)<.09&&seaLife.wake.count>4,'pass under bridge '+v)
     v.set(-68,-.38,120);k.yaw=Math.PI/2;k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     keys.add('KeyW');advance(109);keys.clear()
     check(v.x> -64&&ground(v)==null&&Math.abs(k.speed)<.5,'stop at the bank '+v)
     keys.add('KeyS');advance(45);keys.clear()
     check(v.x< -63,'reverse off the bank '+v)
     v.set(386,-.38,310);k.yaw=0;k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     keys.add('KeyW');advance(59);keys.clear()
     check(v.z>313&&Math.abs(v.y+.38)<.09,'outer sea '+v)
     p.action('KeyT');advance(6)
     check(Math.abs(v.z-k.z)<.1,'return to dock')
     p.spawn({x:-68,z:136,h:-2.2});advance(8)
     check(p.swim,'swim below bridge '+p.pos)
     p.spawn({x:384,z:320,h:-2.2});advance(7)
     keys.add('KeyG');advance(55);keys.clear()
     check(p.swim&&p.pos.y< -2.35,'dive offshore '+p.pos)
   }
 }
}
`)
