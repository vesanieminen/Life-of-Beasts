import {Ray,Vector3,Box3} from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {pier,ocean,delta,crossings} from './ocean.js'
import {pierDeck,makeFleet,deck} from './ocean-fleet.js'
import {dolphinRun} from './dolphin-run.js'
import {challenge} from './sea-challenges.js'

const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const shipRange=(a,b)=>Math.hypot(delta(a.x-b.x),delta(a.z-b.z))
const offshore=p=>Math.max(Math.abs(p.x),Math.abs(p.z+32))>386
const afloat=s=>s.part.hp&&s.b.world
const open=s=>afloat(s)&&(s.stage==='idle'||s.stage==='playing')
const crossing=v=>Math.max(Math.abs(v.x),Math.abs(v.z+32))>867
const bearing=(a,b)=>['N','NE','E','SE','S','SW','W','NW'][(8+Math.round(Math.atan2(delta(b.x-a.x),delta(a.z-b.z))*4/Math.PI))%8]
const side=()=>Math.random()<.5?1:-1
const local=(s,p)=>s.b.pointToLocalFrame(p.pos)
const gap=v=>Math.hypot(Math.max(0,Math.abs(v.x)-5.5),Math.max(0,Math.abs(v.z)-14))
const nearPier=v=>Math.abs(v.x-pier.x)<12&&Math.abs(v.z-pier.z)<12

export function maritime(ctx){
 const {world,cars,seaLife}=ctx
 pierDeck(ctx)
 const boats=cars.fleet.filter(k=>k.water)
 const ships=makeFleet(ctx)
 const last=new Map(),dolphins=dolphinRun(ctx,ships)
 let search=0
 for(const s of ships)s.round=challenge(ctx,s)

 function depart(s,p){
   const boat=s.crew.get(p)
   s.crew.delete(p)
   if(boat&&![...s.crew.values()].includes(boat))boat.inService=false
   if(!s.crew.size){
     s.round.hide()
     s.stage='spent';s.delay=16
   }
 }
 function leave(p){
   for(const s of ships)if(s.crew.has(p))depart(s,p)
 }
 // Each lane runs the full width or length of the ocean outside the
 // island. Its fixed coordinate never enters the terrain or pier.
 function sail(s,x,z,eastWest,sign){
   s.pos.set(x,0,z)
   s.yaw=eastWest?sign*Math.PI/2:sign>0?0:Math.PI
   s.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,s.yaw)
   s.rate=2.7+Math.random()*1.7
   s.b.velocity.setZero();s.b.aabbNeedsUpdate=true
   s.g.position.copy(s.pos);s.g.rotation.y=s.yaw
   s.stage='idle';s.delay=0;s.wait=false
 }
 function reset(){
   last.clear();dolphins.reset();search=0
   const lanes=[[-580,126,0],[0,-604,1],[690,-225,0],[151,539,1],[-767,518,0],[-241,-788,1]]
   for(const s of ships){
     for(const p of s.crew.keys())depart(s,p)
     s.round.hide()
     const [x,z,horizontal]=lanes.splice(Math.floor(Math.random()*lanes.length),1)[0]
     sail(s,x,z,horizontal,side())
   }
 }
 reset()

 // Bring a distant unoccupied vessel onto an intercept course. Never
 // move one inside any local camera's range or out from under a crew.
 function encounter(p,players){
   const v=p.pos,launch=nearPier(v)
   if(!launch&&(!offshore(v)||!p.swim&&!p.car?.water))return
   if(ships.some(s=>afloat(s)&&shipRange(s.pos,v)<132))return
   if(!launch&&p.car?.water){
     if(dolphins.active(p.car))return
     if(p.car.driver===p&&last.get(p)!=='dolphins'&&Math.random()<.38&&dolphins.start(p.car)){
       last.set(p,'dolphins')
       return
     }
   }
   const choices=ships.filter(s=>afloat(s)&&!s.crew.size&&s.kind!==last.get(p)&&
     players.every(q=>shipRange(s.pos,q.pos)>164))
   if(!choices.length)return
   const s=choices[Math.floor(Math.random()*choices.length)]
   const yaw=launch?0:p.car?.yaw??p.face,sign=side()
   const x=launch?pier.x:delta(v.x+Math.sin(yaw)*113)
   const z=launch?pier.z+59:delta(v.z+32+Math.cos(yaw)*113)-32
   const horizontal=Math.abs(z+32)>401&&(Math.abs(x)<406||Math.abs(Math.cos(yaw))>.6)
   if(!horizontal&&Math.abs(x)<406)return
   const offset=sign*(launch?17:24)
   const target={x:x-(horizontal?offset:0),z:z-(horizontal?0:offset)}
   if(Math.abs(target.x)>854||Math.abs(target.z+32)>854||
      players.some(q=>shipRange(target,q.pos)<41)||ships.some(k=>k!==s&&shipRange(target,k.pos)<52))return
   sail(s,target.x,target.z,horizontal,sign)
   s.wait=launch
   last.set(p,s.kind)
 }

 function board(s,p,announce){
   if(s.crew.has(p)||!open(s))return
   const boat=p.car
   if(boat){
     boat.exit=null;boat.request=false;boat.speed=0
     boat.b.velocity.setZero();boat.inService=true
   }
   s.b.velocity.setZero()
   const start=s.b.pointToWorldFrame(new Vec3(p.slot%2?2.45:-2.45,0,p.slot<2?-7:-9.1))
   p.spawn({x:start.x,z:start.z,h:deck,yaw:s.yaw+Math.PI})
   s.crew.set(p,boat)
   if(s.stage==='idle'){
     s.round.begin();s.stage='playing'
     announce(s.name+' · '+s.game)
   }
   sound('bell',.43,1.31,p.pan)
 }
 function disembark(s,p){
   const boat=s.crew.get(p)
   if(boat&&range(boat.b.position,s.pos)<28&&cars.boardBoat(p,boat)){
     depart(s,p);sound('bell',.43,.93,p.pan)
   }else{
     // Swimmers and sailors whose ride left can jump off the stern.
     const start=s.b.pointToWorldFrame(new Vec3((p.slot-1.5)*1.6,0,-17))
     depart(s,p)
     p.spawn({x:start.x,z:start.z,h:-1.98,yaw:s.yaw+Math.PI})
   }
 }

 function interaction(p,fx,announce){
   for(const s of ships)if(s.crew.has(p)){
     if(p.disabled||!afloat(s))return
     const v=local(s,p)
     if(s.stage!=='playing'||v.z< -10.1){
       const boat=s.crew.get(p)
       return {label:boat&&boat.b.world&&range(boat.b.position,s.pos)<28?'Return to boat':'Jump overboard',use:()=>disembark(s,p)}
     }
     return s.round.game.prompt?.(v,p)
   }
   if(nearPier(p.pos)&&!p.disabled&&Math.hypot(p.pos.x,p.pos.z-pier.z)<2.5){
     const boat=boats.find(k=>k.region==='ocean'&&!k.inService&&!k.driver&&k.b.world&&!nearPier(k.b.position))
     if(boat)return {label:'Call speedboat',use:()=>cars.dockBoat(boat,announce)}
   }
   if(!p.car?.water&&(!p.swim||p.pos.y< -1.6))return
   if(p.swim){
     const ride=boats.find(k=>k.b.world&&range(k.b.position,p.pos)<3.5&&k.b.velocity.length()<3&&(!k.driver||!k.passenger))
     if(ride)return {label:'Climb into boat',use(){
       if(cars.boardBoat(p,ride)){sound('bell',.33,.89,p.pan);if(p===ride.driver)p.profile.record('drive')}
     }}
   }
   for(const s of ships){
     if(!open(s)||crossing(s.pos)||range(s.pos,p.pos)>25||gap(local(s,p))>6.6)continue
     return {label:'Board '+s.name,use:()=>board(s,p,announce)}
   }
 }
 function finish(s,won,fx,announce){
   s.stage=won?'won':'timeout'
   s.round.hide()
   for(const p of s.crew.keys()){
     if(!won)continue
     p.profile.earn(35)
     fx.burst(p.pos,'score',1.45)
   }
   sound(won?'bell':'pop',.63,won?1.69:.57)
   announce(won?s.name+' · +35 coins each':'Time up · Find another ship')
 }

 function tickShip(s,players,dt,fx,announce){
   if(!afloat(s)){
     for(const p of s.crew.keys())depart(s,p)
     return
   }
   const v=s.pos
   if(v.x<ocean.left||v.x>=ocean.right||v.z<ocean.top||v.z>=ocean.bottom){
     v.x=delta(v.x);v.z=delta(v.z+32)-32;s.b.aabbNeedsUpdate=true
   }
   const crew=[]
   for(const p of s.crew.keys()){
     const point=local(s,p)
     if(p.swim||p.car||point.y<.85||gap(point)>1.8){depart(s,p);continue}
     crew.push([p,point])
   }
   let nearest=Infinity
   for(const p of players)if(p.pos.y<6)nearest=Math.min(nearest,range(p.pos,v))
   if(s.stage==='spent'){
     s.delay-=dt
     if(s.delay<=0&&nearest>52)s.stage='idle'
   }
   // The launch vessel waits across from the pier for a new sailor.
   if(s.wait&&(nearest<48||nearest>115))s.wait=false
   const aheadX=Math.sin(s.yaw),aheadZ=Math.cos(s.yaw)
   // Yield to a crossing vessel already in the lane. Horizontal lanes
   // have priority on simultaneous approach. Reverse a head-on course.
   let yieldWay=s.wait&&Math.abs(v.x-pier.x)<4
   for(const k of ships){
     if(k===s||!afloat(k)||range(k.pos,v)>45)continue
     const x=k.pos.x-v.x,z=k.pos.z-v.z
     const along=x*aheadX+z*aheadZ,across=Math.abs(x*aheadZ-z*aheadX)
     if(along<=0)continue
     const cosine=Math.cos(k.yaw-s.yaw)
     if(cosine<-.5&&across<14&&!crew.length){
       s.yaw=(s.yaw+Math.PI)%(Math.PI*2)
       s.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,s.yaw);s.g.rotation.y=s.yaw
       s.b.aabbNeedsUpdate=true;yieldWay=true
       break
     }
     if(cosine>.5?across<14:across<21||Math.abs(aheadZ)>.5&&across<along)yieldWay=true
   }
   const brake=crossing(v)?1:Math.min(1,Math.max(0,(nearest-25)/12))
   const rate=crew.length||yieldWay?0:s.rate*brake
   s.b.velocity.set(aheadX*rate,0,aheadZ*rate)
   s.g.position.copy(v)
   if(nearest<125){
     s.antenna.rotation.y+=dt*2.7
     seaLife.trail(s.b,14)
   }
   if(!crew.length)return
   if(s.stage==='playing'){
     const game=s.round.game
     s.round.tick(dt,crew,fx)
     if(game.score===game.goal||game.time<=0)finish(s,game.score===game.goal,fx,announce)
   }
   for(const [p,point] of crew){
     p.hint=s.stage==='won'?'Complete · +35 coins':s.stage==='timeout'?'Time up':
       point.z< -10.1?'Stern · Leave early':s.round.hint()
   }
 }
 function closest(v){
   let best,d=Infinity
   for(const s of ships){
     if(!open(s))continue
     const r=shipRange(s.pos,v)
     if(r<d){best=s;d=r}
   }
   return best
 }
 function update(players,dt,fx,announce){
   search-=dt
   if(search<=0){
     search=.82
     for(const p of players)encounter(p,players)
   }
   for(const s of ships)tickShip(s,players,dt,fx,announce)
   for(const p of players){
     if(nearPier(p.pos)&&!p.disabled)p.hint='Bluewater Pier · Take a boat to a ship'
     if(!p.car?.water&&!p.swim||!offshore(p.pos)&&!nearPier(p.pos))continue
     const s=closest(p.pos)
     if(!s||p.swim&&p.pos.y< -1.55)continue
     if(p.car?.driver===p||p.swim)p.hint=s.name+' · '+Math.round(shipRange(s.pos,p.pos))+' m '+bearing(p.pos,s.pos)+
       (p.car?' · '+p.hint:'')
   }
   dolphins.update(dt,fx,announce)
 }
 function radar(c,large,focus,scale){
   if(scale<1&&scale>.12)return
   const overview=scale<=.12
   const nearest=!large&&offshore(focus)&&closest(focus)
   for(const s of ships)if(afloat(s)){
     const x=delta(s.pos.x-focus.x),z=delta(s.pos.z-focus.z),r=Math.hypot(x,z)
     if(!overview&&s!==nearest&&r>94)continue
     const factor=s===nearest&&r>41?41/r:1
     c.save()
     c.translate(focus.x+x*factor,focus.z+z*factor)
     c.rotate(factor<1?Math.atan2(x,z):s.yaw)
     const size=overview?6/scale:factor<1?6:9
     c.scale(size,size)
     c.fillStyle=!open(s)?'#95b8c2':'#ffce42';c.strokeStyle='#143754';c.lineWidth=.14
     c.beginPath();c.moveTo(0,.69);c.lineTo(.38,.17);c.lineTo(.38,-.57);c.lineTo(-.38,-.57);c.lineTo(-.38,.17);c.closePath()
     c.fill();c.stroke();c.fillStyle='#153756';c.fillRect(-.28,-.35,.56,.27)
     c.restore()
   }
   if(!overview){
     for(const boat of boats){
       const point=dolphins.target(boat)
       if(!point)continue
       c.beginPath();c.arc(point.x,point.z,3.8,0,Math.PI*2)
       c.strokeStyle='#143754';c.lineWidth=2.7;c.stroke()
       c.strokeStyle='#44ffb7';c.lineWidth=1.6;c.stroke()
     }
     c.fillStyle='#f8c963';c.fillRect(pier.x-8,pier.z-4,16,8)
   }
 }
 // Keep the chase camera in front of a passing hull or wheelhouse.
 // Vessels travel on cardinal routes, so both have axis-aligned bounds.
 const ray=new Ray(),box=new Box3(),hit=new Vector3()
 function cameraDistance(aim,dir,dist){
   if(!offshore(aim))return dist
   ray.set(aim,dir)
   for(const s of ships){
     if(!afloat(s)||range(aim,s.pos)>dist+19)continue
     const {x,z}=s.pos,u=Math.round(Math.sin(s.yaw)),v=Math.round(Math.cos(s.yaw))
     function clip(x,z,w,d,y,h){
       box.min.set(x-w,y,z-d);box.max.set(x+w,h,z+d)
       if(ray.intersectBox(box,hit))dist=Math.min(dist,Math.max(.66,hit.distanceTo(aim)-.31))
     }
     if(aim.y<deck)clip(x,z,u?14:5.5,u?5.5:14,-1.6,deck)
     clip(x+u*11.46,z+v*11.46,u?2.45:4.7,u?4.7:2.45,deck,5.5)
   }
   return dist
 }
 return {stop:pier,ships,dolphins,cameraDistance,wrap:crossings(world,cars),update,reset,leave,interaction,radar}
}
