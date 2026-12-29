require('./browser-scenarios.cjs')(`
 $('explore').click();tick()
 const assertMap=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {site,landscape:{stops}}=bay,chartCanvas=$('townMap')
 const chart=()=>menu.show('Harbor map')
 const travel=()=>{chart();$('openTravel').click()}
 const visitStop=s=>[...$('countryStops').children].find(b=>b.dataset.stop===s.name).click()
 function touchStop(s){
   const b=chartCanvas.getBoundingClientRect()
   const clientX=b.left+(.5+s.x*.248/240)*b.width,clientY=b.top+(.5+(s.z+32)*.248/209)*b.height
   const target=document.elementFromPoint(clientX,clientY)
   assertMap(target===chartCanvas,'map marker can receive taps')
   target.dispatchEvent(new MouseEvent('click',{clientX,clientY,bubbles:true}))
 }
 function four(){
   const crew=[join(null,true),join(2),join(3)]
   assertMap(players.length===4,'four-player setup')
   return ()=>crew.forEach(leave)
 }
 window.gameScenarios={
   splitHud(){
     reset()
     const [second,,fourth]=[join(null,true),join(),join()]
     const render=renderer.render
     // Exercise the real minimaps and controls without rasterizing the 3D views.
     renderer.render=()=>{}
     try{
       fourth.spawn({x:9,z:12.5,h:0})
       frame(last)
       const prompt=shopPrompts[fourth.slot]
       assertMap(!prompt.hidden&&prompt.dataset.kind==='shop','P4 shop prompt')
       const observer=new MutationObserver(()=>{})
       for(const el of [...wanted,...shopPrompts,...radars,...document.querySelectorAll('.reticle'),$('local'),$('pov')]){
         observer.observe(el,{attributes:true,childList:true})
       }
       frame(last)
       const changes=observer.takeRecords()
       observer.disconnect()
       assertMap(!changes.length,'unchanged HUD mutated '+changes.map(r=>r.attributeName))
       leave(second);frame(last)
       assertMap(!prompt.hidden&&prompt.textContent.includes('P4')&&radars[3].hidden,'P4 prompt follows third viewport')
       leave(fourth);frame(last)
       assertMap(prompt.hidden&&radars[2].hidden,'unused slot and viewport cleared')
     }finally{
       renderer.render=render
       players.slice(1).forEach(leave)
     }
   },
   damageRadar(){
     reset()
     const tile=site.at(7,1)
     const el=document.createElement('canvas'),c=el.getContext('2d',{willReadFrequently:true})
     el.width=el.height=240
     function view(part=tile){
       c.resetTransform();bay.radar(c,false,part.g.position)
       return el.toDataURL()
     }
     const intact=view()
     tile.hp--
     assertMap(view()===intact,'a crack leaves the road intact')
     tile.hp=0
     assertMap(view()!==intact,'missing street visible on the minimap')
     const pixel=c.getImageData(120,120,1,1).data
     assertMap(pixel[0]===32&&pixel[1]===142&&pixel[2]===176,'water in the gap')
     site.restore(tile)
     assertMap(view()===intact,'the road returns immediately after repair')
     const deck=site.pieces.find(p=>p.kind==='dock'&&!p.floor)
     const ship=view(deck)
     deck.hp=0
     assertMap(view(deck)!==ship,'ship deck disappears without a road overlay')
     site.restore(deck)
     assertMap(view(deck)===ship,'ship deck returns immediately after repair')
   },
   charts(){
     reset();chart()
     assertMap(chartCanvas.dataset.view==='harbor'&&!$('key').hidden,'harbor detail at spawn')
     const harbor=chartCanvas.toDataURL()
     $('chartWorld').click()
     assertMap(chartCanvas.dataset.view==='world'&&$('key').hidden&&chartCanvas.toDataURL()!==harbor,'world chart')
     touchStop({x:0,z:-37})
     assertMap(chartCanvas.dataset.view==='harbor','harbor drilldown')
     assertMap(stops.length===8,'eight countryside stops')
     for(const stop of stops){
       $('chartWorld').click();touchStop(stop)
       assertMap(!$('travel').hidden&&$('countryStops').querySelector('.marked')?.dataset.stop===stop.name,'tap '+stop.name)
       assertMap($('countryStops').children.length===8&&$('harborStops').hidden,'countryside tab')
       const ride=bay.cars.fleet.find(k=>k.region===stop.biome)
       assertMap($('countryStops').querySelector('.marked .ride')?.textContent.startsWith(ride.name+' · '),'ride near '+stop.name)
       $('harborTab').click()
       assertMap($('countryStops').hidden&&!$('harborStops').hidden&&$('harborStops').children.length===14,'legacy stops')
       chart()
     }
     menu.show('')
   },
   moved(){
     reset()
     const k=bay.cars.fleet.find(k=>k.region==='alpine')
     k.b.position.x+=32
     travel()
     assertMap($('countryStops').querySelectorAll('.ride').length===7,'moved vehicle no longer listed')
     menu.show('');reset()
   },
   group(){
     reset()
     const leaveTeam=four()
     for(const stop of stops){
       travel()
       assertMap($('traveler').getAttribute('aria-pressed')==='true','default to all')
       visitStop(stop)
       assertMap(!paused,'blocked '+stop.name+' '+$('travelNote').textContent)
       for(let i=0;i<18;i++)tick()
       for(const p of players){
         const {x,y,z}=p.pos,h=site.height(x,z)
         assertMap(Number.isFinite(h)&&y-h>.65&&y-h<1.6&&!p.swim&&Math.hypot(x-stop.x,z-stop.z)<8,
           'landing '+stop.name+' P'+(p.slot+1)+' at '+p.pos+' terrain '+h)
         assertMap(players.every(q=>q===p||p.pos.distanceTo(q.pos)>1.3),'spacing '+stop.name)
       }
     }
     chart()
     assertMap(chartCanvas.dataset.view==='world','world overview when abroad')
     for(let i=1;i<=4;i++){
       $('chartNear').click()
       assertMap(chartCanvas.dataset.view==='near'&&$('chartNear').textContent.includes('P'+i)&&$('chartNote').textContent.includes(stops.at(-1).name),'near P'+i)
     }
     $('openTravel').click();$('harborTab').click();$('harborStops').firstElementChild.click()
     assertMap(!paused&&players.every(p=>Math.hypot(p.pos.x,p.pos.z-22)<8),'back to harbor')
     leaveTeam()
   },
   individual(){
     reset()
     const leaveTeam=four()
     for(const p of players){
       const orig=players.map(q=>q.pos.clone()),stop=stops[p.slot]
       travel();$('travelP'+(p.slot+1)).click();visitStop(stop)
       assertMap(!paused&&Math.hypot(p.pos.x-stop.x,p.pos.z-stop.z)<8,'single P'+(p.slot+1))
       assertMap(players.every((q,i)=>p===q||q.pos.almostEquals(orig[i])),'only selected player moves')
     }
     const occupied=site.occupied,orig=players.map(q=>q.pos.clone())
     let slots=3
     site.occupied=()=>--slots<0
     travel();$('travelP4').click();$('traveler').click();visitStop(stops[6])
     site.occupied=occupied
     assertMap(paused&&$('travelNote').textContent.includes('blocked')&&players.every((q,i)=>q.pos.almostEquals(orig[i])),'no partial travel if fourth blocked')
     visitStop(stops[6]);assertMap(!paused,'retry after failure')
     leaveTeam()
   }
 }
`)
