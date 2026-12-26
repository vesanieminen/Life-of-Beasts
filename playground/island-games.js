import * as T from 'three'
import {sound} from './audio.js'
import {distance,nearest,seek} from './team-games.js'

export const islandGames={
 hill:{name:'King of the hill',venue:'Crown Cay',
   blurb:'Race to the golden ring. Stand alone to score. Throw rivals off the summit before the crown moves.',
   tip:'Jump onto the hill. The crown changes hills every 9 seconds. Hold it alone for 15 seconds total.'},
 lava:{name:'Floor is lava',venue:'Fizzy Crater',
   blurb:'A tide of lava floods the glowing cracks. Every wave leaves fewer safe stones.',
   tip:'Get to a blue stone before the eruption. Jump or throw rivals into the lava. Last one with lives wins.'}
}
const gold=0xffc72b,white=0xfffbe9,berry=0xe63853,teal=0x26ebf3,indigo=0x324172
export function buildIsland({id,a,panel,box,group,cyl,egg,circle}){
 const {root}=a
 if(id==='hill'){
   panel(0,0,22,22,0x43bc94)
   a.hills=[[0,0],[6.68,0],[-6.68,0],[0,6.68],[0,-6.68]].map(([x,z],i)=>{
     const h=i?1:1.55
     const {g}=a.tile(x,z,5.9,5.9,i?0xf29452:0xff6e58,h,true)
     box(g,indigo,0,-h/2,0,5.82,h-.1,5.82,.15)
     circle(x,h+.05,z,2.52,white,.039)
     for(const side of [-1,1])for(const offset of [-2,0,2]){
       box(g,white,offset,-h*.5,side*2.92,.36,.25,.07)
       box(g,white,side*2.92,-h*.5,offset,.07,.25,.36)
     }
     return {x,z,h}
   })
   const badge=a.crown=group(root,0,1.55,0)
   const crown=a.spin=group(badge,0,3.54,0)
   cyl(crown,gold,0,0,0,.49,.42,.55)
   for(let i=0;i<6;i++){
     const x=.43*Math.cos(i*Math.PI/3),z=.43*Math.sin(i*Math.PI/3)
     cyl(crown,gold,x,.34,z,.19,.47,.03)
     egg(crown,i%2?white:berry,x,.59,z,.106)
   }
   for(let i=0;i<12;i++){
     const angle=i*Math.PI/6
     box(badge,gold,Math.sin(angle)*2.34,.08,Math.cos(angle)*2.34,1.06,.08,.28,.036).rotation.y=angle
   }
   for(const x of [-10.15,10.15])for(const z of [-10.15,10.15]){
     const mast=group(root,x,0,z)
     cyl(mast,indigo,0,2,0,.083,4)
     egg(mast,gold,0,4.1,0,.18)
     box(mast,berry,Math.sign(x)*.83,3.28,0,1.64,.91,.08)
     box(mast,white,Math.sign(x)*.87,3.28,0,.37,.37,.11).rotation.z=Math.PI/4
     a.solid(x,2,z,.2,4,.2,mast,'metal',Infinity)
   }
   return
 }
 const basalt=0x595584
 const pool=box(root,0xfa4622,0,-.8,0,24,.21,24)
 const stones=[]
 for(let i=0;i<25;i++){
   const x=(i%5-2)*4,z=(Math.floor(i/5)-2)*4
   panel(x,z,4,4,basalt)
   const tile=box(root,0x463c6e,x,.023,z,3.83,.036,3.83)
   tile.material=new T.MeshStandardMaterial({color:basalt,emissive:0x331341})
   const cracks=group(root,x,.052,z),safe=group(root,x,.065,z)
   for(let j=0;j<4;j++){
     const angle=j*Math.PI/2+.24
     box(cracks,gold,Math.cos(angle)*.96,0,Math.sin(angle)*.96,1.91,.013,.105).rotation.y=-angle
   }
   for(let j=0;j<2;j++)box(safe,white,0,0,0,1.56,.04,.5).rotation.y=j*Math.PI/2
   stones.push({x,z,tile,cracks,safe,cool:i%4===0})
 }
 for(const s of [-1,1])for(const j of [-1,1]){
   const x=s*13.9,z=j*13.9
   cyl(root,indigo,x,1.49,z,4.8,6.4,1.5)
   cyl(root,0xff5923,x,4.47,z,1.73,.54,1.53)
   for(let i=0;i<6;i++)egg(root,i%2?gold:berry,x+Math.sin(i)*1.5,4.8+i*.37,z+Math.cos(i)*1.5,.18+i*.033)
 }
 const bubbles=Array.from({length:42},(_,i)=>egg(root,i%2?gold:0xff7c18,0,0,0,.18))
 a.lava={pool,stones,bubbles}
 paintLava(a.lava,0,0)
}

function bot(p,to,m,roster){
 const rival=nearest(roster.filter(q=>q!==p&&!q.out),q=>distance(p.pos,q.pos))
 const reachable=rival&&distance(rival.pos,p.pos)<2.06&&distance(p.pos,to)<2.36
 seek(p,reachable?rival.pos:to,m,reachable?.36:1)
 if(reachable&&m.time>(p.cpu.nextHit||0)){
   p.request=Math.random()<.54?'shove':'kick'
   p.cpu.nextHit=m.time+[1.1,.71,.43][m.skill]
 }
}
function hill({m,layout,roster,finish,fx}){
 const {hills,crown,spin}=layout
 let target=hills[0],change=9,contested=false
 const seconds=new Map(roster.map(p=>[p,0]))
 function update(dt){
   if(m.time>=change){
     const choices=hills.filter(h=>h!==target)
     target=choices[Math.floor(Math.random()*choices.length)]
     change=m.time+9;sound('bell',.42,1.38)
   }
   crown.position.set(target.x,target.h,target.z)
   spin.rotation.y=m.time*2.28;spin.position.y=3.65+.21*Math.sin(m.time*4)
   const inside=roster.filter(p=>!p.disabled&&!p.holder&&Math.abs(p.pos.y-target.h-.88)<.5&&distance(p.pos,target)<2.52)
   contested=inside.length>1
   crown.rotation.y=m.time*(contested?2.36:.44)
   for(const p of roster)p.hint=inside.includes(p)?contested?'Contested!':'Holding the hill':'Chase the crown'
   if(inside.length!==1)return
   const p=inside[0],time=seconds.get(p)+dt
   seconds.set(p,time)
   if(Math.floor(time)>m.points[p.slot]){
     m.points[p.slot]=Math.floor(time)
     fx.burst(p.pos,'score',.6);sound('bell',.19,1+p.slot*.11,p.pan)
   }
   if(time>=15)finish([p])
 }
 return {lift:.85,status:()=>contested?'Throw rivals out of the ring':'Hold alone · First to 15 seconds',get target(){return target},get heading(){return (contested?'Contested':'Crown')+' · '+Math.ceil(change-m.time)+'s'},
   update,plan(){for(const p of m.bots)bot(p,target,m,roster)},
   close(){crown.position.set(0,hills[0].h,0);crown.rotation.y=0},
   timeout(){const best=Math.max(...seconds.values());finish(roster.filter(p=>seconds.get(p)===best))}}
}

// The warning and flood use the very same set of safe stones. Select a
// new set once per wave and always give a route away from the last refuge.
function paintLava({stones,pool,bubbles},time,heat){
 pool.position.y=-.83+heat*.78
 for(const [i,s] of stones.entries()){
   const safe=!!s.cool
   s.safe.visible=safe;s.cracks.visible=!safe
   s.tile.position.y=safe?.078:.023;s.safe.position.y=.107;s.cracks.position.y=.067
   const mat=s.tile.material
   mat.color.setHex(safe?teal:heat>.6?0xe94e24:0x634574)
   mat.emissive.setHex(safe?0x00505a:0xeb360e)
   mat.emissiveIntensity=safe?.68:heat*.61+.2+.18*Math.sin(10*time+i)
 }
 for(const [i,b] of bubbles.entries()){
   const s=stones[i%25],t=(i/8+time*1.52)%1
   b.visible=heat>.4&&!s.cool
   if(!b.visible)continue
   b.position.set(s.x+1.6*Math.sin(i*31),.82*heat*Math.sin(t*Math.PI)-.08,s.z+1.6*Math.cos(i*13))
   b.scale.setScalar(.155*(1-t))
 }
}
function lava({m,roster,layout,spawn,finish,fx,knockOut}){
 const field=layout.lava,guards=new Map()
 let wave=-1,safe=[],hot=false
 const standing=()=>roster.filter(p=>!p.out)
 const onStone=p=>safe.some(s=>Math.abs(p.pos.x-s.x)<2&&Math.abs(p.pos.z-s.z)<2)
 function choose(){
   wave++
   const next=field.stones.filter(s=>!s.cool)
   for(const s of field.stones)s.cool=false
   safe=[]
   while(safe.length<Math.max(1,7-wave)&&next.length){
     const [t]=next.splice(Math.floor(Math.random()*next.length),1)
     t.cool=true;safe.push(t)
   }
   sound('whip',.32,1.08)
 }
 for(const s of field.stones)s.cool=false
 choose()
 for(const p of roster)m.points[p.slot]=3
 function lose(p){
   if(p.out)return
   fx.burst(p.pos,'hit',1.8);sound('boom',.36,1.38,p.pan)
   if(--m.points[p.slot]<=0)return knockOut(p)
   const q=nearest(safe,s=>distance(p.pos,s)+(standing().some(r=>r!==p&&distance(r.pos,s)<1.16)?9:0))
   spawn(p,q.x,q.z)
   guards.set(p,m.time+1.6);p.guard=.68
 }
 function update(){
   if(Math.floor(m.time/7)>wave)choose()
   const t=m.time%7
   if(!hot&&t>=3.55)sound('boom',.54,.71)
   hot=t>=3.55&&t<6.68
   paintLava(field,m.time,Math.max(0,Math.min(1,(t-3.1)/.45,(7-t)/.32)))
   for(const p of standing()){
     if(hot&&!onStone(p)&&p.pos.y<1.09&&m.time>=(guards.get(p)||0))lose(p)
     else p.hint=onStone(p)?'Safe stone':hot?'Jump!':'Find blue'
   }
   const live=standing()
   if(live.length<=1)finish(live)
 }
 return {update,lose,status:()=>hot?'Stay on blue · Last one standing':'Find a blue stone before the eruption',get safe(){return safe},get hot(){return hot},
   plan(active){for(const p of m.bots)if(!p.out)bot(p,nearest(safe,s=>distance(p.pos,s)),m,active)},
   timeout(){const best=Math.max(...m.points);finish(standing().filter(p=>m.points[p.slot]===best))},
   get heading(){return hot?'Lava!':'Wave '+(wave+1)+' · '+Math.max(1,Math.ceil(3.55-m.time%7))+'s'},
   close(){for(const [i,s] of field.stones.entries())s.cool=i%4===0;paintLava(field,0,0)}}
}
export function playIsland(args){
 const {m,roster,spawn}=args
 roster.forEach((p,i)=>{
   const a=2*Math.PI*i/roster.length+Math.PI*.25
   spawn(p,9.5*Math.sin(a),9.5*Math.cos(a))
 })
 return m.mode==='hill'?hill(args):lava(args)
}
