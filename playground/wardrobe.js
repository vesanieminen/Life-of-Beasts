import * as T from 'three'
import {categories,costumes,slots} from './costumes.js'
import {racks} from './progress.js'
import {makePreview} from './preview.js'
import {colors,shapes} from './catalog.js'

const $=id=>document.getElementById(id)
const names=Object.keys(costumes)
function preset(look){
 return names.findIndex(key=>costumes[key].every((n,i)=>look[i]===n))
}

function shopCards(){
 const style=document.createElement('style')
 style.textContent=`
 #clothes{gap:7px}
 #clothes button{height:39px}
 #clothes [data-category=shape],#clothes [data-category=color]{background:#e2f5dc;box-shadow:0 3px #abd6bd}
 #clothes [data-category=color] strong:before{content:'';display:inline-block;vertical-align:-1px;width:.9em;height:.9em;margin-right:.42em;border-radius:50%;background:var(--swatch);box-shadow:0 0 0 1px #16365144}
 @media(max-width:590px),(max-height:590px){
   #clothes{gap:6px}
   #clothes button{height:33px;font-size:14px}
 }
 @media(max-width:515px) and (orientation:portrait){
   #clothes button{height:clamp(28px,calc(4.5dvh - 2px),39px)}
   #wardrobe:not(.shopping) #studio{height:clamp(102px,calc(65dvh - 248px),248px)}
 }
 @media(max-height:460px) and (orientation:landscape){
   #clothes{gap:4px}
   #clothes button{height:clamp(20px,calc(11dvh - 16px),32px);font-size:13px;border-radius:8px}
 }
 @media(max-width:515px) and (max-height:640px) and (orientation:portrait){
   #wardrobe:not(.shopping){gap:7px}
   #wardrobe:not(.shopping) #studio{height:clamp(88px,calc(70dvh - 301px),145px)}
   #clothes{gap:4px}
   #saveLook{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:84vw}
 }
 @media(max-height:360px) and (orientation:landscape){
   #wardrobe:not(.shopping){gap:6px 12px}
   #clothes{gap:3px}
   #saveLook{font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
   #saveLook span{display:none}
   article:has(#wardrobe:not(.shopping):not([hidden])){padding:7px 13px 10px}
   article:has(#wardrobe:not(.shopping):not([hidden])) h2{margin-bottom:6px}
 }
 #merch{gap:9px}
 #merch button{height:48px}
 #merch svg{height:33px;width:33px;border-radius:10px}
 #merch button:nth-child(3) svg{background:#ffcf37}
 #merch button:nth-child(4) svg{background:#60ddaa}
 #merch button:nth-child(5) svg{background:#c59bff}
 @media(max-width:590px),(max-height:550px){
   #merch,#stock{gap:7px}
   #merch button{height:clamp(32px,5.5dvh,43px);border-radius:11px}
   #merch svg{height:26px;width:26px;border-radius:8px}
 }
 @media(max-height:435px) and (orientation:landscape){
   #merch,#stock{gap:5px}
   #merch button{height:clamp(21px,calc(19dvh - 40px),32px);font-size:13px;border-radius:9px}
   #merch svg{height:19px;width:19px;border-radius:6px;border-width:1px}
 }
 @media(max-width:515px) and (orientation:portrait){
   .shopping #studio{height:clamp(110px,calc(54dvh - 176px),270px)}
   #merch button{height:clamp(30px,calc(7dvh - 10px),49px)}
   #merch svg{height:23px;width:23px}
 }`
 document.body.append(style)
 const merch=$('merch')
 merch.insertAdjacentHTML('beforeend',`
   <button><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15"/><path d="M20 5v4m0 22v4M5 20h4m22 0h4M12 28l5-11 11-5-5 11Z" fill="#ff865b"/><path d="m17 17 6 6"/></svg><strong></strong><span></span></button>
   <button><svg viewBox="0 0 40 40"><path d="m20 5 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z"/><path d="M8 5v6M5 8h6m20 21v6m-3-3h6"/></svg><strong></strong><span></span></button>`)
 return [...merch.children]
}

export function makeWardrobe(renderer,mascot,outfits,profiles,apply){
 const preview=$('fitting'),draw=makePreview(renderer,preview)
 const studio=new T.Scene(),model=mascot.clone()
 const camera=new T.OrthographicCamera(-1.32,1.32,1.45,-1.45,.1,20)
 camera.position.set(0,2.38,7);camera.lookAt(0,1.16,0)
 const key=new T.DirectionalLight(0xfff3dd,2.15),rim=new T.DirectionalLight(0xd0f4ff,2)
 key.position.set(-4,7,5);rim.position.set(2,3,-4)
 studio.add(model,key,rim,new T.HemisphereLight(0xfffaff,0xffdbbb,1.92))
 const platform=new T.Mesh(new T.CylinderGeometry(.94,.94,.096,64),new T.MeshStandardMaterial({color:0xfff7dd}))
 platform.position.y=-.028;studio.add(platform)
 const shadow=new T.Mesh(new T.CircleGeometry(.5,48),new T.MeshBasicMaterial({color:0xd9cbbd}))
 shadow.scale.y=.61;shadow.rotation.x=-Math.PI/2;shadow.position.y=.024;studio.add(shadow)
 const seats=[...$('dressSeats').children]
 const rows=new Map()
 const cards=shopCards(),checkout=$('checkout')
 let shopping=false,rack=0,selected=0
 let slot=0,angle=-.18,pending=false
 function render(){
   const profile=profiles[slot]
   if(shopping)return displayStock(profile)
   const {look,coins,saved}=profile
   $('saveLook').textContent=profile.label+' · '+coins+' coins'+(saved?'':' · Session only')
   if(saved){
     const hint=document.createElement('span');hint.textContent=' · Shop in Open World'
     $('saveLook').append(hint)
   }
   seats.forEach((seat,i)=>seat.setAttribute('aria-pressed',String(i===slot)))
   for(const [category,row] of rows){
     const idx=slots.indexOf(category)
     if(category==='shape'||category==='color'){
       const [value,tint]=(category==='shape'?shapes:colors)[profile[category]]
       row.querySelector('strong').textContent=value
       if(category==='color')row.style.setProperty('--swatch',tint?'#'+tint.toString(16).padStart(6,'0'):['#ffbd18','#32cedd','#c58bff','#88d547'][slot])
       continue
     }
     row.querySelector('strong').textContent=idx<0?names[preset(look)]||'Custom':categories[category][look[idx]]
   }
   showLook(look)
 }
 function showLook(look){
   outfits.dress(model,slot,look)
   model.rotation.y=angle
   draw(studio,camera)
 }
 function choose(look){
   if(!shopping&&profiles[slot].wear(look)){apply(slot);render()}
 }
 function available(i){
   return categories[slots[i]].map((_,n)=>n).filter(n=>profiles[slot].owns(i,n))
 }
 function change(category,direction){
   const look=profiles[slot].look.slice(),index=slots.indexOf(category)
   if(category==='shape'||category==='color'){
     const {shape,color}=profiles[slot]
     const cycle=(n,list)=>(n+list.length+direction)%list.length
     profiles[slot].style(category==='shape'?cycle(shape,shapes):shape,category==='color'?cycle(color,colors):color)
     angle=-.18;apply(slot);render();return
   }
   if(index<0){
     const unlocked=names.filter(name=>costumes[name].every((n,i)=>profiles[slot].owns(i,n)))
     const i=unlocked.indexOf(names[preset(look)])
     const next=i<0?(direction>0?1:unlocked.length-1):(i+unlocked.length+direction)%unlocked.length
     angle=-.18
     choose(costumes[unlocked[next]])
   }else{
     const options=available(index)
     look[index]=options[(options.indexOf(look[index])+options.length+direction)%options.length]
     if(category==='back')angle=look[index]?Math.PI-.3:-.18
     else if(Math.cos(angle)<0)angle=-.18
     choose(look)
   }
 }
 for(const category of ['costume',...slots,'shape','color']){
   const row=document.createElement('button')
   row.dataset.category=category
   row.innerHTML='<span>'+category+'</span><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg><strong></strong><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>'
   row.onclick=e=>change(category,e.detail&&e.clientX<row.querySelector('strong').getBoundingClientRect().left?-1:1)
   rows.set(category,row);$('clothes').append(row)
 }
 seats.forEach((seat,i)=>seat.onclick=()=>{
   slot=i;angle=-.18;render()
 })
 $('shuffleLook').onclick=()=>{
   angle=-.18
   choose(slots.map((_,i)=>{
     const choices=available(i)
     return choices[Math.floor(Math.random()*choices.length)]
   }))
 }
 $('clearLook').onclick=()=>{angle=-.18;profiles[slot].style(0,0);choose(costumes.Plain.slice())}
 // The shopper is fixed until checkout closes. Browsing changes only the
 // preview. Every quote is recomputed against that slot at purchase time.
 function displayStock(profile){
   const {title,items}=racks[rack]
   $('shopper').textContent=profile.nickname?profile.label:'Player '+(slot+1)
   $('balance').textContent=profile.coins+' coins'
   $('rackName').textContent=title
   for(const [i,card] of cards.entries()){
     const {price,equipped}=profile.quote(items[i])
     card.setAttribute('aria-pressed',String(selected===i))
     card.querySelector('strong').textContent=items[i].name
     card.querySelector('span').textContent=price?price+' coins':equipped?'Wearing':'Owned'
   }
   const {next,price,missing,equipped}=profile.quote(items[selected])
   const short=price-profile.coins
   checkout.disabled=short>0||equipped
   checkout.textContent=equipped?'Wearing now':short>0?'Need '+short+' more coins':price?'Buy & wear · '+price+' coins':'Wear now'
   $('buyTip').textContent=!profile.saved?'Storage unavailable · Session only':
     equipped?'In your wardrobe':!price?'Already in your wardrobe':
     rack?'Mix with your own outfit':missing.length===5?'Includes all 5 pieces':'Complete the set · '+missing.length+' left'
   showLook(next)
 }
 function browse(dx){
   rack=(rack+racks.length+dx)%racks.length
   angle=rack===slots.length?Math.PI-.3:-.18
   render()
 }
 $('department').onclick=e=>browse(e.detail&&e.clientX<$('rackName').getBoundingClientRect().left?-1:1)
 cards.forEach((card,i)=>{
   card.onclick=card.onfocus=()=>{
     if(selected===i)return
     selected=i;render()
   }
 })
 checkout.onclick=()=>{
   if(!shopping||$('wardrobe').hidden||checkout.disabled)return
   const item=racks[rack].items[selected]
   if(profiles[slot].buy(item)){
     apply(slot);render()
     if(profiles[slot].saved)$('buyTip').textContent=item.name+' · Saved'
   }
 }
 $('turnLook').onclick=()=>{angle+=Math.PI;render()}
 let startX,initial
 preview.onpointerdown=e=>{
   preview.setPointerCapture(e.pointerId);startX=e.clientX;initial=angle
 }
 preview.onpointermove=e=>{
   if(!preview.hasPointerCapture(e.pointerId))return
   angle=initial+(e.clientX-startX)*Math.PI*2/preview.clientWidth
   if(!pending){
     pending=true
     requestAnimationFrame(()=>{pending=false;if(!$('wardrobe').hidden)render()})
   }
 }
 return {
   open(shopper){
     shopping=!!shopper
     $('wardrobe').classList.toggle('shopping',shopping)
     if(shopping){slot=shopper.slot;rack=selected=0}
     angle=-.18;render()
   },
   step(el,dx){
     if(shopping){browse(dx);return true}
     if(!el?.dataset.category)return false
     change(el.dataset.category,dx);return true
   }
 }
}
