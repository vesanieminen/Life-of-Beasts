// Fixed-tick browser integration. Place players at the start of each route,
// then use their normal input, physics and context-sensitive interactions.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const {work,town,jobs}=bay,a=players[0]
 function stand(p,x,z){
   p.spawn({x,z,h:0})
   p.look(Math.atan2(x,z)/(.006*menu.speed),0)
   p.turnWith(p,Math.PI-p.face)
 }
 const start=()=>{keys.clear();reset();a.running=false}
 window.gameScenarios={
   town(){
     start()
     const d=town.doors[0],npc=town.people[0].g,old=npc.position.x
     stand(a,d.x,d.z+1.53);advance(24)
     check(town.doors.length===17&&visit(a)&&d.open,'open cottage')
     advance(48)
     check(d.b.position.x<d.x-2&&d.bounds.max.x<d.x-1,'door collider and camera blocker')
     keys.add('KeyW');advance(55);keys.clear();advance(14)
     check(a.pos.z<d.z-.65&&visit(a)&&!d.open,'inside cottage '+a.pos)
     advance(45)
     check(Math.abs(d.b.position.x-d.x)<.01&&npc.position.x<old-1,'close door and walking pedestrian')
     const bus=town.traffic[0]
     check(bus.b.position.x>bus.x+3,'bus movement')
     town.before(10)
     bus.b.position.x=-6.75;bus.speed=0
     town.before(step)
     check(town.light===0&&bus.b.velocity.length()===0,'traffic stops at red')
     town.before(10)
     check(town.light===2&&bus.b.velocity.x>0,'traffic restarts')
   },
   incidents(){
     start()
     const seen=new Set(),active=jobs.active
     for(let i=0;i<3;i++){
       for(let j=0;j<90&&!work.offer;j++)work.update(players,1,fxPool,announce)
       check(work.offer&&work.incident&&!work.active&&jobs.active===active,'incoming call without interruption')
       const {id}=work.offer
       seen.add(id)
       const spot=work.incident.clone()
       if(!i){
         work.update(players,56,fxPool,announce)
         check(!work.offer&&!work.incident,'call expires')
       }else{
         stand(a,spot.x,spot.z)
         check(visit(a)&&work.active?.id===id&&!jobs.active&&!work.offer,'accept on foot '+id)
         check(work.target.distanceTo(spot)<.01,'offer retains its location')
         work.off()
         check(jobs.active===active,'resume after incident')
       }
     }
     check(seen.size===3,'event rotation')
   },
   fish(){
     start()
     const money=a.profile.coins
     menu.show('Harbor map');$('pickWork').click()
     check($('contracts').querySelector('[data-id=move]').disabled,'no solo sofa job')
     $('contracts').querySelector('[data-id=fish]').click()
     check(!paused&&work.active?.id==='fish'&&!jobs.active,'start from board')
     stand(a,0,34);advance(23)
     check(visit(a)&&a.fishing,'cast')
     advance(10);visit(a)
     check(!a.fishing&&!work.state.catch.length,'early pull')
     visit(a);advance(535)
     check(!a.fishing&&!work.state.catch.length,'lost bite')
     visit(a)
     for(let j=0;j<365&&work.task!=='Reel now!';j++)tick()
     check(visit(a)&&work.state.catch.length===1,'caught fish')
     const total=money+35+work.state.value
     stand(a,-19.5,-5.05);advance(28)
     check(visit(a)&&!work.active&&a.profile.coins===total,'fish market')
     check(!visit(a)||a.profile.coins===total,'no repeat pay')
     work.start('food',players)
     bay.selectJob('toggle')
     check(!work.active&&jobs.active,'resume featured jobs from a contract')
   },
   move(){
     start()
     const b=join(null,true),{movers,seat}=work.works
     const money=a.profile.coins,other=b.profile.coins
     function setUp(){
       check(work.start('move',players),'two-person move')
       stand(a,10.6,24.7);stand(b,15.4,24.7);advance(22)
       check(visit(a)&&movers.size===1,'left end')
       advance(25)
       check(Math.abs(seat.position.x-13)<.1,'cannot carry solo')
       check(visit(b)&&movers.size===2,'right end')
     }
     setUp()
     keys.add('KeyD');keys.add('ArrowRight')
     for(let i=0;i<320&&work.active;i++)tick()
     keys.clear()
     check(!work.active&&a.profile.coins===money+65&&b.profile.coins===other+65,'carry and pay '+a.pos+' '+b.pos+' '+seat.position+' '+work.task)
     check(!movers.size&&!a.moving&&!b.moving,'grips released')
     setUp();leave(b);advance(2)
     check(!b.moving&&movers.size===1,'disconnect releases grip')
     work.off()
     check(!a.moving&&!movers.size&&seat.collisionFilterMask===-1,'cancel cleanup')
   },
   puppyStops(){
     start()
     // The incidents scenario can consume one or more stops from this
     // shuffle. Cover a full bag even if the first draw is mid-rotation.
     const stops=new Set()
     let last
     for(let i=0;i<7;i++){
       work.start('pet',players,true)
       const v=work.incident
       const id=v.x+','+v.z
       check(id!==last,'no repeat across refill')
       last=id;stops.add(id)
       stand(a,v.x,v.z)
       check(interaction(a)?.label==='Join Lost pup'&&visit(a)&&work.active?.id==='pet','join at '+v.toArray())
       work.off()
     }
     check(stops.size===4,'every pup location')
   },
   pet(){
     start()
     const payout=a.profile.coins+30+a.profile.bonus('pet')
     work.start('pet',players)
     const v=work.puppy.position
     stand(a,v.x,v.z);advance(2)
     check(work.state.leader===a,'pup follows')
     // Follow a walkable path over the main crossing, avoiding random traffic.
     for(const [x,z] of [[2,v.z],[2,-6.6]]){
       for(let j=0;j<400&&work.active;j++){
         const dx=x-a.pos.x,dz=z-a.pos.z
         if(Math.hypot(dx,dz)<.1)break
         a.setPad([],[Math.abs(dx)>.1?Math.sign(dx):0,Math.abs(dz)>.1?Math.sign(dz):0])
         tick()
       }
     }
     a.setPad([],[]);advance(35)
     check(!work.active&&a.profile.coins===payout,'return puppy '+v.toArray()+' '+a.pos+' '+work.task)
   },
   crash(){
     start()
     const payout=a.profile.coins+35+a.profile.bonus('crash')
     work.start('crash',players)
     const pos=work.driver.position,dir=pos.z>0?1:-1
     stand(a,pos.x+.5,pos.z);advance(22)
     check(visit(a)&&work.state.helped,'assist driver')
     stand(a,pos.x-2,pos.z-.86-1.6*dir)
     for(let j=0;j<260&&work.active;j++){
       a.setPad([],[0,dir*.34]);tick()
     }
     a.setPad([],[])
     check(!work.active&&a.profile.coins===payout,'push to shoulder '+a.pos+' '+work.task)
   },
   traverse(){
     for(const type of ['roll','slide']){
       start();stand(a,0,25);advance(25)
       a.running=type==='slide'
       keys.add('KeyW');keys.add('KeyG');advance(5)
       check(a.motion?.type===type&&a.core.shapeOffsets[2].y<.1,type+' posture')
       keys.delete('KeyW');advance(82);keys.clear()
       check(!a.motion&&!a.disabled&&a.pos.z<22&&a.core.shapeOffsets[2].y===.81,type+' release '+a.pos)
     }
     start();stand(a,-15,12.25);advance(25)
     keys.add('KeyW');keys.add('KeyQ');keys.add('KeyE');advance(46)
     check(a.climbing&&a.disabled&&a.pos.y>2.56,'climb wall '+a.pos)
     advance(130)
     check(a.pos.y>4.65&&a.pos.z<11.55,'onto roof '+a.pos)
     keys.clear()
     start();stand(a,0,15.7);advance(25)
     a.running=true;keys.add('KeyS');a.action('Space');advance(1)
     check(!a.motion&&a.core.velocity.z>0,'never auto-vault behind yourself')
     start();stand(a,0,15.7);advance(25)
     keys.add('KeyW');a.running=true;a.action('Space');advance(3)
     check(a.motion?.type==='vault','vault low parcel '+a.pos)
     advance(86);keys.clear()
     check(a.pos.z<12&&a.pos.y>.68&&!a.limp,'vault landing '+a.pos)
   },
   ride(){
     start()
     const bus=town.traffic[0].b
     stand(a,-10,.13);advance(17)
     keys.add('KeyQ');advance(4)
     check(a.ride?.b===bus,'grab bus '+a.pos+' '+bus.position)
     const x=a.pos.x
     advance(116)
     check(a.ride?.b===bus&&a.pos.x>x+3&&Math.abs(a.pos.x-bus.position.x)<1,'stay on bus '+a.pos+' '+bus.position)
     a.action('Space');advance(5);keys.clear()
     check(!a.ride&&a.core.velocity.y>5,'jump off bus')
   },
   hang(){
     start()
     // Jump inside a cottage and catch the underside of its ceiling.
     stand(a,-18,9);advance(25);a.action('Space');advance(15)
     keys.add('KeyE');advance(39)
     check(a.ride?.overhead&&a.pos.y>2.1,'hold ceiling '+a.pos)
     keys.clear();advance(62)
     check(!a.ride&&a.pos.y<1.1,'release ceiling')
   },
   launch(){
     start()
     const b=join(null,true)
     stand(a,0,25);stand(b,0,23.72);advance(22)
     keys.add('KeyQ');keys.add('KeyE');advance(35)
     check(a.captive===b&&a.lift,'lift before launch')
     a.action('KeyV');advance(4);keys.clear()
     check(!b.holder&&!a.captive&&b.core.velocity.y>7,'partner boost '+b.core.velocity)
     advance(37)
     check(b.pos.y>4,'partner rises '+b.pos)
     leave(b)
   }
 }
`)
