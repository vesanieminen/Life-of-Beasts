import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

// Shared objectives use the least experienced player's difficulty. Wallets
// still pay each player at their own rank, independently of the session score.
export function difficulty(players,id){
 let level=5
 for(const p of players)level=Math.min(level,p.profile.level(id))
 return level-1
}
export function payRange(rewards){
 const lo=Math.min(...rewards),hi=Math.max(...rewards)
 return lo===hi?String(lo):lo+'–'+hi
}

// A bag includes every choice once. Do not repeat the last draw across a refill.
export function rotation(options,last){
 let bag=[]
 return ()=>{
   if(!bag.length)bag=options.slice()
   let i=Math.floor(Math.random()*bag.length)
   if(bag[i]===last)i=(i+1)%bag.length
   last=bag.splice(i,1)[0]
   return last
 }
}

// Each layout has its own starting point, route and sight lines. The last
// stop in a rescue or fire job is the nest or hydrant, available throughout.
const offers=[
 {id:'ducks',name:'Duck patrol',pay:40,tip:'Walk up to the three ducklings. Lead them to the big duck together or one at a time. If you fall in, they head back.',
  routes:[
   ['South beach',[-14,22],[6,25],[13,17],[0,26]],
   ['Market square',[-31,-5],[-25,3],[-13,-3],[-18,1]],
   ['East shore',[28,19],[38,24],[25,7],[32,14]],
   ['North end',[-9,-24],[8,-21],[21,-19],[0,-21]]
  ]},
 {id:'fire',name:'Bucket brigade',pay:45,tip:'Fill up at the blue hydrant. Face each fire from close by until it goes out. Each player gets two sprays per refill.',
  routes:[
   ['Boardwalk',[-14,17],[8,20],[20,15],[-3,24]],
   ['Old town',[-31,-14],[-20,-21],[-9,-19],[-31,-21]],
   ['Garage row',[12,-3],[25,-7],[32,-16],[27,1]],
   ['West beach',[-35,17],[-24,22],[-13,14],[-29,15]]
  ]},
 {id:'hoops',name:'Sky hoops',pay:35,tip:'Jump into three pink hoops in any order. Jump again in the air to reach the high one. Split up to cover more ground.',
  routes:[
   ['Pier hop',[-21,34],[-12,24],[0,31]],
   ['Crossroads',[-7,1],[0,8],[9,-2]],
   ['Surf side',[18,17],[30,11],[23,28]],
   ['Lighthouse trail',[12,-22],[12,-37],[12,-46]]
  ]},
 {id:'dash',name:'Harbor dash',pay:30,tip:'Run through five gates in order. The first starts the clock. Beat the target for 15 extra coins. Teammates can take different legs.',
  routes:[
   ['Shore sprint',[-16,22],[-6,25],[1,17],[11,19],[23,26]],
   ['Market mile',[0,11],[0,1],[-16,0],[-32,-1],[-32,-14]],
   ['Dock run',[31,6],[24,0],[12,0],[7,15],[0,29]],
   ['Beacon relay',[-13,-20],[0,-21],[12,-23],[12,-34],[12,-46]]
  ]},
 {id:'ball',name:'Beach bowling',pay:35,tip:'Kick, throw or roll a beach ball into both striped targets, one at a time. White dots mark balls on the map. Carrying one in won’t score.',
  routes:[
   ['Sand lane',[-6,25],[7,23]],
   ['West lane',[-25,16],[-16,22]],
   ['East lane',[24,20],[13,25]],
   ['Promenade',[4,16],[-9,15]]
  ]}
]

export function harborJobs({root,site,cargo,group,mesh,box,cyl,egg,award}){
 const pink=0xff4b91,violet=0x663fc6,cream=0xfff9dd,navy=0x1e355b,blue=0x25dafa,gold=0xffcd28
 const balls=cargo.filter(o=>o.b.mass<1)
 const stage=group(root),pins=[],models=new Map(),routes=new Map()
 let draw
 const ring=new T.TorusGeometry(1.48,.13,8,36)
 for(const offer of offers){
   const set=[]
   for(let i=0;i<offer.routes[0].length-1;i++){
     const g=group(stage)
     g.visible=false
     set.push(g)
     const base=mesh(g,ring,violet,0,.1,0)
     base.rotation.x=Math.PI/2;base.scale.setScalar(.9)
     if(offer.id==='ducks'){
       const duck=group(g,0,.05,0)
       const parent=i===3
       duck.scale.setScalar(parent?1.55:.96)
       const tint=parent?cream:gold
       egg(duck,tint,0,.39,0,.42,.37,.52)
       egg(duck,tint,0,.81,.21,.35,.34,.34)
       egg(duck,0xff8422,0,.72,.54,.22,.083,.15)
       for(const s of [-1,1]){
         egg(duck,navy,.185*s,.87,.49,.044,.061,.044)
         egg(duck,parent?0xffbe41:cream,s*.35,.43,-.04,.115,.2,.29)
       }
       if(parent){
         cyl(duck,navy,0,1.08,.21,.4,.1)
         cyl(duck,cream,0,1.17,.21,.335,.16)
         cyl(duck,navy,0,1.26,.21,.34,.045)
       }
     }else if(offer.id==='fire'&&i<3){
       const flames=group(g)
       for(let n=-1;n<=1;n++){
         const spike=mesh(flames,new T.ConeGeometry(.52,n?1.35:2,8),n?0xff801a:0xfe4725,n*.36,n?.7:1,0)
         spike.rotation.z=-n*.16
         egg(flames,gold,n*.29,.47,.23,.27,.54,.26)
       }
     }else if(offer.id==='fire'){
       base.material=new T.MeshStandardMaterial({color:blue})
       cyl(g,blue,0,.78,0,.48,1.45)
       for(const y of [.14,1.42])cyl(g,navy,0,y,0,.59,.19)
       egg(g,blue,0,1.55,0,.5,.38,.5)
       box(g,cream,0,.94,0,1.47,.36,.38,.09)
       for(const s of [-1,1])cyl(g,navy,s*.74,.94,0,.27,.22).rotation.z=Math.PI/2
       egg(g,blue,0,2.52,0,.29,.4,.29)
       mesh(g,new T.ConeGeometry(.265,.48,12),blue,0,2.9,0)
     }else if(offer.id==='hoops'){
       const hoop=group(g,0,3.2+i*.68,0)
       mesh(hoop,ring,pink,0,0,0)
       for(let j=0;j<8;j++){
         const a=j*Math.PI/4
         egg(hoop,cream,1.48*Math.sin(a),1.48*Math.cos(a),0,.15)
       }
       base.scale.setScalar(.58)
     }else if(offer.id==='dash'){
       for(const s of [-1,1]){
         cyl(g,violet,s*1.6,1.65,0,.075,3.3)
         egg(g,gold,s*1.6,3.4,0,.18)
       }
       for(let j=-4;j<=4;j++)for(let row=0;row<2;row++)
         box(g,(j+row)%2?cream:violet,j*.35,2.78+row*.35,0,.35,.35,.14)
     }else{
       base.scale.setScalar(1.4)
       for(let j=-1;j<=1;j++){
         const x=j*.75,z=j?.35:-.42
         egg(g,cream,x,.49,z,.33,.51,.33)
         cyl(g,pink,x,.93,z,.185,.3)
         egg(g,cream,x,1.17,z,.22,.26,.22)
       }
     }
   }
   models.set(offer.id,set)
 }
 const jets=Array.from({length:4},()=>cyl(stage,blue,0,0,0,.075,1))
 const up=new T.Vector3(0,1,0),aim=new T.Vector3()
 const resource=new Map()
 let offer,route,paused=false,coins=0,done=0,count=0,clock=0,limit=0,dirty=false
 let guide=null,baseLimit=0
 function relocate(){
   dirty=false
   for(const pin of pins){
     if(pin.done||pin.leader)continue
     const {x,z}=pin
     const ground=site.safe(x,z)
     pin.model.visible=!!ground
     if(!ground){dirty=true;continue}
     pin.pos.set(ground.x,0,ground.z)
   }
   if(offer.id==='dash')for(let i=0;i<pins.length;i++){
     const next=pins[i+1]||pins[i-1]
     pins[i].model.rotation.y=Math.atan2(next.pos.x-pins[i].pos.x,next.pos.z-pins[i].pos.z)
   }
 }
 function stageRoute(){
   for(const pin of pins)pin.model.visible=false
   for(const jet of jets)jet.visible=false
   pins.length=0;resource.clear();guide=null
   route.slice(1).forEach(([x,z],i)=>{
     const model=models.get(offer.id)[i]
     model.rotation.y=0;model.children[0].visible=true
     pins.push({x,z,model,pos:model.position,progress:0})
   })
   clock=count=0
   if(offer.id==='dash'){
     let distance=0
     for(let i=1;i<pins.length;i++)distance+=Math.hypot(pins[i].x-pins[i-1].x,pins[i].z-pins[i-1].z)
     baseLimit=limit=Math.ceil(distance/5)+2
   }
   relocate();highlight()
 }
 function next(){
   offer=draw()
   route=routes.get(offer.id)()
   stageRoute()
 }
 function toggle(){
   paused=!paused
   stage.visible=!paused
 }
 function reset(keep){
   if(!keep){
     coins=done=0;paused=false;stage.visible=true
     draw=rotation(offers,offer)
     for(const job of offers)routes.set(job.id,rotation(job.routes))
     next()
   }else{
     // Unfinished objectives return to their spots on repaired ground.
     resource.clear()
     for(const jet of jets)jet.visible=false
     for(const p of pins)if(p.leader){p.leader=null;p.model.children[0].visible=true}
     relocate();highlight()
   }
 }
 function highlight(){
   const ordered=offer.id==='dash'||offer.id==='ball'
   if(ordered)pins.forEach((p,i)=>p.model.visible=i===count&&!!site.at(p.pos.x,p.pos.z)?.hp)
   const refill=offer.id==='fire'&&![...resource.values()].some(n=>n>0)
   const escort=offer.id==='ducks'&&pins.some(pin=>!pin.done&&pin.leader)
   guide=refill||escort?pins[3]:pins.find(p=>!p.done&&!p.leader&&p.model.visible)
 }
 function close(p,v,r){
   return p.pos.y>.1&&p.pos.y<2.1&&Math.hypot(p.pos.x-v.x,p.pos.z-v.z)<r
 }
 function update(players,dt,time,fx,announce){
   if(paused)return
   if(dirty)relocate()
   const {id,pay,name}=offer
   const tier=difficulty(players,id)
   const nest=pins[3]
   const goal=id==='dash'?5:id==='ball'?2:3
   function score(pin){
     pin.done=true;pin.model.visible=false;count++
     fx.burst(new Vec3(pin.pos.x,1,pin.pos.z),'score',.9)
     sound('bell',.24,1+count*.1)
     announce(name+' · '+count+' / '+goal)
   }
   if(id==='ducks'){
     nest.model.children[0].scale.setScalar(.9-tier*.047)
     for(const pin of pins.slice(0,3)){
       if(pin.done)continue
       const {pos,model}=pin
       if(pin.leader&&(!players.includes(pin.leader)||pin.leader.pos.y<0)){
         pin.leader=null;model.children[0].visible=true;dirty=true;continue
       }
       if(!model.visible)continue
       if(!pin.leader){
         model.children[0].scale.setScalar(.9-tier*.066)
         pin.leader=players.find(p=>close(p,pos,1.55-tier*.106)&&clearReach(p,new Vec3(pos.x,.6,pos.z)))
         if(!pin.leader)continue
         sound('pop',.3,1.3);model.children[0].visible=false
         announce('Duckling following! Lead it to the big duck')
       }
       const p=pin.leader
       const n=pins.filter(t=>t.leader===p&&!t.done).indexOf(pin)
       const behind=1.1+n*.93
       aim.set(p.pos.x-Math.sin(p.face)*behind,Math.max(0,p.pos.y-.88),p.pos.z-Math.cos(p.face)*behind)
       model.rotation.y=Math.atan2(p.pos.x-pos.x,p.pos.z-pos.z)
       pos.lerp(aim,Math.min(1,dt*7))
       model.children[1].position.y=.12+Math.sin(time*12+n)*.092
       if(nest.model.visible&&close(p,nest.pos,1.95-tier*.101))score(pin)
     }
   }else if(id==='fire'){
     for(const jet of jets)jet.visible=false
     for(const p of resource.keys())if(!players.includes(p))resource.delete(p)
     for(const p of players){
       if(nest.model.visible&&close(p,nest.pos,1.8)&&resource.get(p)!==2){
         resource.set(p,2);sound('bounce',.28,1.35,p.pan);announce('P'+(p.slot+1)+' filled up · Face a fire')
       }
       if(!resource.get(p))continue
       const fire=pins.slice(0,3).find(f=>{
         if(f.done||!f.model.visible||!close(p,f.pos,3.6-tier*.24))return false
         const x=f.pos.x-p.pos.x,z=f.pos.z-p.pos.z
         return (Math.hypot(x,z)<.85||x*Math.sin(p.face)+z*Math.cos(p.face)>.55*Math.hypot(x,z))&&
           clearReach(p,new Vec3(f.pos.x,.66,f.pos.z))
       })
       if(!fire)continue
       const jet=jets[p.slot]
       aim.set(fire.pos.x,.65,fire.pos.z).sub(p.pos)
       jet.visible=true;jet.scale.y=aim.length()
       jet.position.copy(p.pos).addScaledVector(aim,.5)
       jet.quaternion.setFromUnitVectors(up,aim.normalize())
       fire.progress+=dt/(1+.08*tier)
       if(fire.progress>=.65){
         score(fire);resource.set(p,resource.get(p)-1)
         sound('water',.35,1.35,p.pan)
       }
     }
     pins.slice(0,3).forEach((pin,i)=>pin.model.children[1].scale.y=(1.03+.13*Math.sin(time*13+i))*(1-pin.progress))
   }else if(id==='hoops'){
     for(const [i,pin] of pins.entries()){
       if(pin.done||!pin.model.visible)continue
       const hoop=pin.model.children[1]
       hoop.rotation.y=time*.83
       const size=1-.05*tier
       hoop.scale.setScalar(size)
       hoop.position.y=3.2+i*.68+tier*.08*Math.sin(time*2.7+i)
       if(players.some(p=>Math.hypot(p.pos.x-pin.pos.x,p.pos.y-hoop.position.y,p.pos.z-pin.pos.z)<1.32*size))score(pin)
     }
   }else if(id==='dash'){
     limit=Math.ceil(baseLimit*(1-.07*tier))
     if(count)clock+=dt
     const pin=pins[count]
     pin.model.scale.x=1-.061*tier
     if(pin.model.visible&&players.some(p=>close(p,pin.pos,1.65*pin.model.scale.x)))score(pin)
   }else{
     const pin=pins[count]
     pin.model.children[0].scale.setScalar(1.4-tier*.09)
     if(pin.model.visible&&balls.some(({b})=>b.world&&b.position.y>.1&&b.position.y<2.8&&
       Math.hypot(b.position.x-pin.pos.x,b.position.z-pin.pos.z)<2.05-.13*tier&&b.velocity.length()>1.4+.46*tier&&
       !players.some(p=>p.limbs.some(l=>l.item===b))))score(pin)
   }
   if(count===goal){
     const bonus=id==='dash'&&clock<=limit?15:0
     coins+=pay+bonus;done++
     const rewards=award(players,pay+bonus,id)
     next()
     announce(name+'  +'+payRange(rewards)+' coins · Next up, '+offer.name)
     sound('bell',.45,1.65)
   }else highlight()
 }
 function task(){
   if(idle())return 'Rebuild area to continue'
   const {id}=offer
   if(id==='ducks')return (guide===pins[3]?'Lead ducks home':'Find ducklings')+' '+count+'/3'
   if(id==='fire')return (guide===pins[3]?'Fill at blue hydrant':'Face a fire')+' '+count+'/3'
   if(id==='hoops')return 'Jump into hoops '+count+'/3'
   if(id==='ball')return 'Hit pins with a ball '+count+'/2'
   return 'Run to gate '+(count+1)+'/5 · '+(clock>limit?'Finish!':Math.ceil(limit-clock)+'s')
 }
 function idle(){return !guide?.model.visible}
 function radar(dot){
   if(paused)return
   for(const pin of pins)if(pin.model.visible&&!pin.done){
     dot(pin.pos,1.98,'#502687')
     dot(pin.pos,1.4,pin===pins[3]&&offer.id==='fire'?'#38f1ff':'#ff82b7')
   }
   if(offer.id==='ball')for(const {b} of balls)if(b.world)dot(b.position,1.4,'#fff')
 }
 return {reset,next,toggle,update,radar,pins,resource,
   pay(players){return payRange(players.map(p=>offer.pay+p.profile.bonus(offer.id)))},
   damage(){dirty=true},
   get active(){return !paused},
   get target(){return !idle()?guide.pos:null},
   get offer(){return offer},get district(){return route[0]},
   get task(){return task()},get coins(){return coins},get done(){return done},
   get count(){return count},get limit(){return limit}}
}
