const $=id=>document.getElementById(id)
const places=[
 ['Promenade','Parcel pickup & karts',0,22,0],
 ['Warehouse','Freight lift & team crates',-77,-6,0],
 ['Zip tower','Climb the ladder',-57,-16,0],
 ['Funfair','Coaster & bumper cars',-74,8,Math.PI],
 ['Sky wheel','Gondolas & rope swing',-61,20,Math.PI],
 ['Airport','Hangars & runway',70,-24,0],
 ['Construction','Heavy machinery',64,0,-1.2],
 ['Farm','Barn & fields',69,19,-3.02],
 ['North Gardens','Villa & manor',-20,-39,0],
 ['Lighthouse','Dive off the north shore',12,-53,0],
 ['Gem Ridge','Switchbacks & crystal caves',-72,-65,0],
 ['Twin Rivers','Orchard & windmill',-18,-83,0],
 ['Downtown','Towers & elevators',68,-60,0],
 ['Container port','Ships & cargo crane',62,-95,0]
]
const emblems={
 city:'<path fill="#ffb750" d="M3 28V12h9v16M20 28V9h9v19Z"/><path fill="#89cceb" d="M11 28V4h10v24Z"/><path d="M1 28h30M14 9h4m-4 5h4m-4 5h4m-4 5h4M6 17h2m-2 5h2m16-9h2m-2 5h2m-2 5h2"/>',
 ocean:'<path fill="#fc7866" d="m2 16 14-4 14 4-6 10H8Z"/><path fill="white" d="M7 15V8h18v7l-9-3Z"/><path d="M12 8V4h8v4M16 12v13M2 28q4-3 7 0 4 3 7 0 4-3 7 0 4 3 7 0"/>',
 alpine:'<path fill="#82b3d3" d="M2 25 13 5l7 10 3-4 7 14Z"/><path fill="white" d="m8 14 5-9 7 10-6-2-2 3Z"/>',
 pine:'<path fill="#ba773c" d="M13 21h6v8h-6Z"/><path fill="#20ae82" d="M16 3 6 16h4l-6 8h24l-6-8h4Z"/>',
 orchard:'<path fill="#fa664e" d="M16 12C3 5 0 24 13 29l3-1 3 1c13-5 10-24-3-17Z"/><path fill="#7dcb4c" d="M16 11Q16 1 27 4q-1 7-11 7Zm0 1-4-9"/>',
 dunes:'<circle cx="22" cy="10" r="6" fill="#ffb238"/><path fill="#ffda77" d="M2 25Q8 5 30 25Z"/><path fill="#ea8849" d="M12 25q17-23 18 0Z"/>',
 marsh:'<path d="M12 24V10m7 13 2-11M9 24l-4-7m17 6 6-7"/><path fill="#de8651" d="M10 4h4v10h-4Zm10 3 4 .5-1 8-4-.5Z"/><path stroke="#048ba0" stroke-width="4" d="M4 26h24"/>',
 mesa:'<path fill="#ed8946" d="M2 26 7 9h11l4 10h5l3 7Z"/><path fill="#ffc365" d="M6 6h13v6H6ZM5 17h16l1 3H4Z"/>',
 meadow:'<path fill="#fffdf5" d="M16 8c5-10 15 1 8 7 11 4 2 17-7 9-5 12-17 1-9-7C-4 12 5 2 16 8Z"/><circle fill="#ffc73a" cx="16" cy="16" r="5"/>',
 moor:'<path fill="#ad83df" d="M3 25 4 15l9-4 6 4 5-8h4l2 18Z"/><path fill="#825ab8" d="M3 23Q15 9 30 22v5H3Z"/>'
}
// The same vehicle may have been driven or called away since the last visit.
function nearbyRide(place,fleet){
 let best=16,label=''
 for(const k of fleet){
   if(!k.b.world||k.driver||k.private||k.airborne||k.towedBy||k.b.velocity.length()>2)continue
   const v=k.b.position,d=Math.hypot(v.x-place.x,v.z-place.z)
   if(d<best){best=d;label=k.name+' · '+Math.round(d)+' m'}
 }
 return label
}
function stopButton(place,fleet){
 const b=document.createElement('button'),title=document.createElement('strong'),detail=document.createElement('small')
 const icon=emblems[place.biome]
 if(icon)title.innerHTML='<svg aria-hidden="true" viewBox="0 0 32 32">'+icon+'</svg>'
 title.append(place.name);detail.textContent=place.detail
 b.dataset.stop=place.name;b.append(title,detail)
 if(place.biome){
   const ride=nearbyRide(place,fleet)
   if(ride){
     const note=document.createElement('small')
     note.className='ride';note.textContent=ride;b.append(note)
   }
 }
 return b
}
function landingSpot(site,place,avoid){
 for(let j=0;j<=32;j++){
   const r=Math.ceil(j/8)*1.8
   const x=place.x+r*Math.cos(j*Math.PI/4),z=place.z+r*Math.sin(j*Math.PI/4)
   if(avoid.some(v=>Math.hypot(v.x-x,v.z-z)<1.55)||!site.at(x,z)?.hp)continue
   const h=site.height(x,z)
   if(!Number.isFinite(h)||site.occupied(x,z))continue
   // Keep the entire footprint clear of shorelines and sharp drops.
   if(place.biome&&![[-.49,0],[.49,0],[0,-.49],[0,.49]]
     .every(([a,b])=>Math.abs(site.height(x+a,z+b)-h)<.49))continue
   return {x,z,h,yaw:place.yaw}
 }
}
export function travelMenu(getBay,getPlayers,show){
 const panel=$('travel'),tabs=$('travelTabs')
 $('openTravel').onclick=()=>show('Travel','Harbor map')
 $('townMap').addEventListener('travelstop',e=>{
   show('Travel','Harbor map')
   const choice=[...panel.querySelectorAll('[data-stop]')].find(b=>b.dataset.stop===e.detail.name)
   if(!choice)return
   if(choice.parentNode.hidden)$(choice.parentNode.id==='countryStops'?'countryTab':'cityTab').click()
   choice.classList.add('marked')
   choice.focus({preventScroll:true});choice.scrollIntoView({block:'nearest'})
 })
 return function refresh(visible){
   tabs.hidden=panel.hidden=!visible
   if(!visible)return
   const bay=getBay(),{site}=bay
   const who=document.createElement('div'),info=document.createElement('div')
   const party=getPlayers()
   let traveler=null
   who.id='travelWho';who.setAttribute('role','group');who.setAttribute('aria-label','Who travels?')
   info.id='travelNote';info.setAttribute('role','status')
   function label(){
     for(const button of who.children)
       button.setAttribute('aria-pressed',String(button.id===(traveler?'travelP'+(traveler.slot+1):'traveler')))
     info.textContent=traveler?traveler.profile.label+' · On foot, without cargo.':'Travel on foot, without cargo.'
     delete info.dataset.error
   }
   const all=document.createElement('button')
   all.id='traveler';all.disabled=party.length===1
   all.textContent=all.disabled?party[0].profile.label:'All players'
   all.onclick=()=>{traveler=null;label()}
   who.append(all)
   if(!all.disabled)for(const p of party){
     const b=document.createElement('input')
     b.type='button';b.value='P'+(p.slot+1);b.id='travel'+b.value
     b.setAttribute('aria-label','Travel as '+b.value+' · '+p.profile.label)
     b.style.setProperty('--swatch',p.color)
     b.onclick=()=>{traveler=p;label()};who.append(b)
   }
   function fail(reason){
     info.textContent=reason;info.dataset.error=''
     info.scrollIntoView({block:'nearest'})
   }
   function go(place){
     const team=getPlayers(),group=traveler?[traveler]:team
     if(traveler&&!team.includes(traveler))return fail('Player left. Choose a player again.')
     const avoid=team.filter(q=>!group.includes(q)).map(q=>q.pos)
       .concat(bay.cargo.filter(o=>o.b.world).map(o=>o.b.position))
     // Reserve all arrivals before moving anyone. A blocked fourth spot
     // should never strand the other three players at the destination.
     const landing=[]
     for(const p of group){
       if(bay.law.jailed(p)||bay.law.stars(p))return fail(p.profile.label+' must shake off the police first.')
       if(p.car||p.captive||p.holder||p.moving||p.haul||p.attraction||p.fishing||p.ride||p.canSpin||
         p.weapon||bay.work.state?.porter===p||bay.shifts?.train?.carrier===p)
         return fail(p.profile.label+' must dismount and put things down first.')
       const spot=landingSpot(site,place,avoid)
       if(!spot)return fail('The landing is blocked. Try another stop or rebuild.')
       landing.push(spot);avoid.push(spot)
     }
     group.forEach((p,k)=>p.spawn(landing[k]))
     show('')
   }
   function stops(id,list){
     const div=document.createElement('div')
     div.id=id;div.className='stops'
     for(const place of list){
       const b=stopButton(place,bay.cars.fleet)
       b.onclick=()=>go(place)
       div.append(b)
     }
     return div
   }
   const harbor=stops('harborStops',places.map(([name,detail,x,z,yaw])=>({name,detail,x,z,yaw})))
   const extra=bay.landscape.stops,country=stops('countryStops',extra)
   const city=stops('cityStops',[...bay.landscape.city.stops,bay.maritime.stop])
   const pages=[[$('cityTab'),city],[$('countryTab'),country],[$('harborTab'),harbor]]
   function select(active){
     for(const [button,page] of pages){
       page.hidden=page!==active
       button.setAttribute('aria-pressed',String(page===active))
     }
     label()
   }
   for(const [button,page] of pages)button.onclick=()=>select(page)
   panel.replaceChildren(who,info,city,country,harbor)
   select(city)
 }
}
