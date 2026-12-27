const $=id=>document.getElementById(id)
export function directory({getPlayers,getBay,show}){
 const page=$('directory'),select=$('personName'),who=$('viewer'),follow=$('follow')
 function refresh(){
   const bay=getBay(),i=select.selectedIndex
   const entry=bay.neighbors.list(Number(who.value))[i]
   if(!entry)return
   const {name,family,home,job,activity,location,relation,score,memory,color,skin}=entry
   $('resident').textContent=name+' '+family
   $('portrait').style.setProperty('--coat',color)
   $('portrait').style.setProperty('--skin',skin)
   $('relation').textContent=relation+'   '+(score>0?'+':'')+score
   $('lastMet').textContent=memory||'Say hello to meet this neighbor.'
   $('liveWhere').textContent=activity+' · '+location
   $('liveWhere').title=location
   $('lives').textContent=home
   $('works').textContent=job
   follow.textContent=bay.venues.pin===i?'Clear marker':'Mark on map'
 }
 select.onchange=who.onchange=refresh
 follow.onclick=()=>{
   const v=getBay().venues
   v.pin=v.pin===select.selectedIndex?-1:select.selectedIndex
   show('Harbor map')
 }
 $('peopleOpen').onclick=()=>show('People','Harbor map')
 return open=>{
   page.hidden=!open
   if(!open)return
   const current=who.value,old=select.selectedIndex
   who.replaceChildren(...getPlayers().map(p=>new Option(p.profile.label,p.slot)))
   who.value=current
   if(who.selectedIndex<0)who.selectedIndex=0
   select.replaceChildren(...getBay().neighbors.list(+who.value).map(w=>new Option(w.name+' '+w.family,w.id)))
   select.selectedIndex=Math.max(0,old)
   refresh()
 }
}
