import {clearReach} from './combat.js'

const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const live=t=>t.g.visible&&t.g.piece?.hp!==0&&t.g.position.y>-.36
function floorAt(tiles,x,z,ceiling){
 let high
 for(const t of tiles){
   const v=t.g.position
   if(!live(t)||v.y>ceiling||Math.abs(x-v.x)>t.w/2+.065||Math.abs(z-v.z)>t.d/2+.065)continue
   if(!high||v.y>high.y)high=v
 }
 return high
}
// A rival can be over water for a few ticks before the knockout is
// scored. Never use that moving position as a jump destination.
function supported(q,tiles){
 return !q.out&&!q.crushed&&floorAt(tiles,q.pos.x,q.pos.z,q.pos.y+.12)
}
function refuge(tiles,here){
 const ground=floorAt(tiles,here.x,here.z,here.y+.18)
 if(ground)return ground
 let best,score=Infinity
 for(const t of tiles){
   const v=t.g.position
   if(!live(t)||v.y>here.y+3.7)continue
   const d=Math.hypot(Math.max(0,Math.abs(here.x-v.x)-t.w/2),
     Math.max(0,Math.abs(here.z-v.z)-t.d/2))+.15*distance(here,v)+.3*Math.abs(here.y-v.y)
   if(d<score){score=d;best=v}
 }
 return best
}
// Follow the heading of a proposed jump to an actual landing. Merely
// spotting a distant platform beyond a broken bridge isn't enough.
function canLand(tiles,here,dx,dz,length){
 const end=Math.min(length,7)
 for(let r=1.6;r<end;r+=.4)if(floorAt(tiles,here.x+dx*r,here.z+dz*r,here.y+3))return true
 return !!floorAt(tiles,here.x+dx*end,here.z+dz*end,here.y+3)
}
// Use actual deck extents and elevation to find a reachable next landing.
// The graph is small, and rebuilding the route at decision time accounts for
// sinking causeways, moving lifts and holes punched since the last decision.
function waypoint(tiles,from,goal){
 if(distance(from,goal)<4.5&&goal.y-from.y<2.6)return goal
 const available=tiles.filter(live)
 const start=floorAt(available,from.x,from.z,from.y+.15)
 if(!start)return goal
 const deck=t=>t.g.position
 const estimate=t=>distance(deck(t),goal)+Math.abs(deck(t).y-goal.y)
 const root=available.find(t=>deck(t)===start)
 const cost=new Map([[root,0]]),first=new Map(),seen=new Set()
 let best=root
 for(;;){
   let a,low=Infinity
   for(const [t,n] of cost){
     if(seen.has(t))continue
     const f=n+estimate(t)
     if(f<low){low=f;a=t}
   }
   if(!a)break
   seen.add(a)
   const v=deck(a)
   if(estimate(a)<estimate(best))best=a
   if(Math.abs(v.x-goal.x)<=a.w/2&&Math.abs(v.z-goal.z)<=a.d/2&&Math.abs(v.y-goal.y)<2){
     best=a;break
   }
   for(const b of available){
     if(seen.has(b))continue
     const w=deck(b),rise=w.y-v.y
     // Measure the gap along the proposed heading. Two long decks can
     // touch at the corners but still leave open water on a diagonal.
     const dx=Math.abs(v.x-w.x)||.001,dz=Math.abs(v.z-w.z)||.001
     const length=Math.hypot(dx,dz)
     const gap=length*Math.max(0,1-.5*(Math.min(a.w/dx,a.d/dz)+Math.min(b.w/dx,b.d/dz)))
     if(gap>5.6||rise>3.7)continue
     const next=cost.get(a)+length+gap*1.35+Math.abs(rise)
     if(next>=(cost.get(b)??Infinity))continue
     cost.set(b,next);first.set(b,first.get(a)||b)
   }
 }
 const next=first.get(best)
 if(!next&&floorAt(available,goal.x,goal.z,goal.y+.15)!==start)return start
 // Stacked terraces can share a center. Keep moving past that center.
 return next&&distance(from,deck(next))>.8?deck(next):goal
}
function flee(p,threat,tiles){
 let best=p.pos,score=-Infinity
 for(const t of tiles){
   const v=t.g.position,d=distance(v,p.pos)
   if(!live(t)||d>9||v.y>p.pos.y+2.6)continue
   const utility=distance(v,threat)-.24*d+.28*Math.min(t.w,t.d)
   if(utility>score){best=v;score=utility}
 }
 return best
}
function plan(p,m,actors,tiles,rack,party){
 const brain=p.cpu,here=p.pos,game=party.current,owner=game.owner
 let foe,nearest=Infinity
 for(const q of actors){
   if(q===p||p.team&&p.team===q.team||!supported(q,tiles))continue
   const d=here.distanceTo(q.pos)*(q===owner&&m.mode==='crown'?.25:1)
   if(d<nearest){nearest=d;foe=q}
 }
 if(brain.foe!==foe)brain.waypoint=null
 brain.foe=foe
 brain.next=m.time+[.25,.125,.075][m.skill]
 if(!foe){brain.waypoint=null;return}
 const d=distance(here,foe.pos)
 let goal=foe.pos
 if(m.mode==='meteor'&&party.marker&&distance(here,party.marker)<3.8)goal=flee(p,party.marker,tiles)
 else if(m.mode==='crown'&&!owner&&party.marker)goal=party.marker
 else if((m.mode==='crown'&&owner===p||m.mode==='bomb'&&owner===foe)&&d<5)goal=flee(p,foe.pos,tiles)
 else if(!p.weapon&&!p.captive&&d>3.35&&owner!==p){
   let max=Math.min(6.3,d*.77)
   for(const {pad} of rack)if(pad.visible){
     const dist=distance(here,pad.position)+Math.abs(pad.position.y+.9-here.y)
     if(dist<max){max=dist;goal=pad.position}
   }
 }
 const ground=floorAt(tiles,here.x,here.z,here.y+.12)
 // Commit to the landing until touching down, even if a different deck
 // or a new pickup appears directly below the current flight path.
 // A rotor hub or crate can support the fighter above the deck itself.
 if(!brain.waypoint||ground&&here.y-ground.y<1.32||Math.abs(p.core.velocity.y)<.22||brain.waypoint===foe.pos){
   brain.waypoint=waypoint(tiles,here,goal)
 }
}

// Bots issue the same stick, grip, attack and use inputs as local players.
// They never set transforms or deal damage directly.
export function playCPU(p,m,actors,tiles,rack,party,hazards){
 const b=p.cpu,t=m.time,game=party.current,here=p.pos
 if(p.holder){
   if(t>=(b.escape||0)){p.action('Space');b.escape=t+[.52,.32,.2][m.skill]}
   p.setPad([],[]);return
 }
 if(p.disabled||t<[.82,.48,.25][m.skill]){p.setPad([],[]);return}
 // Cancel stale plans immediately, even on the slowest difficulty.
 if(b.waypoint&&!floorAt(tiles,b.waypoint.x,b.waypoint.z,b.waypoint.y+.15))b.waypoint=null
 if(!b.next||t>=b.next||b.foe&&(!actors.includes(b.foe)||!supported(b.foe,tiles)||!b.waypoint))
   plan(p,m,actors,tiles,rack,party)
 const ground=floorAt(tiles,here.x,here.z,here.y+.18)
 const steer=(pad,x,z)=>{
   const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
   p.setPad(pad,[x*c-z*s,z*c+x*s])
 }
 function recover(){
   const safe=refuge(tiles,here)
   p.running=!ground
   if(!safe){p.setPad([],[]);return}
   const x=safe.x-here.x,z=safe.z-here.z,d=Math.hypot(x,z)
   if(!ground&&!b.jumped&&p.core.velocity.y<-.4){
     b.jumped=true;p.action('Space')
   }
   const scale=1/Math.max(1.4,d)
   steer([],x*scale,z*scale)
 }
 const foe=b.foe
 if(!foe)return recover()
 const d=distance(here,foe.pos)
 const reachable=Math.abs(here.y-foe.pos.y)<1.02&&clearReach(p,foe.pos)
 const facing=((foe.pos.x-here.x)*Math.sin(p.face)+(foe.pos.z-here.z)*Math.cos(p.face))/Math.max(.001,d)
 const aim=p.weapon&&reachable&&d<p.weapon.toy.range&&Math.abs(p.core.velocity.y)<1.9
 const target=aim?foe.pos:b.waypoint
 let dx=target.x-here.x,dz=target.z-here.z
 const length=Math.hypot(dx,dz)||.001
 dx/=length;dz/=length
 const pad=[]
 let pace=aim?.18:Math.min(1,length*.88)
 p.running=length>2.65
 if(p.captive||p.limbs.some(l=>l.item)){
   // Carry forward briefly to give the lift time to settle, then throw.
   const spin=m.skill===2&&p.canSpin
   b.throwAt??=t+(spin?.77:.36)
   pad[6]=pad[7]=true
   if(spin)pad[14]=true
   pace=Math.min(.18,pace)
   if(t>=b.throwAt){p.action('KeyT');b.throwAt=null;b.attack=t+.23}
 }else{
   b.throwAt=null
   if(t>=(b.attack||0)&&!p.stagger){
     if(aim&&facing>.965&&!p.cooldown){
       p.action('KeyT');b.attack=t+.27
     }else if(d<1.6&&reachable&&facing>.6&&!foe.guard&&!p.attack){
       if(!p.grabWait&&!foe.protection&&!foe.holder&&(foe.disabled||Math.random()<.24)){
         pad[6]=pad[7]=true
       }else{
         const move=d>1.36?'kick':p.hits>=2?'shove':Math.random()<.32?'kick':p.hits?'right':'left'
         p.request=move
       }
       b.attack=t+[.55,.29,.2][m.skill]
     }
   }
   if(d<1.3&&target===foe.pos)pace=.12
 }
 const ahead=floorAt(tiles,here.x+dx*1.52,here.z+dz*1.52,here.y+3)
 if(!ahead&&ground&&length>1.52&&!canLand(tiles,here,dx,dz,length))return recover()
 const surge=game.surge
 const wave=surge&&(here.x-surge.x)*surge.sign
 const incoming=wave>0&&wave<surge.speed*.4
 if(!p.captive){
   if(ground&&Math.abs(here.y-ground.y-.9)<.28&&Math.abs(p.core.velocity.y)<1.5){
     b.jumped=false
     const probe=here.clone()
     probe.x+=dx*1.8;probe.z+=dz*1.8;probe.y-=.53
     const blocked=length>1.58&&!clearReach(p,probe)
     const dodge=m.skill&&hazards.some(body=>{
       if(!body.world||Math.abs(here.y-body.position.y)>1.4)return false
       const h=body.shapes[0].halfExtents,turn=body.angularVelocity.y
       const angle=turn?body.piece.g.rotation.y+turn*.28:0
       const x=here.x-body.position.x+(p.core.velocity.x-body.velocity.x)*.28
       const z=here.z-body.position.z+(p.core.velocity.z-body.velocity.z)*.28
       return Math.abs(x*Math.cos(angle)-z*Math.sin(angle))<h.x+.52&&Math.abs(x*Math.sin(angle)+z*Math.cos(angle))<h.z+.52
     })
     if((incoming||dodge||!aim&&length>1.6&&(!ahead||ahead.y>ground.y+.27||blocked))&&t>=(b.jump||0)){
       p.action('Space');b.jump=t+.56
     }else if(!ahead&&length<1.6)pace=.07
   }else if(!b.jumped&&p.core.velocity.y<-.7&&(!ground||target.y>here.y-1)&&length>1.7){
     b.jumped=true;p.action('Space')
   }
 }
 if(game.gust)dx-=game.gust*.55
 steer(pad,dx*pace,dz*pace)
}
