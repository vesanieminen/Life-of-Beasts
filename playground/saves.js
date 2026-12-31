import {importedProfile} from './progress.js'
import {categories,slots} from './costumes.js'
import {colors,shapes} from './catalog.js'

const $=id=>document.getElementById(id)
const format='tumble-bay-player',version=5,maxSize=16384
function summary(data){
 const outfit=slots.map((slot,i)=>categories[slot][data.look[i]]).filter(item=>item!=='None')
 const amount=(n,name)=>n+' '+name+(n===1?'':'s')
 const d=data.details
 return [d.name||'No nickname',shapes[d.shape][0],colors[d.color][0]].join(' · ')+'\n'+
   [amount(data.coins,'coin'),amount(data.owned.length,'item'),amount(data.stars.length,'star')].join(' · ')+'\n'+
   [amount(data.completed,'job'),amount(Object.values(data.shifts).reduce((a,b)=>a+b,0),'shift'),amount(data.win,'win'),amount(data.repair,'repair'),amount(data.drive,'drive')].join(' · ')+'\n'+
   [amount(data.career.homes.length,'home'),amount(data.career.vehicles.length,'vehicle'),data.career.furniture.length+' furnishings'].join(' · ')+'\n'+
   [d.businesses.length+(d.businesses.length===1?' business':' businesses'),amount(Object.values(d.tuning).flat().length,'vehicle upgrade')].join(' · ')+'\n'+
   [amount(d.upgrades.length,'home upgrade'),amount(d.pearls.length,'pearl')].join(' · ')+'\n'+(outfit.join(' · ')||'Plain')
}
function download(data,player){
 const json=JSON.stringify({format,version,profile:data},null,2)
 const url=URL.createObjectURL(new Blob([json],{type:'application/json'}))
 const link=document.createElement('a')
 link.href=url;link.download='Wobble-Bois-'+player+'.json'
 document.body.append(link);link.click();link.remove()
 setTimeout(()=>URL.revokeObjectURL(url),10000)
 return link.download
}

export function makeSaves(profiles,applyLook){
 const style=document.createElement('style');style.textContent=styles;document.body.append(style)
 const open=document.createElement('button')
 open.id='showSaves'
 open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h12l5 5v13H3V3ZM8 3v6h7V3M7 21v-7h10v7"/></svg>Player saves'
 $('options').append(open)
 const panel=document.createElement('div')
 panel.id='saves';panel.hidden=true;$('options').after(panel)
 panel.innerHTML=`
   <div id="saveSlots" role="group" aria-label="Player slot">${profiles.map((_,i)=>'<button>P'+(i+1)+'</button>').join('')}</div>
   <div id="nameEditor">
     <input id="profileName" aria-label="Player name" maxlength="14" placeholder="Player name" autocomplete="off" spellcheck="false">
     <button id="saveName">Save name</button>
   </div>
   <div id="saveCompare">
     <div><strong id="saveCurrent"></strong><div id="saveStats"></div></div>
     <div id="savePreview" hidden><strong>From file</strong><div id="saveIncoming"></div></div>
   </div>
   <div id="saveNote" role="status"></div>
   <input id="saveFile" type="file" accept=".json,application/json" hidden>
   <div id="saveActions"><button id="saveExport"></button><button id="saveImport"></button></div>
   <div id="saveConfirm" hidden><button id="saveCancel">Cancel</button><button id="saveReplace"></button></div>`
 const seats=[...$('saveSlots').children],note=$('saveNote'),input=$('saveFile')
 const cancel=$('saveCancel'),replace=$('saveReplace'),load=$('saveImport')
 const name=$('profileName')
 let slot=0,pending=null,generation=0
 const player=()=>'P'+(slot+1)
 function reset(message){
   generation++;pending=null;input.value=''
   $('savePreview').hidden=$('saveConfirm').hidden=true
   $('nameEditor').hidden=false
   name.value=profiles[slot].nickname
   name.placeholder=player()+' nickname'
   $('saveActions').hidden=false
   seats.forEach((b,i)=>{b.disabled=false;b.setAttribute('aria-pressed',String(slot===i))})
   $('saveCurrent').textContent=player()+' · This browser'
   $('saveStats').textContent=summary(profiles[slot].snapshot())
   $('saveExport').textContent='Export '+player()
   load.textContent='Import to '+player()
   note.textContent=message||'Choose a player. Export downloads one save as a JSON file. Import lets you review it first.'
 }
 seats.forEach((b,i)=>b.onclick=()=>{slot=i;reset()})
 $('saveName').onclick=()=>{
   const profile=profiles[slot]
   if(!profile.rename(name.value.trim())){
     note.textContent='Start with a letter or number. Spaces, hyphens, dots and underscores are allowed.'
     name.focus();return
   }
   applyLook(slot)
   reset(profile.label+(profile.saved?' saved.':' · Session only'))
 }
 name.onkeydown=e=>{
   if(e.isComposing)return
   if(e.key==='Escape'){name.value=profiles[slot].nickname;seats[slot].focus()}
   if(e.key==='Enter')$('saveName').click()
   e.stopPropagation()
 }
 open.onclick=()=>{
   $('options').hidden=true;panel.hidden=false;$('heading').textContent='Player saves'
   reset();panel.closest('article').scrollTop=0;seats[slot].focus({preventScroll:true})
 }
 $('saveExport').onclick=()=>{
   const file=download(profiles[slot].snapshot(),player())
   note.textContent='Check your downloads for '+file
 }
 load.onclick=()=>{input.value='';input.click()}
 input.onchange=async()=>{
   const file=input.files[0]
   if(!file)return
   if(!/\.json$/i.test(file.name))return reset('Choose a JSON save exported by Wobble Bois.')
   if(file.size>maxSize)return reset('File too large. Choose a save of 16 KB or less.')
   const request=++generation
   note.textContent='Reading save…'
   let data
   try{data=JSON.parse(await file.text())}catch{}
   // Ignore a slow read if the slot changed, the player backed out or
   // another file was picked in the meantime.
   if(request!==generation)return
   pending=data?.format===format&&Object.keys(data).length===3?importedProfile(data.profile,data.version):null
   if(!pending)
     return reset('Invalid or unsupported save. '+player()+' is unchanged.')
   $('saveIncoming').textContent=summary(pending)
   $('saveActions').hidden=$('nameEditor').hidden=true
   $('savePreview').hidden=$('saveConfirm').hidden=false
   seats.forEach(b=>b.disabled=true)
   note.textContent='Replacing '+player()+' overwrites all of this player’s progress and purchases.'
   replace.textContent='Replace '+player()
   cancel.focus()
 }
 function dismiss(){
   reset('Import cancelled. '+player()+' is unchanged.')
   load.focus()
 }
 cancel.onclick=dismiss
 replace.onclick=()=>{
   if(!pending||panel.hidden)return
   const ok=profiles[slot].replace(pending)
   if(ok)applyLook(slot)
   reset(ok?player()+' restored and saved.':'Storage unavailable. '+player()+' is unchanged.')
   seats[slot].focus()
 }
 function close(){
   if(panel.hidden)return
   generation++;pending=null;input.value=''
   panel.hidden=true;$('options').hidden=false;$('heading').textContent='Settings'
 }
 function back(){
   if(panel.hidden)return false
   if(pending)dismiss()
   else{close();open.focus()}
   return true
 }
 return {close,back}
}

const styles=`
#showSaves svg{stroke-width:2}
#nameEditor:not([hidden]){display:flex;gap:10px;margin-top:14px}
#nameEditor input{min-width:0;flex:1;background:white;color:var(--ink);border:2px solid #95b0c1;border-radius:12px;padding:4px 11px;font:inherit;user-select:text;touch-action:manipulation}
#nameEditor input:focus{border-color:#087d81;outline:2px solid #087d81}
#nameEditor #saveName{width:auto;padding:0 12px;color:white;background:#087d81;box-shadow:0 3px #085d61}
article:has(#saves:not([hidden])){position:relative;width:min(510px,96vw);padding:19px 21px 24px;max-height:96dvh}
article:has(#saves:not([hidden])) h2{text-align:left;margin-bottom:16px}
#saves:not([hidden])~#panelBack{position:absolute;top:15px;right:21px;width:84px;height:38px;margin:0;background:#ffcf47;box-shadow:0 3px #d5982e}
#saves button{margin:0;height:41px;font-size:16px}
#saveSlots,#saveActions:not([hidden]),#saveConfirm:not([hidden]){display:flex;gap:12px}
#saveSlots button[aria-pressed=true],#saveExport{background:#ffcf47;box-shadow:0 3px #d5982e}
#saves #saveReplace{background:#b93340;color:white;box-shadow:0 3px #792330}
#saveCompare{display:grid;gap:10px;margin-top:18px}
#saveCompare>div{background:#e2eef5;border-radius:16px;padding:12px 16px;white-space:pre-line;font-size:14px;overflow-wrap:anywhere}
#saveCompare strong{display:block;color:#076675;font-size:16px;margin-bottom:4px}
#saveCompare #savePreview{background:#fff0ba}
#saveNote{margin:13px 0 16px;font-size:14px}
@media(max-width:430px),(max-height:540px){
 article:has(#saves:not([hidden])){padding:10px 12px 14px}
 article:has(#saves:not([hidden])) h2{font-size:22px;margin-bottom:11px}
 #saves:not([hidden])~#panelBack{top:8px;right:12px;height:30px;font-size:14px}
 #saveSlots,#saveActions:not([hidden]),#saveConfirm:not([hidden]){gap:8px}
 #saves button{height:33px;font-size:14px}
 #saveNote{margin:9px 0;font-size:13px}
 #saveCompare{margin-top:11px}
 #saveCompare>div{font-size:12px;padding:8px 10px}
 #saveCompare strong{font-size:14px;margin-bottom:1px}
}
@media(max-height:460px) and (min-width:500px){
 article:has(#saves:not([hidden])){width:min(645px,96vw)}
 #saveCompare{display:flex}
 #saveCompare>div{flex:1}
 #nameEditor:not([hidden]){margin-top:8px}
 #saveCompare>div{font-size:11px;line-height:1.15;padding:6px 9px}
 #saveCompare strong{font-size:12px}
 #saveNote{margin:7px 0}
}
`
