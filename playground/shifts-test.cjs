require('./browser-scenarios.cjs')(`
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-->0)tick()}
 const {shifts,cars}=bay,p=players[0]
 function begin(id){
   check(shifts.start(id,p,players,announce),'start '+id)
   stepN(2)
   check(shifts.active?.id===id,'invalid first target for '+id)
 }
 function clock(dt){shifts.update(players,dt,fxPool,announce)}
 function complete(id,partner){
   const before=p.profile.coins,n=p.profile.shifts(id)
   begin(id)
   const {rank,steps}=shifts.state
   let actor=p,actions=0
   while(shifts.active&&actions++<40){
     const s=shifts.state,{step,target}=s
     actor=partner&&s.stage%2?partner:p
     let tries=100
     while((!s.green||s.flash>.26)&&--tries)clock(.04)
     const side=s.side===1?-1:1
     const {x,z}=target
     const spawn=step.water?{x:Math.min(3.2,Math.max(-3.2,x)),z:Math.min(35.25,z)}:{x:x+side*1.1,z:z+.14}
     actor.spawn({...spawn,h:0});stepN(2);bay.pose(players)
     const act=shifts.interaction(actor,fxPool,announce)
     check(act&&tries,'inaccessible '+[id,s.stage,actor.pos,target,interaction(actor)?.label])
     check(visit(actor),'action unavailable '+id)
   }
   check(p.profile.coins===before+30+10*rank&&p.profile.shifts(id)===n+1,'unpaid '+[id,rank,actions,shifts.task])
   return steps.length
 }
 window.gameScenarios={
   field(){
     for(const id of ['firefighter','farmer','paramedic','mechanic','police','fisher','builder','criminal']){
       reset();complete(id)
     }
   },
   rank(){
     reset()
     if(!p.profile.shifts('builder'))complete('builder')
     const b=join(null,true),c=join(2)
     check(complete('builder',b)===3,'rank two')
     check(b.profile.shifts('builder')===1&&!c.profile.shifts('builder'),'contributions')
     leave(b);leave(c)
     complete('builder')
     check(complete('builder')===4,'rank three')
   },
   expert(){
     for(const id of ['firefighter','mechanic','police','farmer','paramedic','fisher','criminal']){
       reset()
       while(p.profile.rank(id)<3)p.profile.payShift(id,0)
       check(complete(id)>=4,'expected longer route for '+id)
     }
   },
   failure(){
     reset()
     const before=p.profile.coins,prior=bay.jobs.active
     begin('police')
     check(!shifts.start('builder',p,players,announce),'two simultaneous shifts')
     clock(180)
     check(!shifts.active&&p.profile.coins===before&&bay.jobs.active===prior,'expiry')
     begin('police');rebuild(true)
     check(!shifts.active&&p.profile.coins===before,'rebuild')
   },
   vehicles(){
     for(const id of ['driver','pilot']){
       reset()
       const before=p.profile.coins
       begin(id)
       const k=id==='pilot'?cars.fleet.find(k=>k.kind==='plane'):cars.fleet[0]
       function scan(){
         const {x,z}=shifts.target
         p.spawn({x:x-.5,z:z+1,h:0});stepN(3);check(visit(p),'scan')
       }
       scan()
       p.spawn({x:k.x,z:k.z+(k.air?-2.1:2.01),h:0});stepN(24)
       check(visit(p)&&p.car===k,'board '+id)
       if(k.air){p.action('KeyT');stepN(128);check(k.airborne,'flight')}
       for(let i=0;i<2;i++){
         const {x,z}=shifts.target
         p.place(k.b,x,k.air?13:k.h/2,z)
         stepN(16)
       }
       if(k.air){
         check(shifts.state.step.vehicle==='land','approach')
         p.place(k.b,k.x,13,k.z)
         check(shifts.active,'airborne')
         p.place(k.b,74,13,-37)
         p.action('KeyT');stepN(320)
       }else{
         check(shifts.state.work,'both stops')
         cars.release(p);scan()
       }
       check(!shifts.active&&p.profile.coins===before+40,id+' payout '+[shifts.task,p.pos])
     }
   }
 }
`)
