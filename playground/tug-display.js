import {tugChoices} from './tug-challenges.js'

const styles=`
.tugPrompt{position:fixed;pointer-events:none;z-index:2;transform:translate(-50%,-50%);color:white;background:#143455f5;border:2px solid #fff9;border-radius:1.15em;padding:.48em .76em .56em;box-shadow:0 .28em #0e294e50;line-height:1.1;text-align:center}
.tugPrompt [hidden],.home .tugPrompt,body:has(aside:not([hidden])) .tugPrompt{display:none}
.tugTitle,.tugRow,.tugKeys,.tugWheel{display:flex;align-items:center;justify-content:center;gap:.45em}
.tugTitle{justify-content:space-between;font-size:.93em;gap:1em}
.tugTitle span{color:#ffdc65;font-variant-numeric:tabular-nums}
.tugRow{margin:.44em 0;min-height:2.5em}
.tugKeys{gap:.3em}
.tugKeys i{display:grid;place-items:center;min-width:2.1em;min-height:2.1em;padding:.3em .49em;color:#17364f;background:#dce7f1;border-radius:.64em;box-shadow:0 .2em #89a9c2;font-size:1em;overflow-wrap:anywhere}
.tugKeys .done{background:#45c7ad;box-shadow:0 .2em #168a84}
.tugKeys .now{background:#ffd450;box-shadow:0 .2em #e98c26;transform:translateY(-.1em)}
.tugPrompt.good .now{background:#5ff5c4;box-shadow:0 .2em #20bb96}
.tugPrompt.miss .now{background:#ff9588;box-shadow:0 .2em #c95250}
.tugClock{height:.3em;background:#416382;border-radius:1em;overflow:hidden}
.tugClock div{height:100%;background:#57edcf;transform-origin:left}
.tugWheel{flex-direction:column;gap:.24em;flex:1}
.tugWheel span{font-size:.82em;white-space:normal;overflow-wrap:anywhere}
.tugPrompt.compact{padding:.32em .62em .42em}
.tugPrompt.compact .tugTitle{display:none}
.tugPrompt.compact .tugDial{width:2.55em;height:2.55em}
.tugPrompt.compact .tugRow{margin:.14em 0 .32em}
.tugPrompt.compact .tugWheel{flex-direction:row;gap:.45em}
.tugPrompt.compact .tugWheel span{max-width:5.7em;font-size:.95em;white-space:pre-line}
@media(max-width:1100px){
 body.multi[data-tug] #points{padding:4px;gap:4px}
 body.multi[data-tug] #points>span{display:none}
}
.tugPrompt.compact .tugKeys i{min-height:1.9em}
.tugDial{width:3.1em;height:3.1em;position:relative;background:#285174;border:.17em solid #75a8c9;border-radius:50%}
body:is([data-tug=spin],[data-tug=twin]) .tugDial{border-color:transparent;background:radial-gradient(closest-side,#285174 98%,transparent) padding-box,conic-gradient(#57edcf var(--arc,0deg),#75a8c9 0) border-box}
.tugDial div{width:26%;height:26%;left:50%;top:50%;transform:translate(-50%,-50%);border-radius:50%;position:absolute;background:white}
.tugDial .goal{background:#ffe375;border:.13em solid #ffc03a;width:48%;height:48%}
.good .tugDial .goal{background:#44e8b3;border-color:#00b784}
.tugNote{font-size:.91em;overflow-wrap:anywhere}
.tugPrompt .tugNote:empty,.tugPrompt .tugKeys:empty{display:none}
`
function text(el,value){
 if(el.textContent!==value)el.textContent=value
}
function placeDot(dot,x,z){
 const k=40/Math.max(1,Math.hypot(x,z))
 dot.style.left=50+x*k+'%';dot.style.top=50+z*k+'%'
}
function prompt(){
 const el=document.createElement('div')
 el.className='tugPrompt'
 el.innerHTML='<div class="tugTitle"><strong></strong><span></span></div><div class="tugRow"><div class="tugKeys"></div><div class="tugNote"></div></div><div class="tugClock"><div></div></div>'
 const find=s=>el.querySelector(s)
 const row=find('.tugRow'),keys=find('.tugKeys')
 const wheels=[0,1].map(()=>{
   const wheel=document.createElement('div')
   wheel.className='tugWheel'
   wheel.innerHTML='<div class="tugDial"><div class="goal"></div><div></div></div><span></span>'
   row.insertBefore(wheel,keys)
   return {wheel,goal:wheel.querySelector('.goal'),dot:wheel.querySelector('.tugDial div:last-child'),label:wheel.lastChild}
 })
 const buttons=Array.from({length:4},()=>document.createElement('i'))
 document.body.append(el)
 return {el,keys,buttons,wheels,title:find('strong'),time:find('.tugTitle span'),clock:find('.tugClock div'),note:find('.tugNote')}
}
export function tugDisplay(m,state,pulls,controls,keyboard,actionKey){
 const panels=new Map(),style=document.createElement('style')
 style.textContent=styles;document.head.append(style)
 function draw(active,p,x,y,w,h){
   const {kind,sequence,ends,duration}=state
   if(!active||kind==='timing'){
     if(panels.has(p))panels.get(p).el.hidden=true
     return
   }
   if(!panels.has(p))panels.set(p,prompt())
   const {el,title,time,keys,note,buttons,clock,wheels}=panels.get(p)
   const pad=p.controller!==null,touch=actionKey(p)==='Tap'
   const u=pulls.get(p),input=controls.get(p),left=Math.max(0,ends-m.time)
   const spin=kind==='spin'||kind==='twin',aim=kind==='aim',order=kind==='order'
   const miss=u.miss>m.time
   el.hidden=false
   const compact=h<400
   const size=Math.max(10,Math.min(w/(compact?25:22),h/(compact?23:24),17))
   el.classList.toggle('compact',compact)
   el.style.fontSize=size+'px'
   const width=Math.min(w-10,size*(order||compact&&spin?20:17))
   // Reserve room on either side of the shared score in shorter split views.
   const margin=(w-width)/2
   const inset=w<innerWidth&&innerWidth<=1100?Math.max(0,Math.min(margin-5,86-margin)):0
   el.style.width=width+'px'
   el.style.left=x+w/2+(x?inset:-inset)+'px'
   el.style.top=y+h*(touch&&h>490?.31:compact?.76:.74)+'px'
   el.classList.toggle('miss',miss)
   el.classList.toggle('good',aim?u.aligned:m.time-u.last<.11)
   text(title,tugChoices[kind]);text(time,left.toFixed(1)+' s')
   clock.style.transform='scaleX('+left/duration+')'
   const names=pad?['X','A','B']:touch?['Pull','Jump','Push']:
     (p.arrows?['KeyK','Enter','KeyY']:['KeyT','Space','KeyV']).map(keyboard.label)
   const count=spin?0:order?4:1
   if(keys.childElementCount!==count)keys.replaceChildren(...buttons.slice(0,count))
   for(let i=0;i<count;i++){
     const idx=order?u.progress%4:0
     const key=order?sequence[(u.progress-idx+i)%sequence.length]:aim?u.target?.button:0
     text(buttons[i],names[key]||'')
     buttons[i].className=i<idx?'done':i===idx?'now':''
   }
   text(note,miss?(order?'Retry':'Miss'):kind==='mash'?'Tap fast · '+u.progress:aim?u.aligned?'Press!':compact?'Aim':'Aim at gold':'')
   for(const [i,{wheel,goal,dot,label}] of wheels.entries()){
     const visible=i?kind==='twin':spin||aim
     wheel.hidden=!visible
     if(!visible)continue
     placeDot(dot,i?input.rx:input.x,i?input.rz:input.z)
     goal.hidden=!aim
     if(aim&&u.target)placeDot(goal,u.target.x,u.target.z)
     const codes=p.arrows?i?['KeyU','KeyO','KeyP','KeyY']:['ArrowUp','ArrowRight','ArrowDown','ArrowLeft']:
       i?['KeyZ','KeyX','KeyC','KeyV']:['KeyW','KeyD','KeyS','KeyA']
     const control=pad?i?'RS':'LS':touch?i?'Right stick':'Left stick':codes.map(keyboard.label).join(' ')
     const turns=Math.abs(i?u.right.turn:u.left.turn)
     if(spin)dot.parentNode.style.setProperty('--arc',360*(turns%1)+'deg')
     text(label,aim?control:control+(compact?'\n':' · ')+turns.toFixed(1))
   }
 }
 function close(){
   for(const {el} of panels.values())el.remove()
   style.remove()
 }
 return {draw,close}
}
