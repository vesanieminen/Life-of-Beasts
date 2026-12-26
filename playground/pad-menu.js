// One pulse on a press. Repeat held directions only, never confirm or buy.
export function directions(){
 const states=new Map()
 return (i,buttons,sticks,t,prev)=>{
   const stick=n=>Math.abs(sticks[n])>.56?Math.sign(sticks[n]):0
   let x=buttons[14]?-1:buttons[15]?1:stick(0)
   let y=buttons[12]?-1:buttons[13]?1:stick(1)
   if(x&&y){
     if(buttons[12]||buttons[13]||Math.abs(sticks[1])>=Math.abs(sticks[0]))x=0
     else y=0
   }
   const old=states.get(i)
   if(!old||x!==old.x||y!==old.y){
     // Up opens the map and Down enters a shop. An opening press
     // already consumed during gameplay must end before navigating.
     const key=y<0?12:y>0?13:x<0?14:15
     const consumed=!!(buttons[key]&&prev[key])
     states.set(i,{x,y,last:t,delay:consumed?Infinity:410})
     return consumed?[0,0]:[x,y]
   }
   if(!x&&!y)return [0,0]
   // A slow frame or a suspended tab must not count as a long hold.
   // Accumulate sampled time, capped to the same 90 ms as the game loop.
   old.delay-=Math.min(90,Math.max(0,t-old.last))
   old.last=t
   if(old.delay>0)return [0,0]
   old.delay=126
   return [x,y]
 }
}
const $=id=>document.getElementById(id)
export function namePad(select){
 const group=document.createElement('dialog')
 group.id='letterPad'
 group.setAttribute('aria-label','Edit player name')
 group.innerHTML='<output></output><div></div><p>A · Type　 X · Delete　 Y · Save　 B · Cancel</p>'
 document.body.append(group)
 const out=group.querySelector('output'),grid=group.querySelector('div')
 const keys=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789','Space','⌫','Aa','Save']
 let draft='',lower=false
 const buttons=keys.map((label,i)=>{
   const button=document.createElement('button')
   button.type='button';button.textContent=label
   button.onclick=()=>type(i)
   grid.append(button)
   return button
 })
 const focus=i=>select(buttons[(i+buttons.length)%buttons.length],true)
 const redraw=()=>{
   out.textContent=draft+'▏'
   buttons.slice(0,26).forEach((el,i)=>el.textContent=lower?keys[i].toLowerCase():keys[i])
 }
 function close(save=false){
   group.close()
   const input=$('profileName')
   if(save){
     input.value=draft.trim()
     $('saveName').click()
   }
   select(input,true)
 }
 function type(i){
   if(i===39)return close(true)
   if(i===38)lower=!lower
   else if(i===37)draft=Array.from(draft).slice(0,-1).join('')
   else if(draft.length<14&&(draft.length||i!==36))draft+=i===36?' ':buttons[i].textContent
   redraw()
 }
 group.oncancel=e=>{e.preventDefault();close()}
 return {
   get open(){return group.open},
   start(){
     draft=$('profileName').value;lower=false;redraw()
     group.showModal();focus(0)
   },
   close,
   pad(pressed,dx,dy){
     const n=Math.max(0,buttons.indexOf(document.activeElement))
     if(pressed(1))return close()
     if(pressed(2))return type(37)
     if(pressed(3))return close(true)
     if(pressed(0))return type(n)
     if(dx||dy)focus(n+dx+8*dy)
   }
 }
}
