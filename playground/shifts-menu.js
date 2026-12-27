import {roles} from './shift-roles.js'

const $=id=>document.getElementById(id)
const emergency={id:'train',name:'Train derailment',kit:'Emergency crew',brief:'Switch roles or team up to handle a rail emergency.'}
const choices=[...roles,emergency]
export function shiftsMenu({getBay,getPlayers,show,announce}){
 const leader=$('shiftLeader'),open=$('openCareers'),start=$('startShift'),end=$('leaveShift')
 let selected=roles[0]
 $('shiftActions').prepend(start)
 open.hidden=false
 open.onclick=()=>show('Careers','Harbor map')
 const buttons=choices.map(r=>{
   const button=document.createElement('button')
   button.textContent=r.name
   button.append(document.createElement('span'))
   button.onclick=()=>{
     selected=r
     refresh()
     // Confirm with a second pad press, without traversing the entire grid.
     start.focus({preventScroll:true})
     start.scrollIntoView({block:'nearest'})
   }
   $('shiftChoices').append(button)
   return button
 })
 const current=()=>getPlayers().find(p=>p.slot===Number(leader.value))
 function refresh(){
   const {profile}=current(),{active,task}=getBay().shifts
   for(const [i,r] of choices.entries()){
     const button=buttons[i]
     button.disabled=!!active
     button.setAttribute('aria-pressed',String(r===selected))
     button.lastChild.textContent=r===emergency?'Bonus':'R'+profile.rank(r.id)
   }
   const {id,name,kit,brief}=selected,bonus=selected===emergency
   const n=profile.shifts(id),rank=profile.rank(id)
   const next=rank===3?'Top rank':(rank===2?3:1)-n+' more to rank '+(rank+1)
   $('shiftName').textContent=name
   $('shiftPay').textContent=(bonus?90:30+10*rank)+' coins'
   $('shiftKit').textContent=kit
   $('shiftBrief').textContent=active?task:brief
   $('shiftRank').textContent=n+(n===1?' shift':' shifts')+(bonus?' completed':' · Rank '+rank+' · '+next)
   $('shiftTip').textContent=bonus?'Earn credit in each role you perform.':
     'The leader sets difficulty. Each promotion adds 10 coins and a wider timing window.'
   start.textContent=active?'Resume':bonus?'Start rescue':'Start shift'
   end.hidden=!active
   leader.disabled=!!active
 }
 leader.onchange=refresh
 start.onclick=()=>{
   const shifts=getBay().shifts
   if(shifts.active||shifts.start(selected.id,current(),getPlayers(),announce))show('')
   else $('shiftTip').textContent='Finish active work or leave jail first.'
 }
 end.onclick=()=>{
   getBay().shifts.off()
   show('Harbor map')
 }
 return visible=>{
   $('shifts').hidden=!visible
   if(!visible)return
   const {active}=getBay().shifts
   const slot=active?.leader?.slot??leader.value
   leader.replaceChildren(...getPlayers().map(p=>new Option(p.profile.label,p.slot)))
   leader.value=slot
   if(leader.selectedIndex<0)leader.selectedIndex=0
   if(active)selected=choices.find(r=>r.id===active.id)||selected
   refresh()
 }
}
