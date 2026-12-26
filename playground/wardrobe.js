import * as T from 'three'
import {categories,costumes,slots,saveLooks} from './costumes.js'
import {makePreview} from './preview.js'

const $=id=>document.getElementById(id)
const names=Object.keys(costumes)
function preset(look){
 return names.findIndex(key=>costumes[key].every((n,i)=>look[i]===n))
}

export function makeWardrobe(renderer,mascot,outfits,looks,apply){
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
 let slot=0,angle=-.18,pending=false
 function render(){
   const look=looks[slot]
   seats.forEach((seat,i)=>seat.setAttribute('aria-pressed',String(i===slot)))
   for(const [category,row] of rows){
     const idx=slots.indexOf(category)
     row.querySelector('strong').textContent=idx<0?names[preset(look)]||'Custom':categories[category][look[idx]]
   }
   outfits.dress(model,slot,look)
   model.rotation.y=angle
   draw(studio,camera)
 }
 function choose(look){
   looks[slot]=look
   $('saveLook').textContent=saveLooks(looks)?'Saved on this device':'In use for this session'
   apply(slot);render()
 }
 function change(category,direction){
   const look=looks[slot].slice(),index=slots.indexOf(category)
   if(index<0){
     const i=preset(look)
     const next=i<0?(direction>0?1:names.length-1):(i+names.length+direction)%names.length
     angle=-.18
     choose(costumes[names[next]].slice())
   }else{
     const count=categories[category].length
     look[index]=(look[index]+count+direction)%count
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
   choose(slots.map(key=>Math.floor(Math.random()*categories[key].length)))
 }
 $('clearLook').onclick=()=>{angle=-.18;choose(costumes.Plain.slice())}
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
   open(){angle=-.18;render()},
   step(el,dx){
     if(!el?.dataset.category)return false
     change(el.dataset.category,dx);return true
   }
 }
}
