require('./browser-scenarios.cjs')(`
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const p=players[0],{bank,truck,law}=bay
 const board=()=>{menu.show('Harbor map');$('showHeists').click()}
 window.gameScenarios={
   board(){
     reset()
     bay.work.start('food',players)
     board();check($('bankJob').disabled&&$('truckJob').disabled,'active contract protected')
     bay.work.off();board()
     $('bankJob').click();tick()
     check(!paused&&bay.caper===bank&&bay.job===bank.task&&bay.distance(p)>10,'bank target')
     board()
     check($('truckJob').disabled&&!$('bankJob').disabled&&$('pickWork').disabled,'one active job')
     $('stopHeist').click()
     check(!bay.caper&&!$('pickWork').disabled&&!bank.bag.b.world,'end heist releases cargo')
     board();$('truckJob').click();tick()
     check(bay.caper===truck&&truck.target&&truck.task&&Number.isFinite(bay.distance(p)),'truck marker')
     board();$('stopHeist').click()
     check(!bay.caper&&!$('skipJob').disabled,'end route')
     menu.show('')
   },
   wanted(){
     reset()
     const b=join(null,true)
     law.report(b,2,'Test pursuit')
     tick()
     check(!law.stars(p)&&law.stars(b)===2,'individual stars')
     frame(0)
     check(wanted[0].hidden&&!wanted[1].hidden&&wanted[1].textContent,'wanted HUD')
     menu.show('Harbor map');$('openTravel').click()
     const v=b.pos.clone()
     $('travel').querySelectorAll('button')[1].click()
     check(paused&&v.almostEquals(b.pos)&&$('travel').textContent.includes('police'),'travel locked')
     menu.show('')
     leave(b)
     check(!law.stars(b),'departing player cleared')
     freePlay()
     frame(0)
     check(wanted.every(node=>node.hidden),'pier reset')
   }
 }
`)
