import {sound} from './audio.js'
import {RaycastResult,Vec3} from 'cannon-es'
import {games,end} from './courts.js'
import {race} from './kart.js'
import {bowling} from './bowling.js'
import {teamGames} from './team-games.js'
import {challenge} from './challenges.js'

export function botCount(m,n){
 if(m.mode==='survival'||m.mode==='zombies')return 4
 if(m.mode==='giant')return 4-n
 const total=Math.min(4,Math.max(2,n+m.cpu))
 return (games[m.mode].team&&total===3?4:total)-n
}
export function localGames(deps){
 const {m,arena,roster,knockOut,restore,fx,dt,name}=deps
 const {mode}=m,g=games[mode]
 const controls=new Map(),origins=new Map()
 const colors=['','#ca3942','#166cb3']
 const result=document.getElementById('result')
 m.points.fill(0);m.teamPoints.fill(0)
 roster.forEach((p,i)=>{
   restore(p)
   p.request=null;p.hint=''
   p.cpu=m.bots.includes(p)?{}:null
   p.team=g.team?1+i%2:mode==='survival'?p.cpu?2:1:0
   controls.set(p,{})
 })
 function spawn(p,x,z){
   restore(p)
   p.spawn({x,z,h:0})
   origins.set(p,{x,z})
   if(p.cpu)p.cpu={yaw:Math.atan2(x,z)}
 }
 function respawn(p){
   const {x,z}=origins.get(p)
   spawn(p,x,z);p.guard=.45
 }
 function finish(winners,message){
   if(m.winner)return
   const draw=!message&&winners.length>1&&!g.team
   if(draw)winners=[]
   m.winner=winners[0]||true
   for(const p of winners)if(!p.cpu)p.profile.record('win')
   const text=message||(!winners.length?'Draw!':(g.team?end(winners[0].team)+' team':name(winners[0]))+' wins!')
   if(m.cup){
     result.textContent=''
     m.cup.finish(roster,winners,text,name)
   }else result.textContent=text+'\nStart or R for a rematch'
   sound('bell',.41,winners.length?1.27:.78)
   for(const p of winners)if(!p.out)fx.burst(p.pos,'score',1.2)
 }
 const args={...deps,layout:arena.layout,spawn,respawn,controls,finish}
 const game=(g.play||(mode==='kart'?race:mode==='bowling'?bowling:g.team?teamGames:challenge))(args)
 result.textContent=mode==='kart'||mode==='survival'?g.name:''
 const cover=mode==='hide'||mode==='flags'||mode==='demolition'
 const view=cover?fieldCamera(deps.world,roster,game.seeker):game.view&&(function(p,camera,yaw,pitch,zoom){
   if(!origins.has(p))return
   const {x,z}=origins.get(p)
   game.view(p,camera,yaw-Math.atan2(x,z),Math.min(1.13,Math.max(.23,pitch))-.65,zoom/11)
 })
 return Object.assign(Object.create(game),{
   action:game.action||g.action,view,
   cockpit(p,yaw){
     // Racing modes position the driver's core directly. Retain the
     // player's look offset as the vehicle rounds each bend.
     const origin=origins.get(p)
     if(!game.manual||!game.cars?.has(p)||!origin)return yaw
     const {y,w}=p.core.quaternion
     return 2*Math.atan2(y,w)-Math.PI+yaw-Math.atan2(origin.x,origin.z)
   },
   close(){
     game.close?.()
     if(game.seeker)for(const p of roster)p.scene.visible=!p.out&&!!p.core.world
   },
   input(p,x,z,jump,use,useHeld,handbrake,rx,rz){
     const u=controls.get(p)
     Object.assign(u,{x,z,jump,use,useHeld,handbrake,rx,rz,shove:p.request==='shove'})
     return game.manual
   },
   // All combat modes still resolve contacts in a single fixed-step world.
   // Kart movement uses the circuit, bowling steps its own dynamic pin sets.
   tick(){
     if(game.blind&&m.roster.length===1){
       const text=game.blind(m.roster[0])?'Eyes closed!\n'+Math.ceil(8-m.time):''
       if(result.textContent!==text)result.textContent=text
     }else if(m.time>1.3&&result.textContent)result.textContent=''
     const active=roster.filter(p=>!p.out)
     game.plan?.(active)
     for(const p of active)p.prepare()
     if(!game.manual){
       deps.physics(active,game.strike,game.hit,game.broken,game.noCombat)
       for(const p of active)if(p.pos.y< -1.45||p.crushed){
         if(game.lose)game.lose(p)
         else if(['survival','giant','zombies'].includes(mode))knockOut(p)
         else {game.lost?.(p);respawn(p)}
       }
     }
     game.update(dt)
     if(!m.winner&&m.limit&&m.time>=m.limit)game.timeout()
   },
   scores(chip){
     if(game.scores)return game.scores(chip)
     const heading='<span>'+game.heading+'</span>'
     if(g.team)return heading+[1,2].map(t=>chip(end(t),colors[t],m.teamPoints[t])).join('')
     return heading+roster.map(p=>chip(name(p),p.color,m.points[p.slot])).join('')
   }
 })
}

// Raise the view over nearby walls. The seeker must have a sight line,
// even if their third-person camera can look over a hiding spot.
function fieldCamera(world,roster,seeker){
 const hit=new RaycastResult(),mask={collisionFilterMask:1}
 const from=new Vec3(),to=new Vec3()
 return (p,camera,yaw,pitch,zoom)=>{
   from.copy(p.pos);from.y+=.49
   if(seeker)for(const other of roster){
     if(other.out)continue
     to.copy(other.pos);to.y+=.49
     other.scene.visible=p!==seeker||other===p||!world.raycastClosest(from,to,mask,hit)
   }
   const x=Math.sin(yaw),z=Math.cos(yaw)
   const tilt=Math.max(.24,Math.min(1.2,pitch))
   const d=zoom*Math.min(1.42,Math.max(1,.77/camera.aspect))
   let angle=tilt
   while(true){
     const reach=Math.cos(angle)*d
     to.set(from.x+x*reach,from.y+Math.sin(angle)*d,from.z+z*reach)
     if(!world.raycastClosest(from,to,mask,hit)||angle>1.45)break
     angle=Math.min(1.51,angle+.13)
   }
   camera.position.copy(to);camera.lookAt(from.x,from.y,from.z)
 }
}
