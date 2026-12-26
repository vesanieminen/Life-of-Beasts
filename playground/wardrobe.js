import * as T from 'three'
import {categories,costumes,slots} from './costumes.js'
import {racks} from './progress.js'
import {makePreview} from './preview.js'

const $=id=>document.getElementById(id)
const names=Object.keys(costumes)
function preset(look){
 return names.findIndex(key=>costumes[key].every((n,i)=>look[i]===n))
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
 const cards=[...$('merch').children],checkout=$('checkout')
 let shopping=false,rack=0,selected=0
 let slot=0,angle=-.18,pending=false
 function render(){
   const profile=profiles[slot]
   if(shopping)return displayStock(profile)
   const {look,coins,saved}=profile
   $('saveLook').textContent='P'+(slot+1)+' · '+coins+' coins · '+(saved?'Shop in Open World':'Session only')
   seats.forEach((seat,i)=>seat.setAttribute('aria-pressed',String(i===slot)))
   for(const [category,row] of rows){
     const idx=slots.indexOf(category)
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
 for(const category of ['costume',...slots]){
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
 $('clearLook').onclick=()=>{angle=-.18;choose(costumes.Plain.slice())}
 // The shopper is fixed until checkout closes. Browsing changes only the
 // preview. Every quote is recomputed against that slot at purchase time.
 function displayStock(profile){
   const {title,items}=racks[rack]
   $('shopper').textContent='Player '+(slot+1)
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
