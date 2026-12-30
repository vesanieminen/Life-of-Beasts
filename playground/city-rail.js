import {Body,Vec3} from 'cannon-es'
import {batch} from './vehicles.js'
import {clearReach} from './combat.js'

const navy=0x20385a,gold=0xffc326,red=0xe83e48,cream=0xfff9df,blue=0x008ec5,steel=0x9dabbe
const level=14.8,dwell=4,period=20
const deckWidth=3.15,lip=.05
// The deck and every axle use the same metre marks, including on bends.
// Keep the original incident siding clear of the moving passenger service.
function route(x,z,y=level){
 const nodes=[{x,z,y,m:0}]
 function line(x,z,y=level){
   const a=nodes.at(-1),d=Math.hypot(x-a.x,z-a.z),n=Math.ceil(d/3.6)
   for(let j=1;j<=n;j++){
     const t=j/n
     nodes.push({x:a.x+(x-a.x)*t,z:a.z+(z-a.z)*t,y:a.y+(y-a.y)*t,m:a.m+t*d})
   }
   return nodes.at(-1).m
 }
 function arc(x,z,start){
   for(let j=1;j<=12;j++){
     const theta=(start+j/12)*Math.PI/2
     line(x+25*Math.cos(theta),z+25*Math.sin(theta))
   }
 }
 function at(distance){
   const length=nodes.at(-1).m,m=(distance+length)%length
   let i=1,j=nodes.length-1
   while(i<j){
     const mid=(i+j)>>1
     if(nodes[mid].m<m)i=mid+1
     else j=mid
   }
   const a=nodes[i-1],b=nodes[i],t=(m-a.m)/(b.m-a.m)
   return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
 }
 return {nodes,line,arc,at}
}
export function cityRail({site,root,group,body,solid,block,tiltBlock,post,sign,box,cyl,paint},rides){
 const loop=route(-56,-143),spur=route(78,-88.42,0),track=[],stops=[],waiting=new Map()
 const stop=(name,x,z,m)=>stops.push({name,x,z,m})
 stop('College Green',-56,-157,0)
 loop.line(95,-143);loop.arc(95,-118,-1)
 stop('Market Heights',127,-9,loop.line(120,-9))
 loop.line(120,50);loop.arc(95,50,0)
 stop('South Beach',20,83,loop.line(20,75))
 loop.line(-95,75);loop.arc(-95,50,1)
 stop('West End',-127,-9,loop.line(-120,-9))
 loop.line(-120,-118);loop.arc(-95,-118,2)
 const length=loop.line(-56,-143)
 spur.line(97,-88.42,3.8)
 for(let j=1;j<=10;j++){
   const a=j*Math.PI/20
   spur.line(97+18*Math.sin(a),-70.42-18*Math.cos(a),3.8+.51*j)
 }
 spur.line(115,-52,12.6);spur.line(120,-25)
 function viaduct({nodes},main){
   const spans=[],piers=[]
   for(let i=1;i<nodes.length;i++){
     const a=nodes[i-1],b=nodes[i],x=(a.x+b.x)/2,z=(a.z+b.z)/2,h=(a.y+b.y)/2
     const run=b.m-a.m,yaw=Math.atan2(a.z-b.z,b.x-a.x),tilt=Math.atan2(b.y-a.y,run)
     const w=Math.hypot(run,b.y-a.y),y=h-.19/Math.cos(tilt)
     const part=solid('rail span',x,y,z,w,.38,deckWidth,'metal',9,false)
     const deck=part.bodies[0]
     deck.quaternion.setFromEuler(0,yaw,tilt);deck.aabbNeedsUpdate=true
     spans.push(part)
     if(main)track.push(part)
     const draw=(color,up,offset,width,height,depth,along=0)=>{
       tiltBlock(color,x+Math.sin(yaw)*offset+Math.cos(yaw)*along,h+up+along*Math.tan(tilt),
         z+Math.cos(yaw)*offset-Math.sin(yaw)*along,width,height,depth,yaw,tilt)
     }
     // Straight spans meet at the shared node. Extend only the ends on
     // bends so the outside edge stays closed. The cream lip starts at
     // the edge of the deck, leaving their end faces side by side.
     const bend=p=>p&&Math.abs((p.x-a.x)*(b.z-a.z)-(p.z-a.z)*(b.x-a.x))>1e-5
     const start=bend(nodes[i-2]||(main&&nodes.at(-2)))?1:0
     const end=bend(nodes[i+1]||(main&&nodes[1]))?1:0
     const step=main?(i%2?.014:0):-.021
     function strip(color,up,offset,height,depth,extra){
       draw(color,step+up,offset,w+extra*(start+end),height,depth,(end-start)*extra*Math.cos(tilt)/2)
     }
     strip(navy,-.196,0,.38,deckWidth,.12)
     for(const side of [-1,1]){
       strip(cream,-.169,side*(deckWidth+lip)/2,.234,lip,.12)
       strip(steel,.117,side*.77,.14,.132,.066)
     }
     for(const j of [-1,0,1])draw(0x865348,.038,0,.26,.086,2.52,run*j/3)
     if(i%5||h<2||Math.abs(x+76)<5&&z< -130||Math.abs(z)<6||Math.abs(x)<6)continue
     const foot=site.height(x,z)??-2
     if(h-foot<2||site.occupied(x,z)||Math.abs(z+88)<3&&x<94)continue
     const column=solid('rail pier',x,(h+foot)/2-.2,z,1.08,h-foot-.4,1.08,'stone',9)
     piers.push({index:spans.length-1,column})
     post(cream,x,(h+foot)/2-.2,z,.63,h-foot-.48)
     block(navy,x,h-.68,z,1.45,.65,3.1,yaw)
     post(red,x,foot+.65,z,.7,1.31)
   }
   // The spans between piers can hang from either end. Keep the port
   // turnout independent of the passenger line's repair state.
   for(const [index,span] of spans.entries()){
     const before=piers.findLast(q=>q.index<=index),after=piers.find(q=>q.index>=index)
     const left=before?.column||(main?piers.at(-1).column:site.at(77,-88.42))
     const right=after?.column||(main?piers[0].column:left)
     span.supports=left===right?[left]:[left,right]
     for(const support of span.supports)site.support(span,support)
   }
 }
 viaduct(loop,true);viaduct(spur,false)
 for(const s of stops){
   const {x,z,name}=s,h=site.height(x,z),p=loop.at(s.m)
   // Interpolated stops can be a fraction of a millimetre off axis.
   // Use the approach direction so South Beach stays beside the rails.
   const across=Math.abs(x-p.x)<Math.abs(z-p.z)
   s.h=h
   s.part=solid('station lift',x,(level+h)/2,z,2.25,level-h,2.25,'metal',8)
   block(blue,x,(level+h)/2,z,2.25,level-h,2.25)
   for(const side of [-1,1]){
     block(navy,x,h+1.24,z+side*1.13,1.62,2.44,.06)
     block(steel,x,h+1.18,z+side*1.17,1.42,2.28,.06)
     block(navy,x,h+1.18,z+side*1.21,.06,2.24,.06)
     block(gold,x+side*1.04,(level+h)/2,z,.25,level-h+.06,2.41)
   }
   block(navy,x,h+3.1,z,5.25,1.21,2.67)
   sign('RAIL · '+name,x,h+3.12,z+1.35,5.12,navy)
   for(const side of [-1,1])post(gold,x+side*1.7,h+.47,z+1.4,.15,.94)
   const midX=(x+p.x)/2,midZ=(z+p.z)/2
   const span=Math.hypot(x-p.x,z-p.z)-deckWidth-2*lip
   s.platform=solid('station platform',midX,level-.045,midZ,across?12:span,.46,across?span:12,'stone',9,s.part)
   block(cream,midX,level-.045,midZ,across?12:span,.46,across?span:12)
   block(red,x,level+.48,z,across?11.94:3.58,.86,across?3.58:11.94)
   block(gold,x,level+.95,z,across?12.04:3.61,.14,across?3.61:12.04)
   sign(name,x,level+.49,z+(across?1.8:6.01),across?4.4:3.48,red)
 }
 paint(null)
 function car(engine,color){
   const g=group(root),h=engine?2.45:.73
   const b=body(0,0,level,0,2.38,h,5.68)
   b.type=Body.KINEMATIC
   const part=site.add('city train',b,g,'metal',10)
   box(g,navy,0,.29,0,2.42,.51,5.86,.13)
   box(g,color,0,.698,0,2.51,.59,5.8,.14)
   for(const d of [-1,1]){
     for(const row of [-1,1])cyl(g,steel,d*1.14,.216,row*1.86,.27,.15).rotation.z=Math.PI/2
     box(g,cream,0,.673,d*2.965,2.11,.193,.128)
     box(g,gold,d*.82,.79,2.963,.33,.31,.14)
   }
   if(engine){
     box(g,cream,0,1.62,0,2.37,1.34,5.63,.24)
     box(g,navy,0,1.67,0,2.45,.862,5.71,.19)
     box(g,color,0,2.338,0,2.49,.348,5.63,.165)
     for(const d of [-1,1])box(g,cream,0,1.69,d*1.58,2.47,1.15,.169)
     box(g,gold,0,2.62,-1.34,1.21,.236,1.91)
   }else{
     for(const side of [-1,1]){
       box(g,navy,side*1.17,1.29,0,.123,.16,5.77)
       for(const row of [-1,1]){
         box(g,cream,side*1.17,1.07,row*2.73,.125,.54,.128)
         box(g,color,side*.56,1.26,row*1.19-.45,.85,.77,.226,.08)
       }
     }
   }
   batch(g)
   return {g,b,part,h}
 }
 const trains=stops.map((s,i)=>{
   const color=[red,blue,0x039981,0xf39221][i]
   const cab=car(true,color),coach=car(false,color)
   const train={cab,coach,index:i}
   train.seats=stops.map((_,j)=>({part:coach.part,mode:'rail',train,point:new Vec3(),j,
     out:()=>({x:coach.b.velocity.x,y:6,z:coach.b.velocity.z})}))
   return train
 })
 function position(unit,m,speed){
   const a=loop.at(m-1.6),b=loop.at(m+1.6),{x,z}=loop.at(m)
   const yaw=Math.atan2(b.x-a.x,b.z-a.z)
   unit.g.rotation.y=yaw;unit.g.position.set(x,level+.19,z)
   unit.b.position.set(x,level+.19+unit.h/2,z)
   unit.b.quaternion.copy(unit.g.quaternion);unit.b.aabbNeedsUpdate=true
   unit.b.velocity.set(Math.sin(yaw)*speed,0,Math.cos(yaw)*speed)
   return yaw
 }
 let clock=0,closed=false
 const available=s=>s.part.hp&&s.platform.hp&&site.height(s.x,s.z)!=null
 function leave(seat,s){
   const p=seat.player
   rides.leave(p)
   const x=s.x+(seat.j%2?1:-1)*.86,z=s.z+2.01+Math.floor(seat.j/2)*1.3
   const h=site.height(x,z)
   if(h==null){p.spawn();return}
   const d=new Vec3(x-p.pos.x,h+.9-p.pos.y,z-p.pos.z)
   for(const b of [p.core,...p.limbs.map(l=>l.b)]){
     b.position.vadd(d,b.position);b.velocity.setZero();b.aabbNeedsUpdate=true
   }
   p.hint=''
 }
 const near=(p,s)=>!p.disabled&&!p.limp&&!p.holder&&!p.captive&&!p.out&&!p.haul&&!p.moving&&
   Math.hypot(p.pos.x-s.x,p.pos.z-s.z,p.pos.y-s.h-1)<3.54
 function board(p,t){
   const seat=t.seats.find(q=>!q.player)
   if(!seat)return
   seat.exit=false;rides.board(p,seat);waiting.delete(p)
 }
 function update(players,dt){
   closed=track.some(q=>!q.hp)||trains.some(t=>!t.coach.part.hp||!t.cab.part.hp)
   if(!closed)clock=(clock+dt)%(4*period)
   const segment=Math.floor(clock/period),time=clock%period,t=Math.max(0,(time-dwell)/(period-dwell))
   for(const train of trains){
     const i=(train.index+segment)%4,from=stops[i],next=stops[(i+1)%4]
     const span=(next.m||length)-from.m,m=from.m+span*t*t*(3-2*t)
     const active=!closed
     const speed=active?span*6*t*(1-t)/(period-dwell):0
     const yaw=position(train.coach,m,speed)
     position(train.cab,m+6.04,speed)
     train.here=time<dwell&&active&&available(from)?from:null;train.next=next
     for(const seat of train.seats){
       const x=seat.j%2?.56:-.56,z=seat.j>1?1.19:-1.19
       seat.yaw=yaw
       seat.point.set(train.coach.b.position.x+x*Math.cos(yaw)+z*Math.sin(yaw),level+2.08,
         train.coach.b.position.z+z*Math.cos(yaw)-x*Math.sin(yaw))
       seat.hint='City Line · '+(train.here?.name||'Next · '+next.name)
       if(!seat.player)continue
       if(!active){
         const stop=available(from)?from:stops.find(available)
         if(stop)leave(seat,stop)
         else rides.leave(seat.player,true)
       }else if(train.here&&seat.exit)leave(seat,train.here)
     }
   }
   for(const [p,s] of waiting){
     if(!players.includes(p)||!near(p,s)||!available(s)||closed){waiting.delete(p);continue}
     const train=trains.find(k=>k.here===s)
     if(train)board(p,train)
   }
 }
 function interaction(p){
   const seat=p.attraction
   if(seat?.mode==='rail'){
     const t=seat.train
     if(t.here)return {label:'Leave at '+t.here.name,use:()=>leave(seat,t.here)}
     return {label:(seat.exit?'Cancel exit':'Get off')+' · '+t.next.name,use:()=>seat.exit=!seat.exit}
   }
   if(p.disabled||p.car)return
   const s=stops.find(q=>near(p,q)&&available(q))
   if(!s||!clearReach(p,new Vec3(s.x,site.height(s.x,s.z)+1,s.z),s.part.bodies[0]))return
   if(closed)return {label:'City Line closed · repair line',use:()=>{}}
   const train=trains.find(k=>k.here===s)
   if(train)return {label:'Board City Line · '+train.next.name,use:()=>board(p,train)}
   const queued=waiting.has(p),eta=Math.ceil(period-clock%period)
   return {label:(queued?'Cancel · waiting for train':'Wait for City Line')+' · '+eta+' s',use:()=>queued?waiting.delete(p):waiting.set(p,s)}
 }
 // The map follows the camera. Reuse the same world-space paths for
 // every viewport, preserving the dash phase even on clipped segments.
 const lines=[loop,spur].map(({nodes})=>{
   const path=new Path2D()
   for(const {x,z} of nodes)path.lineTo(x,z)
   return {nodes,path}
 })
 function radar(c,scale,visible){
   if(scale<=.12)return
   c.save()
   for(const {nodes,path} of lines){
     // Stations and trains are drawn separately. Rail nodes are at most
     // 3.6 m apart. Include the stroke and draw a whole visible route so
     // the dashed line always starts at the same point.
     if(visible&&!nodes.some(p=>visible(p.x,p.z,12,12)))continue
     c.lineWidth=Math.max(1.7,.97/scale);c.strokeStyle=closed?'#d43440':'#233957';c.stroke(path)
     c.setLineDash([1.66,1.66]);c.strokeStyle='#ffcd4b';c.lineWidth*=.52;c.stroke(path);c.setLineDash([])
   }
   for(const {x,z} of stops){
     if(visible&&!visible(x,z,10,10))continue
     c.fillStyle='#153458';c.beginPath();c.arc(x,z,Math.max(3,3.7/scale),0,Math.PI*2);c.fill()
     c.fillStyle='white';c.font='900 '+Math.max(4,5/scale)+'px sans-serif';c.textAlign='center';c.fillText('R',x,z+Math.max(1.4,1.8/scale))
   }
   for(const {coach} of trains)if(coach.part.hp){
     const {x,z}=coach.g.position
     c.fillStyle='#ff5054';c.beginPath();c.arc(x,z,Math.max(1.88,2/scale),0,Math.PI*2);c.fill()
   }
   c.restore()
 }
 function reset(){clock=0;waiting.clear();update([],0)}
 reset()
 return {stops,track,trains,length,interaction,radar,update,reset}
}
