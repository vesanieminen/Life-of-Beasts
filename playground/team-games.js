import {Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'
import {side,end} from './courts.js'
import {shotTiming,launch,crossRim,hoopZ,range as shotRange,bounds} from './basketball.js'

export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function nearest(items,cost){
 let best,score=Infinity
 for(const item of items){
   const v=cost(item)
   if(v<score){score=v;best=item}
 }
 return best
}
// Convert a goal in world space back into the player's camera axes.
// Special-game bots use the same jump, attack and shoot actions as humans.
export function seek(p,to,m,pace=1){
 const b=p.cpu,dx=to.x-p.pos.x,dz=to.z-p.pos.z,len=Math.hypot(dx,dz)
 const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
 const k=Math.min(1,pace*[.74,.94,1][m.skill])/Math.max(.5,len)
 p.running=len>2;p.setPad([],[(dx*c-dz*s)*k,(dz*c+dx*s)*k])
 if(p.holder&&m.time>(b.escape||0)){p.action('Space');b.escape=m.time+.26}
 if(b.flip&&m.time>=b.flip){
   if(p.core.velocity.y>1)p.action('Space')
   b.flip=0
 }
 if(len>1.8&&m.time>(b.jump||0)&&Math.abs(p.core.velocity.y)<.2){
   const probe=p.pos.clone()
   probe.x+=dx*1.72/len;probe.z+=dz*1.72/len
   if(!clearReach(p,probe)){
     p.action('Space');b.jump=m.time+.72
     if(m.mode==='hide'){b.flip=m.time+.31;b.jump=m.time+1.25}
   }
 }
}
function punch(p,q,m){
 const d=distance(p.pos,q.pos)
 if(d<1.53&&m.time>(p.cpu.attack||0)&&!p.disabled){
   p.request='left';p.cpu.attack=m.time+[.64,.42,.3][m.skill]
 }
}
const available=p=>!p.out&&!p.holder&&!p.disabled&&!p.stagger&&!p.flash
export function teamGames({m,layout,roster,spawn,respawn,controls,finish,fx,actionKey}){
 const basket=m.mode==='basketball',flags=m.mode==='flags'
 const limit=basket?6:3
 const winners=t=>roster.filter(p=>p.team===t)
 const timeout=()=>finish(m.teamPoints[1]===m.teamPoints[2]?[]:winners(m.teamPoints[1]>m.teamPoints[2]?1:2))
 roster.forEach((p,i)=>spawn(p,roster.length===2?0:i<2?-2.4:2.4,side(p.team)*(flags?8:i<2?4.3:7)))
 const base={timeout,heading:'First to '+limit}
 let notice='',until=0
 function score(t,value,at){
   m.teamPoints[t]+=value
   for(const p of winners(t))m.points[p.slot]=m.teamPoints[t]
   fx.burst(at,'score',2);sound('bell',.56,1.3)
   notice=end(t)+' +'+value+'!';until=m.time+1.6
   if(m.teamPoints[t]>=limit)finish(winners(t))
 }
 if(flags){
   const posts=layout.flags.map((g,i)=>({team:i+1,g,home:new Vec3(0,0,side(i+1)*10)}))
   function home(f){
     f.owner=null;f.g.position.copy(f.home);f.dropped=0
     f.g.rotation.y=0;f.lock=0
   }
   for(const f of posts)home(f)
   function drop(p){
     const f=posts.find(f=>f.owner===p)
     if(!f)return
     if(p.pos.y<0||Math.abs(p.pos.x)>10.25||Math.abs(p.pos.z)>12.5)return home(f)
     f.owner=null;f.dropped=m.time+7;f.lock=m.time+.23
     f.g.position.set(p.pos.x,0,p.pos.z)
     sound('pop',.3,.77)
   }
   function update(){
     for(const f of posts){
       const carrier=f.owner
       if(carrier){
         if(!available(carrier)&&!carrier.motion)drop(carrier)
         else{
           f.g.position.copy(carrier.pos);f.g.position.y+=.36
           if(distance(carrier.pos,posts[carrier.team-1].home)<2&&carrier.pos.y<2){
             score(carrier.team,1,carrier.pos);home(f);f.lock=m.time+.8
           }
         }
       }else{
         const pos=f.g.position
         if(f.dropped&&m.time>=f.dropped)home(f)
         if(m.time<f.lock)continue
         const close=roster.filter(p=>available(p)&&(f.team!==p.team||f.dropped)&&
           distance(p.pos,pos)<1.32&&p.pos.y<2.1&&clearReach(p,new Vec3(pos.x,.92,pos.z)))
         if(close.length){
           const p=nearest(close,p=>distance(p.pos,pos))
           if(p.team===f.team)home(f)
           else {f.owner=p;f.dropped=0}
           fx.burst(pos,'wind',.6);sound('bell',.27,1.53,p.pan)
         }
       }
     }
     for(const p of roster){
       const own=posts[p.team-1],rival=posts[2-p.team]
       p.hint=rival.owner===p?'Bring it to '+end(p.team):own.owner?'Stop the flag carrier!':rival.owner?'Protect your runner':'Take the '+end(3-p.team)+' flag'
     }
   }
   function plan(){
     for(const p of m.bots){
       const own=posts[p.team-1],rival=posts[2-p.team]
       const back=rival.owner===p
       const defend=!back&&own.owner
       const goal=back?own.home:defend?own.owner.pos:own.dropped?own.g.position:rival.g.position
       // Split into the two sides of the center aisle to avoid a head-on
       // stalemate. At a standstill, fight the player blocking the route.
       const lane=side(p.team)*(winners(p.team).indexOf(p)?-1:1)
       const far=Math.abs(goal.z-p.pos.z)>5
       seek(p,far?{x:lane*1.14,z:goal.z}:goal,m)
       const blocker=nearest(winners(3-p.team),q=>distance(p.pos,q.pos))
       if(defend||!back)punch(p,blocker,m)
     }
   }
   return {...base,posts,update,plan,lost:drop,close:()=>posts.forEach(home),
     status:()=>m.time<until?notice:'Capture the flag · Touch flags, hit their carrier'}
 }

 const {ball,ring}=layout
 const state={pos:new Vec3(),v:new Vec3(),owner:null,lock:0}
 const {pos,v}=state
 const half=basket?11:13,range=basket?shotRange:11.5
 const rails=Object.entries(basket?bounds:{x:8.5-.49,z:half+.03})
 const timing=basket?shotTiming(m):null
 const target=p=>-side(p.team)*(basket?hoopZ:13)
 const toGoal=p=>Math.hypot(p.pos.x,p.pos.z-target(p))
 function center(){
   timing?.clear()
   state.owner=state.shot=null;state.lock=m.time+.52
   pos.set(0,.52,0);v.setZero();ball.position.copy(pos);ring.position.set(0,.1,0)
 }
 center()
 function loose(p){
   if(state.owner!==p)return
   timing?.clear()
   state.owner=null;state.shot=null;state.lock=m.time+.21
   v.set(Math.sin(p.face)*3.2,2,Math.cos(p.face)*3.2)
 }
 function tryShot(p){
   const input=controls.get(p),dist=toGoal(p),inRange=dist<=range
   const targetZ=target(p)
   if(basket){
     const error=timing.aim(p,input,dist)
     if(error===undefined)return
     pos.y=p.pos.y+.89
     launch(pos,v,targetZ,error,inRange)
   }else{
     if(!input.use)return
     const targetX=Math.min(2.17,Math.max(-2.17,p.pos.x*.5+Math.sin(p.face)*2.3))
     const d=Math.hypot(targetZ-pos.z,targetX-pos.x)
     const ratio=inRange?1:Math.min(.67,range/Math.max(.01,d))
     const speed=ratio/Math.max(.18,d/17)
     v.set((targetX-pos.x)*speed,3.8,(targetZ-pos.z)*speed)
   }
   state.shot={inRange,t:p.team,points:basket?dist>6?3:2:1,at:m.time}
   state.owner=null;state.lock=m.time+.23
   sound('whip',.38,1.24,p.pan);fx.burst(pos,'wind',.53)
 }
 function update(dt){
   const owner=state.owner,shot=state.shot
   if(owner){
     if(!available(owner)||owner.captive)loose(owner)
     else{
       const reach=basket?.58:.91
       pos.set(owner.pos.x+Math.sin(owner.face)*reach,
         basket?owner.pos.y+(timing.charging ? .89 : .18+.48*Math.sin(m.time*11)):owner.pos.y-.38,
         owner.pos.z+Math.cos(owner.face)*reach)
       tryShot(owner)
     }
   }else{
     const before=pos.y
     pos.x+=v.x*dt;pos.z+=v.z*dt
     pos.y+=v.y*dt-(basket?8:16)*dt*dt
     v.y-=16*dt
     if(pos.y<.48){
       if(v.y< -2)sound('bounce',.24,basket?1.12:.9)
       pos.y=.48;v.y=Math.abs(v.y)*(basket?.55:.35)
       const f=Math.exp(-1.6*dt)
       v.x*=f;v.z*=f
     }
     const t=pos.z<0?1:2
     const rim=basket&&shot?.inRange&&crossRim(pos,v,before,dt)
     if(rim==='rim'){
       state.shot=null;sound('bounce',.48,1.56)
     }
     const net=basket?rim==='score':
       Math.abs(pos.z)>=13&&Math.abs(pos.x)<2.78&&pos.y<2.83
     if(net&&shot?.inRange){
       score(t,basket?shot.points:1,pos)
       center()
       if(!m.winner){
         for(const p of roster)respawn(p)
         pos.z=side(3-t)*3.2
       }
     }else{
       for(const [key,limit] of rails){
         if(Math.abs(pos[key])>limit){
           pos[key]=Math.sign(pos[key])*limit;v[key]*=-.72
           sound('bounce',.22,.96)
         }
       }
       if(m.time>=state.lock&&pos.y<2.7){
         const candidates=roster.filter(p=>available(p)&&!p.captive&&Math.abs(p.pos.y-pos.y)<1.26&&distance(p.pos,pos)<1.19)
         if(candidates.length){
           const p=nearest(candidates,p=>distance(p.pos,pos))
           state.owner=p;state.shot=null
           sound('pop',.22,1.34,p.pan)
           tryShot(p)
         }
       }
     }
   }
   ball.position.copy(pos);ball.rotation.x+=dt*(v.z||4);ball.rotation.z-=dt*v.x
   ring.position.set(pos.x,.12,pos.z)
   for(const p of roster){
     const feedback=timing?.feedback(p)
     if(feedback!==undefined)p.hint=feedback
     else if(state.owner!==p)p.hint=!state.owner?'Get the ball':state.owner.team===p.team?'Block for your teammate':'Hit to steal'
     else if(toGoal(p)>range)p.hint='Move closer'
     else{
       const key=actionKey(p)
       p.hint=basket?'Hold '+(key==='Tap'?'Shoot':key)+' · '+(toGoal(p)>6?'3 pts':'2 pts'):key+' · Shoot at '+end(3-p.team)+'!'
     }
   }
 }
 function plan(){
   for(const p of m.bots){
     if(m.time<[1.2,.7,.25][m.skill])continue
     const owner=state.owner,s=side(p.team),goal={x:0,z:target(p)}
     const teammate=owner?.team===p.team&&owner!==p
     const defender=winners(p.team).at(-1)===p&&roster.length>2
     if(owner===p){
       seek(p,goal,m,timing?.charging?0:1)
       if(!timing?.charging&&distance(p.pos,goal)<(basket?6.9:10.4)&&m.time>(p.cpu.ready||0))p.action('KeyT')
     }else{
       p.cpu.ready=m.time+[.78,.46,.31][m.skill]
       const defend=defender&&Math.abs(pos.z-s*half)>4
       const target=defend?{x:pos.x*.4,z:s*(half-2.6)}:teammate?{x:owner.pos.x>0?-3:3,z:-s*4}:owner?.pos||pos
       seek(p,target,m)
       if(owner&&!teammate)punch(p,owner,m)
     }
   }
 }
 return {...base,plan,update,state,lost:loose,close:center,cancelShot:timing?.cancelShot,
   status:()=>m.time<until?notice:(basket?'Hoops':'Football')+' · '+(state.owner?end(state.owner.team)+' ball':'Loose ball')}
}
