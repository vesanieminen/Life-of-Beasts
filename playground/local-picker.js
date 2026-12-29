import {timed} from './cup.js'
import {tugChoices,tugTips} from './tug-challenges.js'
import {games} from './courts.js'

const $=id=>document.getElementById(id)
export function localPicker(preview,battle,hint){
 const setup=$('setup'),mode=document.createElement('button')
 const arena=setup.querySelector('label[for=level]')
 mode.type='button';mode.id='localGames';mode.textContent='Local games  ›'
 arena.before(mode)
 const main=arena.parentNode
 const normal=[$('battlePresets'),arena,main.querySelector('.choose'),...['rules','cpu','goal','limit'].map(id=>$(id).parentNode)]
 const pane=document.createElement('fieldset')
 pane.id='sportOptions';pane.hidden=true
 pane.innerHTML=`
 <label>Local game<select id="sport"></select></label>
 <label>Challenge<select id="tugChallenge"></select></label>
 <label>Format<select id="cupLength"><option value="0">Single game</option><option value="3">3-game shuffle</option><option value="5">5-game shuffle</option><option value="10">10-game shuffle</option><option value="26">All 26 games</option><option value="-3">3 of this game</option><option value="-5">5 of this game</option></select></label>
 <label>Scoring<select id="cupScore"><option value="points">3 win · 1 draw</option><option value="wins">Wins only</option><option value="double">6 for final win</option></select></label>
 <label>CPU rivals<select id="sportCPU"><option value="0">Auto</option><option value="1">Add 1 CPU</option>
 <option value="2">Add 2 CPUs</option><option value="3">Fill to four</option></select></label>
 <label>CPU skill<select id="sportSkill"><option value="0">Gentle</option><option value="1" selected>Regular</option><option value="2">Fierce</option></select></label>
 <label>Time<select id="sportTime"><option value="45">45 seconds</option><option value="90" selected>90 seconds</option><option value="180">3 minutes</option></select></label>
 <label>Speed<select id="sportSpeed"><option value="0.85">Relaxed</option><option value="1" selected>Normal</option><option value="1.18">Turbo</option></select></label>
 <label>Hazards<select id="sportPace"><option value="0.85">Slower</option><option value="1" selected>Standard</option><option value="1.18">Faster</option></select></label>
 <label>Seeker<select id="seeker"><option value="0">First player</option><option value="1">Last rival</option><option value="2">Random</option></select></label>
 <p id="sportNote"></p>`
 $('ruleTip').before(pane)
 for(const [id,title] of Object.entries(tugChoices))$('tugChallenge').add(new Option(title,id))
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
 #setup #sportOptions label{margin:4px 0}
 #setup #sportOptions select{height:34px;padding:4px 8px}
 @media(max-height:700px){#setup #sportOptions select{height:29px;font-size:14px}}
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
   const rounds=+$('cupLength').value
   $('tugChallenge').parentNode.hidden=id!=='tug'
   $('cupScore').parentNode.hidden=!rounds
   $('begin').textContent=rounds?'Start cup':'Start game'
   $('arenaName').textContent=g.venue
   $('arenaNo').textContent='Local · 1–4'
   $('arenaDrop').hidden=true
   $('arenaTip').textContent=g.blurb
   const tip=id==='tug'?tugTips[$('tugChallenge').value]||g.tip:g.tip
   $('ruleTip').textContent=tip+(g.action&&id!=='tug'?hint(' '+g.action+' with T / K or pad X.'):'')
   $('sportNote').textContent=g.team?'CPUs balance teams. Seats alternate red and blue.':
     id==='giant'?'CPUs fill the other seats for a 1 vs 3 showdown.':
     id==='survival'||id==='zombies'?'All local players fight together, including late arrivals.':'Auto adds a CPU when you play alone.'
   if(rounds)$('sportNote').textContent=rounds>0?'Play this one first, then shuffle without repeats. Points follow seats.':'Keep the same game and score across rounds. Points follow seats.'
   $('sportCPU').parentNode.hidden=rounds<=0&&['survival','giant','zombies'].includes(id)
   $('sportTime').parentNode.hidden=rounds<=0&&!timed(id)
   $('sportPace').parentNode.hidden=!['robbery','trucks','pirates','sumo','avalanche','wrecking','mayhem','chicken','potato','escape'].includes(id)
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
 $('sport').onchange=$('tugChallenge').onchange=$('cupLength').onchange=update
 return ()=>{
   $('matchExtras').hidden=!pane.hidden
   update()
 }
}
export function localChoice(){
 if($('sportOptions').hidden)return null
 const mode=$('sport').value
 return {mode,tugChallenge:mode==='tug'?$('tugChallenge').value:'mixed',cpu:+$('sportCPU').value,skill:+$('sportSkill').value,seeker:+$('seeker').value,
   limit:timed(mode)?+$('sportTime').value:0,seconds:+$('sportTime').value,
   rounds:+$('cupLength').value,scoring:$('cupScore').value,speed:+$('sportSpeed').value,pace:$('sportPace').parentNode.hidden?1:+$('sportPace').value,
   gear:'off',decks:1,gravity:16,teams:0,danger:'off'}
}
