// Port junction in the real world, with the same interaction path as F/N.
// Walk both cargo legs with movement input and let the full train run.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {shifts}=bay,{train}=shifts,{engine,coach}=train,a=players[0]
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const advance=n=>{while(n--)tick()}
 const begin=()=>{
   reset()
   check(shifts.start('train',a,players,announce),'start train')
   check(shifts.active?.id==='train'&&train.role==='mechanic','initial role')
 }
 function stand(p){
   const {x,z}=train.target
   p.spawn({x,z,h:0,yaw:0});advance(8)
 }
 function action(p,stage,move=true){
   check(shifts.active&&train.stage===stage,'wrong stage '+[stage,train.stage,notice])
   if(move)stand(p)
   const op=train.interaction(p,fxPool,announce)
   check(op&&visit(p),'cannot interact '+[stage,p.pos,train.target.x,train.target.z,notice])
 }
 function carry(p,stage,right){
   action(p,stage)
   advance(1);bay.pose(players)
   check(train.carrier===p&&p.gearHands,'not carrying')
   const key=p.arrows?right?'ArrowRight':'ArrowLeft':right?'KeyD':'KeyA'
   keys.add(key)
   for(let i=0;i<241&&train.target.distanceTo(p.pos)>1.21;i++)tick()
   keys.clear()
   check(train.carrier===p&&train.target.distanceTo(p.pos)<1.36,'cargo route '+[p.pos,stage,notice])
   action(p,stage+1,false)
   check(!train.carrier&&!p.gearHands,'load not delivered')
 }
 function finish(b){
   const before=[a,b].map(p=>p.profile.snapshot())
   begin()
   action(a,0)
   advance(71)
   check(engine.b.velocity.x< -6&&engine.b.position.x<65&&coach.b.position.x>engine.b.position.x,'moving train')
   advance(194)
   check(engine.b.position.z> -88&&engine.b.quaternion.x<-.14&&train.fires.every(f=>f.g.visible),'no wreck '+notice)
   action(b,2);action(b,3);advance(21);bay.pose(players)
   check(shifts.state.aim===train.fires[0].g.position&&shifts.state.flash>0&&b.gearHands,'aimed nozzle')
   advance(52)
   check(!train.fires[0].g.visible&&train.fires[1].g.visible,'wrong fire')
   action(b,4);advance(74)
   check(train.role==='paramedic'&&!train.fires[1].g.visible,'fire still lit')
   carry(b,5,true);carry(a,7,false)
   for(let i=0;i<3;i++){action(a,9,!i);advance(29)}
   check(Math.abs(engine.b.quaternion.x)<.001,'not rerouted')
   action(a,10);advance(264)
   check(!shifts.active&&engine.b.position.x>68&&engine.b.velocity.length()===0,'not parked')
   for(const [i,p] of [a,b].entries()){
     check(p.profile.coins===before[i].coins+90&&p.profile.shifts('train')===(before[i].shifts.train||0)+1,'wrong award')
   }
   check(a.profile.shifts('mechanic')===(before[0].shifts.mechanic||0)+1&&
     b.profile.shifts('paramedic')===(before[1].shifts.paramedic||0)+1&&
     b.profile.shifts('firefighter')===(before[1].shifts.firefighter||0)+1,'role credit')
 }
 window.gameScenarios={
   solo(){finish(a)},
   coop(){const b=join(null,true);finish(b);leave(b)},
   interrupted(){
     begin();action(a,0)
     // Advance the clock only to the end of the arrival cut across the road.
     shifts.update(players,2.9,fxPool,announce)
     action(a,2);action(a,3)
     a.spawn({x:57.7,z:-84.97,h:0});advance(3)
     check(train.stage===3&&!train.aim&&train.fires.every(f=>f.g.visible),'leaving spray zone')
     action(a,3);shifts.update(players,.78,fxPool,announce)
     action(a,4);shifts.update(players,.78,fxPool,announce)
     action(a,5);advance(2)
     a.fall(.16);advance(4)
     check(!train.carrier&&!a.gearHands&&train.stage===5,'dropped guard')
     action(a,5);advance(2);shifts.off()
     check(!train.carrier&&!a.gearHands&&!train.guard.visible,'release on abort')
   },
   damage(){
     begin();action(a,0);advance(45)
     const before=a.profile.coins
     wreck.hit(engine.b,99,engine.b.position);advance(2)
     check(!engine.part.hp&&!engine.b.world&&!shifts.active&&!train.guard.visible&&a.profile.coins===before,'destruction')
     check(shifts.start('train',a,players,announce),'restart');advance(2)
     check(engine.b.world&&engine.part.hp&&shifts.active,'replacement train '+notice)
     shifts.off();begin();action(a,0);advance(43);shifts.off()
     check(engine.b.position.x>68&&!engine.b.velocity.length()&&!train.spare.visible,'cancel movement')
     freePlay();tick()
     check(!engine.b.world&&!coach.b.world,'teardown')
   }
 }
`)
