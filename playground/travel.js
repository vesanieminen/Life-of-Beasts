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
export function travelMenu(getBay,getPlayers,show){
 const panel=$('travel')
 $('openTravel').onclick=()=>show('Travel','Harbor map')
 return function refresh(visible){
   panel.hidden=!visible
   if(!visible)return
   const team=getPlayers(),bay=getBay(),{site}=bay
   const who=document.createElement('button'),info=document.createElement('p')
   const normal='Travel on foot. Leave vehicles and cargo behind.'
   let i=team.length===1?0:-1
   const label=()=>{who.textContent=(i<0?'All players':team[i].profile.label)+(team.length===1?'':'  ▸');info.textContent=normal}
   label();who.disabled=team.length===1
   who.onclick=()=>{i=i===team.length-1?-1:i+1;label()}
   const buttons=places.map(([name,detail,x,z,yaw])=>{
     const b=document.createElement('button')
     b.innerHTML='<strong>'+name+'</strong><small>'+detail+'</small>'
     b.onclick=()=>{
       const group=i<0?team:[team[i]],landing=[]
       for(const p of group){
         if(bay.law.jailed(p)||bay.law.stars(p)){
           info.textContent=p.profile.label+' must shake off the police first.';return
         }
         if(p.car||p.captive||p.holder||p.moving||p.haul||p.attraction||p.fishing||p.canSpin||p.weapon||bay.work.state?.porter===p){
           info.textContent=p.profile.label+' must dismount and put things down first.';return
         }
         const safe=(a,b)=>site.at(a,b)?.hp&&!site.occupied(a,b)&&
           ![...landing,...team.filter(q=>!group.includes(q)).map(q=>q.pos),...bay.cargo.filter(o=>o.b.world).map(o=>o.b.position)]
             .some(v=>Math.hypot(v.x-a,v.z-b)<1.55)
         let spot
         for(let j=0;j<=32&&!spot;j++){
           const r=Math.ceil(j/8)*1.8,a=x+r*Math.cos(j*Math.PI/4),b=z+r*Math.sin(j*Math.PI/4)
           if(safe(a,b))spot={x:a,z:b,h:0}
         }
         if(!spot){info.textContent='The landing is blocked. Try another stop or rebuild.';return}
         landing.push(spot)
       }
       group.forEach((p,k)=>p.spawn({...landing[k],yaw}))
       show('')
     }
     return b
   })
   panel.replaceChildren(who,info,...buttons)
 }
}
