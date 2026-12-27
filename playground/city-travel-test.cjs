require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const run=n=>{while(n--)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const {site,landscape:land,maritime}=bay,city=land.city
 const chart=()=>menu.show('Harbor map')
 const canvas=$('townMap'),p=players[0]
 window.gameScenarios={
   foundations(){
     const ray=new C.RaycastResult()
     for(const lot of land.lots){
       const {x,y,z,d}=lot
       check(d>=9.6&&lot.w>=10.4,'cottage dimensions')
       check(!world.raycastClosest(V(x,y+1,z+d/2+1),V(x,y+1,z-1.6),{collisionFilterMask:1},ray),'passage into bedroom '+[x,z])
       check(world.raycastClosest(V(x+2,y+1,z+.1),V(x+2,y+1,z-1.5),{collisionFilterMask:1},ray),'room partition '+[x,z])
     }
     for(const q of city.districts){
       for(let x=q.xs[0]-6;x<=q.xs.at(-1)+6;x+=2)for(let z=q.zs[0]-6;z<=q.zs.at(-1)+6;z+=2){
         check(Math.abs(site.height(x,z)-q.y)<.00001,'level city sidewalks '+[x,z])
       }
     }
   },
   party(){
     const crew=[join(null,true),join(2),join(3)]
     check(players.length===4,'four-player setup')
     for(const stop of [...city.stops,maritime.stop]){
       const ocean=stop===maritime.stop
       chart();$(ocean?'chartOcean':'chartCity').click()
       const b=canvas.getBoundingClientRect(),scale=ocean?202/1776:.435
       const clientX=b.left+(.5+(stop.x-(ocean?0:25))*scale/240)*b.width
       const clientY=b.top+(.5+(stop.z+(ocean?32:34))*scale/209)*b.height
       check(document.elementFromPoint(clientX,clientY)===canvas,'map tap '+stop.name)
       canvas.dispatchEvent(new MouseEvent('click',{bubbles:true,clientX,clientY}))
       const choice=$('cityStops').querySelector('.marked')
       check(choice?.dataset.stop===stop.name&&!$('cityStops').hidden,'map pin '+stop.name)
       check($('cityStops').children.length===6&&$('countryStops').hidden,'city destinations')
       choice.click()
       check(!paused,'landing '+stop.name+' '+$('travelNote').textContent)
       run(24)
       for(const q of players){
         const {x,y,z}=q.pos,h=site.height(x,z)
         check(y-h>.65&&y-h<1.6&&!q.swim&&Math.hypot(x-stop.x,z-stop.z)<8,'standing at '+stop.name+' '+q.pos)
         check(players.every(other=>other===q||other.pos.distanceTo(q.pos)>1.3),'clear landing')
       }
       chart();check(canvas.dataset.view===(ocean?'ocean':'city'),'local chart at '+stop.name);menu.show('')
     }
     chart();$('openTravel').click();$('travelP2').click()
     $('cityStops').firstElementChild.click()
     check(!paused&&p.pos.z>350&&players[1].pos.x>140,'travel separately')
     crew.forEach(leave)
   },
   orchard(){
     reset();run(54)
     // Take the wagon through the join in the two street surfaces.
     const k=bay.cars.fleet.find(c=>c.region==='plaza')
     p.spawn({x:k.x+2.1,z:k.z});run(12)
     check(visit(p)&&k.driver===p,'plaza wagon')
     k.b.position.set(213,city.plaza.y+k.h/2+.03,36);k.b.aabbNeedsUpdate=true
     k.yaw=Math.PI/2;k.b.velocity.setZero();run(6)
     keys.add('KeyW');run(201);keys.clear()
     check(k.b.position.x>236&&k.axles>=2&&k.surfaceGrip>.99,'road access '+k.b.position)
     p.action('Space');run(60)
     check(Math.abs(k.speed)<.2&&visit(p),'stop in parking area')
     run(8)
     const {x,y,z}=city.hall
     p.spawn({x,z:z+24,h:y,yaw:0});run(8)
     keys.add('KeyW');run(173);keys.clear()
     check(p.pos.z<z+17&&p.pos.y>y+.64&&!p.swim,'walk through central doors '+p.pos)
   },
   parks(){
     reset();run(68)
     const cars=bay.cars.fleet.filter(k=>k.region==='city')
     check(cars.length===4,'one vehicle by each park')
     const wagon=bay.cars.fleet.find(k=>k.region==='plaza')
     for(const k of [...cars,wagon]){
       const {x,y,z}=k.b.position
       check(Math.hypot(x-k.x,z-k.z)<.1&&Math.abs(y-site.height(x,z)-k.h/2)<.15,'parked level '+k.name)
       p.spawn({x:x+2.1,z});run(12)
       check(visit(p)&&k.driver===p,'enter '+k.name+' '+p.pos+' '+interaction(p)?.label)
       check(visit(p)&&!p.car,'park '+k.name)
     }
     for(const pad of site.pieces.filter(q=>q.kind==='trampoline'&&q.g.position.y<1)){
       const {x,z}=pad.g.position
       p.spawn({x,z});run(30)
       check(p.pos.y>3,'harbor bounce '+p.pos)
     }
     const q=city.parks.find(b=>b.kind==='playground')
     p.spawn({x:q.x-3.1,h:q.y+.45,z:q.z});run(33)
     check(p.pos.y>q.y+3,'playground bounce '+p.pos)
   }
 }
}
`)
