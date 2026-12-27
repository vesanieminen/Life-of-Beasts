import * as T from 'three'
import {rotation} from './harbor-jobs.js'
import {sound} from './audio.js'

const headlines={robbery:'Market robbery',crash:'Traffic collision',fire:'Fire at Market',
 collapse:'Cottage collapse',storm:'Harbor squall',fault:'Electrical fire'}
const types=Object.keys(headlines)
const $=id=>document.getElementById(id)
export function cityEvents({root,town,site,work,trouble,wreck,crews,power}){
 const draw=rotation(types.filter(kind=>kind!=='fault'))
 let event=null,wait=38,auto=true,warning=0
 const stormBolt=new T.Line(new T.BufferGeometry().setFromPoints([
   [0,0,0],[-1.2,4,0],[.58,4.2,0],[-2,9,0],[.8,8.7,0],[-1,20,0]
 ].map(v=>new T.Vector3(...v))),new T.LineBasicMaterial({color:0xf5ffff}))
 root.add(stormBolt);stormBolt.visible=false
 const stalls=site.pieces.filter(p=>p.kind==='fruit stand')
 const houses=[]
 for(const x of [-40,40])for(const z of [-17,-5,7]){
   const panels=site.pieces.filter(p=>p.kind==='wall'&&p.base&&Math.abs(p.g.position.x-x)<3.1&&Math.abs(p.g.position.z-z)<3.6)
   houses.push({x,z,panels})
 }
 function reset(){
   event=null;stormBolt.visible=false;wait=38;warning=0
 }
 function start(kind,players,announce,weather){
   if(event||town.response&&!town.response.done||!headlines[kind])return false
   let target={x:-18,y:.5,z:-5},detail='Follow the flashing lights',subject
   if(kind==='fault'){
     subject=power.fault()
     if(!subject)return false
     target=subject.g.position;detail='Soak the shutters · Mains by Garage'
   }else if(kind==='fire'){
     subject=stalls.find(p=>p.hp&&!trouble.fires.has(p))
     if(!subject)return false
     target=subject.g.position
     trouble.ignite(subject,1)
     detail='Aim the fire hose or wait for the engine'
   }else if(kind==='collapse'){
     const clear=houses.filter(h=>h.panels.some(p=>p.hp)&&players.every(p=>Math.hypot(p.pos.x-h.x,p.pos.z-h.z)>7))
     if(!clear.length)return false
     subject=clear[Math.floor(Math.random()*clear.length)]
     target={x:subject.x,y:1,z:subject.z}
     detail='Stand clear of the red warning ring'
   }else if(kind==='storm'){
     if(weather==='clear')return false
     target={x:0,z:30,y:0};detail='Gusts at the waterfront'
   }else if(kind==='crash'){
     const car=town.traffic.find(c=>c.part.hp&&!c.bus)
     if(!car)return false
     target=car.b.position.clone();detail='Leave a lane for the ambulance'
   }
   const response=kind==='storm'?null:town.dispatch(kind==='fault'?'fire':kind,target)
   if(kind!=='storm'&&!response)return false
   event={kind,age:0,target,subject,response,detail,flash:0,gust:0}
   announce(headlines[kind]+' · '+detail)
   sound('bell',.21,.77)
   return true
 }
 const ring=new T.Mesh(new T.RingGeometry(4.44,4.63,48),new T.MeshBasicMaterial({color:0xff4841,transparent:true}))
 ring.rotation.x=-Math.PI/2;root.add(ring);ring.visible=false
 function update(dt,players,fx,announce,weather){
   if(!event){
     const emergency=town.response
     if(emergency&&!emergency.done)return
     if(auto&&!work.active&&(wait-=dt)<=0){
       if(!start(draw(),players,announce,weather))wait=9
     }
     return
   }
   const e=event,{kind,response,target,subject}=e
   e.age+=dt
   if(kind==='storm'){
     e.flash=Math.max(0,e.flash-dt*3)
     if(e.age>warning&&e.age<22){
       warning=e.age+5+Math.random()*3
       e.flash=1;e.gust=Math.random()<.5?1:-1
       stormBolt.position.set((Math.random()-.5)*60,-1,35)
       sound('boom',.39,.51)
     }
     stormBolt.visible=e.flash>.43
     if(e.flash>0)for(const p of players){
       if(!p.disabled&&!p.holder&&p.pos.z>26&&p.pos.y>.1)p.core.velocity.x+=e.gust*dt*14
     }
   }else if(kind==='collapse'){
     ring.visible=e.age<4
     ring.position.set(target.x,.11,target.z)
     ring.material.opacity=.67+.29*Math.sin(e.age*10)
     if(e.age>=4&&!e.fallen){
       e.fallen=true;e.detail='Crews are assessing the damage'
       for(const part of subject.panels)wreck.hit(part.bodies[0],part.max,part.g.position)
       fx.burst(target,'hit',2)
     }
   }else if((kind==='fire'||kind==='fault'&&e.age>3.5)&&response.status==='on scene'&&trouble.fires.has(subject)){
     fx.burst(target,'splash')
     trouble.extinguish(subject)
     e.detail='Engine on scene · Fire contained'
   }
   if(e.age>(kind==='storm'?25:kind==='collapse'?15:9)&&(!response||response.done)||e.age>45){
     event=null;wait=36+Math.random()*30
     ring.visible=stormBolt.visible=false;warning=0
   }
 }
 function radar(c){
   town.radar(c)
   if(!event||event.kind==='robbery')return
   c.beginPath();c.arc(event.target.x,event.target.z,4.55,0,Math.PI*2)
   c.strokeStyle='#ed3444';c.lineWidth=1.5;c.stroke()
 }
 function status(time){
   const t=Math.floor((time/20+12)*60)%1440
   const clock=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
   const live=event?headlines[event.kind]+' · '+(event.kind==='storm'?event.detail:event.response.status):
     town.response&&!town.response.done?'Dispatch · '+town.response.status:crews.status||'Streets quiet'
   return clock+'   '+live
 }
 return {get current(){return event},get storm(){return event?.kind==='storm'?event:null},
   get auto(){return auto},toggle(){auto=!auto},reset(){reset();ring.visible=false},start,update,radar,status}
}
export function eventMenu({getBay,getPlayers,show,announce,weather}){
 const toggle=$('autoCalls'),panel=$('cityRadio')
 function refresh(open){
   panel.hidden=!open
   if(!open)return
   const bay=getBay(),events=bay.events
   $('airTime').textContent=events.status(bay.time)
   $('airNote').textContent=events.current?.detail||'Pick an incident to start it now. Jobs stay active.'
   toggle.textContent=events.auto?'Automatic events · On':'Automatic events · Off'
   toggle.setAttribute('aria-pressed',String(events.auto))
   for(const b of panel.querySelectorAll('[data-call]')){
     b.disabled=!!events.current||!!(bay.town.response&&!bay.town.response.done)||b.dataset.call==='storm'&&weather()==='clear'
   }
 }
 for(const kind of types){
   const b=document.createElement('button')
   b.dataset.call=kind;b.textContent=headlines[kind]
   b.onclick=()=>{
     if(getBay().events.start(kind,getPlayers(),announce,weather()))show('')
     else $('airNote').textContent='Scene unavailable. Clear the area or rebuild.'
   }
   $('callTypes').append(b)
 }
 $('injury').onclick=()=>{
   if(getBay().rescue.start(getPlayers(),announce))show('')
   else $('airNote').textContent='Help the resident marked with a red cross first.'
 }
 toggle.onclick=()=>{getBay().events.toggle();refresh(true)}
 $('radio').onclick=()=>show('Bay radio','Harbor map')
 return refresh
}
