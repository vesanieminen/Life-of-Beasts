// Circular dead zones preserve diagonal direction and low-speed precision.
export function stickPair(x=0,z=0,dead=.13){
 const length=Math.hypot(x,z)
 if(length<=dead)return [0,0]
 const amount=Math.min(1,(length-dead)/(.97-dead))
 const gain=amount*(.68+.32*amount)/length
 return [x*gain,z*gain]
}
export function controls({canvas,look,action,cancelUse,firstPerson,armed}){
 const state={x:0,z:0,rx:0,rz:0,held:new Set(),mode:matchMedia('(pointer:coarse)').matches?'touch':'keyboard'}
 let cam=null,usePointer=null
 function mode(m){if(state.mode==='touch'&&m!=='touch')state.clear?.();state.mode=m;document.body.dataset.mode=m}
 mode(state.mode)
 window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')mode('touch')},true)
 window.addEventListener('keydown',()=>{if(usePointer===null)mode('keyboard')})
 function touchStick(id,horizontal,vertical){
   const stick=document.getElementById(id),knob=stick.firstElementChild
   let pointer=null
   function center(){state[horizontal]=state[vertical]=0;knob.style.transform='';pointer=null}
   function move(e){
     if(e.pointerId!==pointer)return
     const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
     const radius=r.width*.37,len=Math.hypot(x,z),k=1/Math.max(radius,len)
     ;[state[horizontal],state[vertical]]=stickPair(x*k,z*k,.08)
     knob.style.transform='translate('+state[horizontal]*radius+'px,'+state[vertical]*radius+'px)'
   }
   stick.onpointerdown=e=>{
     if(e.target.closest('button')||pointer!==null)return
     pointer=e.pointerId;stick.setPointerCapture(pointer);move(e)
   }
   stick.onpointermove=move
   stick.onlostpointercapture=e=>{if(e.pointerId===pointer)center()}
   return center
 }
 const centerLeft=touchStick('stick','x','z'),centerRight=touchStick('rightStick','rx','rz')
 const buttons=[...document.querySelectorAll('[data-action]')]
 const spinButtons=buttons.filter(b=>b.dataset.spin).map(b=>[b,b.textContent])
 let carrying=false
 state.carry=active=>{
   if(active===carrying)return
   carrying=active
   for(const [b,name] of spinButtons){
     b.textContent=active?b.dataset.spin:name
     state.held.delete(b.dataset.action)
   }
   sync()
 }
 function sync(){for(const b of buttons)b.setAttribute('aria-pressed',String(state.held.has(b.dataset.action)))}
 state.clear=()=>{
   if(usePointer!==null)cancelUse?.()
   state.held.clear();sync();centerLeft();centerRight();cam=usePointer=null;state.sights=false
 }
 window.addEventListener('blur',state.clear)
 for(const b of buttons){
   const key=b.dataset.action
   b.onpointerdown=e=>{
     b.setPointerCapture(e.pointerId)
     if(key==='Drift'||key.startsWith('Power')||carrying&&b.dataset.spin)state.held.add(key)
     else if(['Dash','Space','KeyT','KeyZ','KeyX','KeyC','KeyV'].includes(key)){
       action(key)
       if(key==='KeyT'){
         const aiming=firstPerson?.()&&armed?.()&&state.held.has('KeyQ')
         state.held.clear();if(aiming)state.held.add('KeyQ')
         state.held.add(key);usePointer=e.pointerId
       }
     }else if(state.held.has(key))state.held.delete(key)
     else state.held.add(key)
     sync()
   }
   if(key==='KeyT'){
     b.onpointerup=b.onlostpointercapture=b.onpointercancel=e=>{
       if(usePointer!==e.pointerId)return
       if(e.type!=='pointerup')cancelUse?.()
       usePointer=null;state.held.delete(key);sync()
     }
   }else b.onlostpointercapture=()=>{if(key==='Drift'||key.startsWith('Power')||key==='KeyG'||b.dataset.spin){state.held.delete(key);sync()}}
 }
 let click=null
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.onpointerup=e=>{
   if(e.button===2)state.sights=false
   if(click&&click.pointerId===e.pointerId)action(click.button===2?'KeyX':'KeyZ')
   click=null
 }
 function locked(){return document.pointerLockElement===canvas}
 state.releaseLook=()=>{
   state.sights=false;cam=click=null
   if(locked())document.exitPointerLock()
 }
 document.addEventListener('pointerlockchange',()=>{cam=click=null;if(!locked())state.sights=false})
 document.addEventListener('mousemove',e=>{if(locked()&&firstPerson())look(e.movementX,e.movementY)})
 window.addEventListener('mouseup',e=>{if(e.button===2)state.sights=false})
 // Capture a drag before requesting pointer lock. A browser can reject
 // setPointerCapture as soon as the pointer-lock request is pending.
 canvas.onpointerdown=e=>{
   const mouse=e.pointerType==='mouse'
   click=mouse&&e.button!==1&&!(firstPerson?.()&&armed?.())?e:null
   if(!locked()){canvas.setPointerCapture(e.pointerId);cam=e}
 }
 // Mouse events also report a second button pressed while the first is
 // held. Pointerdown alone misses the trigger when aiming with RMB.
 canvas.addEventListener('mousedown',e=>{
   if(!firstPerson?.()||e.sourceCapabilities?.firesTouchEvents)return
   if(armed?.()){
     if(e.button===0)action('KeyT')
     if(e.button===2)state.sights=true
   }
   if(!locked()&&e.button===0){
     try{canvas.requestPointerLock?.()?.catch(()=>{})}catch{}
   }
 })
 // Locked mouse motion comes from movementX/Y. On touch and in embedded
 // browsers that decline pointer lock, dragging still works.

 canvas.onpointermove=e=>{if(locked())return;if(click&&Math.hypot(click.clientX-e.clientX,click.clientY-e.clientY)>5)click=null;if(cam?.pointerId===e.pointerId){look(e.clientX-cam.clientX,e.clientY-cam.clientY);cam=e}}
 canvas.onlostpointercapture=()=>cam=null
 state.pads=()=>{try{return Array.from(navigator.getGamepads?.()||[])}catch{return []}}
 state.updateMode=active=>{
   if(active&&state.mode!=='pad')mode('pad')
   else if(!active&&state.mode==='pad')mode(matchMedia('(pointer:coarse)').matches?'touch':'keyboard')
 }
 return state
}
