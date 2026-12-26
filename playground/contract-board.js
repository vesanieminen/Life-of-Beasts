import {listings} from './contracts.js'
const $=id=>document.getElementById(id)
const icons={
 garbage:'M5 8H27M8 9L10 28H22L24 9M12 8V4H20V8M14 13V23M18 13V23',
 ambulance:'M6 4H26V28H6ZM13 9H19V13H23V19H19V23H13V19H9V13H13Z',
 demolition:'M7 28V4H24V9H7M22 9V16M22 16a6 6 0 1 0 .1 0',
 tow:'M7 5H25V10H7ZM16 10V17Q22 15 22 22C22 30 10 30 10 22',
 farm:'M16 28V6M16 16Q6 16 6 7Q16 7 16 16ZM16 23Q26 23 26 14Q16 14 16 23Z',
 mail:'M3 7H29V25H3ZM3 8L16 18L29 8M3 25L12 15M29 25L20 15',
 animals:'M10 9Q16 5 22 9L28 7Q30 15 25 15C25 31 7 31 7 15Q2 15 4 7ZM12 15H12.1M20 15H20.1M14 21H18',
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
 let page=0
 function refresh(visible,change=false){
   list.hidden=!visible
   if(!visible)return
   const {work}=getBay(),team=getPlayers()
   if(!change)page=Number(listings.slice(7).some(l=>l.id===(work.active||work.offer)?.id))
   const toggle=document.createElement('button')
   toggle.id='nextDistrict'
   toggle.textContent=page?'← Harbor jobs':'East island jobs →'
   toggle.onclick=()=>{page=1-page;refresh(true,true);$('nextDistrict').focus()}
   const cards=listings.slice(7*page,7*page+7).map(({id,name,pay,tag,description})=>{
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
   list.replaceChildren(info,toggle,...cards,leave)
 }
 $('pickWork').onclick=()=>show('Contracts','Harbor map')
 return refresh
}
