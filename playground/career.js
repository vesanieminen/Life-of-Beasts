import {tuning} from './vehicle-upgrades.js'
import {businesses,storefront} from './businesses.js'
import {costumes} from './costumes.js'
import {jobNames,professions,trainingGoal} from './progress.js'
import {cottages,vehicles,furniture,milestones,rewards,upgrades,colors as swatches,finishes,feats} from './catalog.js'
import {doorstep} from './housing.js'

const $=id=>document.getElementById(id)
const colors=['#ec3933','#008ec9','#8841de','#27904a']
const hex=c=>'#'+c.toString(16).padStart(6,'0')
const allRewards=[...rewards,...feats]
const art={
 motor:'M3 19a10 10 0 1 1 18 0ZM12 14l5-6M6 13h1m1-5 .7.7M12 6v1m6 6h-1M11 15a1 1 0 1 1 2 0 1 1 0 0 1-2 0Z',
 brakes:'M15 3a9 9 0 1 0 6 12M12 3v6a3 3 0 0 1 3 3h6a9 9 0 0 0-9-9ZM12 15a3 3 0 1 1 0-6m0 9v1M6 12H5',
 grip:'M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0ZM3 11l6 1 3 8 3-8 6-1M9 10h6',
 armor:'M12 2 Q17 5 21 5 Q21 17 12 22 Q3 17 3 5 Q7 5 12 2ZM8 12l3 3 5-6',
 garden:'M12 21V10m0 8Q3 19 3 12q8 0 9 6m0 0q1-6 9-6 0 7-9 6M8 3l4 2 4-2v4a4 4 0 1 1-8 0Z',
 tank:'M3 4h18v16H3Zm0 3h18m-5 6q-3-5-7 0 4 5 7 0Zm-7 0-3-2v4Z',
 pad:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 7v10M15 7v10m-6-5h6',
 ambulance:'M2 5h13v4h4l3 4v4H2ZM6 10h5m-2.5-2.5v5M9 17a3 3 0 1 1-6 0m18 0a3 3 0 1 1-6 0',
 garbage:'M3 5h11v9H3Zm11 3h5l3 5v4H2M6 8v3m5-3v3M9 17a3 3 0 1 1-6 0m18 0a3 3 0 1 1-6 0',
 bulldozer:'M2 10h6V5h7v10H2Zm2 5h10a3 3 0 0 1 0 6H5a3 3 0 0 1 0-6Zm13 3h3m-1-8 2 10h2',
 tow:'M2 12h11V6h5l4 6v5H2Zm10 0L4 3v5H2M9 17a3 3 0 1 1-6 0m18 0a3 3 0 1 1-6 0',
 tractor:'M10 15a4 4 0 1 1-8 0 4 4 0 1 1 8 0m11 1a3 3 0 1 1-6 0 3 3 0 1 1 6 0M4 10V4h8v6h7l3 4M10 15h5m2-5V6',
 cap:'M3 15v-4q0-7 8-7t8 7v4ZM4 15q10 8 18 2l-3-2M11 4q4 2 4 11',
 wrench:'M21 5a5 5 0 0 1-6 7L6 21q-5 1-4-4l9-9a5 5 0 0 1 7-6l-4 4 3 3Z',
 kite:'M4 9 10 2l10 4-3 13Zm0 0 16-3M10 2l7 17q-7 6-10 0t-4-2',
 jelly:'M3 14q0-10 9-10t9 10Zm3 1q-2 2 0 5m6-5q-2 2 0 5m6-5q-2 2 0 5M9 9v1m6-1v1',
 home:'M2 12 12 3l10 9M5 10v11h14V10M10 21v-7h4v7',
 bike:'M10 16a4 4 0 1 1-8 0 4 4 0 0 1 8 0m12 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0M6 16l4-8h5l-4 8H6m5 0L8 5m-2 0h4m8 11L14 4h3',
 scooter:'M7 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0m14 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0M5 15h8l4-5m2 6L15 4h-3',
 pickup:'M2 8v9h20v-6l-4-1-3-5H9v6H2m8-1h8M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m12 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 forklift:'M2 18V9h5V5h6v12H2m5-7 6 3M17 3v15h5M7 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0m8 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 boat:'M2 12h20l-5 6H5ZM7 12l1-6h6l4 6M2 21q2-2 5 0t5 0 5 0 5 0',
 fire:'M2 11h12V7h5l3 5v5H2ZM3 4h9v4H3Zm3 0v4m3-4v4M8 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0m12 0a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 helicopter:'M7 3h14m-7 0v5q8 0 8 6 0 3-5 3h-5q-5 0-5-5t7-4M7 12 2 8V5m7 16h12m-9-4v4m6-4v4',
 plane:'M3 9 10 11 15 3h3l-2 8q6 0 6 2t-6 2l2 6h-3l-5-6H3L1 8Z',
 flats:'M3 21h18M5 21V3h14v18M9 7h1m4 0h1m-6 4h1m4 0h1m-6 4h1m4 0h1m-4 6v-3h2v3',
 stereo:'M2 7h20v13H2ZM5 7l12-5M9 14a2 2 0 1 1-4 0 2 2 0 1 1 4 0m10 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 10h2',
 plant:'M7 14h10l-2 7H9Zm5 0Q2 12 3 4q8 0 9 10Zm1-3q1-9 8-9 1 8-8 9Z',
 bed:'M2 5v15m20 0v-8H2m0 4h20M6 10V7h4v3m2 0V6h7l3 4',
 arcade:'M4 20v-7L6 3h12l2 10v7ZM7 12h10M9 7h6M8 16h2m5 0h1',
 lamp:'M4 13 8 3h8l4 10Zm8 0v8m-5 0h10m0-7v3',
 harness:'M5 3h4l3 7 3-7h4l-3 10v7H8v-7Zm3 12h8M9 10l3 4 3-4',
 gloves:'M6 17 2 11q0-3 3-2l2 2V5a1.7 1.7 0 0 1 3.4 0v5-7a1.7 1.7 0 0 1 3.4 0v7-5a1.7 1.7 0 0 1 3.4 0v6-3a1.7 1.7 0 0 1 3.4 0v4l-3 5v4H6Zm0 0h12',
 springs:'M3 21h18M5 18l14-4-14-4 14-4M7 6l5-4 5 4',
 boots:'M4 3h9v9l6 2q2 1 2 4v3H4ZM4 7h9m-5 4h4m-8 6h17',
 wand:'M3 21 15 9M8 2l1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm10 9 1 4 4 1-4 1-1 4-1-4-4-1 4-1ZM17 7l4-4',
 star:'m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1Z',
 dragon:'M6 9 3 2l7 4h4l7-4-3 7q4 10-6 12Q2 19 6 9Zm3 1 1 1m5-1-1 1m-4 5h4'
}
const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+art[id]+'"/></svg>'
function postcard(h){
 return `<svg class="postcard" aria-hidden="true" viewBox="0 0 220 124">
  <rect width="220" height="124" fill="#86dfff"/><circle cx="185" cy="27" r="15" fill="#ffdd5b"/>
  <path fill="#fffdf3" d="M0 39q6-19 27-16 20-30 47-3 13-1 17 10H0M132 45q9-14 20-9 9-17 25 0 21-1 22 9Z"/>
  <path fill="#7ecd63" d="M0 83Q28 58 92 83T220 76V124H0Z"/><path fill="#ffe5a7" d="M75 124 102 98h20l19 26"/>
  <g stroke="#163651" stroke-width="3">
   ${h.apartment?`<path fill="${hex(h.color)}" d="M51 21h118v80H51Z"/>
   <path fill="#fff5d6" d="M61 68h34v33H61Zm64 0h34v33h-34ZM99 34h22v28H99Z"/>
   <path fill="#6ec2ed" d="M61 33h28v21H61Zm70 0h28v21h-28Z"/>
   <path fill="${hex(h.roof)}" d="M44 16h132v9H44Zm0 44h132v9H44Zm27 9h12v31H71Zm66 0h12v31h-12Z"/>
   <path fill="#fff5d6" d="M103 101V69h14v32ZM75 34v19m70-19v19"/>`:`
   <path fill="${hex(h.color)}" d="M50 55h120v48H50Z"/><path fill="${hex(h.roof)}" d="m41 58 16-28 108 0 16 28Z"/>
   <path fill="#fffaf0" d="M88 58 110 35l22 23v45H88Z"/><path fill="${hex(h.roof)}" d="M98 103V71h24v32Z"/>
   <path fill="#75deff" d="M59 68h20v19H59Zm82 0h20v19h-20Z"/><path stroke-width="2" d="M69 68v19m82-19v19M59 77h20m62 0h20"/>
   <circle cx="110" cy="55" r="6" fill="#ffcf37"/>`}<path fill="#54b86a" d="M18 105q-9-14 9-16 4-15 17-5 16-1 16 21Zm145 0q1-17 13-15 12-22 24 1 9 3 6 14Z"/>
  </g><circle cx="116" cy="87" r="2" fill="#ffdb4f"/>
 </svg>`
}

export function makeCareer({profiles,getBay,getPlayers,applyLook}){
 const style=document.createElement('style');style.textContent=styles;document.body.append(style)
 $('showOptions').insertAdjacentHTML('beforebegin','<button id="showCareer">My Bay</button>')
 $('options').insertAdjacentHTML('beforeend','<button id="homeCareer">'+icon('home')+' My Bay</button>')
 const panel=document.createElement('div')
 panel.id='career';panel.hidden=true;$('panelBack').before(panel)
 panel.innerHTML=`
 <div id="careerSeats" role="group" aria-label="Player">${profiles.map((_,i)=>'<button style="--seat:'+colors[i]+'">P'+(i+1)+'</button>').join('')}</div>
 <div id="careerWallet"></div>
 <div id="careerTabs">${['Homes','Garage','Jobs','Rewards','Shops'].map(t=>'<button>'+t+'</button>').join('')}</div>
 <div id="careerBody"></div><div id="careerNote" role="status"></div>`
 const seats=[...$('careerSeats').children],tabs=[...$('careerTabs').children],body=$('careerBody')
 let slot=0,page=0,home=cottages[0],vehicle=vehicles[0],selected='',second=false
 const active=()=>!document.body.classList.contains('home')&&getBay()&&getPlayers().find(p=>p.slot===slot&&!p.cpu)
 seats.forEach((b,i)=>b.onclick=()=>{slot=i;if(page!==2)selected='';render()})
 tabs.forEach((b,i)=>b.onclick=()=>{page=i;selected='';second=false;vehicle=vehicles[0];render()})
 function button(id,text,disabled=false,pressed=false){
   return '<button data-choice="'+id+'" '+(disabled?'disabled ':'')+(pressed?'aria-pressed="true"':'')+'>'+text+'</button>'
 }
 function purchase(p,label,cost){
   return button('buy',cost>p.coins?'Need '+(cost-p.coins)+' more':label+' · '+cost+' coins',cost>p.coins)
 }
 function switcher(a,b){
   return '<div class="careerSwitch">'+button('first',a,false,!second)+button('second',b,false,second)+'</div>'
 }
 function homes(p){
   const list=second?upgrades:furniture
   const bought=p.ownsHome(home.id),item=list.find(f=>f.id===selected)
   const owned=f=>second?p.upgraded(home.id,f.id):p.furnished(home.id,f.id)
   const nav=cottages.map(h=>button(h.id,icon(h.apartment?'flats':'home')+h.name,false,h===home)).join('')
   const decor=list.map(f=>button(f.id,icon(f.id)+'<span>'+f.name+'</span>'+(owned(f)?'✓':f.price),!bought||owned(f),selected===f.id)).join('')
   body.innerHTML=`
     <div class="bayChoices homes">${nav}</div>
     <div class="bayOffer">
       <div>${postcard(home)}<strong>${home.name}</strong>${home.area}</div>
       <div class="bayDisplay">
         ${switcher('Furniture','Upgrades')}
         <div class="bayChoices decor">${decor}${second?button('roof','Go to roof',!active()||!p.upgraded(home.id,'pad')):''}</div>
         ${!bought?purchase(p,home.apartment?'Buy apartment':'Buy house',home.price):item?purchase(p,'Buy '+item.name,item.price):
             button('visit',active()?'Go home':'Visit in Open World',!active())}
       </div>
     </div>`
   if(second)return 'Plant flowers, add a fish tank or build a roof pad for rooftop travel.'
   if(home.apartment)return bought?'Go home to your balcony. The ramp connects both apartments.':'An upstairs apartment with a private studio and a balcony above the quay.'
   return bought?'Your furniture stays here for everyone to enjoy.':'Buy this house to furnish it and travel here from anywhere in town.'
 }
 function paintShop(p){
   const [tone,finish]=p.snapshot().details.paint[vehicle.id]||[0,0]
   const [name,color]=swatches[tone]
   body.innerHTML=`
     <div class="vehicleInfo paintInfo"><strong>${vehicle.name} · ${name}</strong>
       ${button('paint','Back to garage')}</div>
     <div class="paintSample" data-style="${finishes[finish]}" style="--coat:${hex(color??0xcfdae3)};--trim:${hex(p.paint(vehicle.id)?.trim??0xffffff)}">
       ${icon(vehicle.id)}</div>
     <div class="paintChoices">${swatches.slice(1).map(([label,tint],i)=>button('hue'+(i+1),
       '<i style="background:'+hex(tint)+'"></i><span>'+label+'</span>',false,tone===i+1)).join('')}</div>
     <div class="bayChoices paintFinish">${finishes.map((title,i)=>button('finish'+i,title,!tone,tone>0&&i===finish)).join('')}
       ${button('hue0','Factory',false,!tone)}</div>`
   return 'Pick a color and finish. Your design appears when you call or drive the vehicle.'
 }
 function workshop(p){
   const owns=part=>p.tuned(vehicle.id,part.id)
   const part=tuning.find(m=>selected==='fit-'+m.id),complete=tuning.every(owns)
   const cards=tuning.map(m=>{
     const status=owns(m)?'Fitted':m.price
     const copy=icon(m.id)+'<strong>'+m.name+'</strong><b>'+status+'</b><small>'+m.description+'</small>'
     return button('fit-'+m.id,copy,owns(m),m===part)
   }).join('')
   const action=part?(part.price>p.coins?'Need '+(part.price-p.coins)+' more':'Install '+part.name+' · '+part.price+' coins'):
     complete?'Fully upgraded':'Select an upgrade'
   body.innerHTML=`
     <div class="vehicleInfo paintInfo"><strong>${vehicle.name} · Upgrades</strong>
       ${button('parts','Garage')}</div>
     <div class="bayChoices tuneChoices">${cards}</div>
     ${button('install',action,!part||part.price>p.coins)}`
   return 'Upgrades apply when you drive. Each player keeps their own setup.'
 }
 function garage(p){
   const licensed=p.ownsVehicle(vehicle.id)
   if(licensed&&selected==='paint')return paintShop(p)
   if(licensed&&(selected==='parts'||selected.startsWith('fit-')))return workshop(p)
   const count=licensed?tuning.filter(part=>p.tuned(vehicle.id,part.id)).length:0
   const fleet=second?vehicles.slice(8):vehicles.slice(0,8)
   body.innerHTML=switcher('Town & travel','Work vehicles')+`
     <div class="bayChoices garage">${fleet.map(v=>button(v.id,icon(v.id)+'<span>'+v.name+'</span>'+
     (p.ownsVehicle(v.id)?'✓':v.price),false,v===vehicle)).join('')}</div>
     <div class="vehicleInfo${licensed?' carActions':''}"><strong>${vehicle.name}
     ${licensed?'<small>'+count+' / '+tuning.length+' upgrades</small>':''}</strong>
     ${licensed?button('paint','Paint')+button('parts','Upgrades')+button('call',active()?'Call vehicle':'Call in town',!active()):purchase(p,'Buy',vehicle.price)}</div>`
   return licensed?'Call your vehicle to open ground. Boats return to the dock.':'Buy this vehicle to customize, upgrade and call it anywhere in town.'
 }
 function jobs(p){
   const {runs}=p.snapshot().career
   const mid=Math.ceil(jobNames.size/2)
   const nav='<div class="careerSwitch">'+button('first','Jobs 1–'+mid,false,!selected&&!second)+
     button('second','Jobs '+(mid+1)+'–'+jobNames.size,false,!selected&&second)+
     button('professions','Professions',false,!!selected)+'</div>'
   if(selected){
     const current=professions.find(t=>t.id===selected)
     body.innerHTML=nav+'<div class="bayChoices trades">'+professions.map(t=>{
       const active=p.equipped(t.id),n=p.training(t.id)
       return button(t.id,icon(t.id)+'<strong>'+t.name+'</strong><b>'+t.gear+'</b><span>'+t.effect+'</span>'+
         '<small>'+(active?'✓ Equipped':n+' / '+trainingGoal+' jobs')+'</small>',false,current===t)
     }).join('')+'</div>'
     return current?current.name+' · '+current.jobs.map(key=>jobNames.get(key)).join(' · '):
       'Choose a profession to see its jobs. Complete '+trainingGoal+' to equip its gear in Open World.'
   }
   body.innerHTML=nav+'<div class="careerJobs">'+
     [...jobNames].slice(second?mid:0,second?jobNames.size:mid).map(([id,name])=>{
     const level=p.level(id),n=runs[id]||0,goal=milestones[level]
     const progress=goal?100*(n-milestones[level-1])/(goal-milestones[level-1]):100
     return `<div><strong>${name}</strong><div><span>Lv ${level}</span>${goal?n+' / '+goal:'Max'}${level>1?'<span class="rankPay"> · +'+p.bonus(id)+'</span>':''}</div>
      <div class="jobProgress"><div style="width:${progress}%"></div></div></div>`
   }).join('')+'</div>'
   return 'Each level adds 5 coins per job. Reach level 3 to unlock Dragon.'
 }
 function prizeLook(p,reward){
   if(reward.index===undefined)return costumes[reward.name]
   const look=p.look.slice()
   look[reward.index]=reward.n??costumes.Starbound[reward.index]
   return look
 }
 function prizes(p){
   const stats=p.stats
   body.innerHTML=switcher('Stars & jobs','Achievements')+'<div class="bayChoices rewards">'+(second?feats:rewards).map((r,i)=>{
     const n=r.key?stats[r.key]:r.career?stats.best:stats.stars.length,won=n>=r.target
     const wearing=prizeLook(p,r).every((part,j)=>p.look[j]===part)
     const progress=r.tip|| (r.career?'Job level '+n+' / '+r.target:n+' / '+r.target+' stars')
     return button(i+(second?4:0),icon((second?['cap','wrench','kite','jelly']:['boots','wand','star','dragon'])[i])+'<span>'+(r.item||r.name)+'<span>'+(won?wearing?'Wearing':'Wear now':progress)+'</span></span>',!won||wearing,won)
   }).join('')+'</div>'
   if(second)return 'See Trophies for achievement progress and clues to hidden pearls.'
   return 'Find distinct stars and level up jobs. Unlocked pieces also appear in your wardrobe.'
 }
 function render(message){
   const focus=body.contains(document.activeElement)?document.activeElement.dataset.choice:null
   const p=profiles[slot]
   seats.forEach((b,i)=>{
     b.setAttribute('aria-pressed',String(i===slot))
     b.title=profiles[i].label
     const name=document.createElement('span')
     name.textContent=profiles[i].name;b.replaceChildren(name)
   })
   tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===page)))
   $('careerWallet').textContent=p.coins+' coins'
   const hint=page===4?storefront(body,p,getBay()?.trade,selected,button):[homes,garage,jobs,prizes][page](p)
   $('careerNote').textContent=(message||hint)+(p.saved?'':' · Session only')
   if(focus){
     const next=body.querySelector('[data-choice="'+focus+'"]')
     const target=next&&!next.disabled?next:tabs[page]
     target.focus({preventScroll:true})
   }
 }
 body.onclick=e=>{
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   const id=b.dataset.choice,p=profiles[slot],bay=getBay()
   if(page===2&&id!=='first'&&id!=='second'){selected=id;return render()}
   if(id==='first'||id==='second'){
     second=id==='second';selected=''
     if(page===1)vehicle=vehicles[second?8:0]
     return render()
   }
   if(page===4){
     if(id==='invest'){
       const shop=businesses.find(b=>b.id===selected)||businesses[0]
       if(!shop||!p.purchase('businesses',shop.id))return render('Check your wallet and try again.')
       return render(shop.name+' is yours. Income goes straight to your wallet.')
     }
     selected=id
     return render()
   }
   if((id==='visit'||id==='roof')&&active()&&(bay.law?.jailed(active())||bay.law?.stars(active())))return render('Lose the police before traveling home.')
   if(id==='visit'||id==='roof')return render(bay.homes.visit(active(),home,id==='roof'))
   if(id==='parts'){
     selected=selected==='parts'||selected.startsWith('fit-')?'':'parts'
     return render()
   }
   if(id.startsWith('fit-')){selected=id;return render()}
   if(id==='install'){
     const part=tuning.find(m=>selected==='fit-'+m.id)
     if(!part||!p.tune(vehicle.id,part.id))return render('Check your wallet and try again.')
     if(active())bay.cars.tune(active(),vehicle.id)
     selected='parts'
     return render(part.name+' installed on your '+vehicle.name+'.')
   }
   if(id==='paint'){selected=selected==='paint'?'':'paint';return render()}
   if(id.startsWith('hue')||id.startsWith('finish')){
     const [tone,finish]=p.snapshot().details.paint[vehicle.id]||[0,0]
     const color=id.startsWith('hue')
     if(p.repaint(vehicle.id,color?Number(id.slice(3)):tone,color?finish:Number(id.slice(6)))&&active())bay.cars.paint?.(active(),vehicle.id)
     return render()
   }
   if(id==='call'&&bay.law?.jailed(active()))return render('No vehicle calls from jail.')
   if(id==='call')return render(bay.cars.recall(active(),vehicle.id))
   if(id==='buy'){
     const item=(second?upgrades:furniture).find(f=>f.id===selected)
     const kind=page===1?'vehicles':item?(second?'upgrades':'furniture'):'homes'
     const key=page===1?vehicle.id:item?home.id+':'+item.id:home.id
     if(!p.purchase(kind,key))return render('Check your wallet and try again.')
     selected=''
     bay?.homes.sync()
     return render(page===1?vehicle.name+' added to your garage.':item?item.name+' added at '+home.name+'.':home.name+' is yours!')
   }
   if(page===0){
     const h=cottages.find(h=>h.id===id)
     if(h){home=h;selected=''}
     else selected=id===selected?'':id
   }else if(page===1)vehicle=vehicles.find(v=>v.id===id)
   else if(page===3){
     const reward=allRewards[+id]
     if(p.wear(prizeLook(p,reward)))applyLook(slot)
   }
   render()
 }
 return {show(visible,playerSlot){
   panel.hidden=!visible
   if(!visible)return
   selected=''
   if(playerSlot!==undefined){
     slot=playerSlot;page=0;second=false;home=doorstep(active())||home
   }
   getBay()?.homes.sync()
   render()
 }}
}
const styles=`
#showCareer,#homeCareer{background:#a4ecdc;box-shadow:0 3px #4ba89f}
body:not(.bay) #showCareer{display:none}
article:has(#career:not([hidden])){position:relative;width:min(670px,96vw);max-height:96dvh;padding:18px 22px 19px}
article:has(#career:not([hidden])) h2{text-align:left;margin:0 0 16px}
#career:not([hidden])~#panelBack{position:absolute;top:15px;right:22px;margin:0;width:95px;height:40px;background:var(--yellow);box-shadow:0 3px #df9923}
#careerWallet{position:absolute;top:20px;right:132px;color:#764607;background:#ffed9d;border-radius:20px;padding:5px 13px;font-size:15px}
#career button{height:40px;margin:0;border:2px solid #16365135;background:#fff;box-shadow:0 2px #16365144;font-size:16px}
#career button:hover{background:#ffedab}
#career button[aria-pressed=true]{border-color:#163651;box-shadow:0 3px #163651;background:#ffdf72}
#careerSeats,#careerTabs,.bayChoices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#careerSeats button:before{flex:none;content:'';border-radius:50%;background:var(--seat);width:13px;height:13px}
#careerSeats span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#careerTabs{margin:16px 0;grid-template-columns:repeat(5,minmax(0,1fr))}
#careerBody .shops{grid-template-columns:repeat(2,minmax(0,1fr))}
#careerBody .shops button{display:grid;grid-template-columns:52px 1fr;height:77px;gap:0 6px;padding:8px;text-align:left;justify-items:start}
#careerBody .shops svg{grid-row:span 2;width:51px;height:auto;stroke:#183451;stroke-width:1.75;stroke-linejoin:round}
#careerBody .shops small{font-size:13px;text-transform:none;letter-spacing:0}
#careerBody .shopIncome{display:flex;align-items:center;justify-content:space-between;gap:10px;background:#233960;color:white;margin-top:12px;padding:12px;border-radius:15px;min-height:64px}
#careerBody .shopIncome button{color:#19385b;max-width:45%;background:#ffdf72;height:auto;min-height:36px;font-size:15px}
@media(max-width:520px){
 #career #careerTabs{gap:3px}
 #career #careerTabs button{padding:0 1px;font-size:clamp(10px,2.85vw,14px)}
 #careerBody .shops button{grid-template-columns:auto;text-align:center;justify-items:center;grid-template-rows:38px auto auto;height:96px;font-size:14px;padding:5px}
 #careerBody .shops svg{grid-row:auto;width:42px}
 #careerBody .shops small{font-size:11px}
 #careerBody .shopIncome{font-size:13px}
}
@media(max-height:450px) and (min-width:521px){
 #career #careerBody .shops{grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
 #career #careerBody .shops button{grid-template-columns:auto;text-align:center;justify-items:center;grid-template-rows:33px auto auto;padding:2px;height:76px;font-size:12px}
 #career #careerBody .shops svg{grid-row:auto;width:35px}
 #career #careerBody .shops small{font-size:10px}
 #career #careerBody .shopIncome{font-size:12px;margin-top:6px;min-height:32px;padding:2px 6px}
 #career #careerBody .shopIncome button{min-height:26px;font-size:12px}
}
.bayChoices.homes{grid-template-columns:repeat(4,minmax(0,1fr))}
.careerSwitch{display:flex;gap:6px;margin-bottom:10px}
#careerBody .careerSwitch button{background:#d6e5ed;font-size:14px;height:32px}
#careerBody .careerSwitch button[aria-pressed=true]{background:#ffdf72}
.bayOffer .careerSwitch{margin:0}
#careerBody .carActions strong{flex:1;text-align:left}
#careerBody .carActions strong small{display:block;color:#12695e;font-size:12px}
#careerBody .carActions button{width:22%;flex:none;padding:0 6px}
#careerBody .tuneChoices{grid-template-columns:repeat(2,minmax(0,1fr));margin:12px 0}
#careerBody .tuneChoices button{height:80px;text-align:left;display:grid;grid-template-columns:auto 1fr auto;grid-template-rows:auto auto;gap:4px 8px;padding:8px 11px}
#careerBody .tuneChoices button:disabled{background:#dff4ef;color:#075c55}
#careerBody .tuneChoices b{background:#ffdf72;color:#704200;border-radius:12px;padding:3px 9px;font-size:14px}
#careerBody .tuneChoices button:disabled b{color:#fff;background:#07796b}
#careerBody .tuneChoices small{grid-column:span 3;align-self:start;letter-spacing:normal;text-transform:none;font-size:13px;line-height:1.24;white-space:normal}
#careerBody [data-choice=install]:enabled{background:#ffcf37;box-shadow:0 3px #d69528}
#careerBody .paintInfo{margin:0;padding:7px 12px}
#careerBody .paintInfo button{max-width:38%}
#careerBody .paintSample{background:var(--coat);border-radius:16px;position:relative;display:grid;place-items:center;margin:10px 0;overflow:hidden;height:72px}
#careerBody .paintSample[data-style=stripe]{background:linear-gradient(112deg,var(--coat) 33%,var(--trim) 33% 41%,var(--coat) 41%)}
#careerBody .paintSample[data-style=rally]{background:linear-gradient(112deg,var(--coat) 25%,var(--trim) 25% 35%,var(--coat) 35% 39%,var(--trim) 39% 43%,var(--coat) 43%)}
#careerBody .paintSample svg{width:63px;height:63px;stroke:var(--ink);fill:white}
.paintChoices{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:11px}
.paintChoices i{display:block;width:17px;height:17px;border-radius:50%;border:1px solid #16365144;flex:none}
#careerBody .paintChoices button{justify-content:flex-start;padding:0 10px}
.paintFinish button{text-transform:capitalize}
#careerTabs button{background:#dcebf4}
#careerTabs button[aria-pressed=true]{background:#087d81;color:white}
#careerBody button{font-size:15px;gap:6px}
#careerBody svg{flex:none;width:24px;stroke-width:1.9}
#careerBody .postcard{display:block;width:100%;height:auto;stroke:none;fill:none;border-radius:13px;margin:0 auto 8px;max-width:234px}
.bayOffer{display:grid;grid-template-columns:42% 1fr;gap:14px;margin-top:16px}
.bayOffer>div,.vehicleInfo{background:#dff4ef;padding:12px;border-radius:17px;font-size:14px;text-align:center}
.bayOffer strong,.vehicleInfo strong{font-size:19px;display:block}
.bayOffer .bayDisplay{background:#ecf0f7;display:flex;flex-direction:column;justify-content:space-between;gap:10px}
.bayChoices.decor{grid-template-columns:repeat(2,minmax(0,1fr))}
#career .decor button,#career .garage button{justify-content:flex-start;padding:0 10px}
#career .decor button span,#career .garage button span{margin-right:auto}
#career button:disabled:not([aria-pressed=true]){color:#516579;background:#eef2f6;cursor:default;transform:none}
#careerBody .garage button{height:66px;display:grid;grid-template-columns:1fr auto;gap:2px}
#careerBody .garage svg{grid-column:span 2;justify-self:center;width:34px;height:31px}
#careerBody [data-choice=buy]:enabled,#careerBody [data-choice=visit]:enabled,#careerBody [data-choice=call]:enabled{background:#ffcf37;box-shadow:0 3px #d69528}
.vehicleInfo{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:15px;padding:13px 20px}
.vehicleInfo button{max-width:56%}
.trades{grid-template-columns:repeat(2,minmax(0,1fr))}
#careerBody .trades button{height:113px;display:grid;grid-template-columns:52px 1fr;grid-template-rows:repeat(4,auto);gap:0 12px;text-align:left;padding:9px 16px}
#careerBody .trades svg{grid-row:span 4;width:100%;fill:#91dcd4}
.trades strong{font-size:18px}
.trades b{color:#006961;font-size:19px;letter-spacing:-.4px}
.trades span,.trades small{font-size:13px}
.trades small{color:#22547a;letter-spacing:.5px}
@media(max-width:615px){
 #careerBody .trades button{grid-template-columns:33px 1fr;gap:0 6px;padding:5px;height:93px}
 .trades strong{font-size:15px}
 .trades b{font-size:15px}
 .trades span,.trades small{font-size:11px}
}
@media(max-width:615px),(max-height:570px){
 #careerBody .tuneChoices{margin:8px 0}
 #careerBody .tuneChoices button{height:63px;font-size:13px;padding:6px;gap:3px 4px}
 #careerBody .tuneChoices small,#careerBody .tuneChoices b{font-size:11px}
 #careerBody .tuneChoices b{padding:1px 5px}
}
@media(max-width:510px){
 #careerBody .carActions{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin-top:11px}
 #careerBody .carActions strong{grid-column:span 3;display:flex;align-items:center;justify-content:space-between}
 #careerBody .carActions button{width:100%;max-width:none;padding:0 2px;font-size:12px}
 #careerBody .tuneChoices button{height:79px}
 #careerBody .tuneChoices small{text-align:center}
 #careerBody .tuneChoices b{padding:1px 3px;font-size:10px}
 #careerBody .paintInfo strong{font-size:14px}
 #careerBody .trades button{grid-template-columns:1fr;text-align:center;height:134px}
 #careerBody .trades svg{grid-row:auto;width:32px;justify-self:center}
}
@media(max-height:450px) and (min-width:511px){
 #careerBody .trades button{height:66px;grid-template-columns:32px auto 1fr;grid-template-rows:auto auto;gap:0 7px;padding:4px 7px}
 #careerBody .trades svg{grid-row:span 2}
 .trades small{grid-column:2;grid-row:2}
 .trades strong,.trades b{font-size:14px}
 .trades span,.trades small{font-size:11px}
}
@media(max-height:360px) and (min-width:511px){
 #careerBody .tuneChoices button{height:45px;padding:2px 6px}
 #careerBody .tuneChoices{margin:6px 0;gap:5px}
 #careerBody .carActions button{font-size:12px}
 #careerBody .carActions strong small{font-size:10px}
 #careerBody .trades button{height:48px}
}
.careerJobs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.careerJobs>div{border-radius:12px;background:#dfeff3;padding:6px 11px;font-size:13px;color:#295575}
.careerJobs strong{font-size:15px;color:var(--ink)}
.careerJobs span{margin-right:12px;color:#006962}
.careerJobs .rankPay{margin:0;color:#295575}
.jobProgress{height:5px;border-radius:6px;background:#bed8e2;overflow:hidden;margin-top:4px}
.jobProgress>div{height:100%;background:#079582}
.rewards{grid-template-columns:repeat(2,minmax(0,1fr))}
#careerBody .rewards button{height:93px;gap:15px;font-size:19px}
#careerBody .rewards svg{width:47px}
#careerBody .rewards span span{display:block;font-size:14px;margin-top:5px}
#careerNote{font-size:14px;margin:15px 3px 0;text-align:center;color:#245470}
@media(max-height:710px){.bay #pauseActions button{height:clamp(34px,6.1dvh,43px);margin-top:7px}}
@media(max-height:520px){body.bay:not(.competition) #pauseActions #resume{grid-column:auto}.bay #pauseActions button{height:clamp(31px,10.5dvh,42px);margin:0}}
@media(max-width:615px),(max-height:570px){
 article:has(#career:not([hidden])){padding:10px 12px 14px}
 article:has(#career:not([hidden])) h2{font-size:23px;margin-bottom:12px}
 #career:not([hidden])~#panelBack{top:8px;right:12px;width:74px;height:31px;font-size:14px}
 #careerWallet{top:10px;right:96px;font-size:13px;padding:5px 8px}
 #careerSeats,#careerTabs,.bayChoices{gap:7px}
 #career button,#careerBody button{border-radius:11px;font-size:13px;height:34px;gap:5px;padding:0 3px}
 #careerBody svg{width:19px}
 #careerTabs{margin:11px 0}
 .bayOffer{gap:8px;margin-top:11px}
 .bayOffer>div,.vehicleInfo{font-size:12px;padding:8px}
 .bayOffer strong,.vehicleInfo strong{font-size:15px}
 #career .decor button,#career .garage button{padding:0 6px}
 #careerBody .garage button{height:54px}
 #careerBody .garage svg{width:25px;height:23px}
 #careerBody .rewards button{font-size:16px;height:73px;gap:7px}
 #careerBody .rewards svg{width:31px}
 #careerBody .rewards span span{font-size:12px}
 .careerJobs{gap:5px}
 .careerJobs>div{font-size:11px;padding:4px 6px}
 .careerJobs strong{font-size:13px}
 #careerNote{font-size:12px;margin:11px 2px 0}
}
@media(max-width:510px){
 #careerTabs button{font-size:12px}
 .paintChoices{grid-template-columns:repeat(3,minmax(0,1fr))}
 #careerBody .paintChoices button{font-size:11px;padding:0 3px;gap:3px}
 .paintChoices i{width:12px;height:12px}
 .bayChoices.homes,.bayChoices.garage{grid-template-columns:repeat(2,minmax(0,1fr))}
 .bayOffer{grid-template-columns:1fr}
 .bayOffer .bayDisplay{gap:7px}
 #careerBody .postcard{max-width:43%;float:left;margin:0 9px 0 0}
 .bayOffer>div:first-child{align-content:center}
 #careerBody .garage button{display:flex;height:42px}
 #careerBody .garage svg{width:19px}
 #careerBody .rewards button{height:96px;flex-direction:column}
 .careerJobs{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-height:450px) and (min-width:511px){
 #career:not([hidden]){display:grid;grid-template-columns:1fr 1fr;gap:10px}
 #careerTabs{margin:0}
 #career button{font-size:12px}
 #careerSeats button:before{width:9px;height:9px}
 #careerBody,#careerNote{grid-column:span 2}
 #careerNote{margin:0}
 #careerBody .postcard{max-width:142px}
 .bayOffer>div{padding:6px}
 .bayOffer{margin-top:8px}
 .bayOffer .bayDisplay{gap:5px}
 .careerJobs>div{padding:2px 7px}
 .careerJobs strong{float:left;font-size:12px}
 .careerJobs>div>div{text-align:right}
 .careerJobs span{margin-right:5px}
 .jobProgress{clear:both;height:4px}
}
@media(max-width:370px){
 #careerBody .garage button{font-size:12px;padding:0 4px;gap:3px}
 #careerBody .garage svg{width:17px}
}
@media(max-height:625px) and (max-width:510px){
 #careerBody .postcard{max-width:65px}
 .bayChoices.homes{grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}
 #careerBody .homes button{font-size:11px;height:34px;line-height:1.04}
 #careerBody .homes svg{display:none}
 .bayOffer .bayDisplay{gap:5px}
 .bayOffer{margin-top:7px;gap:6px}
 .bayOffer>div{padding:5px}
 #careerNote{font-size:11px;margin-top:8px}
}
@media(max-height:690px) and (max-width:510px){
 .careerJobs{gap:4px}
 .careerJobs>div{line-height:1.12;padding:3px 6px}
 .careerJobs strong{font-size:12px}
 .jobProgress{margin-top:2px;height:3px}
}
@media(max-height:450px) and (max-width:650px){
 .careerJobs .rankPay{display:none}
 .careerJobs strong{font-size:11px}
}
@media(max-height:570px),(max-width:615px){
 #careerBody .careerSwitch button{font-size:12px;height:27px}
 .careerSwitch{margin-bottom:7px}
}
@media(max-height:450px) and (min-width:511px){
 .bayChoices.homes{grid-template-columns:repeat(4,minmax(0,1fr))}
 #careerBody .homes svg{display:none}
 #careerBody .homes button{font-size:11px}
 .bayOffer{grid-template-columns:33% 1fr}
 .bayChoices.decor{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
 #careerBody .decor button{font-size:11px;padding:0 6px}
 #careerBody .decor svg{display:none}
 #careerBody .paintSample{display:none}
 #careerBody .paintInfo{margin-bottom:8px;padding:3px 8px}
 #careerBody .garage button{height:46px}
 #careerBody .garage svg{width:20px;height:18px}
 .vehicleInfo{margin-top:8px;padding:5px 8px}
}
@media(max-height:360px) and (min-width:511px){
 #career:not([hidden]){gap:7px}
 #careerBody button{height:27px}
 #careerBody .homes button{height:22px}
 #careerBody .homes{gap:4px}
 #careerBody .bayOffer{margin-top:5px}
 #careerBody .garage button{display:flex;height:33px;padding:0 4px;font-size:11px}
 #careerBody .rewards button{height:56px}
 #careerBody .paintChoices button{height:26px}
 .paintChoices{margin-bottom:7px;gap:5px}
 #careerBody .careerSwitch button{height:24px}
 .vehicleInfo{margin-top:10px;padding:7px}
 #careerBody .postcard{margin-bottom:3px}
 #careerBody .bayOffer .bayDisplay{gap:3px;padding:3px}
 #careerBody .bayDisplay button{height:24px}
 #careerBody .postcard{max-width:107px}
 .bayOffer>div{font-size:11px;text-align:center;padding:4px}
 #careerNote{font-size:11px}
}
`
