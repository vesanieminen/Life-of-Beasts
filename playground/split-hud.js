// Even setting hidden=true on an already hidden node can invalidate
// styles. Canvas text on the next minimap can flush that work immediately.
export function setHidden(element,hidden){
 if(element.hidden!==hidden)element.hidden=hidden
}
export function setText(element,value){
 if(element.textContent!==value)element.textContent=value
}
export function splitHud(id){
 const panel=document.getElementById(id)
 const [who,device,wallet,detail]=['who','device','wallet','detail'].map(key=>{
   const el=document.createElement('span')
   el.className=key;panel.append(el)
   return el
 })
 return (player,rect,controls,coins,note)=>{
   const {x,y,w,h}=rect
   const short=h<232,narrow=w<300
   const top=innerHeight-y-h
   // Leave the menu buttons clear in both horizontal and vertical splits.
   const offset=top===0&&(x>0||innerWidth<720)?(innerWidth<500?48:51):8
   panel.style.left=x+8+'px';panel.style.top=top+offset+'px'
   panel.style.maxWidth=Math.max(110,w-16)+'px'
   if(panel.style.getPropertyValue('--seat')!==player.color)panel.style.setProperty('--seat',player.color)
   panel.classList.toggle('watching',!!player.out)
   panel.classList.toggle('tight',short||narrow)
   const name=player.profile.label||'P'+(player.slot+1)
   setText(who,name+(player.crushed?' crushed':''))
   setText(device,player.out||narrow?'':controls)
   setText(wallet,player.out||coins===null?'':coins+' coins')
   setText(detail,note)
 }
}
