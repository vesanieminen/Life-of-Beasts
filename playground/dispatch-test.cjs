require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {town,events,trouble,crews,work}=bay
 const tickMany=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 function call(type){
   menu.show('Harbor map')
   $('radio').click()
   const button=document.querySelector('[data-call="'+type+'"]')
   check(button&&!button.disabled,'missing button '+type)
   button.click()
   check(!paused&&events.current?.kind===type,'dispatch '+type)
 }
 window.gameScenarios={
   radio(){
     reset()
     menu.show('Harbor map');$('radio').click();$('autoCalls').click()
     events.update(60,players,fxPool,announce)
     check(!events.current&&!events.auto,'quiet mode')
     $('autoCalls').click();menu.show('')
     events.update(60,players,fxPool,announce)
     check(events.current,'automatic event')
     reset()
     work.start('food',players)
     call('robbery');tickMany(65)
     check(town.response.kind==='robbery'&&town.response.getaway.b.world&&work.active?.id==='food','police during job')
     reset();call('crash');tickMany(42)
     check(town.response.kind==='crash'&&town.response.unit.b.world,'ambulance')
   },
   collapse(){
     reset();call('collapse')
     const panels=events.current.subject.panels
     tickMany(370)
     check(panels.some(p=>!p.hp)&&crews.pending>0,'building failed to collapse or schedule '+panels.map(p=>p.hp)+' pending '+crews.pending)
     reset();check(!crews.pending&&!events.current&&panels.every(p=>p.hp),'reset')
   },
   fire(){
     reset();call('fire')
     const stand=events.current.subject
     check(trouble.fires.has(stand),'active blaze')
     tickMany(391)
     check(!trouble.fires.has(stand)&&town.response.kind==='fire','fire call resolved')
   },
   storm(){
     reset()
     check(!events.start('storm',players,announce,'clear'),'weather lock')
     events.start('storm',players,announce,'rain')
     tickMany(8)
     sky.update(bay,'noon','cycle')
     check(scene.fog.far===70&&events.storm.flash>0,'storm front')
     events.update(26,players,fxPool,announce)
     check(!events.current,'storm clears')
     sky.update(bay,'noon','clear');check(scene.fog.far===90,'weather restored')
   }
 }
`)
