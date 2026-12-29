require('./browser-scenarios.cjs')(`
 {
   $('explore').click();tick()
   const {town,neighbors,power,site}=bay,{signals,fleet,locals}=town.streets
   const assert=(ok,why)=>{if(!ok)throw Error(why)}
   const cars=[...town.traffic,...fleet]
   // Integrate only the kinematic street bodies to inspect a complete
   // eight-minute day, then exercise the actual world step separately.
   function stepCity(dt=.1){
     town.before(dt)
     for(const k of cars)if(k.part.hp)k.b.position.addScaledVector(dt,k.b.velocity,k.b.position)
     for(const door of town.doors)door.b.position.x=door.x-door.offset
     town.update([],dt,fxPool)
   }
   window.gameScenarios={
     day(){
       reset()
       const speed=fleet.map(()=>0),crossed=new Set(),places=new Set(),states=new Set()
       const gates=signals.junctions.filter(j=>j.full)
       assert(locals.length>=34&&fleet.length>=23&&gates.length>=10,'active districts')
       assert(fleet.every(k=>k.driver.parent===k.g&&k.track.gates.every(g=>Number.isFinite(g.start))),'routed drivers')
       const previous=new Map(),moving=new Map()
       let red=0,wait=0,stops=0
       for(let i=0;i<4800;i++){
         stepCity()
         for(const j of gates){
           assert(j.xLight!==2||j.zLight===0,'conflicting greens')
           assert(!j.walk||j.xLight===0&&j.zLight===0,'vehicle in pedestrian phase')
         }
         for(const k of fleet){
           const gate=k.crossing
           if(gate&&previous.get(k)!==gate){
             const j=gate.j
             assert(!j.live||(gate.axis==='x'?j.xLight:j.zLight)===2,'red light incursion '+k.id)
             assert(j.owner===k,'two cars in a crossing')
           }
           previous.set(k,gate)
           if(k.waiting==='Signal'&&k.speed<.05)red++
           if(k.waiting==='Stop sign'&&k.speed<.05)stops++
           speed[k.id]+=k.speed/4800
         }
         for(const w of locals){
           states.add(w.activity)
           if(w.crossing&&!moving.get(w)){
             assert(w.crossing.walk&&!w.crossing.owner,'unsafe crossing '+w.name)
             crossed.add(w)
           }
           moving.set(w,w.crossing)
           if(w.waitingAt)wait++
           if(w.station?.door){
             const v=w.g.position,d=w.station.door
             assert(Math.abs(v.x-d.x)<1.42&&v.z<d.z-.64&&Math.abs(v.y-d.y)<.22,'missed the doorway')
             places.add(d.kind)
           }
         }
       }
       assert(red&&wait&&stops,'red stops, waiting pedestrians and signed junctions')
       assert(speed.every(v=>v>1.3),'gridlock '+speed)
       assert(gates.every(j=>j.pass),'all intersections used')
       assert(locals.every(w=>w.arrivals>=2&&crossed.has(w)),'complete routes '+locals.map(w=>w.arrivals))
       for(const kind of ['supermarket','diner','clinic','hardware','apartment','bookstore','bakery','school'])
         assert(places.has(kind),'inactive '+kind)
       for(const activity of ['At home','Shopping','On break','Restocking','Baking','Teaching','Serving'])
         assert(states.has(activity),'missing daily activity '+activity)
     },
     crossBoundary(){
       reset()
       // Place a pedestrian immediately in front of a driver on the other
       // side of a traffic band. The adjacent band must brake as well.
       const k=fleet.find(car=>car.track.gates.some(g=>g.axis==='x'))
       let found=false
       for(let t=0;t<k.track.length;t++){
         const v=k.track.at(t),q=k.track.at(t+2)
         if(Math.floor(v.x/20)===Math.floor(q.x/20)||Math.abs(v.z-q.z)>.01)continue
         k.travel=t;k.b.position.set(v.x,k.y+.78,v.z);k.speed=4
         locals[0].g.position.set(q.x,k.y,q.z)
         town.streets.before(1/90,1)
         assert(k.waiting==='Pedestrian'&&k.speed===0,'brake across the band boundary')
         // Moving within a band changes braking immediately. A different
         // visible pedestrian can also take over the same slot and band.
         const first=locals[0].g,second=locals[1].g
         second.visible=false
         second.position.copy(first.position)
         town.streets.before(1/90,1)
         first.position.z+=20
         town.streets.before(1/90,1)
         assert(k.waiting!=='Pedestrian','cleared lane stayed blocked')
         first.visible=false;second.visible=true
         town.streets.before(1/90,1)
         assert(k.waiting==='Pedestrian'&&k.speed===0,'same-band replacement missed')
         second.position.x+=60
         town.streets.before(1/90,1)
         assert(k.waiting!=='Pedestrian','old band still occupied')
         second.position.x=q.x
         town.streets.before(1/90,1)
         assert(k.waiting==='Pedestrian'&&k.speed===0,'return to band missed')
         found=true;break
       }
       assert(found,'test route crosses a band boundary')
     },
     outages(){
       reset();stepCity()
       const j=signals.junctions.find(q=>q.full),other=signals.junctions.find(q=>q.full&&q!==j)
       const pole=j.parts[0]
       wreck.hit(pole.bodies[0],pole.max,pole.g.position)
       for(let i=0;i<4;i++)tick()
       assert(!pole.hp&&!j.live&&other.live,'only the damaged crossing goes dark')
       site.restore(pole);tick();assert(j.live,'repair restores signal')
       const row=locals.find(w=>w.goal===w.work&&w.work.door)
       assert(row,'on-duty worker')
       const was=row.goal
       function switchGrid(part){
         const p=players[0],{x,z}=part.g.position
         p.spawn({x,z:z+1.52,h:0});tick()
         const action=power.interaction(p,fxPool,announce)
         assert(action?.label.includes('Switch'),'access breaker')
         action.use();tick()
       }
       switchGrid(power.mains)
       assert(signals.junctions.every(q=>!q.live)&&row.goal!==was,'blackout sends staff out')
       switchGrid(power.backup)
       assert(j.live&&row.goal===was,'backup brings customers and traffic signals back')
       reset();tick()
       assert(fleet.every(k=>k.part.hp&&k.b.world&&Math.abs(k.y+.78-k.b.position.y)<.08),'reset vehicles')
     },
     clinics(){
       const rescue=bay.rescue,p=players[0]
       assert(rescue.centers.length===3,'two regional clinics and original Rescue')
       for(const center of rescue.centers.slice(1)){
         reset();tick()
         const {x,z,y}=center.point
         const w=locals.find(q=>q.y===center.door.y)
         p.spawn({x,z:z+1.93,h:y-.84,yaw:0})
         w.g.position.set(x,y-.79,z+.75)
         assert(rescue.hurt(w),'stage patient')
         tick()
         const request=rescue.interaction(p)
         assert(center.beacon.visible&&request?.label.endsWith(center.name),'nearby clinic marker and instructions')
         request.use();tick()
         assert(!p.citizen&&!w.injured&&!w.custody&&!center.beacon.visible,'successful local care')
         assert(Math.abs(w.g.position.y-y)<.92,'patient above regional pavement')
       }
       reset()
     },
     neighbors(){
       reset();tick()
       const viewer=players[0],w=locals[0],v=w.g.position
       const entries=neighbors.list(0)
       assert(entries.length===town.people.length+locals.length&&entries[0].name==='Nori','all households')
       assert(entries[w.i].location.includes(w.district),'street directory')
       viewer.spawn({x:v.x+.76,z:v.z+.7,h:w.y})
       const greet=neighbors.interaction(viewer,fxPool,announce)
       assert(greet?.label.startsWith('Greet '),'greeting on a raised pavement')
       greet.use()
       for(let i=0;i<4;i++)tick()
       assert(w.sign.visible&&neighbors.list(0).some(q=>q.score>0),'local conversation')
       assert(bay.rescue.hurt(w),'injury')
       for(let i=0;i<28;i++)tick()
       const patient=bay.rescue.patients.get(w)
       assert(patient.pos.y>w.y+.32&&patient.pos.y<w.y+.61,'injured resident stays above road')
       reset()
       assert(!w.custody&&!bay.rescue.patients.size,'cleanup')
     }
   }
 }
`)
