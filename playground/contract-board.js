import {listings} from './contracts.js'
const $=id=>document.getElementById(id)
const icons={
 fish:'M3 9 10 14Q18 3 28 16Q18 29 10 18L3 23ZM22 15h.1M16 11Q12 16 16 21',
 move:'M6 17V9Q6 6 10 6H22Q26 6 26 9V17M9 19V17A3 3 0 0 0 3 17V24H29V17A3 3 0 0 0 23 17V19ZM7 24V27M25 24V27',
 rescue:'M16 3C18 12 7 11 11 19Q7 19 6 14C0 32 31 35 26 13L23 16Q23 7 16 3ZM16 19Q22 26 16 28Q10 25 16 19Z',
 food:'M4 8Q16 0 28 8L16 29ZM7 12Q16 6 25 12M14 15h.1M19 18h.1',
 build:'M8 28V4H14V28M3 28H19M3 12V8L14 4L29 8V12ZM25 12V20Q29 25 23 26Q20 26 20 23M8 12L14 19L8 27',
 pet:'M6 14a2 3 0 1 0 0 .1M13 9a2 3 0 1 0 0 .1M21 9a2 3 0 1 0 0 .1M28 14a2 3 0 1 0 0 .1M16 14Q12 14 8 21Q4 29 16 25Q28 29 24 21Q20 14 16 14Z',
 crash:'M16 4 30 27H2ZM16 13V18M16 22h.1'
}
export function contractBoard(getBay,getPlayers,show){
 const list=$('contracts')
 function refresh(visible){
   list.hidden=!visible
   if(!visible)return
   const {work}=getBay(),team=getPlayers()
   const cards=listings.map(({id,name,pay,tag,description})=>{
     const promoted=team.map(p=>p.profile.bonus(id))
     const low=pay+Math.min(...promoted),high=pay+Math.max(...promoted)
     const b=document.createElement('button')
     b.dataset.id=id;b.disabled=id==='move'&&team.length<2
     const engaged=work.active?.id===id
     const label=engaged?'On duty':work.offer?.id===id?'Call out':b.disabled?'Join P2':tag
     b.setAttribute('aria-pressed',String(engaged))
     b.innerHTML='<svg viewBox="0 0 32 32"><path d="'+icons[id]+'"/></svg><span><small>'+label+'</small><strong>'+name+'</strong></span><b>'+low+(high>low?'–'+high:'')+' ¢</b><span>'+description+'</span>'
     b.onclick=()=>{
       if(!engaged&&!work.start(id,team))return
       show('')
     }
     return b
   })
   const info=document.createElement('div')
   info.textContent=work.active?work.active.name+' · '+work.task:'Pick a job together. Follow the mint diamond.'
   const leave=document.createElement('button')
   leave.textContent=work.active?'End contract':'Map & jobs'
   leave.onclick=()=>{if(work.active)work.off();show('Harbor map')}
   list.replaceChildren(info,...cards,leave)
 }
 $('pickWork').onclick=()=>show('Contracts','Harbor map')
 return refresh
}
