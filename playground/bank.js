import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

// A small walk-up branch west of Market. Its fixtures use the same
// support, damage, repair and reset paths as the rest of the city.
export function bankHeist({root,site,world,body,group,box,cyl,egg,mesh,award,law,getProps}){
 const x=-27,z=-15
 const navy=0x193b5a,cream=0xfff2c9,gold=0xffbd25,mint=0x28c5a1,red=0xff4235
 function fixture(name,a,y,b,w,h,d,material='stone',hp=6,base){
   const g=group(root,x+a,y,z+b)
   const part=site.add(name,body(0,x+a,y,z+b,w,h,d),g,material,hp)
   site.support(part,base)
   return part
 }
 function token(g,a,y,b,r){
   cyl(g,gold,a,y,b,r,.086).rotation.x=Math.PI/2
   box(g,cream,a,y,b+.051,r*.36,r*1.36,.063)
 }
 for(let i=-1;i<=1;i++){
   const back=fixture('bank masonry',i*2.08,1.66,-2.16,2.08,3.32,.32)
   box(back.g,navy,0,0,0,2.08,3.32,.32)
   for(let j=0;j<5;j++)box(back.g,0x236081,0,j*.63-1.28,.165,2.02,.58,.033)
 }
 const columns=[]
 for(const s of [-1,1]){
   for(const b of [-1.04,.94]){
     const rail=fixture('bank railing',s*3.03,.47,b,.37,.94,2)
     box(rail.g,mint,0,-.025,0,.37,.85,2)
     box(rail.g,cream,0,.46,0,.44,.12,2)
   }
   const column=fixture('bank column',s*2.86,1.66,-1.7,.58,3.32,.58)
   columns.push(column)
   cyl(column.g,cream,0,0,0,.32,3.28)
   for(const s of [-1,1])cyl(column.g,gold,0,s*1.45,0,.42,.29)
 }
 const sign=fixture('bank sign',0,3.86,-1.73,6.53,1.08,.72,'metal',6,columns[0])
 sign.supports=columns;site.support(sign,columns[1])
 box(sign.g,mint,0,0,0,6.53,1.08,.72,.12)
 const board=document.createElement('canvas'),ctx=board.getContext('2d')
 board.width=640;board.height=128
 ctx.fillStyle='#153754';ctx.fillRect(0,0,640,128);ctx.fillStyle='#fff5cf'
 ctx.font='900 95px sans-serif';ctx.textAlign='center';ctx.fillText('BAY BANK',320,100)
 const map=new T.CanvasTexture(board);map.colorSpace=T.SRGBColorSpace
 const label=new T.Mesh(new T.PlaneGeometry(4.44,.89),new T.MeshBasicMaterial({map}))
 label.position.z=.37;sign.g.add(label)
 for(const s of [-1,1])token(sign.g,s*2.71,0,.415,.39)
 // A glass awning shields the crew from the patrol beam without hiding
 // the dial from an elevated camera. Breaking its column removes the pane.
 const glass=new T.MeshStandardMaterial({color:0x5feacc,transparent:true,opacity:.18,depthWrite:false})
 for(let i=-1;i<=1;i++){
   const pane=fixture('bank skylight',i*2.15,3.17,.04,2.15,.12,3.52,'metal',4,i<0?columns[0]:i>0?columns[1]:sign)
   const top=new T.Mesh(new T.BoxGeometry(2.14,.11,3.52),glass)
   pane.g.add(top)
   box(pane.g,navy,0,0,1.71,2.15,.12,.095)
   if(i)box(pane.g,gold,i*1.03,0,0,.088,.14,3.55)
 }
 const vault=fixture('vault',0,1.26,-1.22,2.42,2.52,1.5,'metal',12)
 box(vault.g,navy,0,0,0,2.42,2.52,1.5,.13)
 box(vault.g,0x061d37,0,0,.75,2.07,2.13,.07)
 for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)
   box(vault.g,gold,i*.61,j*.34-.76,.81,.56,.27,.11,.041)
 const shutter=group(vault.g)
 box(shutter,0x819bb0,0,0,.87,2.18,2.23,.16,.08)
 cyl(shutter,navy,0,0,.98,.95,.15).rotation.x=Math.PI/2
 const arc=new T.Mesh(new T.RingGeometry(.54,.87,32,1,Math.PI*.25,Math.PI*.5),
   new T.MeshBasicMaterial({color:0x42ff87}))
 arc.position.z=1.071;shutter.add(arc)
 const dial=group(shutter,0,0,1.11)
 box(dial,cream,0,.38,0,.117,.88,.094)
 token(dial,0,0,.07,.224)
 const latches=[-1,1].map(s=>egg(shutter,gold,s*.83,-.92,1,.104))
 function station(s,c){
   const t=fixture(s<0?'bank alarm':'bank radio',s*2.14,.67,1.05,.84,1.34,.83,'metal',6)
   box(t.g,navy,0,0,0,.84,1.34,.83,.08)
   box(t.g,c,0,.21,.426,.62,.48,.06)
   for(let i=-1;i<2;i++)box(t.g,cream,i*.19,-.17,.43,.12,.1,.047)
   cyl(t.g,c,0,.75,0,.21,.18)
   return t
 }
 const alarm=station(-1,red),lookout=station(1,mint)
 const pickup={x,z:z+.67}
 const drop={x:-21,y:.09,z:33}
 const route=group(root)
 const circle=mesh(route,new T.RingGeometry(1.05,1.28,44),gold,0,0,0)
 circle.rotation.x=-Math.PI/2
 const arrow=mesh(route,new T.ConeGeometry(.31,.53,5),gold,0,2.98,0)
 arrow.rotation.z=Math.PI
 const cash=group(root)
 box(cash,0x12916c,0,0,0,.91,.77,.7,.13)
 box(cash,mint,0,.23,0,.93,.27,.72,.08)
 box(cash,navy,0,.42,0,.47,.16,.15)
 for(const s of [-1,1]){
   box(cash,gold,s*.31,0,0,.086,.79,.716)
   const side=group(cash);side.rotation.y=s<0?Math.PI:0
   token(side,0,0,.38,.204)
 }
 // It only enters the shared prop list while there is cash to carry.
 // It cannot auto-respawn, be recycled or generate money on destruction.
 const b=new C.Body({mass:1.28,shape:new C.Box(new C.Vec3(.46,.395,.36))})
 const bag={b,g:cash,...pickup}
 let phase,clock,seconds,locks,helper,next,team=[],carrier
 const reported=new Set()
 const inside=p=>!p.car&&!p.disabled&&!p.captive&&!p.holder&&!p.out&&!law.jailed(p)
 const holding=p=>p.limbs.some(hand=>hand.item===b)
 const near=(p,t)=>t.hp&&p.pos.distanceTo(t.bodies[0].position)<2.06&&clearReach(p,t.bodies[0].position,t.bodies[0])
 const open=()=>Math.cos(dial.rotation.z)>=Math.SQRT1_2
 const point=()=>phase==='alarm'?alarm.g.position:phase==='vault'?vault.g.position:
   phase==='cash'?carrier?drop:b.position:null
 function reset(){
   for(const p of team)if(holding(p))p.releaseProps()
   const props=getProps(),i=props.indexOf(bag)
   if(i>=0)props.splice(i,1)
   if(b.world)world.removeBody(b)
   cash.visible=route.visible=false
   shutter.position.y=0;shutter.scale.y=1
   dial.rotation.z=Math.PI
   for(const l of latches)l.visible=true
   phase=helper=carrier=null;team=[];reported.clear()
   drop.x=-21;drop.z=33
   clock=next=locks=0;seconds=120
 }
 function start(players,announce){
   if(phase)return false
   if(!players.some(p=>!law.jailed(p))||!vault.hp||!alarm.hp||!site.at(pickup.x,pickup.z)?.hp){
     announce('Bank unavailable · Check the branch and crew')
     return false
   }
   reset();phase='alarm';team=players
   announce('Bay Bank · Cut the red alarm west of Market')
   return true
 }
 function prompt(p){
   if(!phase||!inside(p))return ''
   if(phase==='alarm')return near(p,alarm)?'Cut alarm':''
   if(!helper&&near(p,lookout))return 'Lookout · Add 20 s'
   if(phase==='vault'&&near(p,vault))return open()&&clock>=next?'Turn dial now!':'Wait for green'
   return ''
 }
 function use(p,fx,announce){
   if(!prompt(p))return false
   if(phase==='alarm'){
     law.report(p,1,'Bank alarm')
     phase='vault';seconds=95;clock=0
     announce('Vault · Stop the pointer in green twice. The blue radio buys time.')
   }else if(!helper&&near(p,lookout)){
     helper=p;seconds+=20
     law.report(p,1,'Bank lookout')
     announce('Lookout on duty · +20 seconds')
   }else{
     if(clock<next)return true
     next=clock+.72
     if(!open()){
       seconds-=4;sound('thump',.38,.68)
       announce('Missed · −4 seconds. Wait for green.')
       return true
     }
     latches[locks++].visible=false
     if(locks===1)announce('One lock left · Catch the next green')
     else{
       law.report(p,2,'Vault opened')
       phase='cash'
       // Eject beside the locksmith, never inside a character or cargo.
       const lane=[0,-1.26,1.26].find(offset=>site.at(pickup.x+offset,pickup.z)?.hp&&!world.bodies.some(q=>{
         if(q.type===C.Body.STATIC)return false
         if(q.aabbNeedsUpdate)q.updateAABB()
         const {lowerBound:l,upperBound:u}=q.aabb
         return u.x>pickup.x+offset-.52&&l.x<pickup.x+offset+.52&&u.y>.81&&l.y<1.88&&u.z>pickup.z-.42&&l.z<pickup.z+.42
       }))
       b.position.set(pickup.x+(lane||0),lane==null?2.67:1.36,pickup.z)
       b.velocity.set(0,lane==null?0:1.3,1.23);b.angularVelocity.setZero();b.quaternion.set(0,0,0,1)
       b.collisionFilterMask=-1;b.aabbNeedsUpdate=true;b.wakeUp()
       b.cooldown=bag.bumpWait=0
       cash.position.copy(b.position);cash.visible=true
       world.addBody(b);getProps().push(bag)
       announce('Grab the green bag · Carry it to West Dock')
     }
   }
   sound('bell',.32,1.29,p.pan);fx.burst(p.pos,'wind',.62)
   return true
 }
 function update(dt,players,fx,announce){
   if(!phase)return
   team=players;clock+=dt;seconds-=dt
   if(seconds<=0||players.every(p=>law.jailed(p))||phase!=='cash'&&(!vault.hp||!alarm.hp||!site.at(pickup.x,pickup.z)?.hp)){
     announce('Heist over · No payout');reset();return
   }
   if(phase==='vault')dial.rotation.z+=dt*(locks?2.45:1.85)
   if(phase==='cash'){
     if(!site.at(drop.x,drop.z)?.hp){
       const safe=site.safe(-21,33)
       if(safe){drop.x=safe.x;drop.z=safe.z}
     }
     shutter.scale.y=Math.max(.08,shutter.scale.y-dt*1.84)
     shutter.position.y=(1-shutter.scale.y)*1.12
     for(const p of players)if(law.jailed(p)&&holding(p))p.releaseProps()
     carrier=players.find(p=>holding(p)&&!law.jailed(p))
     if(carrier&&!reported.has(carrier)){
       reported.add(carrier);law.report(carrier,3,'Cash carrier')
     }
     if(carrier&&b.position.distanceTo(drop)<2.56&&carrier.pos.distanceTo(drop)<2.83&&site.at(drop.x,drop.z)?.hp){
       const crew=players.filter(p=>!law.jailed(p))
       const rewards=award(crew,95,'bank')
       sound('bell',.49,1.23);fx.burst(b.position,'score',2)
       announce('Heist complete · +'+Math.min(...rewards)+' coins each')
       reset();return
     }
   }
   const v=point()
   route.visible=true;route.position.set(v.x,.092,v.z)
   circle.scale.setScalar(carrier?1.57:1)
   arrow.position.y=Math.max(2.94,(v.y||0)+1.62)+Math.sin(clock*4)*.12
 }
 function radar(c){
   if(!phase)return
   const v=point()
   c.fillStyle='#ffba12';c.strokeStyle='#14334a';c.lineWidth=.54
   c.beginPath();c.arc(v.x,v.z,2.46,0,2*Math.PI);c.fill();c.stroke()
 }
 reset()
 return {start,reset,update,prompt,use,radar,alarm,vault,lookout,bag,drop,
   get active(){return !!phase},get target(){return point()},
   get task(){
     if(!phase)return ''
     const task=phase==='alarm'?'Cut red alarm':phase==='vault'?'Vault '+locks+'/2 · '+(open()&&clock>=next?'Turn now!':'Wait for green'):
       carrier?'Carry bag to West Dock':'Grab green bag'
     return task+' · '+Math.ceil(seconds)+'s'
   }}
}
