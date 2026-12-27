import * as T from 'three'
import {Vec3} from 'cannon-es'
import {batch} from './vehicles.js'
import {labels} from './routines.js'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const first=['Pip','Dot','Flor','Kit','Bea','Basil','Ivy','Ed','Tilly','Rue','Luna','Tess','Sunny','Mae','Robin','Jules','Hal','Ava','Ines','Remy','Lou','Hugo','Mina']
const last=['Reed','Bell','Lake','Lane','Burr','Tan','Vale']
const chat={
 piano:['I play along with the foghorns.','The cat likes the high keys best.'],
 'fish tank':['The little red one is Captain.','They all crowd in when I lift the lid.'],
 'potting bench':['I grew those from a single cutting!','The yellow ones turn to face the sun.'],
 easel:['I paint the bay from memory.','Can you spot the tiny island?'],
 'sewing desk':['I’ve been patching sails all morning.','I made this hat from an old sail.'],
 'record player':['That record came off a cargo ship.','The floorboards dance to this one.'],
 'model boat':['I built her out of driftwood.','She won the bathtub regatta!'],
 'writing desk':['I’m writing a mystery set on the pier.','The duck is my prime suspect.']
}
const welcome={
 piano:'Mind the sheet music. Cookies?', 'fish tank':'The fish have eaten. Your turn!',
 'potting bench':'Fresh mint from my garden. Come in!', easel:'Paint is still wet! Have a cookie.',
 'sewing desk':'Just finishing a hem. Stay for milk?', 'record player':'Let me put a record on. Cookies?',
 'model boat':'Come aboard! Milk and cookies?', 'writing desk':'Time for a writing break. Cookies?'
}
const inside=(p,h)=>Math.abs(p.pos.x-h.x)<h.w/2-.38&&Math.abs(p.pos.z-h.z)<h.d/2-.42&&p.pos.y>h.y+.18&&p.pos.y<h.y+3.12
const near=(p,h)=>Math.abs(p.pos.x-h.x)<h.w/2+12&&Math.abs(p.pos.z-h.z)<h.d/2+12
function tray({box,cyl,egg}){
 const g=new T.Group()
 cyl(g,0xfffcf0,.145,.028,0,.248,.055)
 for(let i=0;i<3;i++){
   const x=.145+.116*Math.cos(i*2.094),z=.116*Math.sin(i*2.094)
   cyl(g,0xd78b42,x,.084,z,.106,.064)
   for(let j=0;j<3;j++)egg(g,0x6a3c2b,x+.048*Math.cos(j*2.094),.12,z+.048*Math.sin(j*2.094),.019,.013,.019)
 }
 cyl(g,0xace2f9,-.24,.19,0,.124,.38,.147)
 cyl(g,0xfffdee,-.24,.179,0,.132,.346,.151)
 box(g,0xffffff,-.24,.21,.139,.11,.14,.012)
 batch(g)
 return g
}

// All addresses keep their own clock and hospitality state. Only instantiate
// a walker's meshes on the first approach, sharing geometry between homes.
export function households(district,venues,walker,hall){
 const {root,site,residences:{homes}}=district
 const label=labels(),treats=tray(district),models=[]
 const servers=hall.stock.filter(q=>q.service==='checkout')
 const shoppers=[-1,1].map((side,i)=>({side,id:4+i,name:i?'Gus':'Ada'}))
 let time=0
 function actor(h){
   const i=h.id%6
   if(!models[i]){
     const list=[]
     walker([],i,list)
     const w=list[0]
     w.g.removeFromParent()
     models[i]={g:w.g,legs:w.legs.map(m=>w.g.children.indexOf(m)),arms:w.arms.map(m=>w.g.children.indexOf(m))}
   }
   const m=models[i],g=m.g.clone()
   root.add(g)
   const sign=new T.Sprite(label(h.name))
   sign.position.y=2.11;sign.scale.set(2,.56,1);g.add(sign)
   return {g,sign,arms:m.arms.map(i=>g.children[i]),legs:m.legs.map(i=>g.children[i])}
 }
 for(const h of homes){
   const {x,z}=h.table.g.position
   h.name=first[h.id%first.length]+' '+last[Math.floor(h.id/first.length)]
   h.position=new Vec3();h.dish=new Vec3(x,h.top+.19,z)
   h.visits=[0,0,0,0]
   h.snacks=treats.clone()
   h.snacks.position.set(0,h.top-h.table.g.position.y,0)
   h.table.g.add(h.snacks)
 }
 function clear(h){
   h.served=h.greeting=h.absent=h.pouring=h.focus=0
   h.snacks.visible=false;h.preparing=false
 }
 function reset(){
   time=0
   for(const h of homes){
     clear(h);h.active=false
     if(h.actor)h.actor.g.visible=false
   }
   for(const q of [...servers,...shoppers])if(q.actor)q.actor.g.visible=false
 }
 reset()
 function pose(w,x,y,z,yaw,walking,wave,busy,beat){
   w.g.visible=true;w.g.position.set(x,y,z);w.g.rotation.y=yaw
   for(let i=0;i<2;i++){
     const a=walking?(i?1:-1)*Math.sin(beat*2)*.48:0
     w.legs[i].rotation.x=a
     w.arms[i].rotation.x=busy?-1.27+.18*Math.sin(beat+i):-a
     w.arms[i].rotation.z=(i?1:-1)*(wave&&i?2.36+.2*Math.sin(beat*2):.16)
   }
 }
 function update(players,dt){
   time+=dt
   const hour=(12+time/20)%24,night=hour<6||hour>21
   for(const h of homes){
     if(!players.some(p=>near(p,h))){
       if(h.active){clear(h);h.active=h.actor.g.visible=false}
       continue
     }
     const w=h.actor??=actor(h),v=h.position
     if(!h.active){v.set(h.x+h.path[1][0],h.y+.88,h.z+h.path[1][1]);h.active=true}
     const guest=players.find(p=>inside(p,h))
     if(guest)h.absent=0
     else if((h.absent+=dt)>5&&h.greeting)clear(h)
     if(!h.table.hp){h.snacks.visible=h.preparing=false;h.pouring=0}
     // Alternate between kitchen and work during the day, then read
     // at night. Guests can interrupt either activity.
     const i=Math.floor((time+h.id*17)/7)%h.path.length
     const [a,c,yaw]=h.preparing?h.place:night?h.path[1]:h.path[i]
     const dx=h.x+a-v.x,dz=h.z+c-v.z,d=Math.hypot(dx,dz)
     const moving=d>.04&&(h.preparing||!guest||h.focus<=0&&guest.pos.distanceTo(v)>2.35)
     h.focus=Math.max(0,h.focus-dt)
     if(moving){
       const f=Math.min(1,dt*(h.preparing?2.48:1.04)/d)
       v.x+=dx*f;v.z+=dz*f
     }
     // Ground-level holes and collapsed upper floors can't support a host.
     const ground=h.slab?h.slab(v.x,v.z)?.hp:Math.abs(site.height(v.x,v.z)-h.y)<.2
     if(!ground){w.g.visible=false;h.snacks.visible=h.preparing=false;continue}
     if(h.preparing&&!moving&&(h.pouring+=dt)>.62){
       h.preparing=false;h.snacks.visible=true;h.focus=6
       sound('bell',.23,1.3,0)
     }
     const look=guest&&!h.preparing
     const angle=moving?Math.atan2(dx,dz):look?Math.atan2(guest.pos.x-v.x,guest.pos.z-v.z):yaw
     const working=!moving&&(h.preparing||!guest&&!night&&i%2===0)
     pose(w,v.x,h.y+.05,v.z,angle,moving,look&&!h.greeting,working,time*4+h.id)
     w.sign.visible=!!guest
     if(guest){const width=Math.min(1.81,.77+guest.pos.distanceTo(v)*.23);w.sign.scale.set(width,width*.28,1)}
     if(!w.tray){
       w.tray=treats.clone();w.tray.position.set(0,.82,.39);w.g.add(w.tray)
       w.book=district.group(w.g,0,.83,.37)
       for(const s of [-1,1]){
         district.box(w.book,h.accent,s*.146,0,0,.31,.32,.052).rotation.y=-s*.32
         district.box(w.book,0xfff3d9,s*.146,.018,-.022,.27,.32,.046).rotation.y=-s*.32
       }
       batch(w.book)
     }
     w.tray.visible=h.preparing
     w.book.visible=!moving&&!guest&&!h.preparing&&night
     if(w.book.visible||w.tray.visible)for(const arm of w.arms)arm.rotation.x=-1.24
     if(w.tray.visible)w.tray.position.y=.79+.24*Math.min(1,h.pouring/.62)
   }
   const marketVisible=players.some(p=>near(p,hall))
   for(const [i,q] of servers.entries()){
     const {x,z}=q.part.g.position
     if(!q.part.hp||!marketVisible){
       if(q.actor)q.actor.g.visible=false
       continue
     }
     const w=q.actor??=actor({name:'Checkout '+(i+1),id:i+1})
     w.sign.visible=false
     pose(w,x-.23,hall.y+.05,z-1.11,0,false,false,true,time*4+i)
   }
   // Shoppers take the central aisle, step into a department to browse
   // and queue on the customer's side of a working till.
   for(const q of shoppers){
     if(!marketVisible){if(q.actor)q.actor.g.visible=false;continue}
     const w=q.actor??=actor(q),s=q.side
     if(!w.bag){
       w.sign.visible=false
       w.bag=district.group(w.g,.41,.54,.11)
       district.box(w.bag,0xe44938,0,0,0,.34,.31,.52)
       for(const i of [-1,1])district.box(w.bag,0xffdc5d,0,.17,i*.19,.28,.05,.09)
       district.egg(w.bag,0x71af48,.03,.18,.04,.119)
       batch(w.bag)
     }
     const t=time+(s<0?21:0),trip=Math.floor(t/48),u=t%48
     const row=8.78-6.3*(trip%4),bin=3.91+5.11*((trip+q.id)%4)
     const till=servers.find(r=>r.part.hp&&Math.abs(r.part.g.position.x-hall.x-s*4.4)<.1)
     const steps=[[0,1.12,17.74],[13,1.12,row],[22,bin,row],[25,bin,row],[34,1.12,row],
       [44,1.12,15.92],[46,till?4.4:1.12,15.92],[47,till?4.4:1.12,15.92],[48,1.12,17.74]]
     const j=steps.findIndex(a=>a[0]>u)
     const [t0,x,z]=steps[j-1],[t1,a,c]=steps[j],r=(u-t0)/(t1-t0)
     const walk=x!==a||z!==c
     const px=hall.x+s*(x+(a-x)*r),pz=hall.z+z+(c-z)*r
     pose(w,px,hall.y+.04,pz,walk?Math.atan2(s*(a-x),c-z):Math.PI,walk,false,!walk,time*3)
     w.g.visible=Math.abs(site.height(px,pz)-hall.y)<.2
   }
 }
 function visiting(p){return homes.find(q=>q.active&&q.actor.g.visible&&inside(p,q))}
 function interaction(p,fx,announce){
   if(p.moving||p.captive||p.fishing)return
   const h=visiting(p)
   if(!h)return
   // Leave the doorway action available just inside the sliding doors.
   if(h.type==='harbor'&&h.y===0&&Math.abs(p.pos.x-h.x)<1.45&&p.pos.z>h.z+h.d/2-1.38)return
   const bit=1<<p.slot,name=h.name.split(' ')[0]
   const speak=text=>announce(h.name+' · '+text)
   if(h.table.hp&&h.snacks.visible&&!(h.served&bit)&&p.pos.distanceTo(h.dish)<2.57&&clearReach(p,h.dish,h.table.bodies[0])){
     return {label:'Have milk & cookies with '+name,use:()=>{
       h.served|=bit
       const meal=venues.data[p.slot]
       meal.food=Math.max(meal.food,30)
       fx.burst(h.dish,'score',.45);sound('bell',.24,1.5,p.pan)
       speak('Fresh from the oven! · 30s speed bonus')
     }}
   }
   if(p.pos.distanceTo(h.position)>3.15||!clearReach(p,h.position))return
   return {label:'Talk to '+h.name,use:()=>{
     h.focus=4
     if(!(h.greeting&bit)){
       const again=h.visits[p.slot]++>0
       h.greeting|=bit
       if(h.table.hp&&!h.snacks.visible&&!h.preparing){
         h.pouring=0;h.preparing=true
         speak(again?'Welcome back! I saved you some cookies.':welcome[h.hobby])
       }else speak(!h.table.hp?'Could you help fix my kitchen table?':again?'Good to see you again!':'Make yourself at home!')
     }else{
       if(h.table.hp&&!h.snacks.visible&&!h.preparing){h.pouring=0;h.preparing=true}
       const lines=chat[h.hobby]
       speak(h.work.hp?lines[(h.line=(h.line??-1)+1)%lines.length]:'I miss my '+h.hobby+'. Can you fix it?')
     }
   }}
 }
 return {homes,servers,shoppers,update,interaction,visiting,reset}
}
