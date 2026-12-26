// One listener for the couch. Spatialize by viewport in split-screen.
let ctx,master,fx,environment,muted=false,paused=false,voices=0
const clips={},last=new Map()
const $=id=>document.getElementById(id)
function update(){
 if(!ctx)return
 const ramp=(node,v)=>node.gain.setTargetAtTime(v,ctx.currentTime,.028)
 ramp(master,muted||paused||document.hidden?0:.83)
 ramp(fx,$('effects').value/100)
 ramp(environment,$('surf').value/220)
}
export function enable(){
 if(ctx){if(ctx.state==='suspended')ctx.resume().catch(()=>{});return}
 if(!window.AudioContext||typeof AUDIO_BANK==='undefined')return
 ctx=new AudioContext()
 const compressor=ctx.createDynamicsCompressor()
 compressor.threshold.value=-14;compressor.ratio.value=5
 master=ctx.createGain();master.gain.value=0;master.connect(compressor).connect(ctx.destination)
 fx=ctx.createGain();fx.connect(master)
 environment=ctx.createGain();environment.connect(master)
 update()
 for(const [name,data] of Object.entries(AUDIO_BANK)){
   const bytes=Uint8Array.from(atob(data),c=>c.charCodeAt(0))
   ctx.decodeAudioData(bytes.buffer).then(buffer=>{
     clips[name]=buffer
     if(name==='sea'){
       const src=ctx.createBufferSource();src.buffer=buffer;src.loop=true
       src.connect(environment);src.start()
     }
   }).catch(()=>console.warn('Audio unavailable',name))
 }
}
export function initSound(){
 for(const type of ['pointerdown','keydown'])window.addEventListener(type,enable,true)
 document.addEventListener('visibilitychange',update)
 const button=$('sound')
 function refresh(){
   button.setAttribute('aria-label',muted?'Enable sound':'Mute sound')
   button.setAttribute('aria-pressed',String(muted))
   $('waves').style.display=muted?'none':''
   $('silent').style.display=muted?'':'none'
   update()
 }
 const save=()=>{try{localStorage.setItem('pier-mix',JSON.stringify([muted,$('effects').value,$('surf').value]))}catch{}}
 try{const values=JSON.parse(localStorage.getItem('pier-mix'));if(values)[muted,$('effects').value,$('surf').value]=values}catch{}
 for(const id of ['effects','surf'])$(id).oninput=()=>{update();save()}
 button.onclick=()=>{muted=!muted;refresh();save();button.blur()}
 refresh()
}
export function quiet(value){paused=value;update()}
export function sound(name,volume=1,pitch=1,pan=0){
 if(!ctx||ctx.state!=='running'||muted||paused||document.hidden||voices>=22)return
 const now=ctx.currentTime,key=name+Math.round(pan*3)
 if(now-(last.get(key)??-1)<.052)return
 last.set(key,now)
 const gain=ctx.createGain(),panner=ctx.createStereoPanner()
 panner.pan.value=Math.min(.8,Math.max(-.8,pan))
 gain.connect(panner).connect(fx)
 const rate=pitch*(.95+Math.random()*.1)
 let node,stopAt
 if(clips[name]){
   node=ctx.createBufferSource();node.buffer=clips[name];node.playbackRate.value=rate
   gain.gain.value=volume
 }else if(['bell','pop','bounce'].includes(name)){
   node=ctx.createOscillator()
   const bell=name==='bell',end=bell?.72:.16
   node.frequency.setValueAtTime((bell?1140:name==='bounce'?190:530)*pitch,now)
   node.frequency.exponentialRampToValueAtTime((bell?1138:name==='bounce'?65:250)*pitch,now+end*.58)
   gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.005)
   gain.gain.exponentialRampToValueAtTime(.0001,now+end)
   stopAt=now+end
 }else return
 voices++;node.connect(gain);node.onended=()=>{voices--;panner.disconnect()};node.start()
 if(stopAt)node.stop(stopAt)
}
