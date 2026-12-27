import * as T from 'three'
import {sound} from './audio.js'
import {distance,nearest,seek} from './team-games.js'

export const chaosGames={
 sumo:{name:'Sumo',venue:'Lantern Dojo',
   blurb:'A shrinking straw ring. Three chances to stay in. Send rivals flying with a running shove.',
   tip:'Push, strike or throw. Touching ground outside the ring costs a life. Jump back in to save yourself.'},
 avalanche:{name:'Avalanche',venue:'Snowbell Pass',
   blurb:'Rolling snowballs sweep the mountain pass. Dodge the warning stripes or jump over the little ones.',
   tip:'Keep off striped lanes. Large snowballs hit higher. Three lives each, last one standing wins.'},
 wrecking:{name:'Tower topple',venue:'Castle Cannonade',action:'Fire',
   blurb:'Fire wrecking balls to knock down glittering castles. Break the last pillar to claim the crown.',
   tip:'Face a tower and Fire. A pillar is worth 1 point, a falling crown adds 3. Most points wins.'},
 mayhem:{name:'Physics mayhem',venue:'Orbit Lab',
   blurb:'Chase energy cells as the lab changes gravity, wind and more. Each match has a different mix.',
   tip:'Collect 10 glowing cells. A fall costs a point. Watch the forecast and use the forces to your advantage.'}
}
const gold=0xffc72b,cream=0xfffae6,red=0xe74736,ink=0x203254,sky=0x48deff,mint=0x51fabe
const tau=Math.PI*2,center={x:0,z:0},colors=[0xe63c59,0x117ad2,0x9141d6,0x02b37c]
const clamp=T.MathUtils.clamp
const radial=(a,r)=>({x:r*Math.sin(a),z:r*Math.cos(a)})
function shuffle(list){
 for(let i=list.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
function dojo({a,panel,group,box,cyl,egg,circle}){
 const {root}=a
 panel(0,0,17,17,0xb75f44)
 for(let i=-5;i<=5;i++)box(root,i%2?0xa64c45:0x9c4340,i*1.49,.018,0,1.457,.028,16.53)
 const mat=a.mat=group(root)
 cyl(mat,0xf0b855,0,.033,0,1,.05)
 for(const i of [-1,1])box(root,cream,0,.073,i*.77,2.54,.02,.155)
 circle(0,.089,0,1.37,cream,.028)
 const rope=circle(0,.091,0,1,cream,.039);mat.add(rope)
 for(let i=0;i<36;i++){
   const angle=i*tau/36
   const knot=box(mat,i%3?0xffdc7b:gold,Math.sin(angle),.097,Math.cos(angle),.123,.133,.066)
   knot.rotation.y=angle
 }
 mat.scale.set(7.46,1,7.46)
 for(const side of [-1,1])for(const x of [-7.88,7.88]){
   const g=group(root,x,0,side*7.88)
   cyl(g,ink,0,1.423,0,.102,2.85)
   for(let j=0;j<2;j++){
     const y=1.417+j*1.32
     egg(g,red,0,y,0,.473,.585,.473)
     cyl(g,cream,0,y,0,.48,.186)
     for(const i of [-1,1])cyl(g,ink,0,y+i*.522,0,.31,.149)
   }
   cyl(g,gold,0,3.407,0,.219,.31,.025)
 }
}
function pass({a,box,group,cyl,egg,panel,line}){
 const {root}=a
 panel(0,0,16.8,20,0xa9d0f0)
 a.lanes=[]
 for(let i=-3;i<=3;i++){
   const x=i*2.4
   line(x,0,2.348,19.5,i%2?0xd4f4ff:0xe9f9ff)
   const warning=group(root,x,.046,0)
   for(const s of [-1,1])box(warning,red,s*1.061,0,0,.095,.03,19.46)
   for(let j=-4;j<=4;j++)for(const s of [-1,1])
     box(warning,0xff682a,s*.34,.012,j*2.18,.847,.027,.207).rotation.y=s*.556
   const ball=group(root,x,.85,-5),drift=group(root,x,.066,-5)
   egg(ball,0xfffaff,0,0,0,1)
   for(let j=0;j<8;j++){
     const b=new T.Vector3().setFromSphericalCoords(.905,Math.acos(1-(j+.5)/4),j*2.4)
     egg(ball,j%2?0x84baf1:0xc2ecff,b.x,b.y,b.z,.18+j*.009)
   }
   egg(drift,0x6799d1,0,0,0,.9,.03,.9)
   a.lanes.push({x,ball,drift,warning})
 }
 snowyPreview(a.lanes)
 for(let i=-2;i<=2;i++){
   const x=i*5.36,h=i%2?6.6:8.42
   cyl(root,0x50729f,x,h/2-1,-14.4,4.76,h,0)
   cyl(root,cream,x,h*.8-1,-14.4,1.948,h*.42,.03)
 }
 for(const s of [-1,1])for(let i=-2;i<=2;i++){
   const g=group(root,s*(9.4+Math.abs(i)%2),0,i*4.08)
   cyl(g,ink,0,.28,0,.14,1.81)
   for(let j=0;j<3;j++){
     cyl(g,0x087d82,0,1.53+j*.88,0,1.16-j*.195,1.99,.015)
     cyl(g,cream,0,1.84+j*.88,0,1-j*.172,1.61,.011)
   }
 }
}
function snowyPreview(lanes){
 for(const [i,l] of lanes.entries()){
   l.warning.visible=i%3===0;l.ball.visible=l.drift.visible=i%3===0
   l.ball.rotation.x=i;l.ball.scale.setScalar(1);l.drift.scale.set(.9,.03,.9)
   l.ball.position.set(l.x,1,(i-3)*1.62);l.drift.position.z=l.ball.position.z
 }
}
function castles({a,box,group,cyl,egg,panel,circle}){
 const {root}=a
 panel(0,0,22,22,0x48b284)
 circle(0,.04,0,4.7,cream,.044)
 circle(0,.04,0,8.48,gold,.055)
 a.towers=[];a.launchers=[]
 for(let i=0;i<8;i++){
   const {x,z}=radial(i*tau/8,7.4),color=colors[i%4],supports=[]
   const cap=group(root,x,2.05,z)
   box(cap,0x9b8391,0,.192,0,2.87,.393,2.87,.042)
   for(const s of [-1,1])for(const t of [-1,1])box(cap,cream,s*1.157,.622,t*1.157,.532,.552,.532)
   cyl(cap,color,0,.868,0,1.269,1.21,.022)
   cyl(cap,ink,0,1.782,0,.049,1.24)
   box(cap,color,.491,2.07,0,.958,.522,.04)
   egg(cap,gold,0,2.467,0,.145)
   box(cap,gold,.485,2.078,0,.245,.245,.061).rotation.z=Math.PI/4
   for(let j=0;j<3;j++){
     const offset=radial(j*tau/3+Math.PI+i*tau/8,1.028)
     const g=group(root,x+offset.x,0,z+offset.z)
     for(let k=0;k<4;k++)box(g,k%2?0xe5bf94:cream,0,.258+k*.51,0,.753,.494,.753)
     for(const y of [.22,1.82])box(g,ink,0,y,0,.864,.196,.864)
     box(g,color,0,1.028,0,.8,.453,.8)
     const b=a.solid(g.position.x,1.025,g.position.z,.79,2.05,.79,g,'stone',Infinity)
     supports.push({g,b,x:g.position.x,z:g.position.z})
   }
   a.towers.push({cap,supports})
 }
 for(let i=0;i<4;i++){
   const cannon=group(root),ball=group(root),ring=circle(0,.107,0,.664,gold,.077)
   cyl(cannon,ink,0,0,.227,.189,.724).rotation.x=Math.PI/2
   for(const z of [-.088,.548])cyl(cannon,gold,0,0,z,.215,.088).rotation.x=Math.PI/2
   egg(ball,ink,0,0,0,.303)
   egg(ball,gold,0,0,0,.309,.077,.309)
   cannon.visible=ball.visible=ring.visible=false
   a.launchers.push({cannon,ball,ring})
 }
}
function lab({a,box,group,cyl,egg,panel,circle}){
 const {root}=a
 panel(0,0,18,18,0x383271)
 for(let i=-4;i<=4;i++)for(const horizontal of [true,false]){
   const g=box(root,0x705dbf,0,.026,0,17.41,.016,.045)
   if(horizontal)g.position.z=i*2
   else{g.rotation.y=Math.PI/2;g.position.x=i*2}
 }
 circle(0,.055,0,7.78,sky,.06)
 circle(0,.055,0,3.27,mint,.05)
 a.arrows=[];a.cells=[]
 for(let i=0;i<12;i++){
   const {x,z}=radial(i*tau/12,5.34)
   const g=group(root,x,.064,z)
   for(const s of [-1,1])box(g,sky,s*.237,0,0,.725,.052,.164).rotation.y=s*.635
   g.rotation.y=i*tau/12
   a.arrows.push(g)
 }
 for(let i=0;i<5;i++){
   const {x,z}=radial(i*tau/5,5)
   const cell=group(root,x,.876,z)
   const core=new T.Mesh(new T.OctahedronGeometry(.563),new T.MeshStandardMaterial({color:mint,emissive:0x006350,flatShading:true}))
   cell.add(core)
   const orbit=circle(0,0,0,.617,gold,.052)
   orbit.rotation.x=.533;cell.add(orbit)
   a.cells.push(cell)
 }
 for(const x of [-8.44,8.44])for(const z of [-8.44,8.44]){
   cyl(root,ink,x,.273,z,.451,.525)
   cyl(root,sky,x,.829,z,.219,.823)
   egg(root,0xf553e8,x,1.382,z,.492)
   circle(x,1.398,z,.655,gold,.035)
 }
}
export function buildChaos(o){
 const venues={sumo:dojo,avalanche:pass,wrecking:castles,mayhem:lab}
 venues[o.id](o)
}

// Process simultaneous eliminations before picking the last survivor.
function endurance({m,roster,knockOut,finish,fx},restart){
 const guards=new Map(),standing=()=>roster.filter(p=>!p.out)
 for(const p of roster)m.points[p.slot]=3
 function lose(p){
   if(p.out)return
   fx.burst(p.pos,'hit',1.2);sound('boom',.34,1.14,p.pan)
   if(--m.points[p.slot]<=0)return knockOut(p)
   restart(p,standing().filter(q=>q!==p))
   p.guard=1.13;guards.set(p,m.time+1.13)
 }
 return {lose,standing,safe:p=>m.time<(guards.get(p)||0),check(){
   const live=standing()
   if(live.length<=1)finish(live)
 }}
}
function push(p,rival,m){
 if(rival&&distance(p.pos,rival.pos)<1.645&&!p.disabled&&!rival.guard&&m.time>(p.cpu.nextHit||0)){
   p.request=Math.random()<.72?'shove':'kick'
   p.cpu.nextHit=m.time+[1.02,.617,.375][m.skill]
 }
}
function sumo(args){
 const {m,layout,roster,spawn,pace,fx}=args
 const impacts=new Set(),max=7.46
 let radius=max
 const game=endurance(args,(p,others)=>{
   const spots=Array.from({length:8},(_,i)=>radial(i*tau/8,radius*.56))
   const q=nearest(spots,q=>-Math.min(10,...others.map(r=>distance(q,r.pos))))
   spawn(p,q.x,q.z)
 })
 function plan(active){
   for(const p of m.bots){
     if(p.out)continue
     const other=nearest(active.filter(q=>q!==p),q=>distance(p.pos,q.pos))
     const danger=distance(p.pos,center)>radius*.8
     seek(p,danger||!other?center:other.pos,m)
     if(!danger)push(p,other,m)
   }
 }
 function update(){
   radius=max-5.77*clamp((m.time*pace-3)/Math.min(58,(m.limit||90)*.79),0,1)
   layout.mat.scale.set(radius,1,radius)
   for(const p of game.standing()){
     if(impacts.has(p)){
       const v=p.core.velocity
       v.x*=1.71;v.z*=1.71;v.y+=1.36
       p.stagger=Math.max(.349,p.stagger)
       fx.burst(p.pos,'wind',.87)
     }
     const d=distance(p.pos,center)
     if((d>radius&&p.pos.y<1.014||d>12.35)&&!game.safe(p))game.lose(p)
     else if(!p.holder)p.hint=d>radius?'Jump back!':d>radius*.77?'Watch the edge':'Shove or throw'
   }
   impacts.clear();game.check()
 }
 return {plan,update,lose:game.lose,hit:(p,q)=>impacts.add(q),get radius(){return radius},
   get heading(){return 'Ring · '+radius.toFixed(1)+' m'},
   status:()=>m.time<3/pace?'Shrink in '+Math.ceil(3/pace-m.time)+'s':'Touch down outside · Lose a life',
   close(){layout.mat.scale.set(max,1,max)}}
}
function avalanche(args){
 const {m,spawn,layout,pace}=args,{lanes}=layout
 let wave=0,at=0,next=0,speed=0,rolling=false
 const safe=()=>lanes.filter(l=>!l.active)
 const game=endurance(args,(p,others)=>{
   const spots=safe().flatMap(l=>[5.1,3.56,6.69,2].map(z=>({x:l.x,z})))
   const q=nearest(spots,q=>others.filter(r=>distance(r.pos,q)<1.4).length*18+Math.abs(q.x)+Math.abs(q.z-5.1))
   spawn(p,q.x,q.z)
 })
 function warn(){
   const order=shuffle(lanes.slice())
   // Cover unattended corners too. No lane is permanently safe.
   const idle=nearest(lanes,l=>l.last||0)
   order.splice(order.indexOf(idle),1);order.unshift(idle)
   wave++;rolling=false
   speed=Math.min(19,8.5+wave*.72)*pace
   at=m.time+Math.max(.83,1.86-wave*.069)/pace
   next=at+23.5/speed
   for(const [i,l] of order.entries()){
     l.active=l.warning.visible=i<Math.min(6,3+Math.floor(wave/3))
     l.ball.visible=l.drift.visible=false
     if(!l.active)continue
     l.last=wave
     l.radius=(wave+i)%3?.887:1.62
     l.ball.scale.setScalar(l.radius);l.drift.scale.set(l.radius,.03,l.radius)
     l.ball.position.set(l.x,l.radius,-11.33)
     for(const c of l.warning.children)c.material=l.radius>1?layout.bigWarning:layout.smallWarning
   }
   sound('whip',.32,1.05)
 }
 layout.bigWarning??=new T.MeshStandardMaterial({color:red})
 layout.smallWarning??=new T.MeshStandardMaterial({color:0xff9a22})
 for(const l of lanes)l.last=0
 warn()
 function plan(active){
   for(const p of m.bots){
     if(p.out)continue
     const b=p.cpu
     if(b.wave!==wave){
       b.wave=wave;b.react=m.time+[.76,.385,.142][m.skill]
       b.lane=nearest(safe(),l=>Math.abs(l.x-p.pos.x)+Math.random()*.46)
       b.z=3.62-(p.slot%3)*1.67
     }
     const threat=lanes.find(l=>l.active&&Math.abs(l.x-p.pos.x)<l.radius+.45)
     const eta=at-m.time+(p.pos.z+11.33)/speed
     if(threat&&eta<.427&&eta>.18&&threat.radius<1.1&&!p.disabled&&p.pos.y<1.04)p.action('Space')
     const rival=nearest(active.filter(q=>q!==p),q=>distance(p.pos,q.pos))
     const close=rival&&!threat&&distance(p.pos,rival.pos)<1.53
     const goal=close?rival.pos:m.time<b.react?p.pos:{x:b.lane.x,z:b.z}
     seek(p,goal,m,close?.27:1)
     if(close)push(p,rival,m)
   }
 }
 function update(){
   if(m.time>=next)warn()
   if(!rolling&&m.time>=at){rolling=true;sound('boom',.38,.67)}
   const z=-11.33+speed*(m.time-at)
   for(const l of lanes){
     if(!l.active)continue
     l.warning.position.y=.054+.007*Math.cos(m.time*19)
     l.ball.visible=l.drift.visible=rolling
     if(!rolling)continue
     l.ball.rotation.x=z/l.radius;l.ball.position.z=l.drift.position.z=z
     for(const p of game.standing()){
       if(game.safe(p))continue
       const y=clamp(l.radius,p.pos.y-.52,p.pos.y+.82)
       if(Math.hypot(p.pos.x-l.x,y-l.radius,p.pos.z-z)<l.radius+.33)game.lose(p)
     }
   }
   for(const p of game.standing()){
     // The atmospheric cloud route outside the pass isn't a refuge.
     if(Math.abs(p.pos.x)>9.7||Math.abs(p.pos.z)>11.28){game.lose(p);continue}
     if(!p.holder)p.hint=game.safe(p)?'Protected':
       lanes.some(l=>l.active&&Math.abs(l.x-p.pos.x)<l.radius+.42&&z<p.pos.z)?'Dodge!':'Shove a rival'
   }
   game.check()
 }
 return {plan,update,lose:game.lose,get wave(){return wave},get at(){return at},
   get heading(){return 'Wave '+wave+(rolling?'!':' · '+Math.ceil(at-m.time)+'s')},
   status:()=>rolling?'Dodge the snowballs':'Red · Dodge   Orange · Jump or dodge',
   close:()=>snowyPreview(lanes)}
}
function wrecking({m,layout,roster,controls,pace,fx,actionKey,timeout}){
 const {towers,launchers}=layout,targets=towers.flatMap(t=>t.supports)
 const shots=new Map()
 function restore(){
   for(const t of towers){
     t.cap.visible=true;t.cap.position.y=2.05;t.cap.rotation.set(0,0,0)
     t.fall=null;t.gone=false
     for(const v of t.supports){
       v.g.visible=true;v.b.collisionFilterMask=-1
     }
   }
   for(const u of launchers)u.cannon.visible=u.ball.visible=u.ring.visible=false
   for(const [p,s] of shots)if(p.gearHands===s.grip)p.gearHands=null
 }
 restore()
 for(const p of roster){
   const u=launchers[p.slot]
   u.ring.material.color.set(p.color)
   const grip={[-1]:new T.Vector3(-.32,.132,.46),1:new T.Vector3(.332,-.079,.246)}
   shots.set(p,{...u,ready:.61,dir:new T.Vector3(),life:0,grip,
     bearing:Math.atan2(p.pos.x,p.pos.z),hand:new T.Vector3()})
 }
 const live=()=>targets.filter(q=>q.g.visible)
 const goal=q=>towers.find(t=>t.supports.includes(q))
 function aim(p){
   const dx=Math.sin(p.face),dz=Math.cos(p.face)
   return nearest(live(),q=>{
     const d=distance(q,p.pos)
     const dot=((q.x-p.pos.x)*dx+(q.z-p.pos.z)*dz)/Math.max(.01,d)
     return dot>.525&&d<14?d*(1.34-dot):Infinity
   })
 }
 function plan(){
   for(const p of m.bots){
     const choices=live()
     if(!choices.length)return
     if(!p.cpu.goal?.g.visible)
       p.cpu.goal=nearest(choices,q=>distance(q,p.pos)+goal(q).supports.filter(v=>v.g.visible).length*1.52)
     const q=p.cpu.goal
     seek(p,q,m,distance(q,p.pos)>6?.89:.19)
     if(m.time>(p.cpu.nextShot||1)&&m.time>=shots.get(p).ready&&aim(p)&&!p.disabled){
       p.action('KeyT');p.cpu.nextShot=m.time+[1.9,1.26,.8][m.skill]/pace
     }
   }
 }
 function hit(q,p,at){
   q.g.visible=false;q.b.collisionFilterMask=0
   fx.burst(at,'hit',1.22);sound('crate',.45,.82,p.pan)
   m.points[p.slot]++
   const t=goal(q)
   if(t.supports.some(v=>v.g.visible))return
   t.fall=m.time;m.points[p.slot]+=3
   fx.burst(t.cap.position,'score',1.67);sound('bell',.43,1.1,p.pan)
 }
 function update(dt){
   for(const [p,s] of shots){
     const {ball,ring,dir}=s,q=aim(p)
     s.available=!p.disabled&&!p.captive&&!p.holder&&!p.attack&&!p.stagger&&!p.left&&!p.right
     p.gearHands=s.available?s.grip:null
     s.hand.copy(s.grip[-1]).applyQuaternion(p.core.quaternion).add(p.pos)
     s.hand.y+=.089
     const ready=s.available&&m.time>=s.ready&&!s.life
     ring.visible=!!q&&ready
     if(q)ring.position.set(q.x,.127+.037*Math.sin(m.time*7),q.z)
     if(!s.life)s.cannon.rotation.y=q?Math.atan2(q.x-s.hand.x,q.z-s.hand.z):p.face
     if(ready&&controls.get(p).use){
       const target=s.cannon.rotation.y
       dir.set(Math.sin(target),0,Math.cos(target))
       ball.position.copy(s.hand).addScaledVector(dir,.592)
       s.height=ball.position.y
       s.ready=m.time+1.04/pace;s.life=1;ball.visible=true
       sound('boom',.34,1.3,p.pan);fx.burst(ball.position,'wind',.51)
     }
     p.hint=s.life||m.time<s.ready?'Reloading…':q?actionKey(p)+' · Fire':'Face a pillar'
     if(!s.life)continue
     s.life=Math.max(0,s.life-dt*pace)
     ball.position.addScaledVector(dir,14*dt*pace)
     ball.position.y=s.height+Math.sin(s.life*Math.PI)*.44
     ball.rotation.x+=dt*13*pace
     const v=nearest(live(),v=>distance(v,ball.position))
     const rival=roster.find(r=>r!==p&&ball.position.distanceTo(r.pos)<.785)
     if(v&&ball.position.y<2.32&&distance(v,ball.position)<.687){
       hit(v,p,ball.position);s.life=0
     }else if(rival){
       rival.fall(.52);rival.core.velocity.set(dir.x*7,4,dir.z*7)
       fx.burst(rival.pos,'hit',.91);sound('thump',.54,.87,rival.pan)
       s.life=0
     }
     if(!s.life)ball.visible=false
   }
   for(const t of towers){
     if(t.fall===null||t.gone)continue
     const u=(m.time-t.fall)*1.69*pace
     t.cap.position.y=2.05-2*u*u;t.cap.rotation.z=u*.39
     if(u>=1){
       for(const p of roster)if(p.pos.y<2.1&&distance(p.pos,t.cap.position)<1.9)p.fall(.68)
       fx.burst(t.cap.position,'hit',1.65);sound('boom',.44,.68);t.gone=true;t.cap.visible=false
     }
   }
   if(towers.every(t=>t.gone))timeout()
 }
 function pose(){
   for(const [p,s] of shots){
     s.cannon.visible=!!s.available
     s.cannon.position.copy(p.limbs[0].hand.position);s.cannon.position.y+=.089
   }
 }
 // The camera is shared between views. Re-evaluate the roof cutaway
 // for each viewer without changing any tower's scoring or collisions.
 function view(p,camera,yaw,pitch,zoom){
   const angle=yaw+shots.get(p).bearing,tilt=1.032+pitch*.73
   const reach=13.6*zoom*clamp(.88/camera.aspect,1,1.43)
   const dx=Math.sin(angle),dz=Math.cos(angle),r=Math.cos(tilt)*reach
   const {x,z}=p.pos,y=Math.max(.82,p.pos.y+.47)
   camera.position.set(x+dx*r,y+Math.sin(tilt)*reach,z+dz*r)
   camera.lookAt(x,y,z)
   for(const t of towers){
     const u=t.cap.position.x-x,v=t.cap.position.z-z
     const along=u*dx+v*dz
     const blocking=along>-.98&&Math.abs(u*dz-v*dx)<1.86&&y+Math.max(0,along-1.28)*Math.tan(tilt)<4.03
     t.cap.visible=!t.gone&&!blocking
   }
 }
 return {update,plan,pose,view,shots,close:restore,get heading(){return live().length+' pillars'},
   status:()=>'+1 pillar · +3 for the final collapse'}
}

const fields=['Moon jumps','East wind','Vortex','Spring floor','West wind','Repulsion']
function mayhem({m,layout,roster,fx,pace,timeout}){
 const {arrows,cells}=layout
 const bag=shuffle(fields.slice())
 let current=bag.pop(),change=6/pace
 const respawns=new Map(),bounce=new Map()
 function place(cell){
   let best,d=-1
   // Pick a clear spot, never a pickup inside a camping player.
   for(let i=0;i<18;i++){
     const v={x:Math.random()*14.8-7.4,z:Math.random()*14.8-7.4}
     const gap=Math.min(...roster.map(p=>distance(v,p.pos)),...cells.filter(c=>c!==cell&&c.visible).map(c=>distance(v,c.position)))
     if(gap>d){best=v;d=gap}
     if(d>3.2)break
   }
   cell.position.set(best.x,.9,best.z);cell.visible=true
 }
 for(const cell of cells)place(cell)
 function plan(){
   for(const p of m.bots){
     const q=nearest(cells.filter(c=>c.visible),c=>distance(c.position,p.pos))
     const rival=nearest(roster.filter(r=>r!==p),r=>distance(p.pos,r.pos))
     const v=q?.position||center
     const wind=current==='East wind'?1:current==='West wind'?-1:0
     const crowded=distance(p.pos,rival.pos)<1.3
     seek(p,crowded?rival.pos:{x:v.x-.13*wind,z:v.z},m)
     if(crowded)push(p,rival,m)
   }
 }
 function update(dt){
   if(m.time>=change){
     current=bag.pop()
     if(!bag.length)bag.push(...shuffle(fields.filter(f=>f!==current)))
     change=m.time+6/pace
     sound('whip',.5,.87);fx.burst({x:0,y:.65,z:0},'wind',1.6)
   }
   const vertical=current==='Moon jumps'||current==='Spring floor'
   const radial=current==='Vortex'||current==='Repulsion'
   for(const g of arrows){
     const v=g.position
     g.rotation.y=vertical?0:radial?Math.atan2(v.x,v.z)+(current==='Vortex'?Math.PI:0):current==='East wind'?Math.PI/2:-Math.PI/2
     g.rotation.x=vertical?-Math.PI/2:0
     g.position.y=vertical?.63+.27*Math.sin(m.time*5):.061
     g.scale.setScalar(.91+.19*Math.sin(m.time*5))
   }
   for(const p of roster){
     const v=p.core.velocity,d=Math.max(.5,distance(p.pos,center))
     if(current==='Moon jumps'&&p.pos.y>1.16)v.y+=dt*7.9
     else if(current==='Spring floor'&&p.pos.y<.975&&!p.disabled&&m.time>=(bounce.get(p)||0)){
       v.y=7.43;bounce.set(p,m.time+.8);sound('bounce',.25,1.23,p.pan)
     }else if(!vertical){
       const sign=current==='Vortex'||current==='West wind'?-1:1
       const a=sign*pace*dt*(p.pos.y<1.07?52:17)
       v.x+=a*(radial?p.pos.x/d:1)
       if(radial)v.z+=a*p.pos.z/d
     }
     p.hint=current
   }
   for(const [i,c] of cells.entries()){
     if(!c.visible){
       if(m.time>=respawns.get(c))place(c)
       continue
     }
     c.rotation.y=m.time*2.4+i
     c.position.y=(current==='Spring floor'?1.5:.92)+.24*Math.sin(m.time*3+i)
     const p=nearest(roster.filter(p=>!p.holder&&!p.limp),p=>p.pos.distanceTo(c.position))
     if(p&&p.pos.distanceTo(c.position)<1.17){
       c.visible=false;respawns.set(c,m.time+.7/pace);m.points[p.slot]++
       fx.burst(c.position,'score',.74);sound('bell',.31,1.1+p.slot*.11,p.pan)
     }
   }
   if(Math.max(...m.points)>=10)timeout()
 }
 function close(){
   cells.forEach((g,i)=>{
     const {x,z}=radial(i*tau/5,5)
     g.position.set(x,.876,z);g.visible=true;g.rotation.y=0
   })
   arrows.forEach((g,i)=>{g.rotation.set(0,i*tau/12,0);g.position.y=.064;g.scale.setScalar(1)})
 }
 return {update,close,plan,get field(){return current},get change(){return change},
   lost(p){m.points[p.slot]=Math.max(0,m.points[p.slot]-1)},
   get heading(){return current+' · '+Math.ceil(change-m.time)+'s'},
   status:()=> 'First to 10 · Next '+bag.at(-1)}
}

export function playChaos(args){
 const {m,roster,spawn,finish}=args
 const pace=m.pace||1
 roster.forEach((p,i)=>{
   const a=tau*i/roster.length+Math.PI/4
   if(m.mode==='avalanche')spawn(p,(i-(roster.length-1)/2)*2.4,6.17)
   else{
     const r=m.mode==='sumo'?4.48:m.mode==='wrecking'?3.74:6.84
     const {x,z}=radial(a,r)
     spawn(p,x,z)
   }
 })
 function timeout(){
   const best=Math.max(...roster.map(p=>m.points[p.slot]))
   const leaders=roster.filter(p=>m.points[p.slot]===best)
   finish(leaders.length===1?leaders:[])
 }
 const game=({sumo,avalanche,wrecking,mayhem})[m.mode]({...args,pace,timeout})
 game.timeout=timeout
 return game
}
