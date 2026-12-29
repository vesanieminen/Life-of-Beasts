import * as T from 'three'
import {Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const navy=0x143457,cream=0xfff5dc,amber=0xffc42f,teal=0x00bd9b
const dwell=4
// Distance on the existing traffic circuit, starting in its SW corner.
// The timetable follows actual vehicle positions, including light delays.
const X=31.4,south=-1.47,north=-19.45,W=2*X,H=south-north,loop=2*(W+H)
function progress(v){
 if(v.z>south-.1)return v.x+X
 if(v.z<north+.1)return W+H+X-v.x
 return v.x>0?W+south-v.z:loop-south+v.z
}
const remaining=(a,b)=>(b-a+loop)%loop

// One reusable, readable departure board per stop. Redraw only when a
// bus arrives or its estimate changes, never once per player's viewport.
function board(g,name){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 canvas.width=512;canvas.height=202
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 sprite.position.set(0,1.67,0);sprite.scale.set(3.21,1.27,1);g.add(sprite)
 let previous
 return (arrival,next)=>{
   const key=arrival+next
   if(key===previous)return
   previous=key
   ctx.clearRect(0,0,512,202)
   ctx.fillStyle='#153458';ctx.beginPath();ctx.roundRect(5,5,502,192,29);ctx.fill()
   ctx.strokeStyle='#ffcb31';ctx.lineWidth=10;ctx.stroke()
   ctx.fillStyle='#ffcb31';ctx.beginPath();ctx.arc(57,53,32,0,Math.PI*2);ctx.fill()
   ctx.fillStyle='#153458';ctx.font='900 43px sans-serif';ctx.textAlign='center';ctx.fillText('B',57,68)
   ctx.fillStyle='#fff9e2';ctx.font='900 49px sans-serif';ctx.textAlign='left';ctx.fillText(name,104,69,385)
   ctx.textAlign='center';ctx.font='900 39px sans-serif';ctx.fillStyle='#65ffce';ctx.fillText(arrival,256,123,461)
   ctx.fillStyle='#fff9e2';ctx.font='700 36px sans-serif';ctx.fillText('Next  ›  '+next,256,169,465)
   map.needsUpdate=true
 }
}

export function transit({root,town,site,world,group,body,box,cyl,law}){
 const waiting=new Map(),riders=new Map()
 const stops=[
   ['Market',-18.7,1],['Central',8.5,1],['Garage',20.55,1],
   ['Old Town',11.2,-1],['Gardens',-19.8,-1]
 ].map(([name,x,side])=>{
   const z=side>0?-4.21:-16.75,lane=side>0?south:north
   const postX=x+side*2.08
   const g=group(root,postX,1.22,z),b=body(0,postX,1.22,z,.23,2.44,.23)
   const part=site.support(site.add('bus stop',b,g,'metal',4))
   cyl(g,navy,0,0,0,.104,2.44)
   for(let i=0;i<4;i++)cyl(g,amber,0,i*.41-.9,0,.112,.187)
   cyl(g,navy,0,-1.03,0,.237,.364)
   for(let j=-2;j<=2;j++)box(g,amber,x-postX+j*.676,-1.161,.57*side,.61,.039,.203)
   for(const s of [-1,1])box(g,amber,x-postX+s*1.704,-1.161,0,.123,.039,1.35)
   return {name,x,z,lane,side,part,at:progress({x,z:lane}),display:board(g,name)}
 })
 const buses=town.traffic.filter(k=>k.bus).map(k=>{
   const deck=group(k.g,0,1.184,0)
   const seats=[]
   for(const s of [-1,1]){
     box(deck,navy,s*.932,.32,0,.064,.084,4.96)
     for(const z of [-2.41,0,2.41])box(deck,navy,s*.932,.16,z,.061,.32,.061)
     for(const row of [-1,1]){
       const x=s*.48,z=row*1.034-.179
       box(deck,navy,x,.172,z,.882,.285,.849,.126)
       box(deck,teal,x,.361,z,.863,.142,.829,.064)
       box(deck,teal,x,.571,z-.413,.862,.691,.156,.074)
       box(deck,cream,x,.79,z-.411,.863,.094,.164)
       seats.push({mode:'bus',point:new Vec3(),offset:new Vec3(x,1.952,z)})
     }
   }
   for(const z of [-2.41,2.41])box(deck,navy,0,.32,z,1.88,.085,.081)
   const lamp=box(deck,teal,0,.272,2.445,1.82,.194,.073)
   return {k,seats,lamp}
 })
 function open(s){return s.part.hp&&site.at(s.x,s.z)?.hp&&site.at(s.x,s.lane)?.hp}
 function nextStop(at){
   let best,d=Infinity
   for(const s of stops){
     const n=remaining(at,s.at)
     if(n<d&&open(s)){d=n;best=s}
   }
   return best
 }
 function timetable(s){
   if(!open(s))return 'Stop closed'
   let eta=Infinity
   for(const bus of buses){
     const {k,current}=bus
     if(!k.part.hp||k.stranded)continue
     if(current===s)return bus.doors?'Board now · '+Math.ceil(bus.left)+' s':'Arriving'
     if(bus.blocked>4)continue
     const at=progress(k.b.position),d=remaining(at,s.at)
     const calls=stops.filter(q=>q!==s&&q!==current&&open(q)&&remaining(at,q.at)<d).length
     eta=Math.min(eta,d/k.rate+calls*(dwell+.55)+bus.left)
   }
   if(!Number.isFinite(eta))return 'Service delayed'
   return eta<1?'Arriving':'Bus in ~'+Math.ceil(eta)+' s'
 }
 function list(){
   return stops.map(s=>({name:s.name,x:s.x,z:s.z,arrival:timetable(s),next:nextStop(s.at+.8)?.name||'—'}))
 }
 function refresh(){
   for(const s of stops)s.display(timetable(s),nextStop(s.at+.8)?.name||'—')
 }
 function leave(p){
   waiting.delete(p)
   const seat=riders.get(p)
   if(!seat)return
   for(const [b,mask] of seat.masks)b.collisionFilterMask=mask
   seat.player=seat.masks=p.attraction=null;p.hint=''
   riders.delete(p)
 }
 function align(seat){
   const {bus,player:p,point}=seat,{k}=bus
   k.b.pointToWorldFrame(seat.offset,point)
   const q=k.b.quaternion
   seat.yaw=Math.atan2(2*q.y*q.w,1-2*q.y*q.y)
   const delta=point.vsub(p.pos)
   for(const [b] of seat.masks){
     b.velocity.setZero();b.angularVelocity.setZero()
     b.position.vadd(delta,b.position);b.aabbNeedsUpdate=true
   }
   p.core.quaternion.copy(q)
   p.gait.advance(0,1/90,true,0)
   const stop=bus.current
   const next=stop?nextStop(stop.at+.81):nextStop(progress(k.b.position))
   p.hint=bus.doors?stop.name+' · '+Math.ceil(bus.left)+' s':
     bus.blocked>3?'Traffic delay':(seat.request?'Getting off at ':'Next · ')+(next?.name||'No service')
   if(!bus.doors)p.hint+=' · Jump to exit'
 }
 function eligible(p,s){
   return !!p.core.world&&!p.disabled&&!p.captive&&!p.holder&&!p.citizen&&!p.fishing&&!p.haul&&!p.moving&&!p.attack&&!p.limbs.some(l=>l.item)&&
     !law?.jailed(p)&&Math.hypot(s.x-p.pos.x,s.z-p.pos.z)<2.13&&Math.abs(p.pos.y-1)<.82
 }
 function boardBus(p,bus){
   const {k,current}=bus
   if(!bus.doors||!current||!open(current)||!eligible(p,current))return
   const seat=bus.seats.find(s=>!s.player)
   if(!seat||!clearReach(p,k.b.position,k.b))return
   waiting.delete(p)
   p.releaseProps();p.request=null;p.attraction=seat
   seat.player=p;seat.bus=bus;seat.request=false
   seat.masks=[p.core,...p.limbs.map(l=>l.b)].map(b=>[b,b.collisionFilterMask])
   for(const [b] of seat.masks)b.collisionFilterMask=0
   riders.set(p,seat)
   align(seat)
   sound('bell',.31,1.28,p.pan)
 }
 function alight(p,announce,emergency=false){
   const {bus}=riders.get(p),{k,current}=bus,v=k.b.position
   const across=Math.abs(v.z-south)<.2||Math.abs(v.z-north)<.2
   // Leave the bus on a real, unoccupied pavement. Alternate positions
   // along it so four passengers can get off on the same physics tick.
   for(const side of [1,-1])for(const shift of [0,-1.39,1.39,-2.61,2.61]){
     const x=across?(current?.x??v.x)+shift:v.x-Math.sign(v.x)*side*2.83
     const z=across?v.z+(v.z> -10?-1:1)*side*2.74:v.z+shift
     if(!site.at(x,z)?.hp)continue
     if(world.bodies.some(b=>{
       if(b===k.b||!b.collisionFilterMask||b.piece?.floor)return false
       if(b.aabbNeedsUpdate)b.updateAABB()
       const {lowerBound:l,upperBound:u}=b.aabb
       return l.x<x+.61&&u.x>x-.61&&l.z<z+.61&&u.z>z-.61&&l.y<2.22&&u.y>.07
     }))continue
     if(!clearReach(p,new Vec3(x,1,z),k.b))continue
     // Keep the rider's equipment, camera and job progress.
     const shiftToCurb=new Vec3(x-p.pos.x,1.1-p.pos.y,z-p.pos.z)
     for(const [b] of riders.get(p).masks){
       b.position.vadd(shiftToCurb,b.position)
       b.aabbNeedsUpdate=true
     }
     leave(p);p.stepOff()
     sound('pop',.3,.96,p.pan)
     return true
   }
   if(emergency){leave(p);p.spawn()}
   else announce('Platform blocked · Clear a space')
 }
 function interaction(p,fx,announce){
   const seat=riders.get(p)
   if(seat){
     const {bus}=seat
     if(bus.doors||bus.blocked>3||!stops.some(open))return {label:'Get off bus',use:()=>alight(p,announce,!stops.some(open))}
     return {label:seat.request?'Cancel stop':'Request stop',use(){
       seat.request=!seat.request
       sound('bell',.29,seat.request?1.18:.82,p.pan)
     }}
   }
   for(const stop of stops){
     if(!open(stop)||!eligible(p,stop))continue
     const bus=buses.find(b=>b.current===stop&&b.doors)
     if(bus)return {label:'Board bus',use:()=>boardBus(p,bus)}
     if(waiting.has(p))return {label:'Cancel bus',use:()=>waiting.delete(p)}
     return {label:'Wait · '+timetable(stop),use(){
       waiting.set(p,stop)
       announce('Stay at '+stop.name+' to board automatically')
     }}
   }
 }
 let clock=0
 function reset(){
   for(const p of riders.keys())leave(p)
   waiting.clear()
   for(const bus of buses){
     bus.k.transitStop=false;bus.lamp.visible=false
     Object.assign(bus,{current:null,last:null,doors:false,left:0,blocked:0})
   }
   clock=0;refresh()
 }
 function update(players,dt,fx,announce){
   for(const [p,s] of waiting)if(!open(s)||!eligible(p,s)||!players.includes(p))waiting.delete(p)
   for(const bus of buses){
     const {k}=bus,v=k.b.position,at=progress(v)
     if(!k.part.hp||!k.b.world){
       for(const seat of bus.seats)if(seat.player)alight(seat.player,announce,true)
       bus.current=null;bus.left=0;bus.doors=k.transitStop=bus.lamp.visible=false
       continue
     }
     if(bus.last&&Math.hypot(bus.last.x-v.x,bus.last.lane-v.z)>4)bus.last=null
     if(!bus.current){
       const s=nextStop(at-.12)
       if(s&&s!==bus.last&&Math.hypot(s.x-v.x,s.lane-v.z)<.56){
         bus.current=s;bus.left=dwell;k.transitStop=true
       }
     }
     bus.blocked=k.speed<.1&&(!bus.current||k.stranded)?bus.blocked+dt:0
     if(bus.current){
       const stop=bus.current
       if(!open(stop))bus.left=0
       else if(k.speed<.05&&!k.stranded){
         if(!bus.doors){
           bus.doors=true
           if(players.some(p=>p.pos.distanceTo(v)<12))sound('bell',.22,.93)
           for(const seat of bus.seats)if(seat.player&&seat.request){
             seat.request=false;alight(seat.player,announce)
           }
         }
         for(const [p,s] of waiting)if(stop===s)boardBus(p,bus)
         bus.left-=dt
       }
       if(bus.left<=0){
         bus.last=stop;bus.current=null;bus.left=0
         bus.doors=k.transitStop=false
       }
     }
     bus.lamp.visible=bus.doors
     for(const seat of bus.seats)if(seat.player)align(seat)
   }
   clock-=dt
   if(clock<=0){clock=.24;refresh()}
 }
 function radar(c,visible){
   c.save()
   c.lineWidth=.71;c.strokeStyle='#ffcb34'
   c.strokeRect(-X,north,W,H)
   // Font changes on a canvas can force a synchronous style update.
   // Include a margin for the glyph, then set the font once per map.
   let labeled=false
   for(const stop of stops)if((!visible||visible(stop.x,stop.z,10,10))&&open(stop)){
     if(!labeled){c.font='900 3px sans-serif';c.textAlign='center';labeled=true}
     c.fillStyle='#173455';c.fillRect(stop.x-2,stop.z-2,4,4)
     c.fillStyle='#ffe368'
     c.fillText('B',stop.x,stop.z+1.04)
   }
   for(const {k} of buses)if(k.part.hp){
     const {x,z}=k.b.position
     c.fillStyle='#165152';c.fillRect(x-1.6,z-1.05,3.2,2.1)
     c.fillStyle='#84ffd3';c.fillRect(x-1.31,z-.77,2.62,1.54)
   }
   c.restore()
 }
 reset()
 return {stops,buses,riders,waiting,interaction,update,leave,alight,reset,radar,list}
}
