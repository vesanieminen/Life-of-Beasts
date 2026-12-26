import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const navy=0x172b48,cream=0xfff8de,gold=0xffb521,red=0xee3045,teal=0x009d9b
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const chop=new Vec3(9,.08,-5.7)
const corners=[[-34.42,1.48],[34.42,1.48],[34.42,-22.52],[-34.42,-22.52]]

// A single physical van stays with the district across rebuilds. Store it
// below the sea with contacts disabled between runs, like the responders.
function armoredVan({root,site,group,body,box,egg,cyl}){
 const g=group(root),b=body(0,0,-80,0,2.1,2.23,5.08)
 b.type=Body.KINEMATIC;b.updateMassProperties()
 const part=site.add('armored truck',b,g,'metal',16)
 box(g,navy,0,-.669,0,2.051,.404,4.987,.129)
 box(g,teal,0,-.143,.029,2.117,.867,5.019,.133)
 box(g,navy,0,.456,1.414,1.913,.849,1.77,.066)
 box(g,0x52bad4,0,.483,1.495,1.94,.634,1.71,.078)
 box(g,teal,0,.956,1.43,2.024,.191,1.989,.085)
 box(g,navy,0,.406,-.966,2.055,1.486,3.051,.07)
 box(g,gold,0,-.023,0,2.15,.188,5.062)
 for(const s of [-1,1]){
   for(const z of [-1.604,1.655]){
     cyl(g,navy,s,-.698,z,.432,.269).rotation.z=Math.PI/2
     cyl(g,cream,s*1.14,-.698,z,.242,.045).rotation.z=Math.PI/2
   }
   box(g,cream,s*.741,-.176,2.55,.431,.234,.043)
   box(g,red,s*.771,-.259,-2.523,.39,.188,.067)
   box(g,gold,s*.505,.357,-2.523,.939,1.341,.077)
   for(let j=0;j<4;j++)box(g,teal,s*1.042,.496,-2.181+j*.802,.045,1.21,.084)
   cyl(g,gold,s*1.092,.514,-.817,.421,.064).rotation.z=Math.PI/2
   box(g,navy,s*1.133,.466,-.811,.051,.365,.382,.018)
   egg(g,navy,s*1.136,.604,-.811,.035,.231,.157)
   egg(g,gold,s*1.164,.513,-.811,.029,.057,.063)
 }
 const beacon=group(g,0,1.152,1.35)
 for(const s of [-1,1])cyl(beacon,s<0?red:gold,s*.348,.017,0,.172,.177)
 const seal=box(g,red,0,.364,-2.59,.609,.55,.084,.032)
 return {g,b,part,seal,beacon}
}

export function truckHeist(o){
 const {root,group,cyl,box,mesh,cars,site,law,award}=o
 const truck=armoredVan(o),{b,g,part,seal,beacon}=truck
 const coupes=cars.fleet.filter(k=>k.private)
 function ring(color,r){
   const m=mesh(root,new T.RingGeometry(r-.281,r,40),color,0,.088,0)
   m.rotation.x=-Math.PI/2;m.visible=false;return m
 }
 const sale=ring(red,2.51),home=ring(gold,2.63),loot=group(root)
 sale.position.copy(chop)
 box(loot,navy,0,0,0,.86,.682,.438,.097)
 for(const x of [-.214,.214])box(loot,gold,x,0,0,.13,.69,.454)
 box(loot,cream,0,.377,0,.306,.102,.127)
 cyl(loot,gold,0,0,-.227,.133,.041).rotation.x=Math.PI/2
 for(const k of coupes){
   const lock=k.badge=group(k.g,0,1.79,-.172)
   box(lock,gold,0,0,0,.593,.457,.16,.07)
   for(const s of [-1,1])box(lock,navy,s*.152,.286,0,.097,.322,.091)
   box(lock,navy,0,.445,0,.383,.082,.093)
   box(lock,navy,0,.013,0,.107,.166,.173)
 }
 let run=null,time=0,turn=0
 function park(){
   b.collisionFilterMask=0;b.velocity.setZero();b.position.set(0,-80,0);b.aabbNeedsUpdate=true
   g.position.copy(b.position)
 }
 function end(){
   park();run=null;home.visible=loot.visible=seal.visible=false
 }
 function reset(){
   end();time=0;sale.visible=false
   for(const k of coupes){k.stolen=null;k.badge.visible=true}
 }
 reset()
 function point(){return run?.bag?run.carrier?run.home:loot.position:b.position}
 function start(players,announce){
   if(run)return false
   const x=[-18,12,-5].find(x=>site.at(x,1.48)?.hp&&
     [...players.map(p=>p.pos),...cars.fleet.filter(k=>k.b.world).map(k=>k.b.position)].every(v=>dist(v,{x,z:1.48})>4))
   if(x===undefined){announce('Clear or repair the main road');return false}
   const hideout=[29,-29].map(a=>new Vec3(turn%2?-a:a,.093,18)).find(v=>site.at(v.x,v.z)?.hp)
   if(!hideout){announce('Repair the beach hideouts');return false}
   turn++
   site.restore(part);b.position.set(x,1.116,1.48);b.aabbNeedsUpdate=true;b.collisionFilterMask=-1
   b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,Math.PI/2);g.position.copy(b.position);g.quaternion.copy(b.quaternion)
   home.position.copy(hideout);seal.visible=true
   run={players,corner:1,home:hideout,left:120,cut:0,opened:false,carrier:null,crew:new Set(),bag:false}
   announce('Grab the moving armored truck and cut its lock')
   return true
 }
 function prompt(p){
   if(law.jailed(p)||p.holder||p.captive||p.haul||p.moving||p.limbs.some(l=>l.item))return ''
   if(run){
     if(!run.bag&&p.ride?.b===b){
       if(run.opened)return 'Take gold'
       return run.crew.has(p)?'Keep holding…':'Cut lock'
     }
     if(!p.disabled&&run.carrier===p&&dist(p.pos,run.home)<2.63)return 'Stash gold'
     if(!p.disabled&&run.bag&&!run.carrier&&p.pos.distanceTo(loot.position)<2.14&&clearReach(p,loot.position))return 'Recover gold'
   }
   if(!coupes.some(k=>!k.stolen&&!k.driver&&k.b.world&&dist(k.b.position,p.pos)<3.3))return ''
   const k=cars.nearest(p)
   return k?.private&&!k.driver&&!k.stolen?'Steal coupe · Wanted':''
 }
 function use(p,fx,announce){
   const label=prompt(p)
   if(!label)return false
   if(label==='Cut lock'){
     run.crew.add(p);law.report(p,1,'Breaking the lock')
     sound('clang',.46,.86,p.pan);return true
   }
   if(label==='Keep holding…')return true
   if(label==='Take gold'||label==='Recover gold'){
     run.carrier=p;run.bag=true;home.visible=loot.visible=true
     p.ride=null;p.blockGrip=true
     law.report(p,3,'Armored truck heist')
     sound('bell',.43,1.26,p.pan);announce('Get the gold to the beach hideout')
     park();return true
   }
   if(label==='Stash gold'){
     const prize=run.assisted?110:95
     const team=run.players.filter(a=>!law.jailed(a))
     end();award(team,prize,'truck')
     fx.burst(p.pos,'score',1.8);sound('bell',.48)
     announce('Gold stashed · +'+prize+' each');return true
   }
   const k=cars.nearest(p)
   if(!k?.private||!cars.use(p,true))return false
   k.stolen={thief:p,wait:0}
   law.report(p,2,'Vehicle theft');p.profile.record('drive')
   announce('Stop on the red ring and exit to sell')
   return true
 }
 function theft(dt,players,fx,announce){
   for(const k of coupes){
     k.badge.visible=!k.stolen&&!k.driver
     k.badge.rotation.y=time*2.7
     k.badge.position.y=1.84+.111*Math.sin(time*4)
     if(!k.stolen)continue
     const {thief}=k.stolen
     if(!k.b.world||!players.includes(thief)||law.jailed(thief)){
       k.stolen=null;continue
     }
     if(k.driver){k.stolen.wait=0;continue}
     if(dist(k.b.position,chop)<2.5&&k.b.velocity.length()<1.2&&dist(thief.pos,k.b.position)<3.8&&site.at(chop.x,chop.z)?.hp){
       if(!cars.returnPrivate(k))continue
       award([thief],35,'theft');fx.burst(chop,'score',1.21);sound('bell',.42,1.22,thief.pan)
       announce('Coupe sold · +35 coins');continue
     }
     if((k.stolen.wait+=dt)>11)k.stolen=null
   }
   sale.visible=coupes.some(k=>k.stolen)
 }
 function update(dt,players,fx,announce){
   time+=dt;theft(dt,players,fx,announce)
   if(!run)return
   run.players=players;beacon.rotation.y=time*7.82
   if((run.left-=dt)<=0||(!run.bag&&!part.hp)||!site.at(run.home.x,run.home.z)?.hp){
     end();announce('Truck heist lost');return
   }
   if(run.bag){
     const p=run.carrier
     if(!p)return
     if(!players.includes(p)||law.jailed(p)||p.limp||p.holder||p.swim||p.pos.y<.28){
       run.carrier=null;loot.position.y=.54
       if(!site.at(loot.position.x,loot.position.z)?.hp)loot.position.set(0,.54,19)
       announce('Gold dropped · Recover it');return
     }
     if(p.car&&p.car.driver!==p&&!run.assisted){
       run.assisted=true;law.report(p.car.driver,1,'Getaway driver')
       announce('Getaway driver · +15 coin crew bonus')
     }
     loot.rotation.y=p.face
     loot.position.set(p.pos.x-.42*Math.sin(p.face),p.pos.y+.096,p.pos.z-.42*Math.cos(p.face))
     return
   }
   const holders=players.filter(p=>p.ride?.b===b&&run.crew.has(p))
   run.holding=holders.length
   if(!run.opened&&holders.length){
     run.cut+=holders.length*dt
     if(run.cut>=2){run.opened=true;seal.visible=false;announce('Lock open · Take the gold');sound('clang',.49)}
   }
   const [x,z]=corners[run.corner],dx=x-b.position.x,dz=z-b.position.z,d=Math.hypot(dx,dz)
   const yaw=Math.atan2(dx,dz)
   const front={x:b.position.x+Math.sin(yaw)*2.95,z:b.position.z+Math.cos(yaw)*2.95}
   const blocked=!site.at(front.x,front.z)?.hp||cars.fleet.some(k=>k.b.world&&k.b.position.y<3&&dist(front,k.b.position)<1.86)
   const speed=blocked||run.opened?0:holders.length?1.26:3.58
   b.velocity.set(Math.sin(yaw)*speed,0,Math.cos(yaw)*speed)
   b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,yaw);b.aabbNeedsUpdate=true
   if(d<.115)run.corner=(run.corner+1)%4
   g.position.copy(b.position);g.quaternion.copy(b.quaternion)
 }
 function radar(c){
   if(!run&&!sale.visible)return
   const v=run?point():chop
   c.fillStyle='#182a41';c.fillRect(v.x-3,v.z-3,6,6)
   c.fillStyle=run?'#ffcd21':'#ff434f';c.fillRect(v.x-2,v.z-2,4,4)
 }
 function task(){
   if(!run)return sale.visible?'Sell coupe · Stop and exit on red':''
   const text=run.bag?run.carrier?'Stash gold at hideout':'Recover dropped gold':run.opened?'Take gold':run.holding?'Hold on · Cut '+Math.min(100,Math.floor(run.cut*50))+'%':'Grab armored truck'
   return text+' · '+Math.ceil(run.left)+'s'
 }
 return {truck,start,reset,update,prompt,use,radar,get active(){return !!run},get task(){return task()},
   get target(){return run?point():sale.visible?chop:null},get chop(){return sale.visible?chop:null},get state(){return run}}
}
