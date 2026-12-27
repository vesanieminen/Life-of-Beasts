import * as T from 'three'
import {labels} from './routines.js'
import {streetSignals} from './street-signals.js'
import {streetTraffic} from './street-traffic.js'

const names=['Mira','Sol','Ada','Zen','Bo','Ivy','Zig','Jay','Rowan','Nova','Wren','Dune',
 'Paz','Moe','Koa','Brynn','Remy','Luna','Scout','Ash','Kai','Cora','June','Sage',
 'Remi','Finley','Sid','Jo','Cruz','Indy','Lou','Paige','Rory','Izzy','Bram','Bea']
const families=['Brooks','Wells','Park','Stone','Dale','Shore','Quill','Miles','Frost','Glen','Field','Bell','Cliff','Sands','Briar','Moss','Hill','Ray']
const assignments={
 supermarket:['Restocking','fruit'],hardware:['Repairing','tool'],bookstore:['Shelving','book'],
 bakery:['Baking','bread'],school:['Teaching','book'],clinic:['On call','aid'],diner:['Serving','bread'],
 office:['At work','book']
}
const errands={
 supermarket:'Shopping',hardware:'Buying tools',bookstore:'Browsing',bakery:'Buying bread',
 school:'Studying',clinic:'Checkup',diner:'Lunch',office:'Coffee break'
}
const leisure={court:'At the court',square:'Town square',garden:'In the garden',playground:'At the park'}
const navy=0x203759,gold=0xffbc2b,red=0xeb4c3f,cream=0xfff9df

// Each block has four connected pavement corners. Crossing edges are
// attached to the same controller that the approaching drivers use.
function network(d,grid){
 const nodes=[],places=[]
 function node(x,z){
   const p={x,z,links:[]};nodes.push(p);return p
 }
 function connect(a,b,signal){
   const cost=Math.hypot(a.x-b.x,a.z-b.z)+(signal?10:0)
   a.links.push({point:b,signal,cost});b.links.push({point:a,signal,cost})
 }
 const blocks=[]
 for(const [row,z] of d.zs.slice(1).entries()){
   const line=[];blocks.push(line)
   for(const [col,x] of d.xs.slice(1).entries()){
     const plot=d.blocks[row*(d.xs.length-1)+col],start=d.xs[col],top=d.zs[row]
     const a=node(start+5.5,top+5.5),b=node(x-5.5,top+5.5)
     const c=node(x-5.5,z-5.5),e=node(start+5.5,z-5.5),front=node(plot.x,z-5.5)
     connect(a,b);connect(b,c);connect(c,front);connect(front,e);connect(e,a)
     if(col){connect(line[col-1].b,a,grid[row][col]);connect(line[col-1].c,e,grid[row+1][col])}
     if(row){connect(blocks[row-1][col].e,a,grid[row][col]);connect(blocks[row-1][col].c,b,grid[row][col+1])}
     line.push({a,b,c,e})
     const door=d.doors.find(p=>p.x===plot.x&&p.z>=plot.z&&p.z<z)
     if(door){
       const inside=node(door.x,door.z-1.6)
       connect(front,inside)
       places.push({front,inside,door,name:door.name,kind:door.kind})
     }else if(leisure[plot.kind]){
       const inside=node(plot.x,plot.z+6.45)
       connect(front,inside)
       places.push({front,inside,name:leisure[plot.kind],kind:plot.kind})
     }
   }
 }
 return {nodes,places}
}
// Shortest pavement route to each building is shared by every traveler.
// A shift change mid-crossing never causes someone to turn back in traffic.
function nextHop(start,target){
 if(!target.paths){
   const next=target.paths=new Map(),remaining=new Map([[target,0]]),visited=new Set()
   while(remaining.size){
     let p,cost=Infinity
     for(const [q,d] of remaining)if(d<cost){p=q;cost=d}
     remaining.delete(p);visited.add(p)
     for(const edge of p.links){
       const q=edge.point,d=cost+edge.cost
       if(visited.has(q)||d>=(remaining.get(q)??Infinity))continue
       remaining.set(q,d);next.set(q,{point:p,signal:edge.signal})
     }
   }
 }
 return target.paths.get(start)
}

export function streetLife(ctx){
 const {site,group,box,egg,bake,walker,districts,power,cars}=ctx
 const signals=streetSignals(ctx),traffic=streetTraffic({...ctx,signals})
 const locals=[],label=labels(),tools=new Map()
 function prop(type){
   if(!tools.has(type)){
     const g=new T.Group()
     if(type==='ball'){
       egg(g,0xff832e,0,0,0,.24)
       box(g,cream,0,0,.233,.22,.031,.033)
     }else if(type==='book'){
       for(const s of [-1,1]){
         box(g,navy,s*.156,0,0,.32,.32,.07).rotation.y=-s*.32
         box(g,cream,s*.156,.017,-.034,.27,.25,.04).rotation.y=-s*.32
       }
     }else if(type==='tool'){
       box(g,navy,0,.1,0,.083,.5,.08);box(g,0xaccfe2,0,.34,0,.4,.18,.16)
     }else if(type==='bread'){
       box(g,cream,0,0,0,.65,.062,.36)
       for(let i=-1;i<=1;i++)egg(g,0xe29c3c,.19*i,.11,0,.113,.11,.14)
     }else{
       box(g,type==='aid'?cream:gold,0,0,0,.56,.37,.31)
       if(type==='aid'){
         box(g,red,0,0,.158,.073,.22,.02);box(g,red,0,0,.158,.23,.073,.02)
       }else for(let i=-1;i<=1;i++)egg(g,i?red:0x79be48,.17*i,.18,0,.103)
     }
     bake(g);tools.set(type,g)
   }
   return tools.get(type).clone()
 }
 function citizen(d,n,home,work,shop,park,nodes,members){
   const index=locals.length,i=index+11
   walker([],i,locals)
   const w=locals.at(-1),assignment=assignments[work.kind]
   w.name=names[index];w.family=families[Math.floor(index/2)]
   w.household=members;members.push(i)
   const sign=w.sign=new T.Sprite(label('Walking'))
   sign.scale.set(2.16,.58,1);sign.position.y=2.15;w.g.add(sign)
   w.tool=prop(assignment[1]);w.bag=prop(assignments[shop.kind][1]);w.book=prop('book')
   w.ball=prop('ball');w.g.add(w.tool,w.bag,w.book,w.ball)
   Object.assign(w,{district:d.name,y:d.y,home:home.name,job:work.name,nodes,n,work,shop,park,flat:home,
     shift:[6,8.25,10,14.4,6.7,20.25,11.3,7.3,8.8,16][n%10],assignment,
     pace:2.38+(index%4)*.11,side:(index%2?1:-1)*.52})
 }
 for(const [i,d] of districts.entries()){
   const grid=signals.grid(d,i)
   traffic.populate(d,grid)
   const {nodes,places}=network(d,grid)
   const jobs=places.filter(p=>assignments[p.kind]),homes=places.filter(p=>p.kind==='apartment')
   if(!jobs.length||!homes.length)continue
   const park=places.find(p=>leisure[p.kind])
   let family
   for(let n=0;n<jobs.length*2;n++){
     if(n%2===0)family=[]
     const home=homes[Math.floor(n/2)%homes.length]
     const work=jobs[n%jobs.length]
     const shop=jobs[(n+1+(jobs.length>2?Math.floor(n/jobs.length):0))%jobs.length]
     citizen(d,n,home,work,shop,park||shop,nodes,family)
   }
 }
 // The original office towers use the same timed crossing, with a pair
 // of residents commuting between desks and the opposite lobby.
 {
   const nodes=[[52,-61.1],[52,-57.74],[63.61,-57.74],[63.61,-62.2],[72.58,-62.2],
     [79,-66.8],[79,-70.2]].map(([x,z])=>({x,z,links:[]}))
   for(let i=1;i<nodes.length;i++){
     const a=nodes[i-1],b=nodes[i],signal=i===4?signals.downtown:null
     a.links.push({point:b,signal,cost:1});b.links.push({point:a,signal,cost:1})
   }
   const a={name:'Skyline',kind:'office',inside:nodes[0],front:nodes[1]}
   const b={name:'Prism',kind:'office',inside:nodes[6],front:nodes[5]}
   const family=[]
   for(let i=0;i<2;i++)citizen({name:'Downtown',y:0},i,i?b:a,i?a:b,i?b:a,i?a:b,nodes,family)
 }
 function reset(){
   signals.reset();traffic.reset()
   for(const w of locals){
     if(w.goal)w.goal.seats.clear()
     const current=w.n%3===0?w.work:w.n%3===1?w.flat:w.shop
     const at=current.front
     Object.assign(w,{next:at,crossing:null,waitingAt:null,phase:0,wave:0,met:false,wait:0,
       activity:'Walking',fright:0,displaced:false,arrivals:0,station:null,goal:null,walking:false})
     w.g.rotation.set(0,0,0)
     w.g.position.set(at.x+w.side*(1+2*Math.floor(w.n/2)),w.y+.06,at.z)
     w.g.visible=true;w.ball.visible=w.sign.visible=w.bag.visible=w.tool.visible=w.book.visible=false
   }
 }
 function schedule(w,time){
   const hour=(12+time/20+24-w.shift)%24
   const work=hour<6.4,shop=!work&&hour<10.8,park=!work&&!shop&&hour<14.5
   let goal=work?w.work:shop?w.shop:park?w.park:w.flat
   const closed=goal.door&&(!goal.door.entry?.hp||goal!==w.flat&&!power.trading())
   if(closed)goal=w.park
   if(w.goal!==goal){
     w.goal?.seats.delete(w.seat)
     w.goal=goal
     goal.seats??=new Set()
     w.seat=0
     while(goal.seats.has(w.seat))w.seat++
     goal.seats.add(w.seat)
     w.location=goal.name+' · '+w.district
   }
   w.errand=!closed&&shop
   w.duty=closed?'On break':work?w.assignment[0]:shop?errands[goal.kind]:park?'On break':'At home'
 }
 // Leave time for the last pedestrian to clear the far lane. At dark
 // signals and minor roads, actually check the oncoming traffic for a gap.
 function safe(j,w,to){
   if(!j.walk||j.owner)return false
   const v=w.g.position,horizontal=Math.abs(to.x-v.x)>4
   function near(p,a,b){
     return Math.abs(p.y-v.y)<2.35&&Math.abs(p.x-(to.x+v.x)/2)<(horizontal?a:b)&&
       Math.abs(p.z-(to.z+v.z)/2)<(horizontal?b:a)
   }
   for(const k of traffic.fleet)
     if(k.part.hp&&near(k.b.position,5.6,k.speed>1?8:2.43))return false
   for(const k of cars.fleet)if(k.b.world&&near(k.b.position,5.61,3.8))return false
   return true
 }
 function walk(w,dt){
   const v=w.g.position,target=w.goal.inside
   w.waitingAt=null
   if(w.wait>0){w.wait=Math.max(0,w.wait-dt);return false}
   let x=w.next.x,z=w.next.z
   if(w.next===target){
     // Reserve separate counter spaces and leave room for the front door.
     const park=leisure[w.goal.kind]
     x+=park?(w.seat%5-2)*1.24:w.seat%2?.61:-.61
     z-=Math.floor(w.seat/(park?5:2))*1.12
   }else{
     x+=w.side*.59;z+=(w.n%3-1)*.29
   }
   const dx=x-v.x,dz=z-v.z,r=Math.hypot(dx,dz)
   if(w.next===target&&r<.06){
     if(w.station!==w.goal)w.arrivals++
     w.station=w.goal;return false
   }
   w.station=null
   if(r<.06){
     w.crossing=null
     const hop=nextHop(w.next,target)
     if(!hop)return false
     if(hop.signal&&!safe(hop.signal,w,hop.point)){
       w.waitingAt=hop.signal
       w.g.rotation.y=Math.atan2(hop.point.x-v.x,hop.point.z-v.z)
       return false
     }
     w.next=hop.point;w.crossing=hop.signal
     return false
   }
   const step=Math.min(r,w.pace*dt),a=v.x+dx*step/r,b=v.z+dz*step/r
   const h=site.height(a,b)
   if(!Number.isFinite(h)||Math.abs(h-w.y)>.48)return false
   v.x=a;v.z=b;w.g.rotation.y=Math.atan2(dx,dz)
   w.phase+=step*5.7
   return true
 }
 function animate(w,players,dt,time){
   const {g,arms,legs,sign,book,tool,bag}=w,v=g.position
   if(w.custody||w.injured){
     w.ball.visible=sign.visible=book.visible=tool.visible=bag.visible=false;w.displaced=true;return
   }
   if(w.displaced){
     w.displaced=false;w.crossing=null;w.station=null
     w.next=w.nodes.reduce((a,b)=>Math.hypot(a.x-v.x,a.z-v.z)<Math.hypot(b.x-v.x,b.z-v.z)?a:b)
     if(Math.abs(w.y-v.y)>1||Math.hypot(v.x-w.next.x,v.z-w.next.z)>19){
       v.set(w.next.x,w.y+.05,w.next.z)
     }
   }
   schedule(w,time)
   const moving=w.walking=walk(w,dt)
   const near=players.find(p=>Math.abs(p.pos.y-v.y-1)<2&&Math.hypot(p.pos.x-v.x,p.pos.z-v.z)<6)
   if(near&&!w.met)w.wave=1.35
   w.met=!!near;w.wave=Math.max(0,w.wave-dt)
   w.fright=Math.max(0,w.fright-dt)
   const greet=near&&w.wave>0&&!w.crossing
   const at=!!w.station,working=at&&w.duty===w.assignment[0]
   w.activity=w.fright?'Help!':w.waitingAt?'Waiting to cross':at?w.duty:
     w.duty==='At home'?'Going home':w.errand?'On an errand':w.duty==='On break'?'Out walking':'To work'
   const swing=moving?Math.sin(w.phase)*.56:0,beat=Math.sin(time*3.4+w.i)
   v.y=w.y+.06+Math.abs(swing)*.1
   if(legs[0].rotation.x!==swing)legs[0].rotation.x=swing
   if(legs[1].rotation.x!==-swing)legs[1].rotation.x=-swing
   let left=-swing,right=swing
   tool.visible=working&&!greet
   bag.visible=at&&w.errand
   const breakTime=at&&w.duty==='On break'&&!greet
   w.ball.visible=breakTime&&(w.goal.kind==='court'||w.goal.kind==='playground')
   book.visible=at&&w.duty==='At home'&&!greet||breakTime&&!w.ball.visible
   if(at){
     const yaw=greet?Math.atan2(near.pos.x-v.x,near.pos.z-v.z):v.x>w.goal.inside.x?-1.35:1.35
     if(g.rotation.y!==yaw)g.rotation.y=yaw
     if(w.ball.visible){
       const bounce=Math.abs(Math.sin(time*4.21+w.i))
       w.ball.position.set(-.36,.22+.52*bounce,.38)
       w.ball.rotation.z=time*3;left=-.44-.58*bounce
     }
     const item=tool.visible?tool:book.visible?book:bag.visible?bag:null
     if(item){
       const hammer=working&&w.assignment[1]==='tool'
       item.position.set(0,.74+beat*(hammer?.19:.05),.47)
       item.rotation.x=hammer?.57+beat*.86:book.visible?.52:beat*.11
       left=-1.24-beat*(hammer?.72:.16)
       if(!greet)right=left
     }
   }
   // Each Euler write rebuilds the quaternion. Apply the final pose
   // once, including the walk cycle, wave and carried item offsets.
   arms[0].rotation.set(left,0,w.fright?-2.46:-.07)
   arms[1].rotation.set(right,0,w.fright?2.46:greet?2.31+beat*.23:.07)
   sign.visible=!!near
   if(near)sign.material=label(greet?w.name:w.activity)
 }
 function before(dt,time){
   signals.update(time);traffic.before(dt,time,locals)
 }
 function update(players,dt,time,fx){
   traffic.update(players,time,fx)
   for(const w of locals)animate(w,players,dt,time)
 }
 const clinics=districts.flatMap(d=>d.doors.filter(q=>q.kind==='clinic'))
 return {before,update,reset,signals,fleet:traffic.fleet,locals,clinics}
}
