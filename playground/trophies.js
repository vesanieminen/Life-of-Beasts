import {jobNames,starNames} from './progress.js'
import {rewards,pearls,feats} from './catalog.js'

const $=id=>document.getElementById(id)
const shapes={
 pearl:'M4 13q8 6 16 0c-1 11-15 11-16 0Zm13-5a5 5 0 1 1-10 0 5 5 0 0 1 10 0',
 medal:'M8 11 4 2h5l3 6 3-6h5l-4 9M6 15a6 6 0 1 1 12 0 6 6 0 1 1-12 0',
 star:'m12 2 3.1 6.3 7 1-5.1 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5.1-5 7-1Z',
 cup:'M7 3h10v7a5 5 0 0 1-10 0ZM7 5H2q0 7 5 7m10-7h5q0 7-5 7M12 15v6m-5 0h10',
 wheel:'M2 12a10 10 0 1 1 20 0 10 10 0 1 1-20 0M3 9q9 3 18 0v3q-7 0-7 9h-4q0-9-7-9Z',
 tool:'M13 11A7 7 0 0 1 16 2l-1 5 3 2 4-3a7 7 0 0 1-7 8l-9 8-4-4Z',
 shirt:'M8 3Q12 10 16 3L22 6L20 12L17 11V21H7V11L4 12L2 6Z',
 crown:'M5 17 2 6l6 4 4-7 4 7 6-4-3 11ZM5 21h14',
 bag:'M3 7h18v13H3ZM8 7V3h8v4M3 12q9 2 18 0M12 12v3',
 check:'M4 13l5 5L20 6'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[name]+'"/></svg>'

// Achievements are derived from lifetime progress, including pre-existing
// purchases. Loading a profile never replays old celebrations.
function medals(s){
 return [
   ['bag','First shift','Finish a job',s.completed,1],
   ['wheel','Test driver','Drive a vehicle',s.drive,1],
   ['tool','Fixer','Make a repair',s.repair,1],
   ['shirt','Fresh threads','Buy a shop item',s.pieces,1],
   ['cup','Champion','Win a battle',s.win,1],
   ['medal','All-rounder','Finish every job',s.jobs.length,jobNames.size],
   ['star','Star collector','Find every star',s.stars.length,starNames.length],
   ['crown','Trendsetter','Own all shop items',s.pieces,s.stock]
 ]
}
const earned=s=>[
 ...medals(s).filter(([,,,n,goal])=>n>=goal).map(([,name])=>name),
 ...feats.filter(f=>s[f.key]>=f.target).map(f=>f.item),
 ...rewards.filter(r=>(r.career?s.best:s.stars.length)>=r.target).map(r=>r.name)
]
const quantity=(n,name)=>n+' '+name+(n===1?'':'s')

export function makeTrophies(profiles){
 const style=document.createElement('style')
 style.textContent=styles
 document.body.append(style)
 $('homeHelp').insertAdjacentHTML('beforebegin','<button id="homeTrophies" aria-label="Trophies" title="Trophies">'+icon('medal')+'</button>')
 $('showOptions').insertAdjacentHTML('beforebegin','<button id="showTrophies">Trophies</button>')
 const panel=document.createElement('div')
 panel.id='trophies';panel.hidden=true
 $('panelBack').before(panel)
 panel.innerHTML=`
  <div id="trophyPlayers" role="group" aria-label="Player">
   ${profiles.map((_,i)=>'<button>P'+(i+1)+'</button>').join('')}
  </div>
  <div id="trophyPages" role="group" aria-label="Collection">
   <button>Medals</button><button>Stars</button><button>Jobs</button><button>Feats</button><button>Pearls</button>
  </div>
  <div id="collection" aria-live="polite"></div>`
 let slot=0,page=0
 const players=[...$('trophyPlayers').children],pages=[...$('trophyPages').children]
 players.forEach((b,i)=>b.onclick=()=>{slot=i;render()})
 pages.forEach((b,i)=>b.onclick=()=>{page=i;render()})
 function render(){
   const profile=profiles[slot],s=profile.stats
   players.forEach((b,i)=>{
     b.setAttribute('aria-pressed',i===slot);b.title=profiles[i].label
     const name=document.createElement('span')
     name.textContent=profiles[i].name;b.replaceChildren(name)
   })
   pages.forEach((b,i)=>b.setAttribute('aria-pressed',i===page))
   const caption=[quantity(s.win,'battle win')+' · '+quantity(s.repair,'repair'),
     'Places to search',quantity(s.completed,'job')+' finished','Wear rewards in My Bay','Collect with your team'][page]
   const entries=page===0?medals(s):
    page===1?starNames.map((name,i)=>['star',name,'',+s.stars.includes(i),1]):
    page===4?pearls.map(t=>['pearl',t.name,t.clue,+s.pearls.includes(t.id),1]):
    page===3?feats.map((f,i)=>[['crown','tool','bag','pearl'][i],f.name,f.tip+' · '+f.item,s[f.key],f.target]):
    [...jobNames].map(([id,name])=>['bag',name,'',+s.jobs.includes(id),1])
   const have=entries.filter(([,,,n,goal])=>n>=goal).length,goal=entries.length
   $('collection').innerHTML=`
    <div class="tally"><span>${have} / ${goal}</span><div><div style="width:${100*have/goal}%"></div></div>
      ${profile.saved?caption:'Unsaved progress'}</div>
    <div class="prizes ${page===1?'starList':page===2?'starList jobList':''}">${entries.map(([shape,name,tip,n,target])=>{
      const done=n>=target
      return `<div class="prize ${done?'won':''}">
       ${icon(shape)}<div>${name}${tip?'<div class="mission">'+tip+'</div>':''}</div>
       <span aria-label="${done?'Complete':'Incomplete'}">${done?icon('check'):target>1?n+'/'+target:''}</span>
      </div>`
    }).join('')}</div>`
 }
 // Co-op jobs and star pickups credit everyone in the same game tick.
 // Group their names into a single toast instead of interrupting four times.
 const toast=document.createElement('div'),pending=new Map()
 toast.id='trophyToast';toast.hidden=true;toast.setAttribute('role','status')
 document.body.append(toast)
 let timer
 function announce(saved){
   const lines=[...pending].map(([name,seats])=>seats.join(' + ')+' · '+name)
   if($('wardrobe').matches('.shopping:not([hidden])')){
     $('buyTip').textContent='Medal earned · '+[...pending.keys()].join(' + ')+(saved?'':' · Session only')
     pending.clear()
     return
   }
   pending.clear()
   toast.innerHTML=icon('medal')+'<div>Unlocked<div></div></div>'
   toast.querySelector('div div').textContent=lines.join('\n')
   toast.hidden=false
   clearTimeout(timer)
   timer=setTimeout(()=>toast.hidden=true,3200)
 }
 profiles.forEach((p,i)=>{
   let seen=earned(p.stats)
   p.onProgress((restored,promotion)=>{
     const now=earned(p.stats)
     for(const name of promotion?[...now,promotion]:now)if(!restored&&!seen.includes(name)){
       if(!pending.size)queueMicrotask(()=>announce(p.saved))
       if(!pending.has(name))pending.set(name,[])
       pending.get(name).push(p.name)
     }
     seen=now
     if(!panel.hidden&&slot===i)render()
   })
 })
 return {show(visible){panel.hidden=!visible;if(visible)render()}}
}

const styles=`
#homeTrophies svg,#trophyToast svg{fill:#ffca30}
article:has(#trophies:not([hidden])){width:min(640px,96vw);max-height:95dvh;position:relative;padding:19px 22px 24px}
article:has(#trophies:not([hidden])) h2{text-align:left;margin-bottom:16px}
#trophies:not([hidden])~#panelBack{position:absolute;top:15px;right:22px;margin:0;width:105px;background:var(--yellow);box-shadow:0 3px #d99822;height:40px}
#trophyPlayers,#trophyPages{display:flex;gap:12px}
#trophies button{margin:0;height:39px;border:2px solid #16365144;background:white;box-shadow:0 2px #16365139}
#trophies button:hover{background:#ffedab}
#trophies button[aria-pressed=true]{border-color:var(--ink);box-shadow:0 3px var(--ink);background:#ffde72}
#trophyPlayers span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#trophyPlayers button{min-width:0;padding:0 3px}
#trophyPlayers button:before{flex:none;content:'';border-radius:50%;width:13px;height:13px;background:#ec3933}
#trophyPlayers button:nth-child(2):before{background:#008ec9}
#trophyPlayers button:nth-child(3):before{background:#8841de}
#trophyPlayers button:nth-child(4):before{background:#27904a}
#trophyPages{margin:17px 0 14px}
#trophyPages button{background:#dfedf2}
#trophyPages button[aria-pressed=true]{color:white;background:#047a7e}
.tally{display:flex;align-items:center;font-size:14px;gap:14px;margin:0 3px 13px}
.tally span{font-size:18px}
.tally>div{flex:1;background:#dae6ec;border-radius:20px;overflow:hidden}
.tally>div>div{height:11px;background:#0db9a0}
.prizes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.prizes.starList{grid-template-columns:repeat(3,minmax(0,1fr))}
.prize{background:#e8eff3;border:2px solid #d5e0e6;border-radius:16px;padding:13px 10px;display:flex;align-items:center;gap:10px;font-size:17px;line-height:1.2}
.prize>svg{width:33px;stroke-width:1.6;flex:none;color:#7491a4;fill:#d7e4ea}
.prize span{margin-left:auto;font-size:13px}
.prize.won{background:#fff1b7;border-color:#ffc03b}
.won>svg{color:#8f5100;fill:#ffcb27}
.won span{background:#047a7e;display:grid;place-items:center;flex:none;border-radius:50%;width:21px;height:21px}
.won span svg{width:14px;stroke-width:4;color:white}
.mission{margin-top:3px;color:#405f79;font-size:13px}
.starList .prize{font-size:14px;padding:13px 8px;gap:6px}
.starList .prize>svg{width:23px}
#trophyToast:not([hidden]){position:fixed;pointer-events:none;z-index:6;left:50%;top:19%;translate:-50% 0;display:flex;gap:10px;align-items:center;background:var(--ink);border:3px solid white;color:white;border-radius:19px;padding:7px 17px;font-size:13px;box-shadow:0 4px #1636515c;max-width:96vw;width:max-content}
#trophyToast svg{width:34px;stroke:#ffca30;fill:none}
#trophyToast div div{white-space:pre-line;font-size:16px;color:#ffe377}
body:has(aside:not([hidden])) #trophyToast:not([hidden]),body.home #trophyToast:not([hidden]){display:none}
@media(max-aspect-ratio:84/100) and (max-width:440px){
 #homeTools{right:3%;gap:5px}
 #homeTools button,#homeTools #homeWardrobe{height:38px;min-width:38px;width:38px}
 #localNote{left:2%;padding:5px 7px;gap:4px;font-size:11px}
}
@media(max-width:570px),(max-height:550px){
 article:has(#trophies:not([hidden])){padding:10px 12px 14px;border-radius:20px}
 article:has(#trophies:not([hidden])) h2{font-size:23px;margin-bottom:10px}
 #trophies:not([hidden])~#panelBack{top:8px;right:12px;width:84px;font-size:15px;height:31px}
 #trophyPlayers,#trophyPages{gap:7px}
 #trophies button{height:34px;font-size:14px;gap:5px}
 #trophyPages{margin:12px 0 10px}
 .tally{gap:8px;font-size:12px;margin:0 2px 8px}
 .tally span{font-size:14px}
 .prizes{gap:5px}
 .prize,.starList .prize{padding:8px 6px;gap:5px;font-size:13px;border-radius:13px}
 .prize>svg,.starList .prize>svg{width:19px}
 .mission{font-size:11px}
 .prize span{font-size:11px}
 .won span{width:15px;height:15px}
 .won span svg{width:11px}
}
@media(max-width:520px){
 .prizes.starList{grid-template-columns:repeat(2,minmax(0,1fr))}
 .prizes:not(.starList) .prize{position:relative;display:grid;grid-template-columns:auto 1fr}
 .prizes:not(.starList) .prize>div{grid-column:span 2}
 .prizes:not(.starList) .prize span{position:absolute;right:7px;top:9px}
}
@media(max-width:370px){
 .starList .prize{font-size:12px;padding:6px 4px;gap:4px}
 #homeTools{bottom:1.75%}
}
@media(max-height:460px) and (min-width:521px){
 #trophies:not([hidden]){display:grid;grid-template-columns:1fr 1fr;gap:10px}
 #trophyPages{margin:0}
 #collection{grid-column:span 2}
 .prize{padding:5px 8px}
 .starList .prize{padding:6px 8px}
 .mission{margin:0}
}
@media(max-height:360px) and (min-width:521px){
 .prize,.starList .prize{padding:2px 6px}
 .starList .prize{font-size:12px}
 .prizes{gap:4px}
}
#trophyPages button{padding:0 3px}
.jobList .prize{padding:7px;gap:4px}
@media(max-height:680px){
 .jobList .prize{padding:3px 6px}
}
@media(max-width:520px){
 #trophyPages{gap:4px}
 #trophyPages button{font-size:12px}
 .jobList .prize{padding:5px;font-size:12px}
}
@media(max-width:370px){
 #trophyPages button{font-size:11px}
 .jobList .prize{padding:3px;font-size:11px}
 .jobList .prize svg{width:15px}
}
@media(max-height:460px) and (min-width:521px){
 #trophies:not([hidden]){grid-template-columns:42% 1fr}
 #trophyPages{gap:4px}
 #trophyPlayers button:before{width:9px;height:9px}
 #trophyPlayers button{font-size:12px}
 #trophyPages button{font-size:11px}
 .jobList.prizes{grid-template-columns:repeat(4,minmax(0,1fr))}
 .jobList .prize{font-size:12px;padding:4px}
}
@media(max-height:360px) and (min-width:521px){
 .jobList .prize{font-size:11px;padding:2px 4px;gap:3px}
 .jobList .prize>svg{display:none}
}
@media(max-height:710px){
 article:has(#pauseActions:not([hidden])){max-height:95dvh;padding:14px 18px 18px}
 article:has(#pauseActions:not([hidden])) h2{font-size:23px;margin-bottom:10px}
 #pauseActions button{height:clamp(34px,6.6dvh,46px);margin-top:9px;font-size:16px}
}
@media(max-height:520px){
 #pauseActions:not([hidden]){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
 #pauseActions button{height:clamp(31px,10.5dvh,42px);font-size:14px;margin:0}
 body:not(.competition) #pauseActions #resume{grid-column:span 2}
}
`
