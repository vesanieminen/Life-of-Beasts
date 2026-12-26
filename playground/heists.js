const $=id=>document.getElementById(id)
export function heistMenu({getBay,getPlayers,show,announce}){
 $('showHeists').onclick=()=>show('Heists','Harbor map')
 const cards=[['bank','bankJob'],['truck','truckJob']]
 $('stopHeist').onclick=()=>{
   const {bank,truck}=getBay()
   if(bank.active)bank.reset()
   if(truck.active)truck.reset()
   show('Harbor map')
 }
 for(const [type,button] of cards)$(button).onclick=()=>{
   const bay=getBay(),team=getPlayers()
   if(!bay[type].active){
     if(bay.bank.active||bay.truck.active||bay.work.active||team.every(p=>bay.law.jailed(p)))return
     bay[type].start(team,announce)
     if(!bay[type].active){
       $('heistInfo').textContent='The route is blocked. Clear the site or rebuild the area.'
       return
     }
   }
   show('')
 }
 return visible=>{
   $('heists').hidden=!visible
   if(!visible)return
   const {bank,truck,work,law}=getBay(),team=getPlayers()
   const busy=bank.active||truck.active,jailed=team.every(p=>law.jailed(p))
   $('heistInfo').textContent=busy?(bank.active?bank:truck).task:
     work.active?'Finish or end your current contract first.':
     jailed?'Break out or finish your sentence first.':
     'Go solo or split the work. Follow the red marker and use the action shown near each target.'
   $('stopHeist').hidden=!busy
   for(const [type,id] of cards){
     const engaged=getBay()[type].active
     $(id).disabled=!!((busy||work.active||jailed)&&!engaged)
     $(id).querySelector('b').textContent=engaged?'Resume':'95 coins'
   }
 }
}
