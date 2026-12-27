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

export function makeWardrobe(renderer,mascot,outfits,profiles,apply,keyboard){
 const preview=$('storePreview'),draw=makePreview(renderer,preview)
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
 const cards=shopCards(),checkout=$('checkout'),seats=$('dressSeats')
 let shopping=false,rack=0,selected=0,slot=0,angle=-.18
 const editors=new Map()
 const fields=['costume',...slots,'shape','color']
 // Draw into one reusable WebGL target. A card keeps its own 2D copy
 // until that player changes something, even with four controllers.
 function showLook(index,look,yaw,canvas=preview){
   outfits.dress(model,index,look)
   model.rotation.y=yaw
   draw(studio,camera)
   if(canvas!==preview){
     const ctx=canvas.getContext('2d')
     ctx.clearRect(0,0,canvas.width,canvas.height)
     ctx.drawImage(preview,0,0,canvas.width,canvas.height)
   }
 }
 function turn(canvas,button,rotation,rotate){
   button.onclick=()=>rotate(rotation()+Math.PI)
   let startX,initial,pending=false,next
   canvas.onpointerdown=e=>{
     canvas.setPointerCapture(e.pointerId);startX=e.clientX;initial=rotation()
   }
   canvas.onpointermove=e=>{
     if(!canvas.hasPointerCapture(e.pointerId))return
     next=initial+(e.clientX-startX)*Math.PI*2/canvas.clientWidth
     if(pending)return
     pending=true
     requestAnimationFrame(()=>{
       pending=false
       if(canvas.isConnected&&!$('wardrobe').hidden&&canvas.getClientRects().length)rotate(next)
     })
   }
 }
 function editor(player){
   const {slot,profile}=player
   const root=$('fittingCard').content.firstElementChild.cloneNode(true)
   root.dataset.slot=slot
   root.setAttribute('aria-label',profile.label+' wardrobe')
   const find=key=>root.querySelector('.'+key)
   const canvas=find('fitting'),rows=[]
   for(const id of ['fitting','turnLook','clothes','clearLook','shuffleLook','saveLook'])find(id).id=id+(slot||'')
   let index=0,angle=-.18
   const previewLook=()=>showLook(slot,profile.look,angle,canvas)
   turn(canvas,find('turnLook'),()=>angle,yaw=>{angle=yaw;previewLook()})
   function label(){
     find('device').textContent=player.controller!==null?'Pad '+(player.controller+1):keyboard.device(player.arrows)
   }
   function render(){
     root.style.setProperty('--seat',player.color)
     find('identity').textContent=profile.label
     find('saveLook').textContent=profile.coins+' coins · '+(profile.saved?'Saved':'Session only')
     const look=profile.look
     for(const row of rows){
       const category=row.dataset.category,i=slots.indexOf(category)
       const name=category==='shape'?shapes[profile.shape][0]:category==='color'?colors[profile.color][0]:
         i<0?names[preset(look)]||'Custom':categories[category][look[i]]
       row.querySelector('strong').textContent=name
       row.title=category+' · '+name
     }
     previewLook()
   }
   function select(i){
     index=(i+rows.length)%rows.length
     find('rowNav').querySelector('span').textContent=fields[index]
     for(const [j,row] of rows.entries()){
       row.classList.toggle('current',j===index)
       row.tabIndex=j===index?0:-1
     }
   }
   function available(i){
     return categories[slots[i]].map((_,n)=>n).filter(n=>profile.owns(i,n))
   }
   function choose(look){
     if(profile.wear(look)){apply(slot);render()}
   }
   function change(direction){
     const look=profile.look.slice(),category=fields[index],i=slots.indexOf(category)
     const cycle=(n,list)=>(n+list.length+direction)%list.length
     if(category==='shape'||category==='color'){
       const {shape,color}=profile
       profile.style(category==='shape'?cycle(shape,shapes):shape,category==='color'?cycle(color,colors):color)
       angle=-.18;apply(slot);render()
     }else if(i<0){
       const unlocked=names.filter(name=>costumes[name].every((n,j)=>profile.owns(j,n)))
       const active=unlocked.indexOf(names[preset(look)])
       const next=active<0?(direction>0?1:unlocked.length-1):cycle(active,unlocked)
       angle=-.18;choose(costumes[unlocked[next]])
     }else{
       const options=available(i)
       look[i]=options[cycle(options.indexOf(look[i]),options)]
       if(category==='back')angle=look[i]?Math.PI-.3:-.18
       else if(Math.cos(angle)<0)angle=-.18
       choose(look)
     }
   }
   for(const [i,category] of fields.entries()){
     const row=document.createElement('button')
     row.dataset.category=category
     row.innerHTML='<span>'+category+'</span><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg><strong></strong><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>'
     row.onclick=e=>{
       select(i)
       change(e.detail&&e.clientX<row.querySelector('strong').getBoundingClientRect().left?-1:1)
     }
     rows.push(row);find('clothes').append(row)
   }
   find('prevRow').onclick=()=>select(index-1)
   find('nextRow').onclick=()=>select(index+1)
   find('shuffleLook').onclick=()=>{
     angle=-.18
     choose(slots.map((_,i)=>{
       const choices=available(i)
       return choices[Math.floor(Math.random()*choices.length)]
     }))
   }
   find('clearLook').onclick=()=>{angle=-.18;profile.style(0,0);choose(costumes.Plain.slice())}
   select(0);render()
   return {root,label,move(dx,dy,action){
     if(dy)select(index+dy)
     else if(dx)change(dx)
     else if(action)find(action).click()
   }}
 }
 let roster=''
 function sync(players){
   if(shopping||$('wardrobe').hidden)return
   const key=players.map(p=>[p.slot,p.controller,p.arrows].join('/')).join(',')
   if(key===roster)return
   roster=key
   for(const p of editors.keys())if(!players.includes(p))editors.delete(p)
   const list=players.slice().sort((a,b)=>a.slot-b.slot)
   for(const p of list){
     if(!editors.has(p))editors.set(p,editor(p))
     editors.get(p).label()
   }
   seats.replaceChildren(...list.map(p=>editors.get(p).root))
   const multi=list.length>1
   $('wardrobe').classList.toggle('together',multi)
   seats.style.setProperty('--count',list.length)
   const hints=['↕ Category   ↔ Change']
   if(list.some(p=>p.controller!==null))hints.push('X Reset   Y Shuffle   LB Turn')
   if(list.length<4)hints.push(list.some(p=>p.arrows)?'Start to join':'2 or Start to join')
   if(players[0].controller!==null)hints.push('B Done')
   $('dressHint').textContent=hints.join('   ·   ')
 }
 function render(){displayStock(profiles[slot])}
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
   showLook(slot,next,angle)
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
 turn(preview,$('storeTurn'),()=>angle,yaw=>{angle=yaw;render()})
 return {
   open(shopper,players){
     shopping=!!shopper
     $('wardrobe').classList.toggle('shopping',shopping)
     editors.clear();roster='';seats.replaceChildren()
     if(!shopping)return sync(players)
     $('wardrobe').classList.remove('together')
     slot=shopper.slot;rack=selected=0;angle=-.18;render()
   },
   sync,
   move(p,dx,dy,action){editors.get(p)?.move(dx,dy,action)},
   step(el,dx){
     if(!shopping)return false
     browse(dx);return true
   }
 }
}
