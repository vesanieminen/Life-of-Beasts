import {Body,Cylinder} from 'cannon-es'
import {clearReach,resolve,unlink} from './combat.js'
import {sound} from './audio.js'
import {boxingRings} from './boxing-rings.js'

const drill=['left','right','left','left','right','left','right','right','left','right']
const target=7
const name=p=>'P'+(p.slot+1)
function inside(p,r){
 return Math.abs(p.pos.x-r.x)<r.half&&Math.abs(p.pos.z-r.z)<r.half&&p.pos.y>r.y&&p.pos.y<r.y+10
}

// The freestanding bag has a rigid base and an elastic neck. Only mount its
// body during solo practice so sparring gets the whole canvas back.
function bag({root,world,group,cyl,egg},r){
 const base=group(root,r.x,r.y,r.z),arm=group(base,0,.2)
 const navy=0x203050,cream=0xfff0cc,red=0xe43647
 cyl(base,navy,0,.1,0,.49,.2,.39)
 cyl(arm,navy,0,.19,0,.085,.38)
 cyl(arm,red,0,.9,0,.355,1.08)
 for(const h of [.36,1.44])egg(arm,red,0,h,0,.355,.11,.355)
 for(const h of [.46,1.34])cyl(arm,navy,0,h,0,.36,.1)
 cyl(arm,cream,0,.9,0,.361,.22)
 const body=new Body({shape:new Cylinder(.35,.35,1.68,12)})
 let time=0,dx=0,dz=0
 function hide(){
   base.visible=false
   if(body.world)world.removeBody(body)
 }
 hide()
 return {
   show(players){
     // Five separated spots guarantee room even with four players inside.
     const spots=[[0,0],[0,-2],[0,2],[-2,0],[2,0]]
     const [x,z]=spots.find(([x,z])=>players.every(p=>Math.hypot(p.pos.x-r.x-x,p.pos.z-r.z-z)>.94))
     base.position.set(r.x+x,r.y,r.z+z)
     body.position.set(base.position.x,r.y+.84,base.position.z)
     body.aabbNeedsUpdate=true
     base.visible=true
     time=0;arm.rotation.set(0,0,0)
     world.addBody(body)
   },
   hide,
   swing(dt){
     if(time<=0)return
     time=Math.max(0,time-dt)
     const lean=Math.sin(time*17)*time*.55
     arm.rotation.set(-dz*lean,0,dx*lean)
   },
   hit(p,a){
     const x=body.position.x-p.pos.x,z=body.position.z-p.pos.z,d=Math.hypot(x,z)
     if(d>a.range+.2||Math.abs(p.pos.y-body.position.y)>.93||
       x*Math.sin(p.face)+z*Math.cos(p.face)<=d*.4||!clearReach(p,body.position,body))return false
     dx=x/d;dz=z/d;time=Math.PI*2/17
     sound('hit',.58,.85,p.pan)
     return true
   }
 }
}

export function boxingArenas(district){
 const rings=boxingRings(district),active=new Map(),members=new Map()
 for(const r of rings)r.bag=bag(district,r)
 function close(b){
   b.ring.bag.hide()
   for(const p of b.players){
     unlink(p)
     p.weapon=b.gear.get(p)
     p.fire=false
     members.delete(p)
   }
   active.delete(b.ring)
 }
 function leave(p){
   const b=members.get(p)
   if(b)close(b)
 }
 function enter(ring,p,players){
   const b=active.get(ring)||{ring,players:[],gear:new Map()}
   b.players.push(p)
   b.gear.set(p,p.weapon)
   p.weapon=null
   for(const fighter of b.players)unlink(fighter)
   b.solo=b.players.length===1
   b.score=[0,0];b.ready=2;b.remaining=b.solo?30:45;b.result='';b.miss=0
   if(b.solo)ring.bag.show(players)
   else ring.bag.hide()
   members.set(p,b)
   active.set(ring,b)
   sound('bell',.24,.8,p.pan)
 }
 function status(b){
   if(b.result)return b.result
   if(b.ready>0)return (b.solo?'Bag drill':'First to '+target)+' · '+Math.ceil(b.ready)
   const [a,c]=b.score
   const tally=b.solo?(b.miss?'Other fist':drill[a]==='left'?'Jab':'Cross')+' · '+a+'/'+drill.length:
     name(b.players[0])+' '+a+' – '+c+' '+name(b.players[1])
   return tally+' · '+Math.ceil(b.remaining)+'s'
 }
 function interaction(p,players){
   const b=members.get(p)
   if(b)return {label:status(b)+' · Leave',use:()=>close(b)}
   for(const r of rings){
     if(!inside(p,r)||p.pos.y>r.y+1.6||!r.intact())continue
     if(p.disabled||p.haul||p.moving||p.fishing||p.citizen||p.captive||p.holder||p.limbs.some(l=>l.item))return
     const match=active.get(r)
     if(match&&(!match.solo||match.result))return
     return {label:match?'Spar with '+name(match.players[0]):'Boxing · Train or spar',use:()=>enter(r,p,players)}
   }
 }
 function punch(b,p,a,fx){
   if(!b.ring.bag.hit(p,a))return false
   if(a.kind===drill[b.score[0]]){
     b.score[0]++;b.miss=0
     fx.burst(p.pos,'score',.46);sound('pop',.24,1+b.score[0]*.05,p.pan)
   }else b.miss=.38
   return true
 }
 function finish(b,fx){
   const [a,c]=b.score
   const winner=b.solo?(a===drill.length?b.players[0]:null):a===c?null:b.players[a>c?0:1]
   b.result=b.solo?(winner?'Drill complete':'Time up')+' · '+a+'/'+drill.length:
     (winner?name(winner)+' wins':'Draw')+' · '+a+' – '+c
   b.remaining=3
   sound('bell',.36,1.25,b.players[0].pan)
   if(winner)fx.burst(winner.pos,'score',1.45)
 }
 // Each ring gets a separate contact set. Resolve both fighters' strikes
 // before declaring a result so a simultaneous seventh point is a draw.
 function fight(dt,fx,announce){
   if(!active.size)return
   for(const b of active.values()){
     if(!b.ring.intact()||b.players.some(p=>!inside(p,b.ring))){
       if(!b.result)announce(b.ring.name+' · Bout stopped')
       close(b);continue
     }
     if(b.solo)b.ring.bag.swing(dt)
     b.miss=Math.max(0,b.miss-dt)
     for(const p of b.players){
       p.fire=false
       if(b.ready>0||b.result||p.request!=='left'&&p.request!=='right')p.request=null
       if(b.result){p.attack=null;p.strikeWindow=0}
     }
     resolve(b.players,dt,[],null,b.solo?(p,a)=>punch(b,p,a,fx):null,
       p=>b.score[b.players.indexOf(p)]++)
     if(b.ready>0){
       b.ready-=dt
       if(b.ready<=0)sound('bell',.34,1.2,b.players[0].pan)
       continue
     }
     b.remaining-=dt
     if(b.result){
       if(b.remaining<=0)close(b)
     }else if(b.remaining<=0||(b.solo?b.score[0]===drill.length:Math.max(...b.score)>=target))finish(b,fx)
   }
 }
 return {rings,interaction,fight,leave,has:p=>members.has(p),
   free:players=>members.size?players.filter(p=>!members.has(p)):players,
   reset(){for(const b of active.values())close(b)},
   watching(p){
     if(active.size)for(const b of active.values()){
       if(!b.solo&&Math.abs(p.pos.x-b.ring.x)<9&&Math.abs(p.pos.z-b.ring.z)<9)return status(b)
     }
   }
 }
}
