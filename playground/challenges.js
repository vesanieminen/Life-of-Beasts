import {Vec3,RaycastResult} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'
import {playCPU} from './cpu.js'
import {distance,nearest,seek} from './team-games.js'

export function challenge(args){
 if(args.m.mode==='hide')return hide(args)
 if(args.m.mode==='survival')return survival(args)
 return demolition(args)
}
function hide({m,layout,roster,knockOut,spawn,finish,fx,name}){
 const seeker=m.seeker===0?roster[0]:m.seeker===1?roster.at(-1):roster[Math.floor(Math.random()*roster.length)]
 const hiders=roster.filter(p=>p!==seeker)
 const unseen=()=>hiders.filter(p=>!p.out)
 const blind=p=>p===seeker&&m.time<8
 const count=()=>Math.ceil(8-m.time)
 spawn(seeker,0,9.8)
 hiders.forEach((p,i)=>spawn(p,[-4.5,4.5,0][i],-2.36))
 // Hiders choose fresh positions out of sight. A CPU seeker searches
 // stale sightings and patrols blind corners instead of tracking through walls.
 function plan(active){
   for(const p of active){
     if(!p.cpu)continue
     const b=p.cpu
     if(p===seeker){
       if(blind(p))continue
       const seen=nearest(unseen().filter(q=>clearReach(p,q.pos)),q=>distance(p.pos,q.pos))
       if(seen){
         b.destination=seen.pos.clone();b.until=m.time+2.5
       }else if(!b.destination||b.until<m.time||distance(p.pos,b.destination)<.82){
         b.patrol=((b.patrol||0)+5)%layout.hiding.length
         b.destination=layout.hiding[b.patrol];b.until=m.time+3.1
       }
     }else{
       const seen=clearReach(p,seeker.pos)
       if(!b.destination||m.time>b.until&&(seen||distance(p.pos,seeker.pos)<4.3)){
         b.until=m.time+1.6
         b.destination=nearest(layout.hiding,v=>distance(v,p.pos)*.58-distance(v,seeker.pos)+
           (clearReach(seeker,new Vec3(v.x,1,v.z))?5:0)+Math.random()*1.8)
       }
     }
     seek(p,b.destination,m,p===seeker?1:.87)
   }
 }
 function update(){
   if(blind(seeker)){
     seeker.hint='Counting… '+count()
     for(const p of hiders)p.hint='Hide! '+count()
     return
   }
   for(const p of unseen()){
     p.hint='Stay hidden!'
     if(p.pos.distanceTo(seeker.pos)<1.64&&clearReach(seeker,p.pos)){
       fx.burst(p.pos,'score',.94);sound('bell',.42,1.35,p.pan)
       knockOut(p);m.points[seeker.slot]++
     }
   }
   seeker.hint='Tag by touch'
   if(!unseen().length)finish([seeker])
 }
 return {noCombat:true,plan,blind,seeker,update,
   timeout:()=>finish(unseen(),'Hiders escape!'),
   scores:chip=>'<span>Seeker</span>'+chip(name(seeker),seeker.color,m.points[seeker.slot]+'/'+hiders.length),
   status:()=>blind(seeker)?'Hide! Counting '+count():unseen().length+' still hidden · Tag by touch'}
}

function survival({m,roster,layout,party,spawn,knockOut,finish,fx,name}){
 const allies=m.roster,enemies=m.bots,hp=new Map()
 let wave=0,next=0,kos=0
 function deploy(){
   next=0;wave++
   const count=Math.min(4,wave+Math.floor(allies.length/2))
   allies.forEach((p,i)=>{
     spawn(p,(i-(allies.length-1)/2)*2.22,3.8);hp.set(p,6)
   })
   enemies.forEach((p,i)=>{
     if(i<count){
       spawn(p,(i-(count-1)/2)*2.25,-3.8)
       hp.set(p,3);p.cpu.ready=m.time+1.13
       fx.burst(p.pos,'wind',.93)
     }else if(!p.out)knockOut(p)
   })
 }
 deploy()
 function plan(active){
   if(next)return
   for(const p of enemies){
     if(p.out||p.cpu.ready>m.time)continue
     playCPU(p,m,active,layout.tiles,[],party,[])
   }
 }
 // resolve() finishes all simultaneous strikes before removing a fighter.
 function hit(p,q){hp.set(q,hp.get(q)-1)}
 function update(){
   for(const p of roster){
     if(!p.out&&hp.get(p)<=0){
       fx.burst(p.pos,'score',1.14);sound('boom',.34,1.22,p.pan);knockOut(p)
     }
     if(!p.out&&!p.holder)p.hint=hp.get(p)+' HP'
   }
   if(!allies.some(p=>!p.out))return finish([],'Crew down · Wave '+wave)
   if(next){
     if(m.time>=next)deploy()
     return
   }
   if(!enemies.some(p=>!p.out)){
     kos+=Math.min(4,wave+Math.floor(allies.length/2))
     if(wave===3)return finish(allies,'Crew survived · '+kos+' KOs!')
     sound('bell',.39,1.28);next=m.time+2
   }
 }
 return {hit,plan,update,hp,get wave(){return wave},
   status:()=>{
     const n=enemies.filter(p=>!p.out).length
     return next?'Wave cleared · Regroup!':'Wave '+wave+'/3 · '+n+(n===1?' rival':' rivals')+' left'
   },
   scores:chip=>'<span>Crew HP</span>'+allies.map(p=>chip(name(p),p.color,p.out?0:hp.get(p))).join('')}
}

function demolition({m,layout,roster,world,wreck,spawn,finish,fx}){
 const {targets}=layout,ray=new RaycastResult(),last=new Map()
 let remaining=targets.length
 roster.forEach((p,i)=>spawn(p,[0,0,-8.8,8.8][i],[8.8,-8.8,0,0][i]))
 function strike(p,a){
   const to=p.pos.clone()
   to.x+=Math.sin(p.face)*a.range;to.z+=Math.cos(p.face)*a.range
   if(!world.raycastClosest(p.pos,to,{collisionFilterMask:1},ray)||!ray.body.piece?.value)return false
   last.set(ray.body.piece,p)
   return wreck.hit(ray.body,a.kind==='kick'?2:1,ray.hitPointWorld,p.pan)
 }
 function broken(part,at){
   const p=last.get(part)
   if(!p)return
   remaining--;m.points[p.slot]+=part.value;fx.burst(at,'score',.7)
   p.chainLabel='+'+part.value+' points!';p.labelTime=.68
 }
 function plan(){
   for(const p of m.bots){
     const target=nearest(targets.filter(b=>b.world),b=>distance(p.pos,b.position)-b.piece.value*.19)
     if(!target)continue
     const d=distance(p.pos,target.position)
     seek(p,target.position,m,d<1.6?.18:1)
     if(d<2.1&&!p.attack&&m.time>(p.cpu.attack||0)){
       p.request='kick';p.cpu.attack=m.time+[.86,.52,.36][m.skill]
     }
   }
 }
 function timeout(){
   const best=Math.max(...m.points)
   finish(roster.filter(p=>m.points[p.slot]===best))
 }
 return {heading:'Points',strike,broken,plan,timeout,update:()=>{if(!remaining)timeout()},
   status:()=>remaining+' targets left · Kick or punch · Gold +4'}
}
