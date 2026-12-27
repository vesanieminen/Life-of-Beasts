import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {distance,nearest,seek} from './team-games.js'

export const chaseGames={
 chicken:{name:'Capture the chicken',venue:'Sunny Side Farm',
   blurb:'Catch a runaway hen and carry her to the glowing nest. Knock her loose from another player.',
   tip:'Touch the chicken to catch her. Follow the gold ring to the nest. Hit a carrier to steal. First to 3.'},
 potato:{name:'Explosive hot potato',venue:'Fry Factory',
   blurb:'Tag a rival to pass the ticking potato. The fuse keeps burning after every handoff.',
   tip:'Touch a rival to pass. Dodge while the fuse burns. Falling or exploding costs a life. Two lives each. Last survivor wins.'},
 escape:{name:'Prison escape',venue:'Alcatraz Bay',
   blurb:'Cross a floodlit prison yard, swipe three keycards and make a break for the gate.',
   tip:'Touch pads 1–3, then the gate. Jump over red searchlights or return to your last checkpoint.'}
}
const ivory=0xfff6d2,ink=0x20385b,gold=0xffcc30,red=0xef384a,orange=0xff8238,mint=0x39fbd0
const sides=[-1,1]
const clamp=(v,n)=>Math.max(-n,Math.min(n,v))
const live=p=>!p.out&&!p.holder&&!p.disabled&&!p.stagger

function farm({a:{root},panel,group,egg,cyl,box,circle,line}){
 panel(0,0,22,20,0x68c45e)
 for(let j=-2;j<=2;j++)line(0,j*4,21.4,1.96,0x7ad469)
 for(const s of sides){
   const shed=group(root,s*7,0,-12.1)
   if(s===1){
     cyl(shed,ivory,0,1.42,0,1.47,5.6)
     for(const y of [.5,2.4,4.2])cyl(shed,red,0,y,0,1.53,.28)
     cyl(shed,ink,0,4.98,0,1.68,1.46,.11)
   }else{
     box(shed,red,0,1,0,6,4.1,3)
     for(const i of sides){
       box(shed,ink,i*1.52,3.8,0,3.74,.33,3.46).rotation.z=-i*.46
       box(shed,ivory,i*1.26,1.32,1.59,.18,2.65,.17)
       box(shed,ivory,0,1.32,1.61,.14,3.37,.17).rotation.z=i*.78
     }
     box(shed,ivory,0,2.67,1.59,2.74,.19,.17)
     box(shed,ivory,0,3.53,0,1.41,1.41,2.9).rotation.z=Math.PI/4
     box(shed,ink,0,3.49,1.49,.77,.77,.08)
   }
   for(const z of [-6.4,6.4]){
     const stack=group(root,s*11.87,0,z)
     for(const i of [-1,0,1]){
       const y=i===0?1.39:.25
       cyl(stack,0xe3973e,0,y,i*.73,.7,1.52).rotation.z=Math.PI/2
       cyl(stack,gold,0,y,i*.73,.47,1.55).rotation.z=Math.PI/2
     }
   }
 }
 const nests=sides.map(s=>{
   const x=s*7.7
   cyl(root,0xad6029,x,.1,0,1.82,.14)
   for(let j=0;j<10;j++){
     const a=j*Math.PI/5
     box(root,j%2?0xefaf48:gold,x+Math.sin(a)*1.6,.21,Math.cos(a)*1.6,1.11,.26,.38,.07).rotation.y=a
   }
   return new Vec3(x,.3,0)
 })
 const ring=circle(nests[0].x,.5,0,1.99,gold,.12),pointer=group(root,0,.2,0)
 for(const i of sides)box(pointer,gold,.24*i,0,1.68,.22,.11,.73,.05).rotation.y=-i*.79
 const beacon=group(root,nests[0].x,.2,0)
 cyl(beacon,gold,0,0,0,1.43,.04)
 for(let i=0;i<5;i++){
   const a=i*Math.PI*.4
   box(beacon,ivory,Math.sin(a)*1.68,.78,Math.cos(a)*1.68,.22,.22,.22).rotation.z=Math.PI/4
 }
 pointer.visible=false
 const hen=group(root,0,.71,0)
 egg(hen,ivory,0,0,0,.57,.53,.69)
 egg(hen,ivory,0,.43,.45,.43)
 for(let k=0;k<3;k++)egg(hen,red,0,.83,.26+.17*k,.103,.19,.135)
 egg(hen,orange,0,.37,.87,.19,.1,.19)
 egg(hen,red,0,.19,.79,.089,.15,.1)
 const wings=[]
 for(const s of sides){
   egg(hen,ink,.244*s,.5,.77,.063,.071,.06)
   egg(hen,ivory,.13*s,.24,-.56,.16,.41,.19).rotation.x=-.58
   egg(hen,orange,.21*s,-.52,.04,.119,.13,.21)
   wings.push(egg(hen,0xffd686,.48*s,.04,0,.18,.3,.43))
 }
 return {hen,nests,ring,pointer,wings,beacon}
}
function factory({a:{root},panel,circle,group,egg,cyl,box,line}){
 panel(0,0,18,18,0x33557e)
 for(const s of sides){
   line(0,8.35*s,17,.67,orange);line(8.35*s,0,.67,17,orange)
   for(let j=-4;j<=4;j++){
     box(root,ink,j*1.85,.047,s*8.35,.66,.014,.67)
     box(root,ink,s*8.35,.047,j*1.85,.67,.014,.66)
   }
   for(const z of [-6,0,6]){
     const stack=group(root,s*10.54,0,z)
     cyl(stack,0x89b2c7,0,1,0,1.07,4)
     cyl(stack,ink,0,3,0,1.31,.53)
     cyl(stack,orange,0,3.28,0,1.13,.05)
     for(let i=-1;i<=1;i++)box(stack,gold,.59*i,3.91,.37*i,.41,1.9+i*.42,.4,.06).rotation.z=i*-.2
     for(const y of [.3,1.2])cyl(stack,red,0,y,0,1.09,.5)
   }
 }
 for(const r of [2,5.7])circle(0,.05,0,r,orange)
 for(const s of sides)box(root,gold,-s*.18,.036,s*.57,.61,.04,1.69).rotation.y=-.58
 box(root,gold,0,.042,0,1.41,.044,.48)
 const spud=group(root,0,1.45,0)
 egg(spud,0xd18c45,0,0,0,.69,.52,.49).rotation.z=.28
 for(const s of sides){
   for(const t of sides){
     egg(spud,ink,s*.21,.04,t*.46,.055,.097,.043)
     egg(spud,0x8e4829,s*.5,.17*s,t*.28,.076,.065,.044)
     box(spud,ink,s*.21,.18,t*.44,.2,.05,.054).rotation.z=.42*s
   }
 }
 cyl(spud,ink,.13,.5,0,.17,.19)
 cyl(spud,ivory,.21,.76,0,.053,.5).rotation.z=-.42
 const flame=group(spud,.31,1,0)
 egg(flame,red,0,0,0,.2,.31,.2);egg(flame,gold,0,0,0,.22,.18,.22)
 const ring=circle(0,.085,0,1.32,red,.106)
 const shock=circle(0,.25,0,1,gold,.087)
 shock.visible=false
 return {spud,ring,flame,shock}
}
const lanes=[9,3,-3,-9]
function prison({a:{root},panel,circle,group,cyl,egg,box,line}){
 panel(0,0,18,28,0x8097ad)
 for(const s of sides){
   const x=s*9.95
   box(root,ink,x,.3,0,1.4,2.6,28)
   for(let j=-6;j<=6;j++)box(root,0x385373,x,2,j*2,.21,3,.21)
   box(root,ivory,x,3.41,0,.22,.21,28)
   box(root,ink,s*5.7,1.41,-14.5,7.3,5,1.1)
   for(let i=0;i<4;i++)box(root,gold,s*(3.52+i*1.49),2.52,-13.93,.75,.73,.06)
   box(root,mint,s*2.15,1.94,-13.6,.34,3.91,.34)
 }
 box(root,mint,0,4,-13.6,4.64,.33,.34)
 for(const z of lanes)line(0,z,17.4,2.75,0x50617d)
 const pads=[[-4.7,6],[4.7,0],[-4.7,-6],[0,-12]].map(([x,z],i)=>{
   const color=i===3?mint:gold
   cyl(root,ink,x,.07,z,1.56,.11)
   circle(x,.143,z,1.33,color,.094)
   if(i<3){
     const key=group(root,x,1.59,z)
     box(key,gold,0,0,0,1.24,.81,.19,.09)
     for(const s of sides){
       box(key,ink,0,.18,s*.095,1.19,.11,.03)
       for(let j=0;j<=i;j++)box(key,ink,(j-i*.5)*.24,-.1,s*.096,.117,.24,.03)
     }
     // Ground digits stay put when the keycard rotates.
     for(const k of ['cf','acdeg','acdfg'][i]){
       const ix='abcdefg'.indexOf(k)
       const h=ix%3===0
       box(root,color,x+(h?0:ix%3===1?-.4:.4),.15,
         z+(ix===0?-.8:ix===6?.8:h?0:ix<3?-.4:.4),h?.95:.17,.04,h?.17:.87)
     }
     return {x,z,key}
   }
   for(const s of sides)box(root,mint,s*.31,.16,z,.86,.04,.22).rotation.y=-s*.9
   return {x,z}
 })
 const guards=lanes.map((z,i)=>{
   const g=group(root,0,0,z),bot=group(g,0,2.73,0)
   egg(bot,ink,0,0,0,.54,.39,.45)
   cyl(bot,0x568cb6,0,.24,0,.56,.14)
   egg(bot,red,0,.39,0,.19)
   for(const s of sides){
     box(bot,ivory,0,0,.415*s,.57,.12,.08)
     cyl(bot,ink,.63*s,0,0,.19,.24)
   }
   const beam=cyl(g,red,0,1.16,0,1.58,2.29,.19)
   beam.castShadow=false;beam.receiveShadow=false
   beam.material=new T.MeshBasicMaterial({color:0xff293a,transparent:true,opacity:.31,depthWrite:false})
   const rim=circle(0,.087,z,1.55,red,.106)
   return {g,bot,rim,z}
 })
 return {pads,guards}
}
function sweep(guards,time){
 guards.forEach(({g,bot,rim},i)=>{
   const t=time*(.96+i*.11)+i*2.51
   g.position.x=rim.position.x=7.15*Math.sin(t)
   bot.rotation.z=-Math.cos(t)*.23
 })
}
export function buildChase(tools){
 const {a,id}=tools
 a.chase=id==='chicken'?farm(tools):id==='potato'?factory(tools):prison(tools)
 if(id==='escape')sweep(a.chase.guards,0)
}

function timeout({m,roster,finish}){
 const best=Math.max(...roster.map(p=>m.points[p.slot]))
 const leaders=roster.filter(p=>!p.out&&m.points[p.slot]===best)
 finish(leaders.length===1?leaders:[])
}
function pursue(p,q,m){
 const d=distance(p.pos,q.pos),v=q.core.velocity,t=Math.min(.59,d*.063)*[.32,.81,1][m.skill]
 seek(p,{x:clamp(q.pos.x+t*v.x,8),z:clamp(q.pos.z+t*v.z,8)},m)
}
function chicken({m,roster,finish,fx,layout:{chase}}){
 const {hen,wings,nests,ring,pointer,beacon}=chase
 const pos=new Vec3(0,.71,0)
 let owner=null,angle=Math.random()*6.28,lock=0,turn=0,nest=Math.random()<.5?0:1
 function drop(p){
   if(owner!==p)return
   owner=null;lock=m.time+.24
   pos.set(clamp(p.pos.x,9),.71,clamp(p.pos.z,8))
   fx.burst(pos,'wind',.62);sound('pop',.3,.77)
 }
 function update(dt){
   const t=m.time,pace=m.pace||1
   if(owner&&(owner.stagger||owner.disabled&&!owner.motion||owner.holder||owner.pos.y<0))drop(owner)
   if(!owner&&t>=lock){
     const close=nearest(roster.filter(p=>live(p)&&p.pos.y>0&&p.pos.y<2.1),p=>distance(p.pos,pos))
     if(close&&distance(close.pos,pos)<1.36){
       owner=close
       sound('bell',.29,1.58);fx.burst(pos,'wind',.51)
     }else{
       turn-=dt*pace
       if(turn<=0){
         turn=.55+Math.random()*.55
         if(close&&distance(close.pos,pos)<5.4)
           angle=Math.atan2(pos.x-close.pos.x,pos.z-close.pos.z)+(Math.random()-.5)*1.1
         else angle+=(Math.random()-.5)*2.65
       }
       if(Math.abs(pos.x)>8.7&&pos.x*Math.sin(angle)>0)angle=-angle
       if(Math.abs(pos.z)>7.8&&pos.z*Math.cos(angle)>0)angle=Math.PI-angle
       const step=dt*pace*(3.28+Math.sin(t*5.2)*.73)
       pos.x+=step*Math.sin(angle);pos.z+=step*Math.cos(angle)
       pos.y=.71+.19*Math.abs(Math.sin(t*9))
     }
   }
   if(owner){
     pos.copy(owner.pos);pos.y+=1.79
     if(distance(owner.pos,nests[nest])<1.93&&owner.pos.y<2.3){
       const p=owner
       owner=null;lock=t+.96;nest=1-nest
       pos.set(0,.71,0);fx.burst(p.pos,'score',1.22);sound('bell',.49,1.27)
       if(++m.points[p.slot]>=3)finish([p])
     }
   }
   hen.position.copy(pos);hen.rotation.y=owner?owner.face:angle
   wings.forEach((g,i)=>g.rotation.z=(i?1:-1)*(.46+.52*Math.sin(t*18)))
   const goal=nests[nest]
   ring.position.set(goal.x,.51+.065*Math.sin(t*7),0)
   beacon.position.set(goal.x,.22+.027*Math.sin(t*7),0)
   beacon.rotation.y=t*1.6
   pointer.position.set(pos.x,.16,pos.z)
   pointer.rotation.y=Math.atan2(goal.x-pos.x,-pos.z)
   pointer.visible=!!owner
   for(const p of roster)p.hint=owner===p?'Follow the gold arrow':owner?'Hit the carrier':'Catch the hen'
 }
 function plan(){
   for(const p of m.bots){
     if(p===owner)seek(p,nests[nest],m)
     else if(owner){
       pursue(p,owner,m)
       if(distance(owner.pos,p.pos)<1.7&&m.time>(p.cpu.nextHit||0)){
         p.request='left';p.cpu.nextHit=m.time+[.71,.46,.31][m.skill]
       }
     }else seek(p,pos,m)
   }
 }
 return {update,plan,lost:drop,hit:(_,q)=>drop(q),get owner(){return owner},get goal(){return nests[nest]},
   heading:'First to 3',status:()=>owner?'Bring the hen to the golden nest':'Touch the chicken to catch her',
   close(){
     hen.position.set(0,.71,0);hen.rotation.y=0;pointer.visible=false
     ring.position.set(nests[0].x,.5,0);beacon.position.set(nests[0].x,.2,0)
     for(const wing of wings)wing.rotation.z=0
   }}
}

function potato({m,roster,finish,respawn,fx,knockOut,layout:{chase}}){
 const {spud,ring,flame,shock}=chase
 const alive=()=>roster.filter(p=>!p.out)
 const pace=m.pace||1
 let owner,until,lock,boom=-1,beep
 for(const p of roster)m.points[p.slot]=2
 function rearm(){
   const crew=alive().filter(p=>p!==owner)
   owner=crew[Math.floor(Math.random()*crew.length)]||alive()[0]
   until=m.time+7.25/pace;lock=m.time+.68;beep=0
 }
 rearm()
 function lose(p){
   if(p.out)return
   fx.burst(p.pos,'hit',1.66);sound('boom',.51,1.09,p.pan)
   if(--m.points[p.slot]===0)knockOut(p)
   else {respawn(p);p.guard=.92}
   if(owner===p)rearm()
 }
 function update(){
   const t=m.time
   if(alive().length<=1)return finish(alive())
   if(t>=until){
     shock.position.set(owner.pos.x,.22,owner.pos.z);boom=t
     for(const q of alive()){
       const d=distance(q.pos,owner.pos)
       if(q===owner||d>3.1)continue
       const k=(3.1-d)*3.2/Math.max(.4,d)
       q.core.velocity.set((q.pos.x-owner.pos.x)*k,4,(q.pos.z-owner.pos.z)*k)
     }
     lose(owner)
   }else if(t>=lock&&live(owner)){
     const q=nearest(alive().filter(q=>q!==owner&&!q.guard&&Math.abs(q.pos.y-owner.pos.y)<1.36),q=>distance(q.pos,owner.pos))
     if(q&&distance(owner.pos,q.pos)<1.62){
       owner=q;lock=t+.92
       sound('pop',.35,1.48,q.pan);fx.burst(q.pos,'wind',.65)
     }
   }
   const left=until-t
   if(left<=3&&Math.ceil(left)!==beep){beep=Math.ceil(left);sound('bell',.24,2-.22*beep)}
   shock.visible=t-boom<.44
   if(shock.visible)shock.scale.setScalar(.6+(t-boom)*7)
   spud.visible=ring.visible=alive().length>1
   spud.position.copy(owner.pos);spud.position.y+=1.95+.13*Math.sin(t*7)
   spud.rotation.y=t*1.67
   ring.position.set(owner.pos.x,.13,owner.pos.z)
   ring.scale.setScalar((t<lock?.66:1)+.14*Math.sin(t*(left<2?22:8)))
   flame.scale.setScalar((left<2?1.52:1)+.24*Math.sin(t*21))
   for(const p of alive())p.hint=p===owner?'Tag a rival!':'Dodge the potato'
   if(alive().length<=1)finish(alive())
 }
 function plan(active){
   for(const p of m.bots)if(!p.out){
     if(owner===p){
       const q=nearest(active.filter(q=>q!==p),q=>distance(q.pos,p.pos)+(q.guard?3:0))
       if(q)pursue(p,q,m)
     }else{
       // Find an escape route inside the painted stripe, including a
       // sideways turn at a corner. Avoid flipping direction every tick.
       const b=p.cpu
       if(!b.goal||m.time>b.turn||distance(p.pos,b.goal)<1.14){
         let best=-Infinity
         for(let j=0;j<12;j++){
           const a=j*Math.PI/6,x=p.pos.x+Math.sin(a)*5,z=p.pos.z+Math.cos(a)*5
           if(Math.max(Math.abs(x),Math.abs(z))>7.93)continue
           const score=distance({x,z},owner.pos)+.19*(8-Math.max(Math.abs(x),Math.abs(z)))+Math.random()*.56
           if(score>best){best=score;b.goal={x,z}}
         }
         if(best===-Infinity)b.goal={x:0,z:0}
         b.turn=m.time+[.76,.46,.34][m.skill]
       }
       seek(p,b.goal,m,[.63,.8,.93][m.skill])
     }
   }
 }
 return {update,plan,lose,get owner(){return owner},get fuse(){return until-m.time},
   get heading(){return 'Fuse · '+Math.max(0,until-m.time).toFixed(1)+'s'},
   status:()=>m.time<lock?'Pass protected · Get moving':'Tag to pass · Last one standing',
   close(){
     spud.visible=ring.visible=true;spud.position.set(0,1.45,0);spud.rotation.y=0
     ring.position.set(0,.085,0);ring.scale.setScalar(1);flame.scale.setScalar(1);shock.visible=false
   }}
}

function escape({m,roster,finish,fx,layout:{chase}}){
 const {guards,pads}=chase,pace=m.pace||1
 const caught=new Map()
 function lose(p){
   const k=m.points[p.slot],pad=pads[k-1]
   const x=(roster.indexOf(p)-(roster.length-1)/2)*(k?.74:1.75)
   p.spawn({x:x+(pad?.x||0),z:pad?.z??12,h:0,yaw:0})
   if(p.cpu)p.cpu={yaw:0}
   caught.set(p,m.time+1)
   sound('clang',.32,.78,p.pan)
 }
 function plan(){
   for(const p of m.bots){
     const k=m.points[p.slot],pad=pads[k]
     seek(p,pad,m)
     const dz=p.pos.z-guards[k].z
     // Jump as the patrol is about to cross the runner's line.
     if(dz>1.3&&dz<2.75&&m.time>(p.cpu.hop||0)&&Math.abs(p.core.velocity.y)<.2){
       const x=7.15*Math.sin((m.time+.32)*pace*(.96+k*.11)+k*2.51)
       if(Math.abs(p.pos.x-x)<[3,4.2,6][m.skill]){
         p.action('Space');p.cpu.hop=m.time+.85
       }
     }
   }
 }
 function update(){
   sweep(guards,m.time*pace)
   for(const pad of pads)if(pad.key){
     pad.key.rotation.y=m.time*2.47;pad.key.position.y=1.46+.16*Math.sin(m.time*5)
   }
   const winners=[]
   for(const p of roster){
     if(p.pos.y<1.94&&guards.some(({g})=>distance(p.pos,g.position)<1.56)){
       fx.burst(p.pos,'hit',.91);lose(p)
     }
     const k=m.points[p.slot],pad=pads[k]
     if(live(p)&&p.pos.y<2&&distance(p.pos,pad)<1.51){
       sound('bell',.35,1+.16*k,p.pan);fx.burst(p.pos,'score',.74)
       if(++m.points[p.slot]===4)winners.push(p)
     }
     const stage=m.points[p.slot]
     p.hint=caught.get(p)>m.time?'Spotted!':stage>=3?'Run to the gate':'Key '+(stage+1)+' · '+(stage===1?'Right':'Left')
   }
   if(winners.length)finish(winners.length===1?winners:[])
 }
 return {update,plan,lose,heading:'3 keys + exit',status:()=>'Touch pads in order · Jump over red beams',
   close(){sweep(guards,0);for(const {key} of pads)if(key){key.rotation.y=0;key.position.y=1.59}}}
}

export function playChase(args){
 const {m,roster,spawn}=args
 roster.forEach((p,i)=>{
   const a=2*Math.PI*i/roster.length+Math.PI*.25
   if(m.mode==='escape')spawn(p,(i-(roster.length-1)/2)*1.75,12)
   else spawn(p,7.2*Math.sin(a),7.2*Math.cos(a))
 })
 const game=m.mode==='escape'?escape(args):m.mode==='chicken'?chicken(args):potato(args)
 game.timeout=()=>timeout(args)
 return game
}
