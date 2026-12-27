// Feed real keyboard events and concurrent Gamepad API samples through the
// menu, including a non-contiguous roster and a live disconnect while paused.
require('./browser-scenarios.cjs')(`
{
 const pads=Array.from({length:4},()=>({connected:true,axes:[],buttons:Array.from({length:17},()=>({pressed:false}))}))
 navigator.getGamepads=()=>pads
 let time=0
 const check=(v,m)=>{if(!v)throw Error(m)}
 const press=code=>{
   for(const action of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(action,{code}))
 }
 const input=(...buttons)=>{
   buttons.forEach((key,i)=>{if(key!=null)pads[i].buttons[key].pressed=true})
   poll(time+=16)
   for(const pad of pads)for(const button of pad.buttons)button.pressed=false
   poll(time+=16)
 }
 const card=i=>$('dressSeats').querySelector('[data-slot="'+i+'"]')
 const active=i=>card(i).querySelector('.current').dataset.category
 const count=n=>check($('dressSeats').children.length===n,'expected '+n+' human seats')
 window.gameScenarios={
   controllers(){
     $('homeWardrobe').click()
     input(9,9,9,9);count(4)
     input(null,13,12,13)
     input(null,null,null,13)
     input(15,15,14,15)
     check(profiles[0].look[1]===1&&profiles[1].look[0]===1&&profiles[2].color===12&&profiles[3].look[1]===1,'four pad edits in one poll')
     check(!profiles[1].look[1]&&!profiles[2].look[0]&&!profiles[3].look[0],'independent pad selection')
     input(null,2)
     check(!profiles[1].look[0]&&profiles[0].look[0]===1&&profiles[2].color===12,'pad reset is private')
     input(2,null,2,2)
     for(const pad of pads)pad.connected=false
     input();count(1)
     check(players[0].slot===0&&players[0].controller===null,'restore keyboard after all pads disconnect')
     for(const pad of pads)pad.connected=true
     press('Escape')
   },
   independent(){
     $('homeWardrobe').click()
     count(1)
     input(15,0,13)
     check(profiles[0].look[0]===0&&active(0)==='costume','unjoined pads ignored')
     press('KeyD');press('Digit2');count(2)
     press('ArrowDown');press('ArrowRight')
     check(profiles[0].look[1]===1&&profiles[1].look[0]===1&&!profiles[1].look[1],'separate keyboards')
     input(9,9);count(4)
     input(12,13,15);input(14,15,0)
     check(active(0)==='costume'&&active(1)==='hat'&&active(2)==='color'&&active(3)==='hat','separate cursors')
     check(profiles[2].color===12&&!profiles[2].look[0]&&profiles[3].look[0]===1&&!profiles[3].color,'simultaneous pad changes')
     press('KeyW');press('KeyA')
     check(players[0].color==='#9752ab'&&players[1].color==='#32cedd','skin-based colors')
     for(const p of players){
       const swatch=p.scene.getObjectByName('skin').material.color.getHexString()
       check(p.color==='#'+swatch&&card(p.slot).style.getPropertyValue('--seat')===p.color,'matching chip and rig '+p.slot)
     }
     const saved=loadPlayers()
     for(const p of players)check(p.profile.color===saved[p.slot].color&&String(p.profile.look)===String(saved[p.slot].look),'saved separately')
     pads[0].connected=false;input()
     count(3)
     check(!card(2)&&active(3)==='hat','remove only lost pad')
     input(null,15)
     check(profiles[3].look[0]===2&&!profiles[2].look[0],'P4 keeps ownership')
     press('Escape')
   },
   paused(){
     $('playPier').click();tick();frame(last)
     menu.show('Wardrobe','Paused')
     count(3)
     pads[0].connected=true;input(9)
     count(4)
     check(card(2).querySelector('[data-category=color] strong').textContent==='Plum','own saved color on rejoin')
     input(13,12);input(15,15)
     check(profiles[2].look[0]===1&&profiles[3].color===1,'paused edits')
     pads[1].connected=false;input()
     count(3)
     check(!card(3),'disconnect while paused')
     press('Digit2');count(2)
     press('Escape');press('Escape');tick();frame(last+17)
     for(const [i,p] of players.entries())check($('slot'+i).style.getPropertyValue('--seat')===p.color,'split HUD follows skin')
     menu.show('Wardrobe','Paused');count(2)
     $('clearLook').click()
     check(players[0].color==='#ffbd18'&&players[1].color==='#9752ab','independent reset')
   }
 }
}
`)
