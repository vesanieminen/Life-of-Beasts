import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'
import {rotation} from './harbor-jobs.js'
import {eastJobs,extraListings} from './east-jobs.js'
import {worksites} from './worksites.js'

// Longer contracts share a single objective across the couch. Activities
// can be abandoned from the board without resetting other jobs or wallets.
export const listings=[
 ['fish','Reel deal',35,'Pier','Cast at Center Pier. Reel when the bobber dives, then sell your catch at the fish stall.'],
 ['move','Sofa shuffle',65,'2 players','Take opposite handles on the coral sofa. Walk together to the beach house. Use Interact to let go.'],
 ['rescue','Fire brigade',60,'Fire engine','Drive to the flames. Aim with your camera, then press Use to spray. Sweep the hose across each fire.'],
 ['food','Pizza run',40,'Scooter','Stop at Market on the scooter. Follow the pizza order to the waiting customer. Arrive early for a tip.'],
 ['build','Crane crew',55,'West wharf','Load a crate with the forklift. Drop it in the gold ring by the crane. Step out and use the green console.'],
 ['pet','Lost pup',30,'Rescue','Find the wandering pup. Stay close and walk it back to its owner at Rescue.'],
 ['crash','Road rescue',35,'Breakdown','Look for a car with flashing lights. Help its driver, then clear the road by pushing the car onto the shoulder.'],
 ...extraListings
].map(([id,name,pay,tag,description])=>({id,name,pay,tag,description}))

const gold=0xffc526,white=0xfff9df,red=0xec4039,ink=0x203758,sea=0x00d3ba,orange=0xf59328
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const at=(p,point,r=2)=>p.pos.y>.1&&p.pos.y<2.24&&dist(p.pos,point)<r
const range=(start,end,v)=>{
 const dx=end.x-start.x,dz=end.z-start.z
 const u=T.MathUtils.clamp(((v.x-start.x)*dx+(v.z-start.z)*dz)/Math.max(.001,dx*dx+dz*dz),0,1)
 return Math.hypot(start.x+u*dx-v.x,start.z+u*dz-v.z)
}
const center={x:0,z:34},market={x:-19.5,z:-5.05},pizza={x:-15.3,z:-5.1},shelter={x:2,z:-6.6}

export function contracts(options){
 const {root,world,site,group,body,box,egg,cyl,mesh,cars,jobs}=options
 const works=worksites(options),extra=eastJobs(options)
 const expanded=id=>extraListings.some(row=>row[0]===id)
 const stage=group(root),marker=group(stage)
 const ring=mesh(marker,new T.RingGeometry(1.48,1.67,48),sea,0,.101,0)
 ring.rotation.x=-Math.PI/2;ring.material=new T.MeshBasicMaterial({color:sea})
 const flag=mesh(marker,new T.OctahedronGeometry(.42),sea,0,2.96,0)
 flag.material=ring.material;flag.scale.y=1.5
 function sign(parent,x,y,z,text,tint){
   const el=document.createElement('canvas');el.width=384;el.height=96
   const c=el.getContext('2d')
   c.fillStyle='#153352';c.beginPath();c.roundRect(1,1,382,94,22);c.fill()
   c.fillStyle=tint;c.font='900 53px sans-serif';c.textAlign='center';c.fillText(text,192,66,356)
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
   const badge=new T.Sprite(new T.SpriteMaterial({map}))
   parent.add(badge);badge.scale.set(2.85,.715,1);badge.position.set(x,y,z)
   return badge
 }
 const stall=group(root,market.x,0,-6.29)
 const fishStand=site.add('fish stall',body(0,market.x,.51,-6.29,1.75,1,1),stall,'wood',4)
 site.support(fishStand)
 box(stall,0x098baa,0,.49,0,1.72,.96,1,.05)
 box(stall,white,0,.94,0,1.84,.13,1.05)
 sign(stall,0,1.98,0,'FISH','#79ffe3')
 sign(fishStand.g,4.24,2.02,0,'PIZZA','#ffd05d')
 const species=[['Snapper',red,1],['Mackerel',0x269dd9,3],['Sunfish',gold,6],['Puffer',0x9c67ef,9]]
 function model(parent,color){
   const f=group(parent)
   egg(f,color,0,0,0,.29,.145,.105)
   egg(f,color,-.262,0,0,.104,.158,.061)
   egg(f,white,.142,.03,.073,.054);egg(f,ink,.155,.03,.106,.027)
   return f
 }
 const fishModels=[]
 for(const [i,[name,c]] of species.entries()){
   const f=model(stall,c);f.position.set(i%2?.389:-.39,1.12,i<2?.256:-.22)
   fishModels.push(model(stage,c))
 }
 const rod=group(stage),line=group(stage)
 cyl(rod,ink,0,1,0,.045,2,.017)
 cyl(rod,gold,0,.28,0,.066,.58);egg(rod,red,.09,.38,0,.122)
 const string=cyl(line,white,0,0,0,.014,1),float=group(line)
 egg(float,red,0,0,0,.199,.23,.199);cyl(float,white,0,.07,0,.21,.103)
 const ripple=mesh(line,new T.RingGeometry(.46,.51,22),white,0,-.897,0)
 ripple.rotation.x=-Math.PI/2
 const fishingSign=sign(line,0,0,0,'REEL!','#ffe359')
 function person(color){
   const g=group(stage)
   egg(g,color,0,.68,0,.34,.45,.31)
   egg(g,0xffbb5b,0,1.35,0,.458)
   for(const s of [-1,1]){
     egg(g,ink,s*.159,1.39,.42,.045)
     egg(g,ink,s*.159,.23,0,.125,.22,.146)
     egg(g,0xffbb5b,s*.338,.68,.11,.129,.229,.115)
   }
   box(g,ink,0,1.239,.45,.165,.027,.028)
   cyl(g,color,0,1.727,0,.367,.145,.319)
   return g
 }
 const customer=person(0x9c60f5),owner=person(0x32bc76),driver=person(gold)
 const patience=group(customer,0,2.24,0)
 box(patience,ink,0,0,0,1.66,.25,.07)
 const meter=box(patience,sea,0,0,.053,1.52,.149,.04)
 meter.material=meter.material.clone()
 const boxStack=group(stage)
 for(let i=0;i<3;i++){
   box(boxStack,white,0,i*.16,0,.74,.15,.78,.026)
   box(boxStack,red,0,i*.16+.049,0,.758,.042,.792)
 }
 cyl(boxStack,red,0,.4,0,.25,.022)
 const puppy=group(stage)
 egg(puppy,0xb96b32,0,.426,0,.335,.283,.424)
 egg(puppy,0xf6af59,0,.699,.244,.367)
 egg(puppy,white,0,.626,.55,.177,.14,.116)
 egg(puppy,ink,0,.697,.645,.069)
 for(const s of [-1,1]){
   egg(puppy,ink,s*.147,.766,.558,.046)
   egg(puppy,0x733727,s*.338,.845,.21,.132,.224,.117).rotation.z=s*.51
   for(const z of [-.22,.205])egg(puppy,white,s*.18,.18,z,.117,.172,.12)
 }
 const tail=egg(puppy,0x9a4926,0,.596,-.412,.083,.225,.087)
 const fires=Array.from({length:7},()=>{
   const g=group(stage)
   for(let i=-1;i<=1;i++){
     const flame=mesh(g,new T.ConeGeometry(.54,i?1.25:2.1,7),orange,i*.39,i?.69:1,0)
     flame.material=new T.MeshBasicMaterial({color:i?red:orange});flame.rotation.z=-i*.29
   }
   egg(g,gold,0,.51,.38,.38,.6,.339)
   const smoke=egg(g,0x687795,0,2.1,0,.42)
   return {g,smoke}
 })
 const wreck=group(stage)
 box(wreck,0x195d9a,0,.54,0,2.93,.97,1.53,.145)
 box(wreck,0x6dbbd3,0,1.19,0,1.66,.61,1.41,.135)
 box(wreck,white,0,1.53,0,1.69,.123,1.36,.055)
 for(const s of [-1,1])for(const v of [-1,1])egg(wreck,ink,s*.918,.372,v*.753,.358,.352,.165)
 const lamp=egg(wreck,gold,0,1.74,0,.165)
 lamp.material=new T.MeshBasicMaterial({color:gold})
 const push=sign(wreck,0,2.58,0,'HELP','#ffc639')
 const drawEvent=rotation(['pet','rescue','crash'])
 const restaurant=rotation([[-24,-24.95],[20,15],[-14,14.4],[25,-5],[9,-5]])
 const emergency=rotation([[-10,-2],[25,1.7],[9,-19.2],[-25,-19]])
 // Keep the entire wandering radius outside the Central bus queue.
 const dogRoute=rotation([[9.6,-7.55],[-10,-5],[3.1,5.9],[-8,4.35]])
 const breakdown=rotation([[-13,1.37],[22,1.48],[-10,-22.3]])
 const fish=rotation(species)
 let active,crew=[],level,elapsed,state={},task='',target,offer,wait,wasActive
 const scenes=[puppy,owner,driver,wreck,customer,boxStack,rod,line,...fishModels,...fires.map(f=>f.g)]
 const select=(name,point)=>{task=name;target=point}
 const isDriver=(p,kind)=>p.car?.driver===p&&p.car.kind===kind
 function off(){
   extra.off?.()
   if(wasActive&&!jobs.active)jobs.toggle()
   wasActive=false
   if(state.angler)leave(state.angler)
   offer=null;wait=45+Math.random()*30
   works.release();works.unhook();state={};active=null;target=null;task=''
   stage.visible=false;for(const m of scenes)m.visible=false
 }
 function reset(){
   off();works.reset()
 }
 reset()
 function start(id,players,incoming=false){
   const choice=listings.find(o=>o.id===id)
   if(!choice||id==='move'&&players.length<2)return false
   const accept=offer?.id===id&&!incoming
   if(!accept)off()
   crew=players
   if(incoming)offer=choice
   else{
     offer=null;active=choice;wasActive=jobs.active
     if(wasActive)jobs.toggle()
   }
   elapsed=0;stage.visible=true
   level=Math.min(...players.map(p=>p.profile.level(id)))
   if(accept)return true
   const s=state
   if(expanded(id))extra.start(id,players,level,s,select)
   else if(id==='move'){
     works.restoreSofa();select('Lift both sofa ends',works.seat.position)
   }else if(id==='build'){
     works.resetBuild();select('Stage a crate at the crane',works.pad)
   }else if(id==='fish'){
     Object.assign(s,{catch:[],value:0,goal:1+Math.floor(level/2)})
     select('Cast from Center Pier',center)
   }else if(id==='food'){
     const [x,z]=restaurant()
     customer.visible=true;customer.position.set(x,.04,z)
     s.destination={x,z};s.remaining=26-2*level
     select('Ride scooter to Market',pizza)
   }else if(id==='rescue'){
     const [x,z]=emergency()
     s.total=2+level;s.out=0
     for(const [i,f] of fires.entries()){
       f.g.position.set(x+(i%3-1)*1.95,0,z+Math.floor(i/3)*1.64)
       f.hp=.32+level*.06;f.g.visible=i<s.total
     }
     select('Get the fire engine',fires[0].g.position)
   }else if(id==='pet'){
     const [x,z]=dogRoute()
     s.start={x,z};puppy.visible=owner.visible=true;puppy.position.set(x,0,z)
     owner.position.set(shelter.x,0,shelter.z);select('Find the pup',puppy.position)
   }else{
     const [x,z]=breakdown()
     driver.visible=wreck.visible=push.visible=true
     wreck.position.set(x,0,z);driver.position.set(x+2,0,z+.86)
     s.destination={x,z:z>0?4.7:-25.1}
     select('Help the driver',driver.position)
   }
   return true
 }
 function leave(p){
   works.letGo(p);extra.leave?.(p);options.east.leave?.(p)
   if(p===state.angler){state.angler=null;p.fishing=null;rod.visible=line.visible=false}
   if(state.leader===p)state.leader=null
   if(state.rider===p){state.rider=null;boxStack.visible=false}
 }
 function pay(fx,announce,extra=0){
   const {id,name,pay}=active,amount=pay+extra
   const rewards=crew.map(p=>p.profile.earn(amount,id))
   fx.burst({x:target.x,y:target.y||.92,z:target.z},'score',1.25)
   const min=Math.min(...rewards),max=Math.max(...rewards)
   sound('bell',.48,1.33);announce(name+' · +'+min+(max>min?'–'+max:'')+' coins')
   off();wait=42+Math.random()*35
 }
 function prompt(p,fx,announce){
   if(active&&expanded(active.id))return extra.prompt?.(p,fx,announce)
   if(p.disabled||p.holder||p.captive||p.out)return
   if(offer&&at(p,target,2.86))return {label:'Join '+offer.name,use:()=>start(offer.id,crew)}
   if(!active)return
   const {id}=active,s=state
   if(id==='move')return works.carryPrompt(p)
   if(id==='build')return works.buildPrompt(p,crew)
   if(id==='fish'){
     if(s.catch.length>=s.goal&&at(p,market,2.4)&&fishStand.hp)return {
       label:'Sell catch',use:()=>pay(fx,announce,s.value)}
     if(!at(p,center,2.06)||s.catch.length>=s.goal||p.limbs.some(l=>l.item))return
     if(!s.angler)return {label:'Cast rod',use(){
       s.angler=p;p.fishing=rod.position;s.bite=elapsed+1.6+Math.random()*2.2
       rod.visible=line.visible=true;sound('swish',.36)
     }}
     if(s.angler!==p)return
     return {label:elapsed>=s.bite?'Reel now!':'Wait for bite',use(){
       leave(p)
       if(elapsed<s.bite)return announce('Too soon · Cast again')
       const f=fish();s.catch.push(f);s.value+=f[2]
       announce(f[0]+'!  '+s.catch.length+'/'+s.goal+' caught')
       fx.burst(float.position,'splash',.64);sound('bell',.28,1.6)
     }}
   }
   if(id==='crash'&&!s.helped&&at(p,driver.position,1.92))return {label:'Help driver',use(){
     s.helped=true;push.visible=false;sound('bell',.24)
   }}
 }
 function angling(s,announce){
   if(s.catch.length>=s.goal){
     select(fishStand.hp?'Sell fish at Market':'Repair the fish stall',market)
     const f=fishModels[species.indexOf(s.catch.at(-1))]
     f.visible=true;f.position.copy(crew[0].pos);f.position.y+=1.69;f.rotation.y=elapsed*3
   }else if(s.angler){
     const p=s.angler
     if(!at(p,center,2.25)||p.disabled||p.holder||elapsed>s.bite+1.65-level*.15){
       leave(p);announce('It got away · Cast again');return
     }
     const bite=elapsed>=s.bite
     select(bite?'Reel now!':'Watch the float',center)
     const a=p.face
     rod.position.set(p.pos.x+.34*Math.cos(a)+.39*Math.sin(a),p.pos.y+.105,p.pos.z-.34*Math.sin(a)+.39*Math.cos(a))
     rod.rotation.x=.93
     float.position.set(.5,(bite?-1.03:-.74)+.061*Math.sin(elapsed*8),37.86)
     const tip=rod.localToWorld(new T.Vector3(0,2,0))
     string.position.lerpVectors(tip,float.position,.5);string.scale.y=tip.distanceTo(float.position)
     string.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tip.sub(float.position).normalize())
     ripple.position.set(.5,-.88,37.86);ripple.scale.setScalar(bite?1.6:.8)
     fishingSign.position.copy(float.position);fishingSign.position.y=.79;fishingSign.visible=bite
     if(bite&&!s.rang){s.rang=true;sound('pop',.36,1.58)}
   }else{s.rang=false;select('Cast at Center Pier '+s.catch.length+'/'+s.goal,center)}
 }
 function update(players,dt,fx,announce){
   crew=players
   if(!active&&!offer){
     if((wait-=dt)>0)return
     start(drawEvent(),players,true)
     announce(offer.name+' · Red dot on map or open Contracts')
   }
   elapsed+=dt
   if(offer&&elapsed>55)return off()
   const {id}=active||offer,s=state
   if(expanded(id)){
     extra.update(players,dt,fx,announce,select,amount=>pay(fx,announce,amount))
     if(!active)return
   }
   if(id==='fish')angling(s,announce)
   if(id==='move'){
     if(!works.couch.hp||works.seat.position.y< -1.05){
       works.release();select('Rebuild or restart this move',works.home);return
     }
     if(works.carry(players,level))return pay(fx,announce)
     const n=works.movers.size
     select(n===2?'Walk together to the ring':players.length<2?'Join P2 to lift':'Lift the sofa '+n+'/2',n===2?works.delivery:works.seat.position)
   }
   if(id==='build'){
     const job=works.build(dt,level,fx)
     if(job.complete)return pay(fx,announce)
     select(job.text,job.target)
   }
   if(id==='food'){
     const rider=players.find(p=>isDriver(p,'scooter')),car=cars.fleet.find(c=>c.kind==='scooter')
     const stopped=rider&&rider.car.b.velocity.length()<2.45
     if(!s.rider){
       if(!rider)select('Get the scooter',car?.b.position||pizza)
       else select('Stop by the pizza sign',pizza)
       if(stopped&&at(rider,pizza,2.94)){
         s.rider=rider;boxStack.visible=true;sound('bell',.23,1.4)
       }
     }else{
       if(s.rider!==rider){leave(s.rider);return}
       s.remaining=Math.max(0,s.remaining-dt)
       boxStack.position.copy(rider.pos);boxStack.position.y+=1.37
       meter.scale.x=Math.max(.02,s.remaining/(26-level*2))
       meter.material.color.setHex(s.remaining>8?sea:red)
       customer.position.y=.04+Math.abs(Math.sin(elapsed*6))*(s.remaining>8?.06:.28)
       const dx=rider.pos.x-s.destination.x,dz=rider.pos.z-s.destination.z
       customer.rotation.y=Math.atan2(dx,dz)
       select('Stop for pizza drop · '+(s.remaining?Math.ceil(s.remaining)+'s':'No tip'),s.destination)
       if(stopped&&at(rider,s.destination,2.94))return pay(fx,announce,s.remaining>0?15:0)
     }
   }
   if(id==='rescue'){
     const car=cars.fleet.find(c=>c.kind==='fire')
     for(const [i,f] of fires.entries())if(f.g.visible){
       const v=f.g.position
       f.g.scale.y=1+.1*Math.sin(elapsed*9+i)
       f.smoke.position.y=2.24+(elapsed*.84+i*.29)%1.2
       f.smoke.position.x=Math.sin(elapsed*4+i)*.37
       if(active&&car?.spray&&range(car.spray.start,car.spray.end,v)<1.76&&(f.hp-=dt)<=0){
         f.g.visible=false;s.out++;fx.burst(v,'wind',1.14);sound('water',.35)
       }
     }
     if(s.out===s.total)return pay(fx,announce)
     const focus=fires.find(f=>f.g.visible).g.position
     if(offer)select('Fire!',focus)
     else if(!car?.driver)select('Get fire engine',car?.b.position||focus)
     else select('Aim and spray '+s.out+'/'+s.total,focus)
   }
   if(id==='pet'){
     const v=puppy.position
     if(active&&!s.leader)s.leader=players.find(p=>!p.disabled&&at(p,v,1.87)&&clearReach(p,new Vec3(v.x,.63,v.z)))
     if(s.leader&&(s.leader.car||dist(s.leader.pos,v)>6)){s.leader=null;s.start={x:v.x,z:v.z}}
     const aim=s.leader?.pos||{x:s.start.x+1.36*Math.sin(elapsed),z:s.start.z+.76*Math.sin(elapsed*.67)}
     const dx=aim.x-v.x,dz=aim.z-v.z,d=Math.hypot(dx,dz)
     const scale=Math.min(1,dt*(s.leader?6-level*.31:1.55)/Math.max(.01,d))
     if(d>(s.leader?.97:.1)){
       v.x+=dx*scale;v.z+=dz*scale;puppy.rotation.y=Math.atan2(dx,dz)
     }
     v.y=.05+.12*Math.abs(Math.sin(elapsed*9));tail.rotation.z=.62*Math.sin(elapsed*11)
     select(s.leader?'Lead pup to Rescue':'Find the lost pup',s.leader?shelter:v)
     if(s.leader&&dist(v,shelter)<2.13)return pay(fx,announce)
   }
   if(id==='crash'){
     const v=wreck.position
     lamp.material.color.setHex(Math.floor(elapsed*4)%2?red:gold)
     if(s.helped){
       const dir=Math.sign(s.destination.z-v.z)
       const helpers=players.filter(p=>!p.disabled&&at(p,v,2.24)&&(p.pos.z-v.z)*dir<-.35)
       if(helpers.length){
         v.z+=dir*dt*(1.72-.16*level)*helpers.length
         driver.position.z=v.z+dir*.42
       }
       select('Push from behind to ring',s.destination)
       if(dist(v,s.destination)<.63)return pay(fx,announce)
     }
   }
   ring.material.color.setHex(offer?0xff594b:sea)
   marker.position.set(target.x,0,target.z)
   flag.rotation.y=elapsed*2;flag.position.y=3.12+.21*Math.sin(elapsed*4)
 }
 function pose(){works.pose()}
 return {start,off,reset,update,prompt,pose,leave,works,extra,puppy,driver,fires,
   get state(){return state},get active(){return active},get target(){return active?target:null},get incident(){return offer?target:null},get task(){return task},
   get offer(){return offer},get level(){return level}}
}
