import {Vector3,Quaternion} from 'three'
import {tugChoices,challengeDeck,startChallenge,attempt} from './tug-challenges.js'
import {tugDisplay} from './tug-display.js'
import {sound} from './audio.js'
import {side,end,color,ink,ivory,gold} from './courts.js'
import {distance,nearest,seek} from './team-games.js'

export const teamExtras={
 tug:{name:'Tug of war',venue:'Breakwater Gap',team:true,action:'Pull',
   blurb:'Drag your rivals off the pier twice. Each teammate contributes to the pull.',
   tip:'Start with two green beats, then play all five other challenges in random order. Follow your own prompts.'},
 dodgeball:{name:'Dodgeball',venue:'Neon Gym',team:true,action:'Throw / catch',
   blurb:'Stay on your half. Pick up a ball and throw at the nearest opponent. First to 5 hits or catches.',
   tip:'Jump to dodge. Empty hands? Tap just before impact to catch and steal the point.'}
}
const green=0x5bfc93
export function buildTeams({id,a,panel,box,cyl,egg,group,circle,stands,line}){
 const {root}=a
 if(id==='tug'){
   for(const t of [1,2]){
     const s=side(t),c=color(t)
     panel(0,s*5.25,7,7.5,0xe89b50)
     for(let i=0;i<10;i++){
       const z=s*(1.875+i*.75)
       line(0,z,6.8,.72,i%2?0xf9bd69:0xe8a256)
       for(const x of [-3.23,3.23])cyl(root,ink,x,.052,z,.064,.03)
     }
     box(root,c,0,.057,s*5.24,2.4,.05,7.31)
     for(let j=2;j<=8;j++)box(root,ivory,0,.089,s*j,1.9,.018,.072)
     for(const x of [-3,3])for(const z of [1.93,8.5]){
       cyl(root,ink,x,.17,z*s,.26,2.3)
       cyl(root,c,x,.99,z*s,.28,.49)
       egg(root,ivory,x,1.38,z*s,.265)
       if(z>8){
         cyl(root,ivory,x,2.08,z*s,.05,2.3)
         box(root,c,x+.52,2.85,z*s,1.05,.64,.06)
         box(root,ivory,x+.55,2.85,z*s,.43,.2,.08)
       }
     }
   }
   const rope=a.rope=group(root,0,.97,0)
   for(let i=-16;i<=16;i++)cyl(rope,i%2?0xffdb7d:0x9b4724,0,0,i*.34,.115,.35).rotation.x=Math.PI/2
   box(rope,gold,0,-.32,0,.1,.79,.51,.04)
   egg(rope,ivory,0,.01,0,.19)
   a.pulse=circle(0,1.49,0,1.14,green,.084)
   a.cue=circle(0,1.49,0,.83,gold,.104)
   return
 }
 panel(0,0,14,18,0x293d76);stands(14,18)
 for(const t of [1,2]){
   const s=side(t),c=color(t)
   for(let i=0;i<4;i++)box(root,i%2?0x314379:0x283962,0,.008,s*(1.1+i*2.15),13.3,.014,2.15)
   line(0,s*8.6,13.4,.23,c)
   line(0,s*1.6,13.4,.09,c)
   for(const x of [-6.65,6.65])line(x,s*4.355,.17,8.49,c)
   circle(0,.044,s*5.4,2.23,c,.121)
   for(let i=-2;i<=2;i++){
     const x=i*2.7
     box(root,ink,x,.22,s*8.91,2.65,.55,.31,.06)
     box(root,c,x,.52,s*8.91,2.65,.08,.33)
   }
 }
 line(0,0,13.8,.22,gold);circle(0,.047,0,1.6,ivory,.072)
 a.balls=[];a.gloves=[]
 for(let i=0;i<4;i++){
   const g=group(root,i<2?-2:2,.38,i%2?-3:3)
   egg(g,0xff8824,0,0,0,.37)
   egg(g,ivory,0,0,0,.38,.145,.38)
   egg(g,ink,0,0,0,.385,.066,.385)
   const ring=circle(g.position.x,.09,g.position.z,.63,gold)
   a.balls.push({g,ring})
   const guard=circle(0,.12,0,.89,green,.093)
   guard.visible=false;a.gloves.push(guard)
 }
}

export function playTeams(args){
 const {m,roster,finish,fx}=args
 const team=t=>roster.filter(p=>p.team===t)
 const target=m.mode==='tug'?2:5
 let notice='',until=0
 function score(t,at,label){
   m.teamPoints[t]++
   for(const p of team(t))m.points[p.slot]=m.teamPoints[t]
   notice=end(t)+' · '+label+'!';until=m.time+1.12
   fx.burst(at,'score',1.14);sound('bell',.43,1.14)
 }
 function timeout(){
   const delta=m.teamPoints[1]-m.teamPoints[2]
   finish(!delta?[]:team(delta>0?1:2))
 }
 const game=(m.mode==='tug'?tug:dodgeball)({...args,score,team})
 return {...game,heading:'First to '+target,timeout,
   status:()=>m.time<until?notice:game.status(),
   update(dt){
     game.update(dt)
     // Resolve the entire tick before declaring a winner. Two throws
     // arriving together always receive the same treatment.
     if(Math.max(...m.teamPoints)>=target)timeout()
   }
 }
}

function tug({m,layout,roster,spawn,controls,actionKey,score,fx,keyboard}){
 const {rope,pulse,cue}=layout,pulls=new Map()
 const next=challengeDeck(m.tugChallenge)
 const state={shift:0}
 const display=tugDisplay(m,state,pulls,controls,keyboard,actionKey)
 let target=0,restart=0,loser=0,count=0
 roster.forEach((p,i)=>{
   const z=side(p.team)*(i<2?3.6:5.25)
   spawn(p,0,z);pulls.set(p,{z})
 })
 function beat(){
   state.period=count?Math.max(.65,1.04-count*.035):1.35
   state.beat=m.time+state.period
   for(const u of pulls.values())u.force=undefined
 }
 function begin(){
   count=0
   state.kind=next()
   document.body.dataset.tug=state.kind
   pulse.visible=cue.visible=state.kind==='timing'
   for(const p of roster)p.hint=''
   if(state.kind==='timing')beat()
   else startChallenge(state,pulls,m)
 }
 begin()
 function pose(p,u){
   const s=side(p.team),heave=Math.max(0,1-(m.time-(u.last??-1))*3.1)
   const drop=loser===p.team&&Math.abs(u.z)<4?Math.min(1,(m.time-restart+1.35)*1.8):0
   const z=u.z+state.shift,y=.92-drop*1.93
   p.pos.set(.3,y-.1*heave,z+s*heave*.16)
   p.core.quaternion.setFromEuler(-s*(.19+heave*.28+drop*1.2),s===1?Math.PI:0,0)
   for(const l of p.limbs)if(l.arm){
     l.reach=true
     l.b.position.set(.03,y+.26,z-s*(.47+l.side*.17))
     l.b.quaternion.set(0,0,0,1)
   }
 }
 function timedPull(t){
   const delta=state.beat-t,open=Math.abs(delta)<=.17
   pulse.scale.setScalar(.71+Math.max(0,delta-.16)*1.2)
   pulse.material.color.setHex(open?green:ivory)
   cue.material.color.setHex(open?green:gold)
   for(const [p,u] of pulls){
     if(u.force===undefined&&delta<state.period*.65&&delta>=-.18){
       if(p.cpu&&delta<=.03)u.force=[.3,.58,.82][m.skill]+Math.random()*.16
       else if(!p.cpu&&controls.get(p).use)u.force=open?1-.34*Math.abs(delta)/.17:.16
       if(u.force!==undefined){
         u.last=t
         sound('whip',.21,u.force+.6,p.pan)
         if(u.force>.85)fx.burst(p.pos,'wind',.51)
       }
     }
     p.hint=u.force!==undefined?
       u.force>.85?'Perfect!':u.force>.4?'Good pull':'Too early!':actionKey(p)+(open?' · PULL NOW!':' · Pull on green')
   }
   return delta<-.18
 }
 function challenge(t){
   for(const [p,u] of pulls){
     if(!attempt(state,u,controls.get(p),t,p.cpu))continue
     u.last=t
     if(!p.cpu)sound('whip',.13,1+Math.min(.6,u.force*.55),p.pan)
   }
   return t>=state.ends
 }
 function update(dt){
   const t=m.time
   if(restart&&t>=restart){
     loser=restart=target=state.shift=0
     begin()
   }
   let live=target
   if(!restart){
     const timing=state.kind==='timing'
     const done=timing?timedPull(t):challenge(t)
     // Show a live lead while playing. Commit it only at the deadline
     // so everyone gets the full window, including the last input tick.
     if(!timing||done){
       let lead=0
       for(const [p,u] of pulls)lead+=side(p.team)*(u.force||0)
       const power=lead*2/roster.length
       live=Math.max(-2.87,Math.min(2.87,target+power*(timing?1.19:1.8)))
       if(done){
         target=live
         sound('thump',.31,.84+Math.abs(power)*.53)
         if(Math.abs(target)>=2.4){
           const winner=target>0?1:2
           loser=3-winner;target=live=side(winner)*2.87;restart=t+1.35
           pulse.visible=cue.visible=false
           score(winner,rope.position,'Heave')
           sound('splash',.38,1.16)
           for(const p of roster)p.hint=loser===p.team?'Splash!':'Round won!'
         }else if(timing&&(count<1||m.tugChallenge==='timing')){
           count++;beat()
         }else begin()
       }
     }
   }
   state.shift+=(live-state.shift)*Math.min(1,dt*11)
   rope.position.z=state.shift
   for(const [p,u] of pulls)pose(p,u)
 }
 function view(p,camera,yaw,pitch,zoom){
   const d=10.6*Math.max(1,1.13/camera.aspect)*Math.max(.69,zoom)
   const a=yaw+side(p.team)*1.32
   camera.position.set(d*Math.sin(a),d*(.66+pitch),d*Math.cos(a));camera.lookAt(0,.7,0)
 }
 return {manual:true,state,pulls,update,view,
   hud:(...args)=>display.draw(!restart&&!m.winner,...args),
   close(){
     display.close()
     delete document.body.dataset.tug
     rope.position.z=0;pulse.visible=cue.visible=true;pulse.scale.setScalar(1)
     cue.material.color.setHex(gold)
     for(const p of roster)for(const l of p.limbs)l.reach=false
   },
   status:()=>state.kind!=='timing'?tugChoices[state.kind]:Math.abs(state.beat-m.time)<=.17?'PULL! · Tap once':'Tug of war · Pull on green'}
}

function dodgeball({m,layout,roster,spawn,controls,team,score,fx,actionKey}){
 const {balls,gloves}=layout
 const hands=new Map(),inverse=new Quaternion()
 const clamp=(x,min,max)=>Math.max(min,Math.min(x,max))
 function reset(ball,i){
   const {g,ring}=ball
   ball.owner=null;ball.flight=null;ball.ready=m.time+.25
   ball.origin={x:roster.length===2?0:i<2?-2:2,z:i%2?-3:3}
   g.position.set(ball.origin.x,.38,ball.origin.z)
   ring.position.set(g.position.x,.09,g.position.z)
   g.visible=ring.visible=i<roster.length
 }
 balls.forEach(reset)
 const ammo=balls.slice(0,roster.length)
 roster.forEach((p,i)=>{
   spawn(p,roster.length===2?0:i<2?-2:2,side(p.team)*5.45)
   hands.set(p,{ball:null,grip:{1:new Vector3(),[-1]:new Vector3()},catchUntil:0,ready:0,immune:0})
 })
 function take(p,b){
   const hand=hands.get(p)
   hand.ball=b;hand.catchUntil=0;hand.ready=m.time+.1
   b.owner=p;b.flight=null
   if(p.cpu)p.cpu.throwAt=m.time+[1.1,.68,.39][m.skill]
   sound('pop',.23,1.3,p.pan)
 }
 function release(p,hand){
   const b=hand.ball,pos=b.g.position
   hand.ball=null;b.owner=null
   const aim=nearest(team(3-p.team),q=>distance(q.pos,p.pos))
   const t=Math.max(.16,distance(pos,aim.pos)/18)
   b.flight={team:p.team,x:(aim.pos.x-pos.x)/t,z:(aim.pos.z-pos.z)/t,y:(.94-pos.y)/t+t*2}
   hand.ready=m.time+.29
   sound('whip',.42,1.13,p.pan);fx.burst(pos,'wind',.59)
 }
 function plan(){
   for(const p of m.bots){
     const u=hands.get(p),s=side(p.team)
     if(m.time<[1.2,.72,.34][m.skill])continue
     const danger=ammo.find(b=>b.flight?.team===3-p.team&&
       distance(p.pos,b.g.position)<3.54&&(p.pos.z-b.g.position.z)*s>0)
     if(danger&&danger.flight!==p.cpu.lastBall){
       p.cpu.lastBall=danger.flight
       if(Math.random()<[.14,.42,.76][m.skill]){
         if(u.ball||m.time<u.ready)p.action('Space')
         else p.action('KeyT')
       }
     }
     const free=ammo.filter(b=>!b.owner&&!b.flight&&b.g.position.z*s>=0)
     const goal=nearest(free,b=>distance(b.g.position,p.pos))
     if(u.ball&&m.time>p.cpu.throwAt)p.action('KeyT')
     const to=u.ball?{x:p.pos.x,z:s*2.7}:goal?.g.position||{x:Math.sin(p.slot+m.time*1.35)*4,z:s*4}
     seek(p,to,m)
   }
 }
 // Keep the entire linked rig within its team half, including after a hit.
 function contain(p){
   const s=side(p.team),x=clamp(p.pos.x,-6.25,6.25)-p.pos.x,z=s*clamp(s*p.pos.z,.64,8.13)-p.pos.z
   if(!x&&!z)return
   for(const b of [p.core,...p.limbs.map(l=>l.b)]){
     b.position.x+=x;b.position.z+=z;b.aabbNeedsUpdate=true
     if(x)b.velocity.x=0
     if(z)b.velocity.z=0
   }
 }
 function update(dt){
   const t=m.time
   for(const [p,u] of hands){
     contain(p);p.gearHands=null
     if(controls.get(p).use&&!p.disabled&&t>=u.ready){
       if(u.ball)release(p,u)
       else {u.catchUntil=t+.24;u.ready=t+.78;sound('whip',.19,1.6,p.pan)}
     }
     const glove=gloves[p.slot]
     glove.visible=t<u.catchUntil
     glove.position.set(p.pos.x,p.pos.y-.67,p.pos.z)
     const key=actionKey(p)
     p.hint=u.ball?key+' · Throw':glove.visible?'Catching!':t<u.ready?'Jump to dodge':key+' · Catch or run to a ball'
   }
   for(const b of ammo){
     const {g,ring,flight:v}=b,pos=g.position
     if(v){
       pos.x+=v.x*dt;pos.z+=v.z*dt;pos.y+=v.y*dt;v.y-=4*dt
       g.rotation.x+=dt*v.z
       for(const p of team(3-v.team)){
         const u=hands.get(p)
         if(t<u.immune||Math.abs(pos.y-p.pos.y)>.94||distance(p.pos,pos)>.86)continue
         if(!u.ball&&u.catchUntil>t){
           take(p,b);score(p.team,p.pos,'Catch')
         }else{
           u.immune=t+.62
           p.core.velocity.x+=v.x*.54;p.core.velocity.z+=v.z*.54;p.core.velocity.y+=3
           fx.burst(p.pos,'hit',.91);sound('thump',.49,.89,p.pan)
           score(v.team,p.pos,'Hit');b.flight=null
         }
         break
       }
       if(!b.owner&&(!b.flight||pos.y<.37||Math.abs(pos.z)>8.3||Math.abs(pos.x)>6.4)){
         b.flight=null;pos.y=.37;pos.x=clamp(pos.x,-6,6);pos.z=clamp(pos.z,-7.8,7.8)
         b.ready=t+.28
         sound('bounce',.25,1.36)
       }
     }else if(!b.owner&&t>=b.ready){
       const close=roster.filter(p=>!hands.get(p).ball&&!p.disabled&&pos.z*side(p.team)>=0&&p.pos.y<1.78&&distance(p.pos,pos)<1.17)
       if(close.length)take(nearest(close,p=>distance(p.pos,pos)),b)
       // Return abandoned balls so neither side can permanently deny play.
       else if(t-b.ready>3.7){
         pos.set(b.origin.x,.38,pos.z>0?-3:3);b.ready=t+.17
         fx.burst(pos,'wind',.48)
       }
     }
     if(b.owner){
       const p=b.owner
       pos.set(p.pos.x,p.pos.y+.22,p.pos.z-.6*side(p.team))
       const grip=p.gearHands=hands.get(p).grip
       inverse.copy(p.core.quaternion).invert()
       for(const k of [-1,1])grip[k].copy(pos).sub(p.pos).applyQuaternion(inverse).x+=k*.28
     }
     ring.visible=!b.owner&&!b.flight;ring.position.set(pos.x,.094,pos.z)
   }
 }
 return {noCombat:true,ammo,hands,update,plan,
   close(){
     balls.forEach(({g,ring},i)=>{
       g.visible=ring.visible=true;g.position.set(i<2?-2:2,.38,i%2?-3:3);ring.position.set(g.position.x,.09,g.position.z)
     })
     for(const g of gloves)g.visible=false
     for(const p of roster)p.gearHands=null
   },
   status:()=>'Dodgeball · Hits and catches score'}
}
