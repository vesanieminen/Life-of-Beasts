// One listener for the couch. Spatialize by viewport in split-screen.
let ctx,master,fx,environment,music,musicMuted=false,muted=false,paused=false,voices=0
const clips={},last=new Map()
const $=id=>document.getElementById(id)
const tracks=[['boardwalk','Boardwalk Bounce'],['whirl','Whirlwind Swing'],['sky','Skyline Surf']]
let index=-1,playing,request=0

// Avoid materializing an array of individual characters on each song change.
function decodeBytes(data){
 if(Uint8Array.fromBase64)return Uint8Array.fromBase64(data)
 const raw=atob(data),bytes=new Uint8Array(raw.length)
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
 return bytes
}

// Decode only the current track. A late decode cannot override a newer skip.
async function nextTrack(failed=0){
 if(!ctx||typeof MUSIC_BANK==='undefined')return
 const id=++request
 index=(index+1)%tracks.length
 const [file,title]=tracks[index]
 const bank=MUSIC_BANK
 let buffer
 try{
   const bytes=decodeBytes(bank[file])
   buffer=await ctx.decodeAudioData(bytes.buffer)
 }catch{
   if(id!==request)return
   if(failed+1<tracks.length)return nextTrack(failed+1)
   $('nowPlaying').textContent='Music unavailable'
   return
 }
 if(id!==request)return
 const now=ctx.currentTime
 if(playing){
   playing.src.onended=null
   playing.gain.gain.setTargetAtTime(0,now,.04)
   playing.src.stop(now+.22)
 }
 const src=ctx.createBufferSource(),gain=ctx.createGain()
 gain.gain.value=0;gain.gain.setTargetAtTime(1,now,.045)
 src.buffer=buffer;src.connect(gain).connect(music)
 src.onended=()=>{
   if(id===request){playing=null;nextTrack()}
 }
 playing={src,gain}
 $('nowPlaying').textContent=title
 src.start()
}
function update(){
 if(!ctx)return
 const ramp=(node,v)=>node.gain.setTargetAtTime(v,ctx.currentTime,.028)
 ramp(master,muted||document.hidden?0:.83)
 ramp(fx,paused?0:$('effects').value/100)
 ramp(environment,paused?0:$('surf').value/220)
 // In Settings players can hear the music level while the match stays paused.
 ramp(music,musicMuted||(paused&&$('options').hidden)?0:$('music').value/100)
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
 music=ctx.createGain();music.gain.value=0;music.connect(master)
 update();nextTrack()
 for(const [name,data] of Object.entries(AUDIO_BANK)){
   const bytes=decodeBytes(data)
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
   $('musicMute').textContent=musicMuted?'Unmute music':'Mute music'
   $('musicMute').setAttribute('aria-pressed',String(musicMuted))
   $('musicLevel').textContent=$('music').value+'%'
   $('waves').style.display=muted?'none':''
   $('silent').style.display=muted?'':'none'
   update()
 }
 const save=()=>{
   try{localStorage.setItem('pier-mix',JSON.stringify([muted,$('effects').value,$('surf').value,$('music').value,musicMuted]))}catch{}
 }
 try{
   const values=JSON.parse(localStorage.getItem('pier-mix'))
   if(values)[muted,$('effects').value,$('surf').value,$('music').value=35,musicMuted=false]=values
 }catch{}
 for(const id of ['effects','surf','music'])$(id).oninput=()=>{refresh();save()}
 $('musicMute').onclick=()=>{musicMuted=!musicMuted;refresh();save()}
 $('skipTrack').onclick=()=>nextTrack()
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

// A short loop of uneven exhaust pulses follows each local driver's
// throttle and wheel speed. The effects mixer owns its volume and mute.
const motors=new Map()
let exhaust
function motor(){
 if(!exhaust){
   const period=Math.round(ctx.sampleRate/48)
   exhaust=ctx.createBuffer(1,period*8,ctx.sampleRate)
   const samples=exhaust.getChannelData(0)
   for(let i=0;i<samples.length;i++){
     const phase=(i%period)/period,cycle=Math.floor(i/period)
     const pulse=Math.sin(phase*Math.PI*2)+.55*Math.sin(phase*Math.PI*6)
     samples[i]=Math.exp(-phase*4)*(pulse+.19*(Math.random()-.5))*(cycle%2?.61:1)
   }
 }
 const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
 const filter=ctx.createBiquadFilter();filter.frequency.value=680
 gain.gain.value=0;source.loop=true;source.buffer=exhaust
 source.connect(filter).connect(gain).connect(pan).connect(fx)
 source.start()
 return {source,pan,gain}
}
export function mixMotors(players,race){
 if(!ctx)return
 const now=ctx.currentTime
 for(const m of motors.values())m.active=false
 if(!muted&&!document.hidden)for(const p of players){
   const car=race?race.get(p):p.car
   if(!car||!race&&(car.driver!==p||car.water||car.air||car.kind==='bike'))continue
   const speed=Math.abs(car.speed)
   if(speed<.35&&!car.pushing)continue
   const m=motors.get(p)??motor()
   if(!motors.has(p))motors.set(p,m)
   m.active=true
   const load=race?!car.brake:car.pushing
   const gear=speed>12?3:speed>7?2:1
   const revs=.66+speed*.22/(1+.38*(gear-1))+(load?.21:0)
   m.source.playbackRate.setTargetAtTime(revs,now,.08)
   m.gain.gain.setTargetAtTime((load?.108:.054)/Math.sqrt(players.length),now,.048)
   m.pan.pan.setTargetAtTime(p.pan,now,.06)
 }
 for(const [p,m] of motors)if(!m.active){
   m.gain.gain.setTargetAtTime(0,now,.042);m.source.stop(now+.22)
   m.source.onended=()=>m.pan.disconnect()
   motors.delete(p)
 }
}
