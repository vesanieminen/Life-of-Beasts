export function controls({canvas,look,action}){
 const stick=document.querySelector('#stick'),knob=stick.firstElementChild
 const state={x:0,z:0,held:new Set(),mode:matchMedia('(pointer:coarse)').matches?'touch':'keyboard'}
 let pointer=null,cam=null
 function mode(m){if(state.mode==='touch'&&m!=='touch')state.clear?.();state.mode=m;document.body.dataset.mode=m}
 mode(state.mode)
 window.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')mode('touch')},true)
 window.addEventListener('keydown',()=>mode('keyboard'))
 function center(){state.x=state.z=0;knob.style.transform='';pointer=null}
 function move(e){
   if(e.pointerId!==pointer)return
   const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
   const radius=r.width*.37,len=Math.hypot(x,z),k=1/Math.max(radius,len)
   state.x=x*k;state.z=z*k
   knob.style.transform='translate('+state.x*radius+'px,'+state.z*radius+'px)'
 }
 stick.onpointerdown=e=>{pointer=e.pointerId;stick.setPointerCapture(pointer);move(e)}
 stick.onpointermove=move
 stick.onlostpointercapture=e=>{if(e.pointerId===pointer)center()}
 const buttons=[...document.querySelectorAll('[data-action]')]
 function sync(){for(const b of buttons)b.setAttribute('aria-pressed',String(state.held.has(b.dataset.action)))}
 state.clear=()=>{state.held.clear();sync();center();cam=null}
 window.addEventListener('blur',state.clear)
 for(const b of buttons){
   const key=b.dataset.action
   b.onpointerdown=e=>{
     b.setPointerCapture(e.pointerId)
     if(['Space','KeyT','KeyZ','KeyX','KeyC','KeyV'].includes(key)){
       action(key)
       if(key==='KeyT')state.held.clear()
     }else if(state.held.has(key))state.held.delete(key)
     else state.held.add(key)
     if(!state.held.has('KeyQ')&&!state.held.has('KeyE'))state.held.delete('KeyF')
     sync()
   }
   b.onlostpointercapture=()=>{if(key==='KeyG'){state.held.delete(key);sync()}}
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);cam=e}
 canvas.onpointermove=e=>{if(cam?.pointerId===e.pointerId){look(e.clientX-cam.clientX,e.clientY-cam.clientY);cam=e}}
 canvas.onlostpointercapture=()=>cam=null
 state.pads=()=>{try{return Array.from(navigator.getGamepads?.()||[])}catch{return []}}
 state.updateMode=active=>{
   if(active&&state.mode!=='pad')mode('pad')
   else if(!active&&state.mode==='pad')mode(matchMedia('(pointer:coarse)').matches?'touch':'keyboard')
 }
 return state
}
