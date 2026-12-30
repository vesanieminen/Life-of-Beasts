import {pave} from './pavement.js'
import {Body} from 'cannon-es'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

const navy=0x1d3653,white=0xfff8da,blue=0x218dd0,red=0xf34b36,
  gold=0xffb521,sea=0x00a79a,steel=0x8097aa,glass=0x58bee1

// Flush gangways and segmented decks let players, dropped equipment and
// deliveries use the same physical route in both directions.
export function port({root,site,group,body,box,block,solid,ball,post,paint,sign,streets,buildings}){
 const ships=[]
 block(0xb1bec6,63,.00575,-102,50,.0095,24)
 for(let i=0;i<49;i++)block(i%2?navy:gold,38.5+i,.033,-113.79,.98,.061,.41)
 for(const x of [49,77]){
   for(const s of [-1,1])block(white,x+s*1.251,.039,-108.95,.098,.029,9.3)
   for(let j=0;j<4;j++)for(const s of [-1,1])
     block(gold,x+s*.387,.049,-106-j*1.47,1.027,.023,.185,s*-.61)
 }
 const roads=[[62,-101.25,6.8,22.5],[63,-101,49,6]]
 streets.push(...roads)
 pave(roads,(x,z,w,d)=>block(0x67788c,x,.01925,z,w,.0175,d))
 for(let n=-6;n<=6;n++){
   if(Math.abs(n)>1)block(white,62+n*3.54,.047,-101,1.66,.018,.137)
   if(Math.abs(n)<4&&n)block(white,62,.047,-101+n*3,.127,.018,1.45)
 }
 for(const s of [-1,1]){
   block(gold,62+s*3.16,.045,-95,.121,.011,5.63)
   for(let i=0;i<2;i++)block(white,62+s*.441,.057,-96.8,1.29,.019,.174,-s*.691)
 }
 const colors=[red,blue,sea,0x7750bd,gold]
 function container(x,z,base,tint,support){
   const y=base+.931
   const part=solid('container',x,y,z,3.54,1.86,2.1,'metal',5,support)
   block(tint,x,y,z,3.528,1.841,2.082)
   for(const s of [-1,1]){
     for(let i=-4;i<=4;i++)block(tint,x+i*.362,y,z+s*1.058,.131,1.709,.068)
     for(const side of [-1,1]){
       block(navy,x,y+side*.866,z+s*1.051,3.54,.101,.078)
       block(white,x+s*1.78,y,z+side*.463,.06,1.669,.067)
     }
     block(white,x+.89,y+.457,z+s*1.11,1.096,.33,.043)
     block(navy,x+.89,y+.457,z+s*1.136,.776,.079,.03)
   }
   buildings.push({part,x,z,w:3.54,d:2.1,c:tint})
   return part
 }
 function stack(x,z,n,i,y=0,support){
   for(let j=0;j<n;j++)support=container(x,z,y+j*1.865,colors[(i+j)%colors.length],support)
 }
 for(const x of [42,46,50,73,77,81,85]){
   for(const z of [-96,-93])stack(x,z,1+(x-z)%3,(x-z)%5)
 }
 for(const x of [42,82])for(const z of [-106,-109])stack(x,z,2,x%5)
 // A customs arch stands clear of the north-south approach.
 const feet=[]
 for(const x of [57.9,66.1]){
   const leg=solid('gate',x,2.38,-97.84,.49,4.76,.49,'metal',5)
   feet.push(leg)
   post(navy,x,2.38,-97.84,.24,4.76)
   for(let i=0;i<5;i++)post(gold,x,.28+i*.54,-97.84,.245,.31)
   ball(0xffdf83,x,5.01,-97.84,.263)
 }
 const arch=solid('port sign',62,4.6,-97.84,8.2,1.327,.316,'metal',4,false)
 arch.supports=feet
 for(const leg of feet)site.support(arch,leg)
 block(gold,62,4.6,-97.84,8.2,1.32,.316)
 sign('CONTAINER PORT',62,4.6,-97.67,6.09,navy)
 paint(null)

 function ship(x,dir,tint,name){
   const deck=[]
   // Each slab floats independently, like the wooden dock panels.
   for(let j=-1;j<=1;j++)for(let i=-3;i<=3;i++){
     const a=x+i*3*dir,z=-121+j*3
     const w=i===3&&j?1.27:3,u=a-(3-w)*.5*dir
     const base=solid('dock',u,-.636,z,w,1.55,3,'metal',8,false)
     deck.push(base)
     block(tint,u,-.8275,z,w,1.165,3)
     block(navy,u,-.12175,z,w,.2465,3)
     block(0xd5c8ae,u,.07,z,w-.016,.137,2.98)
     buildings.push({part:base,x:u,z,w,d:3,c:tint})
     if(j){
       block(white,u,.158,z+j*1.348,w,.041,.14)
       if(i!==0)for(const s of [-1,1])post(navy,u+w*.31*s,.335,z+j*1.34,.073,.388)
     }
     if(j===0&&i===3){
       post(navy,a,.643,z,.065,1.03)
       block(tint,a-.4*dir,.987,z,.84,.507,.064)
     }
   }
   const gangway=solid('gangway',x,-.028,-115.26,2.94,.229,2.52,'metal',5,site.at(x,-113.67))
   block(steel,x,-.028,-115.26,2.94,.229,2.52)
   for(let i=-3;i<=3;i++)block(white,x,.094,-115.26+i*.341,2.22,.026,.072)
   for(const s of [-1,1]){
     const a=x+s*1.424
     for(const dz of [-1,0,1])post(navy,a,.533,-115.26+dz,.052,.87)
     block(gold,a,.977,-115.26,.093,.092,2.52)
     solid('mooring',x+s*1.95,.36,-113.38,.47,.72,.48,'metal',3)
     post(navy,x+s*1.95,.311,-113.38,.241,.624)
     post(gold,x+s*1.95,.684,-113.38,.346,.161)
   }
   const rear=x-dir*7.32
   const cabin=solid('wheelhouse',rear,1.52,-121,3.49,2.76,6.69,'metal',6,deck[8])
   block(white,rear,1.52,-121,3.49,2.76,6.69)
   block(tint,rear,.49,-121,3.528,.71,6.732)
   block(navy,rear,2.173,-121,3.528,.841,6.732)
   for(const s of [-1,1]){
     for(let i=-2;i<=2;i++)block(glass,rear+1.79*s,2.173,-121+i*1.232,.057,.669,.993)
     for(let i=-1;i<=1;i++)block(glass,rear+i*1.031,2.173,-121+s*3.39,.859,.669,.066)
   }
   sign(name,rear,1.269,-117.618,3.048,tint)
   const top=solid('bridge',rear,3.581,-121,3.77,1.36,5.473,'metal',5,cabin)
   block(white,rear,3.581,-121,3.77,1.36,5.473)
   block(navy,rear,3.739,-121,3.81,.613,5.518)
   block(tint,rear,4.329,-121,4.231,.184,5.903)
   post(white,rear,5.4,-121,.088,2.01)
   for(const side of [-1,1]){
     const b=-121+1.69*side
     post(red,rear,5.05,b,.458,1.42);post(navy,rear,5.744,b,.482,.343)
     post(white,rear,5.164,b,.469,.245)
     block(white,rear,5.78+side*.28,-121,.15,.134,1.551)
   }
   ball(0xffe379,rear,6.51,-121,.18)
   stack(x-dir*3.33,-123.64,2,2,.14,deck[2])
   stack(x+dir*1.24,-123.64,1,1,.14,deck[3])
   stack(x+dir*5.31,-123.64,2,0,.14,deck[5])
   stack(x-dir*3.31,-118.4,1,3,.14,deck[16])
   if(dir<0)stack(x+dir*5.31,-120.46,2,4,.14,deck[12])
   paint(null)
   ships.push({name,x,z:-121,deck,gangway,cabin})
 }
 ship(49,1,blue,'MARLIN')
 ship(77,-1,red,'KELP')
 const tower=solid('crane mast',57.31,4.3,-111.93,1.6,8.6,1.6,'metal',8)
 for(const i of [-1,1])for(const j of [-1,1])post(gold,57.31+i*.66,4.3,-111.93+j*.66,.142,8.6)
 for(let i=0;i<7;i++)block(i<2?navy:gold,57.31,.367+i*1.329,-111.93,1.586,.177,1.58)
 block(navy,57.31,7.36,-111.93,2.267,1.868,2.58)
 block(glass,57.31,7.51,-111.93,2.298,1.186,2.611)
 const support=solid('crane bracket',55.67,8.48,-111.93,4.92,.59,1.693,'metal',7,tower)
 block(gold,55.67,8.48,-111.93,4.92,.59,1.693)
 const beam=solid('loading crane',54,8.537,-113.5,1.47,.878,18.79,'metal',6,support)
 block(gold,54,8.537,-113.5,1.47,.878,18.79)
 for(let i=-9;i<=9;i++)block(navy,54,8.56,-113.5+i,1.51,.676,.709)
 for(const z of [-122.45,-104.5])ball(0xffe379,54,9.24,z,.219)
 const control=solid('crane control',51,.731,-110,.95,1.462,.91,'metal',4)
 block(navy,51,.731,-110,.95,1.462,.91)
 block(gold,51,.77,-110,.969,.932,.929)
 post(white,51,1.49,-110,.314,.087);ball(sea,51,1.557,-110,.247,.147,.247)
 sign('CRANE',51,1.275,-109.511,1.197,navy)
 paint(null)
 for(const s of [-1,1]){
   block(gold,54+s*1.939,.043,-107,.13,.033,2.793)
   block(gold,54,.043,-107+s*1.35,3.748,.033,.112)
 }

 // The hoist drives a kinematic body. Players can ride on the freight;
 // wait for anyone underneath before lowering it into a berth.
 const g=group(root),b=body(0,54,.94,-107,3.52,1.86,2.1)
 b.type=Body.KINEMATIC;b.updateMassProperties()
 const part=site.support(site.add('crane load',b,g,'metal',6),beam)
 box(g,sea,0,0,0,3.52,1.86,2.1)
 for(const side of [-1,1]){
   for(let i=-4;i<=4;i++)box(g,sea,i*.378,0,side*1.056,.154,1.731,.09)
   box(g,white,0,0,side*1.106,1.588,.624,.047)
   box(g,sea,0,0,side*1.14,.258,.49,.032)
   box(g,sea,0,0,side*1.14,.51,.245,.032)
 }
 const hook=group(root)
 beam.extras.push(hook)
 const lines=[]
 for(const s of [-1,1]){
   lines.push(box(hook,navy,s*.568,0,0,.061,1,.061))
   box(hook,gold,s*1.39,0,0,.258,.451,1.49)
 }
 box(hook,gold,0,0,0,3.27,.191,.69)
 const crane={control,beam,busy:false,aboard:false}
 const load={part,b,g}
 function sync(){
   const p=b.position
   g.position.copy(p)
   hook.position.set(p.x,p.y+1.022,p.z)
   for(const l of lines){
     l.scale.y=8.197-hook.position.y
     l.position.y=l.scale.y/2
   }
 }
 function reset(){
   Object.assign(crane,{busy:false,aboard:false,step:0,blocked:false})
   b.position.set(54,.94,-107);b.velocity.setZero();b.aabbNeedsUpdate=true;sync()
 }
 function interaction(p){
   if(!control.hp||!beam.hp||!part.hp||p.disabled||p.holder||p.captive||p.pos.distanceTo(control.g.position)>2.24||
     !clearReach(p,control.bodies[0].position,control.bodies[0]))return
   return {label:crane.busy?'Crane moving':crane.aboard?'Unload ship':'Load ship',use(){
     if(crane.busy)return
     crane.busy=true;crane.step=0
     sound('bell',.43,1.09,p.pan)
   }}
 }
 function update(players,dt,fx,announce){
   sync()
   if(!part.hp||!beam.hp){crane.busy=false;b.velocity.setZero();return}
   if(!crane.busy)return
   const {y,z}=b.position
   const end=crane.aboard?-107:-120
   const drop=crane.aboard?.94:1.079
   const dz=crane.step===1?end-z:0,dy=crane.step===0?5.1-y:crane.step===2?drop-y:0
   if(crane.step===2&&players.some(p=>Math.abs(p.pos.x-54)<2.33&&Math.abs(p.pos.z-end)<1.76&&p.pos.y<y)){
     b.velocity.setZero()
     if(!crane.blocked)announce('Clear the landing pad')
     crane.blocked=true
     return
   }
   crane.blocked=false
   const distance=Math.hypot(dy,dz),speed=Math.min(1/dt,(crane.step===1?4.7:3.53)/(distance||1))
   b.velocity.set(0,dy*speed,dz*speed)
   if(distance>.001)return
   sound('clang',.29,.79)
   if(++crane.step<3)return
   b.velocity.setZero()
   crane.busy=false;crane.aboard=!crane.aboard
   fx.burst(b.position,'land',.84)
   announce(crane.aboard?'Marlin loaded':'Freight ashore')
 }
 reset()
 function radar(c){
   if(!control.hp||!beam.hp)return
   c.fillStyle='#192e52';c.fillRect(48.9,-112,4.2,4.2)
   c.fillStyle='#ffcb23';c.fillRect(49.5,-111.4,3,3)
   if(part.hp){c.fillStyle='#11dabc';c.fillRect(52.4,b.position.z-1,3.2,2)}
 }
 return {ships,crane,load,interaction,reset,update,radar}
}
