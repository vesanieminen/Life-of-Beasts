// The convoy can skip the long drive between districts. Boarding, seat
// ownership, brake checks, forks, crane and nozzle all run through gameplay.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const {work,cars}=bay,pilot=players[0],partner=join(null,true)
 const wallets=()=>players.map(p=>p.profile.coins)
 const base=id=>players.map(p=>p.profile.coins+p.profile.bonus(id))
 function begin(id,kind){
   keys.clear();reset()
   check(work.start(id,players),'start '+id)
   const k=cars.fleet.find(k=>k.kind===kind)
   pilot.spawn({x:k.x+(kind==='fire'?-2.03:2.03),z:k.z,h:0})
   advance(24)
   check(visit(pilot)&&k.driver===pilot&&pilot.car===k,'board '+kind+' '+work.task)
   advance(2)
   return k
 }
 function setLocation(k,x,z,speed=0){
   k.b.position.set(x,k.h/2+.01,z)
   k.b.velocity.set(0,0,speed);k.b.aabbNeedsUpdate=true
   advance(5)
 }
 function paid(before,amount,id){
   advance(30)
   check(!work.active&&wallets().every((v,i)=>v===before[i]+amount),
     id+' incorrect payout '+wallets()+' ('+work.task+')')
 }
 window.gameScenarios={
   food(){
     const before=base('food'),k=begin('food','scooter')
     check(!work.state.rider,'order before Market')
     setLocation(k,-15.27,-4.18,7)
     check(!work.state.rider,'moving scooter accepted an order')
     pilot.action('Space');advance(30)
     check(work.state.rider===pilot,'Market pickup '+work.task)
     const {x,z}=work.state.destination
     setLocation(k,x===25?x+1.25:x,z< -20?z+1.1:z,5)
     check(work.active,'moving scooter paid')
     pilot.action('Space');advance(30)
     paid(before,55,'pizza tip')
   },
   build(){
     const before=base('build'),k=begin('build','forklift'),{pad,control}=work.works
     keys.add('KeyW');advance(23);keys.clear()
     pilot.action('Space');advance(32)
     pilot.action('KeyT');advance(48)
     const load=k.load
     check(load&&load.loadedBy===k&&load.position.y>2,'lift construction crate')
     setLocation(k,pad.x-.29,pad.z-1.89)
     check(work.target===pad,'scored while still attached')
     pilot.action('KeyT');advance(30)
     check(!load.loadedBy&&work.target===control,'stage under crane '+work.task+' '+load.position)
     check(visit(pilot)&&!pilot.car,'forklift exit')
     pilot.spawn({x:control.x,z:control.z-1.36,h:0});advance(26)
     check(visit(pilot)&&load.loadedBy,'crane control')
     advance(120);check(load.position.y>5&&work.active,'crane lift')
     advance(242)
     check(!load.loadedBy&&load.collisionFilterMask===-1,'crane released crate')
     paid(before,55,'crane')
   },
   rescue(){
     const before=base('rescue'),k=begin('rescue','fire'),fires=work.fires.filter(f=>f.g.visible)
     const {x,z}=fires[1].g.position
     setLocation(k,x,z< -15?z-4.25:z+4.08)
     for(const f of fires){
       if(!f.g.visible)continue
       const base=k.b.pointToWorldFrame(k.turret.position)
       const target=f.g.position
       const yaw=Math.atan2(target.x-base.x,target.z-base.z)
       pilot.look((k.aim-yaw)/(.006*menu.speed),0)
       pilot.action('KeyT');advance(48)
       check(!f.g.visible,'hose failed at '+target.toArray()+' from '+base+' to '+k.spray?.end)
     }
     paid(before,60,'fire brigade')
   }
 }
`)
