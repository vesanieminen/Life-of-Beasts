require('./browser-scenarios.cjs')(`
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-->0)tick()}
 const {venues:v}=bay,a=players[0]
 function go(part){
   const {x,z}=part.g.position
   a.spawn({x,z:z+1.79,h:0});stepN(2)
 }
 function use(msg){
   check(interaction(a)?.label.includes(msg)&&visit(a),'expected '+msg+' got '+interaction(a)?.label+' '+a.pos)
 }
 window.gameScenarios={
   shops(){
     reset()
     const b=join(null,true)
     go(v.market);use('groceries');check(!v.data[0].basket,'insufficient funds')
     a.profile.earn(10)
     use('groceries');use('Deliver')
     check(a.profile.coins===7&&v.data[0].basket&&!v.data[1].basket,'individual purchases')
     go(v.diner);use('Supply')
     check(a.profile.coins===19&&!v.data[0].basket,'delivery paid once')
     use('lunch');check(v.data[0].food===60&&a.profile.coins===15,'diner boost')
     go(v.clinic);use('checkup')
     check(a.guard===15&&b.guard===0,'checkup')
     leave(b)
   },
   game(){
     reset()
     go(v.arcade)
     const balance=a.profile.coins
     use('Hit center')
     check(v.data[0].round===0,'miss')
     for(let i=0;i<3;i++){
       let limit=105
       while((!v.arcade.g.children[2].visible||v.data[0].wait>0)&&limit-->0)tick()
       check(limit>0,'center flashes');use('Hit center')
     }
     check(a.profile.coins===balance+8&&v.data[0].wait>0,'prize')
   },
   people(){
     reset()
     const b=join(null,true);stepN(5)
     menu.show('Harbor map');$('peopleOpen').click()
     check($('personName').length>=11&&$('viewer').length===2,'people menu')
     $('viewer').value='1';$('viewer').onchange()
     $('personName').selectedIndex=2;$('personName').onchange()
     const data=bay.neighbors.list(1)[2]
     check($('resident').textContent.includes(data.name)&&$('lives').textContent===data.home,'player two views neighbor')
     $('follow').click();bay.pose(players)
     check(bay.venues.pin===2&&!$('atlas').hidden,'map marker')
     $('peopleOpen').click();$('follow').click()
     check(bay.venues.pin===-1,'clear marker')
     $('radio').click();$('injury').click()
     check(!paused&&bay.rescue.patients.size>0,'manual rescue')
     leave(b)
   }
 }
`)
