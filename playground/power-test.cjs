require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {power,trade,trouble,downtown}=bay,a=players[0]
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n--)tick()}
 function go(part){
   const {x,z}=part.g.position
   a.spawn({x,z:z+1.52,h:0});stepN(2)
 }
 function flip(part){
   go(part)
   check(interaction(a)?.label.includes('Switch')&&visit(a),'switch '+part.g.position.toArray()+' got '+interaction(a)?.label)
   stepN(2)
 }
 window.gameScenarios={
   circuits(){
     reset()
     check(trade.open('market')&&power.live(),'initial mains')
     flip(power.shops)
     check(!trade.open('market')&&power.powered(),'independent feeds')
     flip(power.shops);flip(power.lifts)
     const lift=downtown.towers[0]
     a.spawn({x:lift.x,z:lift.z,h:0});stepN(4)
     check(interaction(a)?.label.includes('No power')&&visit(a)&&lift.target===0,'offline lift')
     flip(power.lifts);flip(power.mains)
     check(!trade.open('market')&&!power.live()&&!power.powered(),'blackout')
     flip(power.backup)
     check(trade.open('market')&&power.powered(),'generator')
     wreck.hit(power.backup.bodies[0],6,power.backup.g.position);stepN(3)
     check(!power.live(),'generator destroyed')
     rebuild(true);check(power.live()&&power.powered(),'rebuild')
   },
   sparks(){
     reset()
     menu.show('Harbor map');$('radio').click();document.querySelector('[data-call=fault]').click()
     check(!paused&&bay.events.current?.kind==='fault'&&!power.live(),'live fault dispatch')
     const first=power.timbers[1],second=power.timbers[2]
     check(first.frame&&trouble.fires.has(first.part),'shutter on fire')
     stepN(235)
     check(trouble.fires.has(second.part)&&first.frame.hp<first.frame.max,'spread across alley '+JSON.stringify([first.frame.hp,first.part.hp,second.part.hp,trouble.fires.size,bay.events.current?.response.status]))
     go(second.part)
     check(visit(a)&&!trouble.fires.has(second.part),'soak second shutter')
     flip(power.mains);check(power.live(),'power restored')
     reset();check(!trouble.fires.size,'clear')
   }
 }
`)
