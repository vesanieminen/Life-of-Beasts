require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {law}=bay,a=players[0]
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepLaw=(dt=.05)=>law.update(dt,players,fxPool,announce)
 const advance=t=>{for(let i=0;i<Math.round(t*20);i++)stepLaw()}
 const stand=(p,x,z)=>p.spawn({x,z,h:0,yaw:Math.PI})
 function caught(p,n=3){
   stand(p,0,20);law.report(p,n,'Alarm')
   advance(10)
   check(law.jailed(p)&&!law.stars(p)&&p.pos.z===-48,'arrest '+law.label(p))
 }
 window.gameScenarios={
   patrol(){
     reset()
     const b=join(null,true)
     stand(a,0,20);stand(b,22,17)
     law.report(a,1,'Alarm');law.report(b,3,'Truck');law.report(a,1,'Theft')
     check(law.stars(a)===2&&law.stars(b)===3&&law.label(b).includes('Truck'),'separate wanted levels')
     const cop=law.units[0],distance=cop.b.position.distanceTo(a.pos)
     advance(2)
     check(cop.b.position.distanceTo(a.pos)<distance-4&&cop.glow.visible,'tracking spotlight')
     advance(9)
     check(law.jailed(a)&&law.jailed(b)&&a.pos.distanceTo(b.pos)>1.4,'separate jail cells')
     advance(23)
     check(!law.jailed(a)&&a.pos.z> -43&&!law.stars(a)&&law.jailed(b),'timed release')
     leave(b);check(!law.jailed(b)&&!law.label(b),'slot cleanup')
   },
   escape(){
     reset();caught(a)
     const code=law.label(a).split('Press ')[1].split(' → ')
     const tap=letter=>{
       const p=law.jail.pads.find(t=>t.letter===letter)
       stand(a,p.x,p.z);check(visit(a),'press '+letter)
     }
     tap(code[1]);check(law.label(a).includes(code.join(' → ')),'wrong button')
     for(const letter of code)tap(letter)
     stand(a,31,-44.3)
     check(visit(a)&&law.jail.open,'open jail gate')
     keys.add('KeyW')
     for(let i=0;i<95;i++)tick()
     keys.clear()
     check(a.pos.z> -42.5&&!law.jailed(a)&&law.stars(a)===2,'walked out '+a.pos+' '+law.label(a))
   },
   helper(){
     reset();caught(a)
     const b=join(null,true)
     stand(b,34.4,-42.25)
     check(visit(b)&&law.jail.open,'outside release lever')
     stand(a,31,-42);stepLaw()
     check(!law.jailed(a)&&law.stars(a)===2&&!law.stars(b),'helper and fugitive')
     const unit=law.units[0]
     wreck.hit(unit.b,unit.part.max,unit.b.position);wreck.flush(activeProps,players,bay.broken)
     stepLaw();check(!unit.g.visible&&law.label(a).includes('Backup'),'disabled patrol')
     advance(4.1);check(unit.g.visible&&unit.b.world===world,'reinforcements')
     leave(b);reset();check(!law.stars(a)&&unit.b.position.y< -80&&!unit.glow.visible,'rebuild reset')
   },
   evasion(){
     reset()
     stand(a,-18,8);law.report(a,1,'Alarm');advance(13)
     check(!law.stars(a)&&!law.jailed(a),'solid roof blocks searchlight '+law.label(a))
     stand(a,-27,-13);law.report(a,3,'Bag');advance(5)
     check(!law.jailed(a),'reaction time')
     // A runner can still deliver a loaded bag despite a 2.5 second
     // delay directly under the searchlight.
     a.core.velocity.z=6.7
     while(a.pos.z<33){
       a.pos.z+=6.7*.05;stepLaw()
       check(!law.jailed(a),'escape while carrying cash')
     }
     law.leave(a);check(!law.stars(a)&&law.units[0].b.position.y< -80,'leaving clears chaser')
   }
 }
`)
