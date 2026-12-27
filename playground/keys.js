// Bind physical KeyboardEvent codes at the input boundary. Gameplay, pads
// and touch keep using their existing action codes.
const rows=[
 ['Forward','KeyW','ArrowUp'],['Left','KeyA','ArrowLeft'],
 ['Back','KeyS','ArrowDown'],['Right','KeyD','ArrowRight'],
 ['Toggle run','ShiftLeft','ShiftRight'],['Dash','Digit1','Backslash'],['Jump / brake','Space','Enter'],
 ['Left grip','KeyQ','KeyJ'],['Right grip','KeyE','KeyL'],
 ['Throw / fire','KeyT','KeyK'],['Interact','KeyF','KeyN'],
 ['Tumble','KeyG','KeyM'],['Punch left','KeyZ','KeyU'],
 ['Punch right','KeyX','KeyO'],['Kick','KeyC','KeyP'],['Shove','KeyV','KeyY'],
 ['Look left',null,'Comma'],['Look right',null,'Period'],
 ['First person','KeyB','Slash'],['Look up',null,'Semicolon'],['Look down',null,'Quote']
]
const names={
 ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',ShiftLeft:'L Shift',ShiftRight:'R Shift',
 Space:'Space',Enter:'Enter',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",Backquote:'\x60',
 Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',
 NumpadAdd:'Num +',NumpadSubtract:'Num −',NumpadMultiply:'Num ×',NumpadDivide:'Num /',
 NumpadDecimal:'Num .',NumpadEnter:'Num ↵'
}
const reserved={KeyH:'Help',KeyR:'Reset',Digit2:'Player 2',Tab:'Map'}
const valid=k=>typeof k==='string'&&!Object.hasOwn(reserved,k)&&
 (Object.hasOwn(names,k)||/^(Key[A-Z]|Digit\d|Numpad\d)$/.test(k))
const show=k=>names[k]||k.replace(/^(Key|Digit)/,'').replace('Numpad','Num ')
const storage='bay-keys-v1'
const $=id=>document.getElementById(id)
export function makeKeyboard(){
 const defaults=rows.flatMap(([,a,b])=>a?[a,b]:[b])
 const owners=new Map(),buttons=new Map(),byKey=new Map()
 let bindings={},pending=null
 try{
   const saved=JSON.parse(localStorage.getItem(storage))
   if(saved){
     // Preserve older key layouts, including a hand-bound B or slash.
     // Give a new action the freed key if its default was already taken.
     const used=new Set()
     for(const k of defaults)if(valid(saved[k])&&!used.has(saved[k])){
       bindings[k]=saved[k];used.add(saved[k])
     }
     const unused=defaults.filter(k=>!used.has(k)&&bindings[k])
     for(const k of defaults)if(!bindings[k])bindings[k]=used.has(k)?unused.shift():k
   }
 }catch{}
 for(const k of defaults)bindings[k]??=k
 const code=k=>byKey.get(k)??(buttons.has(k)?'':k)
 const label=k=>show(bindings[k]||k)
 const group=(s,sep=' ')=>[...s].map(k=>label('Key'+k)).join(sep)
 const directions=[1,2].map(i=>rows.slice(0,4).map(r=>r[i]))
 function device(second){
   const keys=directions[second?1:0]
   if(keys.every(k=>bindings[k]===k))return second?'Arrows':'WASD'
   const short=keys.map(label).join('')
   return short.length<=6?short:'Keyboard'
 }
 const token=t=>label(t.length===1?'Key'+t:t)
 function hint(msg){return msg?.replace(/\b(Space|Enter|[QEJLTK])\b/g,token)}
 function hud(html){
   return html.replace(/W A S D|Z X C V|U O P Y|(?<=>)(?:Shift|Space|Q|E|G)(?=<)/g,t=>
     t==='Shift'?bindings.ShiftLeft==='ShiftLeft'?t:label('ShiftLeft'):t.includes(' ')?group(t.replaceAll(' ','')):token(t))
 }
 // Preserve controller legends and prose. Always substitute into the original
 // text so swapping two actions cannot swap the first label back again.
 const walker=document.createTreeWalker($('guide'),NodeFilter.SHOW_TEXT),guide=[]
 while(walker.nextNode())guide.push([walker.currentNode,walker.currentNode.data])
 function update(){
   $('pov').title='First person ('+label('KeyB')+')'
   byKey.clear()
   for(const k of defaults)byKey.set(bindings[k],k)
   const phrases={
     'right Shift':label('ShiftRight'),Shift:label('ShiftLeft'),'A/D':group('AD','/'),
     WASD:group('WASD'),arrows:directions[1].map(label).join(' '),'Z / X':group('ZX',' / '),
     'comma / period':label('Comma')+' / '+label('Period'),
     '1 key':label('Digit1')+' key','backslash key':label('Backslash')+' key','gamepad Y':'gamepad Y','gamepad X':'gamepad X',
     'B key':label('KeyB')+' key','slash key':label('Slash')+' key',
     'semicolon / quote':label('Semicolon')+' / '+label('Quote')
   }
   for(const [node,text] of guide)node.data=text.replace(/\b(?:right Shift|Shift|A\/D|WASD|arrows|Z \/ X|comma \/ period|1 key|backslash key|gamepad [XY]|B key|slash key|semicolon \/ quote|Space|Enter|[FNGQEZCVTKJLMPYOU])\b/g,
     t=>phrases[t]||token(t))
 }
 const style=document.createElement('style');style.textContent=styles;document.head.append(style)
 const open=document.createElement('button')
 open.id='showKeys'
 open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="5" width="22" height="14" rx="3"/><path d="M5 9h.1M9.6 9h.1M14.2 9h.1M19 9h.1M5 13h.1M19 13h.1M9 15h6"/></svg>Keyboard controls'
 $('options').append(open)
 const panel=document.createElement('div')
 panel.id='keybinds';panel.hidden=true;$('options').after(panel)
 const article=panel.closest('article')
 panel.innerHTML='<div id="keyNote" role="status"></div><div id="keyLists"></div><div id="keyDefaults"><button>Reset P1</button><button>Reset P2</button><button>Reset both</button></div>'
 const note=$('keyNote')
 for(const [title,actions] of [['Move & carry',rows.slice(0,9)],['Actions',rows.slice(9)]]){
   const grid=document.createElement('div')
   grid.innerHTML='<strong>'+title+'</strong><span>P1</span><span>P2</span>'
   for(const [action,a,b] of actions){
     const name=document.createElement('div')
     name.textContent=action;grid.append(name)
     for(const [k,slot] of [[a,1],[b,2]]){
       if(!k){
         const mouse=document.createElement('div')
         mouse.textContent='Mouse';mouse.className='fixedKey';grid.append(mouse);continue
       }
       const button=document.createElement('button')
       button.dataset.bind=k;button.onclick=()=>select(pending===k?null:k)
       grid.append(button);buttons.set(k,button);owners.set(k,{slot,action})
     }
   }
   $('keyLists').append(grid)
 }
 function select(k,message){
   pending=k
   for(const [key,button] of buttons){
     const {slot,action}=owners.get(key)
     button.textContent=key===k?'…':label(key)
     button.setAttribute('aria-label','P'+slot+' '+action+' · '+button.textContent)
     button.setAttribute('aria-pressed',String(key===k))
     button.classList.toggle('changed',bindings[key]!==key)
   }
   note.textContent=message||(k?'Press a key for '+owners.get(k).action+' · Esc cancels':'Choose an action, then press a key. Esc cancels.')
 }
 function save(message){
   update()
   try{localStorage.setItem(storage,JSON.stringify(bindings))}
   catch{message='Changed for this session · Storage unavailable'}
   select(null,message)
 }
 function capture(e){
   if(!pending)return false
   e.preventDefault()
   if(e.repeat)return true
   const k=e.code
   if(k==='Escape'){select(null);return true}
   if(!valid(k)||e.ctrlKey||e.altKey||e.metaKey){
     note.textContent=Object.hasOwn(reserved,k)?'Reserved for '+reserved[k]+' · Choose another key':'Use a letter, number, Shift, arrow or punctuation key'
     return true
   }
   const other=byKey.get(k),{slot,action}=owners.get(pending)
   if(other&&other!==pending){
     const taken=owners.get(other)
     if(taken.slot!==slot){
       note.textContent=show(k)+' is P'+taken.slot+' '+taken.action+' · Choose another key'
       return true
     }
     bindings[other]=bindings[pending]
   }
   bindings[pending]=k
   save(other&&other!==pending?'Swapped '+action+' and '+owners.get(other).action:'P'+slot+' '+action+' · '+show(k))
   return true
 }
 Array.from($('keyDefaults').children).forEach((button,i)=>{
   button.onclick=()=>{
     const keys=defaults.filter(k=>i===2||owners.get(k).slot===i+1)
     const conflict=keys.find(k=>byKey.has(k)&&!keys.includes(byKey.get(k)))
     if(conflict)return select(null,show(conflict)+' is in use · Change it first or reset both')
     for(const k of keys)bindings[k]=k
     save(i===2?'Both keyboards reset':'P'+(i+1)+' reset')
   }
 })
 open.onclick=()=>{
   $('options').hidden=true;panel.hidden=false;$('heading').textContent='Keyboard'
   select(null);article.scrollTop=0;buttons.get('KeyW').focus({preventScroll:true})
 }
 function close(){
   if(panel.hidden)return
   pending=null;panel.hidden=true;$('options').hidden=false;$('heading').textContent='Settings'
 }
 function back(){
   if(panel.hidden)return false
   if(pending)select(null)
   else{close();open.focus()}
   return true
 }
 update()
 return {code,label,hint,hud,device,capture,close,back}
}
const styles=`
#options #showKeys{background:#ffcf47;box-shadow:0 3px #d5982e}
#showKeys svg{width:26px;stroke-width:2}
article:has(#keybinds:not([hidden])){position:relative;width:min(716px,96vw);max-height:96dvh;padding:18px 22px 23px;scroll-padding-top:85px}
article:has(#keybinds:not([hidden])) h2{text-align:left;margin:0 0 9px}
#keybinds:not([hidden])~#panelBack{position:absolute;top:17px;right:22px;margin:0;width:95px;height:36px;background:#ffcf47;box-shadow:0 3px #df9e22}
#keyNote{position:sticky;top:-12px;z-index:1;border-radius:13px;font-size:15px;text-align:center;padding:9px;color:white;background:#143354;box-shadow:0 0 0 6px var(--paper)}
#keyLists{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:22px;margin:12px 0 20px}
#keyLists>div{display:grid;grid-template-columns:minmax(0,1fr) repeat(2,26%);align-items:center;align-content:start;gap:8px 9px;font-size:15px}
#keyLists span{text-align:center}
#keyLists strong{font-size:16px;color:#007a81}
#keybinds button{margin:0;height:34px;border-radius:11px;font-size:15px}
#keyLists button{white-space:nowrap;overflow:hidden;background:#dcebf4;box-shadow:0 3px #a5c5d6}
#keyLists button:nth-child(3n){background:#d7f0e2;box-shadow:0 3px #98cbb6}
#keyLists button.changed{color:white;background:#007779;box-shadow:0 3px #005358}
#keyLists button:is(:hover,[aria-pressed=true]){background:#ffcf47;box-shadow:0 3px #df9e22;color:#143354}
#keyLists .fixedKey{font-size:13px;text-align:center;color:#476378}
#keyDefaults{display:flex;gap:10px}
@media(max-width:655px){
 article:has(#keybinds:not([hidden])){width:min(420px,96vw);padding:14px}
 #keyLists{grid-template-columns:1fr}
 #keybinds:not([hidden])~#panelBack{right:14px;top:12px}
 #keybinds button,#keyLists>div,#keyNote{font-size:14px}
 #keyDefaults button{font-size:13px;padding:0;white-space:nowrap}
 #keyNote{display:grid;align-items:center;min-height:56px;top:-8px}
}
`
