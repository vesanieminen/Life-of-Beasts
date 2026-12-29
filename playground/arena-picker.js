import {localPicker} from './local-picker.js'
import {makePreview} from './preview.js'
import * as T from 'three'

// Render the real arena into a small offscreen target only when the selection
// changes. Never install preview bodies or advance the live match clock.
export function setupPicker(arenas,renderer,hint){
 battleOptions()
 const $=id=>document.getElementById(id)
 const select=$('level'),canvas=$('arenaView'),ctx=canvas.getContext('2d')
 const rules=$('rules')
 const tips={
   quickdraw:'First pistol hit or last survivor wins. Click or X to fire. B or press RS to switch view.',
   ladder:'Score four hits with four blasters or be the last survivor. Hold right click or LT to aim.',
   meteor:'Dodge the red circles. Meteors launch players into the air. Last survivor wins.',
   bomb:'Tag a rival to pass the bomb before it explodes. Last survivor wins.',
   crown:'Hold the crown for 12 seconds in total. Hit the leader to steal it.',
   smash:'Use kicks and throws to knock rivals into the sea. Last survivor wins.'
 }
 rules.onchange=()=>{
   const mayhem=$('preset').value==='mayhem',mode=rules.value
   const mallets=!['ladder','quickdraw'].includes(mode)&&$('gear').value!=='off'
   $('presetTip').textContent=mayhem?
     'Smash platforms and cover. Throw rivals farther.'+(mallets?' Mallets can spawn.':''):
     'Only small props break. '+(mallets?'No mallets. ':'')+'Spin to throw rivals farther.'
   const tip=mayhem&&mode==='meteor'?'Meteors blast holes in the floor. Dodge the red circles. Last survivor wins.':tips[mode]
   $('ruleTip').textContent=+$('teams').value?tip.replace('Last survivor','Last team'):tip
 }
 rules.onchange()
 const {width,height}=canvas
 const {maps,firstNew}=arenas
 for(let id=1;id<maps.length;id++){
   const m=maps[id]
   select.add(new Option(m.name+(m.xl?' · XL':''),id))
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,240)
 const sun=new T.DirectionalLight(0xfffaf0,2.4)
 sun.position.set(-5,9,4)
 scene.add(sun,new T.HemisphereLight(0xe6fcff,0xa6c8ea,1.95))
 const water=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({color:0x28bdd2}))
 water.rotation.x=-Math.PI/2;water.position.y=-1;scene.add(water)
 const waves=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x77e2e8}),420)
 const transform=new T.Matrix4()
 for(let i=0;i<420;i++){
   const radius=4+38*(i/420)**2
   transform.makeScale(.38+i%6*.24,.02,.1).setPosition(Math.sin(i*2.4)*radius,-.96,Math.cos(i*2.4)*radius)
   waves.setMatrixAt(i,transform)
 }
 scene.add(waves)
 const draw=makePreview(renderer,canvas)
 function preview(id){
   water.visible=waves.visible=id!=='robbery'
   const {root,tiles}=arenas.load(id)
   const original=root.parent,visible=root.visible
   const bounds=new T.Box3()
   // Fit the projected corners of playable tiles, excluding distant scenery.
   camera.position.set(44,100,77);camera.lookAt(0,0,0);camera.updateMatrixWorld()
   for(const {g,w,d} of tiles){
     for(const sx of [-1,1])for(const sz of [-1,1]){
       const corner=g.position.clone()
       corner.x+=sx*w/2;corner.z+=sz*d/2
       bounds.expandByPoint(corner.applyMatrix4(camera.matrixWorldInverse))
     }
   }
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   const ratio=width/height,half=Math.max(size.y,size.x/ratio)*.57
   camera.left=center.x-half*ratio;camera.right=center.x+half*ratio
   camera.top=center.y+half;camera.bottom=center.y-half
   camera.updateProjectionMatrix()
   try{
     root.visible=true;scene.add(root)
     draw(scene,camera)
   }finally{
     original.add(root);root.visible=visible
   }
 }
 function update(){
   const value=Number(select.value),id=value>0?value:value===-2?firstNew:1
   if(value===0){
     $('arenaName').textContent='All arenas'
     $('arenaNo').textContent='Shuffle · '+(maps.length-1)
     $('arenaTip').textContent='Play every arena once in random order, then reshuffle.'
     $('arenaDrop').hidden=true
     const sheet=document.createElement('canvas'),out=sheet.getContext('2d')
     sheet.width=width;sheet.height=height
     out.fillStyle='#153554';out.fillRect(0,0,width,height)
     ;[1,11,7,18].forEach((choice,i)=>{
       preview(choice)
       out.drawImage(canvas,i%2*(width/2+2),Math.floor(i/2)*(height/2+2),width/2-2,height/2-2)
     })
     ctx.drawImage(sheet,0,0)
     return
   }
   const m=maps[id]
   $('arenaName').textContent=m.name
   $('arenaNo').textContent=value>0?id+' / '+(maps.length-1):'First of '+(maps.length-id)
   $('arenaTip').textContent=m.tip
   $('arenaDrop').hidden=!m.drops
   preview(id)
 }
 function cycle(dir){
   select.selectedIndex=(select.selectedIndex+select.length+dir)%select.length
   update()
 }
 $('arenaPrev').onclick=()=>cycle(-1)
 $('arenaNext').onclick=()=>cycle(1)
 select.onchange=update
 $('setup').addEventListener('keydown',e=>{
   if(e.target!==select||!['ArrowRight','ArrowLeft'].includes(e.code))return
   e.preventDefault();cycle(e.code==='ArrowRight'?1:-1)
 })
 return localPicker(preview,update,hint)
}

// The normal picker stays one page. Advanced rules use the same dialog,
// so keyboard and controller focus still follow the menu's visible inputs.
function battleOptions(){
 const $=id=>document.getElementById(id)
 const setup=$('setup'),main=setup.querySelector('.battle')
 $('goal').parentElement.insertAdjacentHTML('beforebegin',
   '<label>CPU rivals<select id="cpu"><option value="0">Off · Humans only</option><option value="1">Add 1 CPU</option><option value="2">Add 2 CPUs</option><option value="3">Fill to four</option></select></label>')
 const advanced=document.createElement('button')
 advanced.id='matchExtras';advanced.type='button'
 $('matchTitle').after(advanced)
 const pane=document.createElement('main')
 pane.id='battleOptions';pane.hidden=true;setup.append(pane)
 pane.innerHTML=`
 <label>Teams<select id="teams">
  <option value="0">Free for all</option><option value="1">1 + 2 vs 3 + 4</option>
  <option value="2">1 + 3 vs 2 + 4</option><option value="3">1 + 4 vs 2 + 3</option></select></label>
 <label>CPU skill<select id="cpuSkill"><option value="0">Gentle</option><option value="1" selected>Regular</option><option value="2">Fierce</option></select></label>
 <label>Gravity<select id="gravity"><option value="16">Normal</option><option value="10">Moon jumps</option><option value="21">Heavy</option></select></label>
 <label>Platforms<select id="decks"><option value="1">Normal</option><option value="0">One hit</option><option value="2">Double strength</option></select></label>
 <label>Weapon pads<select id="gear"><option value="classic">Classic</option><option value="mix">New toys</option>
  <option value="shuffle">Shuffle</option><option value="off">None</option></select></label>
 <label>Extra hazard<select id="danger"><option value="off">None</option><option value="surge">Electric tide</option>
  <option value="gale">Crosswinds</option><option value="both">Both</option></select></label>
 <p id="modTip"></p><button id="modReset" type="button">Reset rules</button><button id="modDone" type="button">Done</button>`
 const options=[...pane.querySelectorAll('select')]
 const presets=$('battlePresets').querySelectorAll('button')
 for(const button of presets)button.onclick=()=>{
   $('preset').value=button.value
   refresh()
 }
 let cpuChoice='0',deckChoice='1'
 function refresh(){
   const paired=+$('teams').value>0,cpu=$('cpu')
   if(paired!==cpu.disabled){
     if(paired)cpuChoice=cpu.value
     cpu.value=paired?'3':cpuChoice
     cpu.disabled=paired
   }
   const preset=$('preset').value,decks=$('decks'),locked=preset==='standard'
   for(const button of presets)button.setAttribute('aria-pressed',String(button.value===preset))
   if(locked!==decks.disabled){
     if(locked)deckChoice=decks.value
     decks.value=locked?'1':deckChoice
     decks.options[0].textContent=locked?'Solid · Standard':'Normal'
     decks.disabled=locked
   }
   const changed=options.filter(s=>s.selectedIndex!==(s.id==='cpuSkill'?1:0)).length
   advanced.textContent='Teams & twists'+(changed?' · '+changed:'  ›')
   $('rules').onchange?.()
   $('modTip').textContent=(paired?'CPUs fill empty seats in 2v2. Teammates share points and crown time. ':'Add CPU rivals on the arena screen. ')+
    (locked?'Choose Mayhem to change platform strength. ':'')+
    ($('gear').value==='mix'?'Bank discs off walls, spray foam or pull rivals with a plunger. ':'')+
    ({off:'',surge:'Jump over the electric stripes.',gale:'Lean against the wind arrows.',both:'Jump over electric stripes and resist the wind.'})[$('danger').value]
 }
 function show(on){
   main.hidden=on;advanced.hidden=on;pane.hidden=!on
   setup.scrollTop=0
   if(setup.open)(on?$('teams'):advanced).focus()
 }
 pane.onchange=refresh
 advanced.onclick=()=>show(true)
 $('modDone').onclick=()=>show(false)
 $('modReset').onclick=()=>{
   deckChoice='1'
   for(const s of options)s.selectedIndex=s.id==='cpuSkill'?1:0
   refresh()
 }
 setup.addEventListener('keydown',e=>{
   if(e.code==='Escape'&&!pane.hidden){
     e.stopPropagation();e.preventDefault();show(false)
   }
 })
 setup.addEventListener('close',()=>show(false))
 refresh()
 const style=document.createElement('style')
 style.textContent=`
 #setup .battle[hidden],#setup #matchExtras[hidden],#setup #battleOptions[hidden]{display:none}
 #setup #matchExtras{position:absolute;top:19px;right:22px;width:auto;height:36px;margin:0;font-size:15px;background:#d2f3e8;box-shadow:0 3px #79c7b5}
 #setup #matchExtras:hover{background:#ffdf72}
 #setup #battleOptions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px 26px}
 #setup #battleOptions label{font-size:15px}
 #setup #modTip{grid-column:span 2;color:#fff;background:#173654;border-radius:14px;padding:12px}
 #setup #modDone{background:var(--yellow);box-shadow:0 3px #d5982e}
 #setup :is(#cpu,#decks):disabled{opacity:1;color:#306486}
 @media(max-width:720px),(max-height:480px){
  #setup #matchTitle{text-align:left}
  #setup #matchExtras{top:clamp(6px,calc(10vh - 36px),12px);right:15px;height:29px;font-size:13px;padding:0 10px}
  #setup #battleOptions{gap:4px 12px}
 }
 @media(max-width:630px){
  #setup #battleOptions label{grid-column:span 2}
  #setup #battleOptions select{max-width:65%}
 }
 @media(max-width:350px){
  #setup #matchTitle{font-size:19px}
  #setup #matchExtras{font-size:12px}
 }
 @media(max-width:680px) and (orientation:portrait) and (max-height:795px){
  #setup .battle{gap:7px}
  #setup figure{display:grid;grid-template-columns:42% 1fr;min-height:105px}
  #setup #arenaView{height:100%;object-fit:contain}
  #setup #arenaName{font-size:15px}
  #setup #arenaTip{font-size:11px}
  #setup #arenaDrop,#setup #arenaNo{left:6px;right:auto;top:5px;font-size:10px;padding:3px 6px}
  #setup #arenaDrop{top:auto;bottom:5px}
  #setup #arenaDrop svg{width:13px;height:13px}
  #setup figcaption{padding:9px}
  #setup #matchTitle{margin-bottom:15px}
 }
 @media(max-height:500px) and (orientation:landscape),(max-height:625px) and (orientation:portrait){
  #setup label{margin:2px 0}
  #setup select,#setup button,#setup .choose button{height:29px;font-size:13px}
  #setup .choose{margin-bottom:1px}
  #setup label:first-child{margin:0 0 3px}
  #setup button{margin-top:5px}
  #setup p{margin:3px 0}
 }
 @media(max-width:470px){.competition #points{padding:4px 5px;gap:4px}.competition #points strong{padding:4px 6px;gap:4px}}
 @media(min-width:651px) and (max-width:1375px) and (min-height:521px){
  body.competition:not(.multi) #points{left:24px;top:88px;bottom:auto;transform:none;scale:.9;transform-origin:left center}
 }
 `
 document.body.append(style)
}
