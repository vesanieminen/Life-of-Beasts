import {inkOn} from './catalog.js'
import {shiftsMenu} from './shifts-menu.js'
import {directory} from './people.js'
import {directions,namePad} from './pad-menu.js'
import {heistMenu} from './heists.js'
import {eventMenu} from './dispatch.js'
import {travelMenu} from './travel.js'
import {contractBoard} from './contract-board.js'
const $=id=>document.getElementById(id)
export function makeMenu({announce,getBay,getPlayers,career,renderer,wardrobe,trophies,keyboard,saves,previewArena,enter,pause,rebuild,recall,map,toggleArrows}){
 const home=$('home'),panel=document.querySelector('aside'),setup=$('setup')
 const article=panel.querySelector('article')
 let screen='',parent='',dirty=true,focus=null,shopper=null
 const arrows=directions(),letters=namePad(select)
 const guide=document.createElement('div')
 guide.id='padGuide';guide.hidden=true;document.body.append(guide)
 const hideGuide=()=>{guide.hidden=true;focus?.classList.remove('padFocus')}
 document.addEventListener('pointerdown',hideGuide,true)
 document.addEventListener('keydown',hideGuide,true)
 const trail=new Map()
 function guideText(){
   if(setup.open)return 'LB / RB  ·  Switch games      Y  ·  Start      B  ·  Back'
   if(screen==='My Bay')return 'LB / RB  ·  Tabs      A  ·  Choose      B  ·  Back'
   if(screen==='Controls')return '↑ ↓  ·  Scroll      B  ·  Back'
   return '↑ ↓  ·  Move      ← →  ·  Change      A  ·  Choose      B  ·  Back'
 }
 const atHome=()=>!home.hidden
 const open=()=>atHome()||!!screen||setup.open
 const scope=()=>setup.open?setup:screen?panel:home
 function select(el,pad=false){
   focus?.classList.remove('padFocus')
   focus=el
   if(!el)return document.activeElement?.blur()
   el.focus({preventScroll:true})
   if(pad){
     el.classList.add('padFocus')
     const host=setup.open?setup:document.body
     if(guide.parentNode!==host)host.append(guide)
     guide.hidden=letters.open||!open()
     const text=guideText()
     if(guide.textContent!==text)guide.textContent=text
   }
   el.scrollIntoView({block:'nearest'})
 }
 function options(){
   return [...scope().querySelectorAll('button,input,select')].filter(e=>!e.disabled&&e.getClientRects().length)
 }
 function show(name,previous='',buyer=null,slot){
   if(letters.open)letters.close()
   if(!previous&&name&&parent===name)previous=trail.get(name)||''
   if(previous&&previous===screen)trail.set(previous,parent)
   if(!name){trail.clear();guide.hidden=true}
   keyboard.close();saves.close()
   shopper=buyer
   parent=previous;screen=name
   panel.hidden=!name
   $('heading').textContent=name==='Harbor map'?'Harbor map & jobs':name
   $('panelBack').textContent=shopper?'Leave':name==='Wardrobe'?'Done':name==='Harbor map'&&!previous?'Resume play':'Back'
   $('pauseActions').hidden=name!=='Paused'
   $('guide').hidden=name!=='Controls'
   trophies.show(name==='Trophies')
   career?.show(name==='My Bay',slot)
   contracts(name==='Contracts')
   travel(name==='Travel')
   people(name==='People')
   shifts(name==='Careers')
   radio(name==='Bay radio')
   heists(name==='Heists')
   $('kit').hidden=name!=='Gear'
   if(name==='Gear'){
     $('toolList').replaceChildren(...getPlayers().map(p=>{
       const label=document.createElement('label'),pick=document.createElement('select')
       label.textContent=p.profile.label
       for(const [id,title] of [['','Empty hands'],['grapple','Grappling hook'],['parachute','Parachute'],['winch','Rope winch'],['builder','Construction kit']])
         pick.add(new Option(title,id))
       pick.value=p.tool||''
       pick.onchange=()=>p.tool=pick.value
       label.append(pick)
       return label
     }))
   }
   $('options').hidden=name!=='Settings'
   $('roster').hidden=name!=='Local players'
   $('wardrobe').hidden=!shopper&&name!=='Wardrobe'
   if(!$('wardrobe').hidden)wardrobe.open(shopper,getPlayers())
   $('atlas').hidden=name!=='Harbor map'
   if(name==='Harbor map')map($('townMap'))
   $('panelBack').hidden=!name||name==='Paused'
   pause(!!name)
   article.scrollTop=0
   select(null)
   if(shopper)$('department').focus({preventScroll:true})
   else if(name==='Wardrobe')guide.hidden=true
   else if(name==='Harbor map')$('panelBack').focus({preventScroll:true})
   else if(name&&name!=='Controls')options()[0]?.focus({preventScroll:true})
 }
 function back(){
   if(keyboard.back()||saves.back())return
   if(setup.open){setup.close();pause(false);return}
   if(screen)show(parent,trail.get(parent)||'')
 }
 function start(mode){
   if(setup.open)setup.close()
   home.hidden=true;document.body.classList.remove('home')
   show('')
   enter(mode)
 }
 function main(){
   home.hidden=false;document.body.classList.add('home')
   show('');dirty=true
 }
 function matches(){
   pause(true);setup.showModal();previewArena()
   select($('sportOptions').hidden?$('level'):$('sport'))
 }
 $('playMatch').onclick=$('match').onclick=matches
 setup.oncancel=e=>{e.preventDefault();back()}
 $('cancel').onclick=back
 $('begin').onclick=()=>start('match')
 $('explore').onclick=()=>start('world')
 $('playPier').onclick=$('practice').onclick=()=>start('pier')
 $('resume').onclick=$('panelBack').onclick=back
 $('toMenu').onclick=main
 $('rebuild').onclick=()=>{rebuild();back()}
 $('recall').onclick=()=>{recall();back()}
 $('gearOpen').onclick=()=>show('Gear','Harbor map')
 $('useGear').onclick=()=>show('')
 $('pause').onclick=()=>show('Paused')
 $('homeHelp').onclick=$('help').onclick=()=>show('Controls')
 if(career){
   $('showCareer').onclick=()=>show('My Bay','Paused')
   $('homeCareer').onclick=()=>show('My Bay','Settings')
 }
 $('homeTrophies').onclick=()=>show('Trophies')
 $('showTrophies').onclick=()=>show('Trophies','Paused')
 $('homeWardrobe').onclick=()=>show('Wardrobe')
 $('showWardrobe').onclick=()=>show('Wardrobe','Paused')
 $('homeSettings').onclick=()=>show('Settings')
 $('localNote').onclick=()=>show('Local players')
 $('arrows').onclick=toggleArrows
 function roster(players){
   const joined=players.some(p=>p.arrows)
   $('arrows').hidden=!joined&&players.length===4
   $('arrows').textContent=joined?'Remove arrow player':'Add arrow player'
   $('seats').replaceChildren(...players.map(p=>{
     const row=document.createElement('div')
     row.style.backgroundColor=p.color;row.style.color=inkOn(p.color)
     row.textContent=(p.profile.label||'P'+(p.slot+1))+' · '+(p.arrows?'Arrows':p.controller===null?'Keyboard / touch':'Gamepad '+(p.controller+1))
     return row
   }))
   $('count').textContent=players.length===1&&players[0].controller===null?'1–4 local players':
     players.length+' / 4 players joined'
 }
 $('showGuide').onclick=()=>show('Controls','Paused')
 $('showOptions').onclick=()=>show('Settings','Paused')
 $('showMap').onclick=()=>show('Harbor map','Paused')
 $('skipJob').onclick=()=>map($('townMap'),'next')
 $('toggleJob').onclick=()=>map($('townMap'),'toggle')
 $('job').onclick=()=>show('Harbor map')
 function muteLabel(){
   const muted=$('sound').getAttribute('aria-pressed')==='true'
   $('gameMute').textContent=muted?'Enable sound':'Mute sound'
   $('gameMute').setAttribute('aria-pressed',String(muted))
 }
 $('gameMute').onclick=()=>{$('sound').click();muteLabel()}
 $('sound').addEventListener('click',muteLabel);muteLabel()
 const speed=$('sensitivity'),shadows=$('shadows'),daylight=$('daylight'),weather=$('weather')
 try{
   const saved=JSON.parse(localStorage.getItem('bay-settings'))
   if(saved){
     if(saved.speed!=null)speed.value=saved.speed
     shadows.checked=saved.shadows!==false
     for(const select of [daylight,weather])
       if([...select.options].some(o=>o.value===saved[select.id]))select.value=saved[select.id]
   }
 }catch{}
 function apply(){
   renderer.shadowMap.enabled=shadows.checked
   dirty=true
   try{localStorage.setItem('bay-settings',JSON.stringify({speed:speed.value,shadows:shadows.checked,daylight:daylight.value,weather:weather.value}))}catch{}
 }
 daylight.onchange=weather.onchange=shadows.oninput=speed.oninput=apply;apply()
 function navigate(direction,pad){
   const list=options(),i=list.indexOf(document.activeElement)
   if(!list.length)return
   if(screen==='Controls'&&article.scrollHeight>article.clientHeight){
     article.scrollTop+=direction*article.clientHeight*.65
     if(article.scrollTop+article.clientHeight>=article.scrollHeight-2)select($('panelBack'),pad)
     return
   }
   select(list[(i<0?(direction>0?0:list.length-1):(i+list.length+direction)%list.length)],pad)
 }
 function activate(el,pad=false){
   el?.click()
   // Let a keyboard or pad confirm the highlighted item directly. Moving
   // through the other previews on the way to checkout changes the selection.
   if(shopper&&el?.parentElement===$('merch')&&!$('checkout').disabled)select($('checkout'),pad)
 }
 function key(e){
   if(letters.open||e.target?.id==='profileName')return true
   if(!open())return false
   const k=e.code
   if(k==='Digit2'&&canJoin()&&!setup.open){
     if(!e.repeat){
       toggleArrows()
       if(screen==='Wardrobe')wardrobe.sync(getPlayers())
     }
   }else if(k==='Escape'||k==='KeyH'||k==='Tab'&&screen==='Harbor map'){
     if(!e.repeat){
       if(screen||setup.open)back()
       else if(k==='KeyH')show('Controls')
     }
   }else if(screen==='Wardrobe'&&k!=='Tab'){
     const key=keyboard.code(k)
     const players=getPlayers(),primary=players.find(p=>p.slot===0)
     const second=players.find(p=>p.arrows)
     // Keyboard ownership follows the same bindings as movement. A solo
     // keyboard can also use the arrow shortcuts until another seat joins.
     const arrows=key.startsWith('Arrow')||key==='Enter'
     const p=arrows?second||(players.length===1&&primary?.controller===null?primary:null):primary
     const dx=Number(key==='KeyD'||key==='ArrowRight')-Number(key==='KeyA'||key==='ArrowLeft')
     const dy=Number(key==='KeyS'||key==='ArrowDown')-Number(key==='KeyW'||key==='ArrowUp')
     if(dx||dy)wardrobe.move(p,dx,dy)
     else if(!e.repeat&&(key==='Space'||key==='Enter')){
       if(e.target===$('panelBack'))back()
       else if(e.target?.closest?.('.fittingCard')?.dataset.slot===String(p?.slot))e.target.click()
       else wardrobe.move(p,1,0)
     }
   }else if(k==='Tab')navigate(e.shiftKey?-1:1,false)
   else if(shopper&&(k==='ArrowLeft'||k==='ArrowRight')){
     const dx=k==='ArrowLeft'?-1:1
     if(!wardrobe.step(document.activeElement,dx))navigate(dx,false)
   }
   else if((k==='ArrowDown'||k==='ArrowUp')&&e.target.tagName!=='SELECT')navigate(k==='ArrowDown'?1:-1,false)
   else if(k==='Enter'||k==='Space'){
     if(e.target.tagName==='SELECT')return true
     if(!e.repeat)activate(options().includes(document.activeElement)?document.activeElement:options()[0])
   }else return true
   e.preventDefault();return true
 }
 function pad(i,buttons,prev,sticks,now=performance.now()){
   const pressed=n=>buttons[n]&&!prev[n]
   const [dx,dy]=arrows(i,buttons,sticks,now,prev)
   if(letters.open){letters.pad(pressed,dx,dy);return}
   // Do not inspect layout every rendered frame while the controller rests.
   if(!dx&&!dy&&![0,1,2,3,4,5,9].some(pressed))return
   if(screen==='Wardrobe'){
     const players=getPlayers(),p=players.find(p=>p.controller===i)
     if(!p)return
     if(pressed(1)&&p===players[0])return back()
     const action=pressed(2)?'clearLook':pressed(3)?'shuffleLook':pressed(4)||pressed(5)?'turnLook':null
     wardrobe.move(p,dx||Number(pressed(0)),dy,action)
     return
   }
   function highlight(){
     if(!open()){guide.hidden=true;return}
     const list=options()
     if(list.includes(document.activeElement))select(document.activeElement,true)
     else if(!atHome()||screen||setup.open)select(list[0],true)
   }
   if(pressed(1)||pressed(9)&&screen==='Paused'){back();highlight();return}
   if(setup.open&&pressed(3)){$('begin').click();return}
   const tab=pressed(4)?-1:pressed(5)?1:0
   if(tab&&setup.open){$('localGames').click();highlight();return}
   if(tab&&screen==='My Bay'){
     const list=[...$('careerTabs').children],index=list.findIndex(b=>b.getAttribute('aria-pressed')==='true')
     const b=list[(index+list.length+tab)%list.length]
     b.click();select(b,true);return
   }
   if(dy){navigate(dy,true);return}
   const list=options(),el=list.includes(document.activeElement)?document.activeElement:list[0]
   if(!el)return
   if(dx){
     if(shopper&&wardrobe.step(el,dx)){highlight();return}
     if(el.tagName==='SELECT'){
       for(let j=0;j<el.length;j++){
         el.selectedIndex=(el.selectedIndex+el.length+dx)%el.length
         if(!el.selectedOptions[0].disabled)break
       }
       el.dispatchEvent(new Event('change'))
       select(el,true)
     }else if(el.type==='range'){
       const unit=el.step?Number(el.step):5
       el.value=Number(el.value)+dx*unit;el.dispatchEvent(new Event('input'))
       select(el,true)
     }else navigate(dx,true)
     return
   }
   if(pressed(0)){
     if(el===$('profileName'))return letters.start()
     if(el.tagName==='SELECT'||el.type==='range')navigate(1,true)
     else{activate(el,true);highlight()}
   }
 }
 const shifts=shiftsMenu({getBay,getPlayers,show,announce})
 const people=directory({getPlayers,getBay,show})
 const heists=heistMenu({getBay,getPlayers,show,announce})
 const radio=eventMenu({getBay,getPlayers,show,announce,weather:()=>weather.value})
 const travel=travelMenu(getBay,getPlayers,show)
 const contracts=contractBoard(getBay,getPlayers,show)
 const canJoin=()=>screen==='Wardrobe'||atHome()&&(!screen||screen==='Local players')
 main()
 return {atHome,open,show,key,pad,roster,
   shop(p){show('Bay Threads','',p)},get shopper(){return shopper},
   get daylight(){return daylight.value},get weather(){return weather.value},
   get speed(){return speed.value/100},
   canJoin,get dressing(){return screen==='Wardrobe'},
   redraw(){dirty=true},
   draw(fn){if(dirty&&screen!=='Wardrobe'){fn(renderer,innerWidth/innerHeight);dirty=false}}
 }
}
