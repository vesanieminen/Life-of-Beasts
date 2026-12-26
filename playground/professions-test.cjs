require('./browser-scenarios.cjs')(`
 import {professions,trainingGoal,jobNames} from './progress.js'
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const a=players[0],p=a.profile
 function motion(){
   keys.clear()
   a.spawn({x:0,z:bay?16:5,h:0,yaw:0})
   advance(24)
   a.running=true
   keys.add('KeyD');advance(30);keys.clear()
   const speed=a.core.velocity.x
   a.action('Space');tick()
   return {speed,jump:a.core.velocity.y}
 }
 window.gameScenarios={
   equipment(){
     const baseline=motion()
     const all=professions.flatMap(t=>t.jobs)
     check(new Set(all).size===jobNames.size&&all.length===jobNames.size&&all.every(id=>jobNames.has(id)),'profession coverage')
     for(const t of professions){
       for(let i=0;i<trainingGoal;i++){
         check(!p.equipped(t.id)&&p.training(t.id)===i,'early unlock '+t.id)
         p.earn(1,t.jobs[i%t.jobs.length])
       }
       check(p.equipped(t.id)&&!profiles[1].equipped(t.id),'equipment isolation '+t.id)
       check(loadPlayers()[0].equipped(t.id),'reload '+t.id)
     }
     const improved=motion()
     check(improved.speed>baseline.speed*1.08&&baseline.speed>6,'running speed '+baseline.speed+' to '+improved.speed)
     check(improved.jump>baseline.jump+.35&&baseline.jump>9,'spring jump '+baseline.jump+' to '+improved.jump)
     const jobs=p.stats.completed
     p.earn(100,'income')
     check(p.stats.completed===jobs,'business income counted as work')
     $('pause').click();$('showCareer').click()
     $('careerTabs').children[2].click()
     document.querySelector('#career [data-choice=professions]').click()
     for(const t of professions){
       const card=document.querySelector('#career [data-choice='+t.id+']')
       check(card.textContent.includes('Equipped'),'missing active badge '+t.name)
       card.click()
       check(t.jobs.every(id=>$('careerNote').textContent.includes(jobNames.get(id))),'missing hints '+t.name)
     }
     $('careerSeats').children[1].click()
     check(!$('careerBody').textContent.includes('Equipped'),'shared badges')
     $('panelBack').click();$('resume').click()
     freePlay()
     const pier=motion()
     check(Math.abs(pier.speed-baseline.speed)<.2,'practice speed')
     check(Math.abs(pier.jump-baseline.jump)<.2,'practice jump')
   }
 }
`)
