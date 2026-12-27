// Skip cross-island travel while keeping the real fixed-step controls,
// tools, crew payouts and the approach to each work site under test.
require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {work,cars,east}=bay,pilot=players[0],partner=join(null,true)
 let wallets
 function begin(id){
   keys.clear();reset();advance(22)
   wallets=players.map(p=>p.profile.coins+p.profile.bonus(id))
   check(work.start(id,players),'start '+id)
   return work.state
 }
 function approach(x,z){
   pilot.spawn({x,z,h:0});advance(21)
 }
 function board(k){
   if(Math.abs(Math.cos(k.yaw))<.5)approach(k.x,k.z+2.17)
   else approach(k.x+2.07,k.z)
   check(visit(pilot)&&k.driver===pilot&&pilot.car===k,'board '+k.kind+' '+work.task)
   advance(3)
 }
 function stage(k,x,z,y=k.h/2+.011){
   k.b.position.set(x,y,z);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true;k.b.wakeUp()
 }
 function use(n=3){pilot.action('KeyT');advance(n)}
 function paid(amount){
   advance(20)
   check(!work.active&&players.every((p,i)=>p.profile.coins===wallets[i]+amount),
     'Payout '+players.map((p,i)=>p.profile.coins-wallets[i])+' '+work.task)
 }
 window.gameScenarios={
   parking(){
     keys.clear();reset();advance(45)
     for(const k of cars.fleet.filter(k=>k.region==='east'||k.kind==='airliner')){
       const v=k.b.position
       check(k.b.world&&k.ground&&Math.hypot(v.x-k.x,v.z-k.z)<.06&&Math.abs(v.y-k.h/2)<.07,k.kind+' parking obstructed '+v)
     }
     board(cars.fleet.find(k=>k.kind==='ambulance'))
   },
   freight(){
     keys.clear();reset();advance(20)
     const k=cars.fleet.find(k=>k.kind==='pickup'&&k.region==='east'),q=bay.cargo.find(o=>o.b.teamLoad).b
     board(k)
     q.position.set(k.x,.54,k.z+3.01);q.velocity.setZero();q.aabbNeedsUpdate=true;q.wakeUp()
     use(3)
     check(!k.load&&!q.loadedBy&&q.collisionFilterMask,'team load fitted in pickup')
   },
   garbage(){
     const s=begin('garbage'),k=s.car
     board(k)
     for(const [i,point] of s.bins.entries()){
       if(i){stage(k,point.x,point.z+3.1);advance(6)}
       use(36);check(s.collecting&&s.count===i,'missing compaction '+i+' '+k.b.position)
       use(72);check(!s.collecting&&s.count===i+1,'double compact')
     }
     stage(k,85.7,12.4);paid(45)
   },
   ambulance(){
     const s=begin('ambulance'),k=s.car,{x,z}=s.patient
     stage(k,x+2.38,z);approach(x,z)
     check(visit(pilot)&&s.porter===pilot,'lift at '+x+' '+z);advance(2)
     check(visit(pilot)&&s.onboard,'load '+work.task+' '+k.b.position);advance(3)
     check(visit(pilot)&&pilot.car===k,'board ambulance');advance(5)
     stage(k,63.86,14.58);advance(7)
     check(visit(pilot)&&!pilot.car,'exit');advance(4)
     check(visit(pilot)&&s.porter===pilot,'unload '+pilot.pos);advance(4)
     check(visit(pilot)&&s.complete,'check in '+pilot.pos)
     paid(75)
   },
   demolition(){
     const s=begin('demolition'),k=s.car
     approach(87.8,-4.05);check(visit(pilot),'start wrecking ball');advance(166)
     check(s.swept,'no wall collapse '+work.task)
     board(k);use(26)
     check(k.working,'lower blade')
     stage(k,74.6,-5.66);advance(6)
     keys.add('KeyW');advance(92);keys.clear()
     check(s.count>0,'unbroken barrier '+k.b.position+' '+work.task)
     paid(65)
   },
   tow(){
     const s=begin('tow'),k=s.car,q=s.customer
     board(k);use()
     check(q.reserved&&q.towedBy===k&&s.attached,'nothing hooked')
     keys.add('KeyW');advance(62);keys.clear();pilot.action('Space');advance(50)
     check(q.b.position.z<10.5,'trailer did not roll')
     const {x,z}=s.destination
     stage(k,x,z-4.9);stage(q,x,z);advance(8);use()
     check(!q.towedBy&&!q.reserved,'trailer not released '+work.task)
     paid(50)
   },
   farm(){
     const s=begin('farm'),k=s.car
     board(k);use(20);keys.add('KeyW');advance(222);keys.clear()
     check(s.count===s.total,'corn harvest '+s.count+' / '+s.total+' '+k.b.position)
     stage(k,64,33.5);paid(40)
   },
   mail(){
     const s=begin('mail'),k=s.car
     board(k);use(205)
     check(k.airborne&&k.b.position.y>5,'plane takeoff')
     use();check(!s.drop,'parcel released off course')
     stage(k,s.destination.x,s.destination.z,13.4);use()
     check(s.drop&&work.active,'no parachute')
     advance(133);paid(65)
   },
   landing(){
     const k=begin('animals').car
     board(k);use(95)
     check(k.airborne&&k.actionName==='Winch','mission uses aircraft action')
     pilot.action('Dash');advance(2)
     check(k.landing&&pilot.car===k,'landing without leaving the job aircraft')
     pilot.action('Dash');advance(2)
     check(!k.landing&&pilot.car===k,'go around')
     check(visit(pilot)&&!pilot.car,'exit without waiting for landing during rescue')
   },
   animals(){
     const s=begin('animals'),k=s.car
     board(k);use(95);stage(k,s.sheep.x,s.sheep.z,10);use(97)
     check(s.slung,'rescue winch '+work.task)
     stage(k,68.48,37.91,10);use(98);paid(70)
   },
   paint(){
     const s=begin('farm'),k=s.car,p=pilot.profile
     p.earn(1000)
     check(p.purchase('vehicles','tractor')&&p.repaint('tractor',3,2),'license and select rally paint')
     board(k)
     check(k.finish?.style==='rally'&&k.paint===p.paint('tractor').color&&k.palette&&k.shell.children.some(m=>m.material?.map===k.palette),'paint on entry')
     p.repaint('tractor',0,0);cars.paint(pilot,'tractor')
     check(k.finish===null&&k.paint===k.factory,'restore factory colors')
     check(visit(pilot)&&!pilot.car,'return tractor')
     work.off();approach(62,-5)
     p.repaint('tractor',4,1)
     check(cars.recall(pilot,'tractor').includes('parked')&&k.finish?.style==='stripe','paint on recall')
   },
   cancel(){
     const s=begin('tow'),k=s.car
     board(k);use()
     work.off();advance(5)
     check(!s.customer.towedBy&&!s.customer.reserved&&!k.job,'uncleared tow')
     check(east.crops.length>30&&cars.fleet.filter(k=>k.region==='east').length>=8,'missing east fleet')
     paid(0)
   }
 }
}
`)
