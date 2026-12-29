require('./browser-scenarios.cjs')(`
 const check=(v,m)=>{if(!v)throw Error(m)}
 const pad={index:0,connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
 navigator.getGamepads=()=>[pad]
 let time=0
 const tap=i=>{
   pad.buttons[i].pressed=true;poll(time+=24)
   pad.buttons[i].pressed=false;poll(time+=24)
 }
 const active=()=>document.activeElement
 function find(id){
   const el=$(id)
   for(let i=0;i<60&&active()!==el;i++)tap(13)
   check(el&&active()===el,'control not reached '+id+' / '+active().id)
 }
 const choose=id=>{find(id);tap(0)}
 window.gameScenarios={
   nickname(){
     choose('homeSettings');choose('showSaves');choose('profileName')
     check($('letterPad').open,'pad keyboard opens')
     tap(0);tap(15);tap(0);tap(15);tap(0);tap(2);tap(3)
     check(!$('letterPad').open&&profiles[0].nickname==='AB'&&loadPlayers()[0].nickname==='AB','save AB')
     tap(0);tap(2);tap(1)
     check(profiles[0].nickname==='AB'&&$('profileName').value==='AB','discard unsaved edits')
     tap(1);find('music')
     const before=+$('music').value
     tap(14);check(+$('music').value===before-5,'range')
     tap(1)
   },
   harbor(){
     choose('explore');tick()
     pad.buttons[12].pressed=true
     for(let i=0;i<14;i++)poll(time+=50)
     pad.buttons[12].pressed=false;poll(time+=20)
     check(active().id==='panelBack','holding the map button does not move focus')
     tap(13);check(active().id==='skipJob','map focus')
     tap(12);check(!$('atlas').hidden&&active().id==='panelBack','navigate back up')
     choose('gearOpen');check(active().tagName==='SELECT','gear select')
     tap(15);check(players[0].tool==='grapple','gear selection')
     tap(1);choose('showHeists');choose('bankJob')
     check(!paused&&bay.bank.active,'start bank job')
     tap(9);choose('showMap');choose('showHeists');choose('stopHeist')
     check(!bay.bank.active,'cancel')
     tap(1);check(!$('pauseActions').hidden,'map returns to pause')
     choose('showCareer')
     for(let i=0;i<4;i++)tap(5)
     check($('careerTabs').lastElementChild.getAttribute('aria-pressed')==='true','shoulder tabs')
     tap(4);tap(1);choose('toMenu')
   },
   setup(){
     choose('playMatch')
     choose('mayhemPreset')
     check($('preset').value==='mayhem'&&!$('decks').disabled,'gamepad selects Mayhem')
     tap(14);tap(0)
     check($('preset').value==='standard'&&$('decks').disabled,'gamepad returns to Standard')
     tap(5);check(active().id==='sport','switch to local games')
     pad.buttons[15].pressed=true;poll(time+=20)
     const afterTap=$('sport').value
     poll(time+=510);poll(time+=180);poll(time+=180)
     check($('sport').value===afterTap,'single press across slow frames')
     pad.buttons[15].pressed=false;poll(time+=20)
     pad.axes[0]=1;poll(time+=20)
     const first=$('sport').value
     for(let i=0;i<8;i++)poll(time+=50)
     check($('sport').value===first,'initial delay')
     poll(time+=20);check($('sport').value!==first,'hold to repeat')
     const repeated=$('sport').value
     poll(time+=60);poll(time+=60);check($('sport').value===repeated,'repeat delay')
     poll(time+=10);check($('sport').value!==repeated,'second repeat')
     pad.axes[0]=0;poll(time+=20)
     for(let i=0;i<16&&$('sport').value!=='giant';i++)tap(15)
     find('seeker')
     tap(15);tap(3)
     check(!paused&&match.mode==='giant'&&match.local.giant.cpu,'role and quick start')
   }
 }
`)
