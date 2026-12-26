// Fixed-tick playthroughs. Use normal grab, interact, damage and driving
// controls. Skip the cross-town escape by staging the last approach.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {cars,truck,law}=bay,a=players[0],partner=join(null,true)
 const van=truck.truck.b
 function walk(p,x,z,yaw=0){p.spawn({x,z,h:0,yaw});advance(14)}
 function start(){
   keys.clear();reset();advance(18)
   check(truck.start(players,announce)&&!truck.start(players,announce),'overlapping heists')
   const before=van.position.clone()
   walk(a,before.x,before.z+1.84)
   check(van.position.distanceTo(before)>.39,'van not moving')
   keys.add('KeyQ');advance(5)
   check(a.ride?.b===van&&visit(a),'could not start cutting '+truck.prompt(a)+' '+a.pos)
 }
 function open(){
   start()
   advance(80);check(!truck.state.opened&&truck.state.cut>.6,'instant lock')
   advance(110)
   check(truck.state.opened&&visit(a)&&truck.state.carrier===a,'take gold '+truck.task)
   keys.clear();advance(3)
 }
 function bank(amount,before){
   const {x,z}=truck.target
   walk(a,x,z)
   check(visit(a)&&!truck.active,'could not stash '+truck.task+' '+a.pos)
   advance(5)
   check(players.every((p,i)=>p.profile.coins===before[i]+amount),'crew payout '+players.map((p,i)=>p.profile.coins-before[i]))
 }
 window.gameScenarios={
   solo(){
     const before=players.map(p=>p.profile.coins)
     open()
     check(!van.collisionFilterMask&&law.stars(a)===3,'heist heat or retired van')
     bank(95,before)
   },
   driver(){
     const before=players.map(p=>p.profile.coins)
     open()
     const k=cars.fleet.find(k=>k.kind==='pickup')
     walk(partner,k.x+2.01,k.z)
     check(visit(partner)&&partner.car===k,'getaway driver')
     walk(a,k.x+2.18,k.z)
     check(visit(a)&&k.passenger===a,'getaway rider');advance(4)
     check(truck.state.assisted&&law.stars(partner)>0,'driver role missing')
     check(visit(a)&&!a.car,'exit')
     bank(110,before)
   },
   theft(){
     keys.clear();reset();advance(18)
     const k=cars.fleet.find(k=>k.private),coins=a.profile.coins
     walk(a,k.x+2.01,k.z)
     check(cars.fleet.filter(k=>k.private).every(k=>Math.hypot(k.x-k.b.position.x,k.z-k.b.position.z)<.11),'obstructed spawn')
     check(!cars.use(a)&&truck.prompt(a).startsWith('Steal'),'bypassed explicit theft')
     check(visit(a)&&a.car===k&&k.stolen&&law.stars(a)>=2,'steal coupe');advance(4)
     check(!truck.active&&truck.chop,'delivery navigation')
     const {x,z}=truck.chop
     k.b.position.set(x,.56,z);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     advance(9);check(a.profile.coins===coins,'paid before exit')
     check(visit(a)&&!a.car,'exit stolen vehicle');advance(9)
     check(!k.stolen&&!truck.chop&&a.profile.coins===coins+35,'sell once '+k.b.position)
   },
   interrupt(){
     const before=a.profile.coins
     start();advance(38);keys.clear();advance(8)
     const progress=truck.state.cut;advance(26)
     check(truck.state.cut===progress,'cut without holding on')
     wreck.hit(van,99,van.position);advance(3)
     check(!truck.active&&!van.world&&a.profile.coins===before,'wrecked heist')
     reset();advance(5)
     check(van.world===world&&van.piece.hp===van.piece.max&&!van.collisionFilterMask,'van recovery')
     freePlay();check(!van.world,'van left on pier')
   }
 }
}
`)
