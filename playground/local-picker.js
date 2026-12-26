import {games} from './courts.js'

const $=id=>document.getElementById(id)
export function localPicker(preview,battle,hint){
 const setup=$('setup'),mode=document.createElement('button')
 const arena=setup.querySelector('label[for=level]')
 mode.type='button';mode.id='localGames';mode.textContent='Local games  ›'
 arena.before(mode)
 const main=arena.parentNode
 const normal=[arena,main.querySelector('.choose'),...['rules','cpu','goal','limit'].map(id=>$(id).parentNode)]
 const pane=document.createElement('fieldset')
 pane.id='sportOptions';pane.hidden=true
 pane.innerHTML=`
 <label>Local game<select id="sport"></select></label>
 <label>CPU rivals<select id="sportCPU"><option value="0">Auto</option><option value="1">Add 1 CPU</option>
 <option value="2">Add 2 CPUs</option><option value="3">Fill to four</option></select></label>
 <label>CPU skill<select id="sportSkill"><option value="0">Gentle</option><option value="1" selected>Regular</option><option value="2">Fierce</option></select></label>
 <label>Time<select id="sportTime"><option value="45">45 seconds</option><option value="90" selected>90 seconds</option><option value="180">3 minutes</option></select></label>
 <label>Seeker<select id="seeker"><option value="0">First player</option><option value="1">Last rival</option><option value="2">Random</option></select></label>
 <p id="sportNote"></p>`
 $('ruleTip').before(pane)
 for(const [id,g] of Object.entries(games))$('sport').add(new Option(g.name,id))
 const style=document.createElement('style')
 style.textContent=`
 #setup .battle [hidden]{display:none!important}
 #setup #localGames{margin:0 0 8px;height:32px;font-size:15px;background:#a0f1da;box-shadow:0 3px #68bfa7}
 #setup #localGames:hover{background:#ffdf72}
 #setup #localGames[aria-pressed=true]{background:#e2eef4;box-shadow:0 3px #aec8d7}
 #setup #sportOptions{padding:0;border:0;margin:0;min-width:0}
 #setup #sportNote{font-size:13px;font-weight:700;color:#346180;min-height:0}
 #setup #sportOptions select{max-width:65%}
 @media(max-height:430px) and (orientation:landscape){
   #setup #sportOptions select{height:26px}
   #setup #sportNote{margin:0;font-size:12px}
   #setup #sportOptions label{margin:1px 0}
 }
 @media(max-height:600px),(max-width:420px){#setup #localGames{height:27px;font-size:13px;margin:0 0 5px}}
 `
 setup.append(style)
 function update(){
   if(pane.hidden)return battle()
   const id=$('sport').value,g=games[id]
   $('arenaName').textContent=g.venue
   $('arenaNo').textContent='Local · 1–4'
   $('arenaDrop').hidden=true
   $('arenaTip').textContent=g.blurb
   $('ruleTip').textContent=g.tip+(g.action?hint(' '+g.action+' with T / K or pad X.'):'')
   $('sportNote').textContent=g.team?'CPUs balance teams. Seats alternate red and blue.':
     id==='giant'?'CPUs fill the other seats for a 1 vs 3 showdown.':
     id==='survival'||id==='zombies'?'All local players fight together, including late arrivals.':'Auto adds a CPU when you play alone.'
   $('sportCPU').parentNode.hidden=['survival','giant','zombies'].includes(id)
   $('sportTime').parentNode.hidden=['survival','bowling','kart','carts'].includes(id)
   $('seeker').parentNode.firstChild.nodeValue=id==='giant'?'Giant':'Seeker'
   $('seeker').parentNode.hidden=id!=='hide'&&id!=='giant'
   preview(id)
 }
 mode.onclick=()=>{
   const on=pane.hidden
   pane.hidden=!on
   for(const node of normal)node.hidden=on
   $('matchExtras').hidden=on
   mode.textContent=on?'‹  Battle rules':'Local games  ›'
   mode.setAttribute('aria-pressed',String(on))
   $('begin').textContent=on?'Start game':'Start battle'
   if(!on)$('rules').onchange()
   update();(on?$('sport'):$('level')).focus()
 }
 $('sport').onchange=update
 return ()=>{
   $('matchExtras').hidden=!pane.hidden
   update()
 }
}
export function localChoice(){
 if($('sportOptions').hidden)return null
 const mode=$('sport').value
 return {mode,cpu:+$('sportCPU').value,skill:+$('sportSkill').value,seeker:+$('seeker').value,
   limit:$('sportTime').parentElement.hidden?0:+$('sportTime').value,
   gear:'off',decks:1,gravity:16,teams:0,danger:'off'}
}
