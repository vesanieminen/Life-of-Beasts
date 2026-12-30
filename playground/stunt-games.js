import * as T from 'three'
import {raceRail} from './race-rails.js'
import {sound} from './audio.js'
import {distance,nearest,seek} from './team-games.js'

export const stuntGames={
 robbery:{name:'Train robbery',venue:'Cactus Express',
   blurb:'Raid a speeding gold train. Snatch a bag, fight off the other bandits and get it to either green pad.',
   tip:'Touch a gold bag, then run to either end. Knock loot loose with a hit. Jump the red barriers. Bank 5 to win.'},
 trucks:{name:'Monster truck racing',venue:'Mudslide Park',action:'Nitro',
   blurb:'Launch off the dirt ramps, crush wrecks and boost through two laps of a muddy stadium.',
   tip:'Auto throttle. Steer between lanes. Hit the ramps to jump mud. Jump brakes. Nitro recharges on big landings.'},
 pirates:{name:'Pirate ship battles',venue:'Parrot Passage',action:'Fire',
   blurb:'Captain a tiny pirate ship. Dodge cannon fire behind the reefs and sink the other crews.',
   tip:'Steer and sail forward or reverse. Fire from the bow. Jump drops anchor. Green barrels patch your hull.'}
}

const ink=0x203857,white=0xfffae6,red=0xf84a39,gold=0xffbd22,mint=0x18e590,
  chrome=0xccdbec,wood=0xb76537,blue=0x136fb8,colors=[0xf14940,0x157ced,0x883cd9,0x23ae51]
const {sin,cos,hypot,PI}=Math,turn=PI*2,clamp=T.MathUtils.clamp
const wrap=a=>Math.atan2(sin(a),cos(a)),go=2.5
const up={x:0,y:1,z:0}
const range=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const sides=[-1,1]

// Batch repeated arena decorations and the rigid parts of each vehicle.
// Only the wheel axles, damage lights and other moving pieces stay separate.
function pack(g){
 const sets=new Map()
 for(const o of g.children){
   if(!o.isMesh)continue
   if(!sets.has(o.geometry))sets.set(o.geometry,[])
   sets.get(o.geometry).push(o)
 }
 for(const [geo,items] of sets){
   if(items.length<4)continue
   const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial(),items.length)
   items.forEach((o,i)=>{
     o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,o.material.color)
     g.remove(o)
   })
   mesh.castShadow=mesh.receiveShadow=true;g.add(mesh)
 }
}
function bounds(a,w,d){
 const g=new T.Group();g.piece={extras:[]};a.root.add(g)
 a.tiles.push({g,b:{},w,d})
}
function best(rows,score,finish){
 const high=Math.max(...rows.map(score)),first=rows.filter(q=>score(q)===high)
 finish(first.length===1?[first[0].p]:[])
}

function railway({a,box,egg,cyl,group,panel,circle}){
 const {root}=a,g=group(root)
 for(let i=-2;i<=2;i++){
   const z=i*5.36
   panel(0,z,7.36,5.33,Math.abs(i)===1?0x3784a3:0x9a4933)
   // Roof ribs, rivets and the hatches beneath the loose bags.
   for(let j=-2;j<=2;j++){
     box(g,Math.abs(i)===1?0x2d7291:0x8e422d,0,.013,z+j,6.39,.029,.057)
     for(const side of sides)egg(g,chrome,side*3.06,.039,z+j,.062,.047,.062)
   }
   if(!i)for(const x of [-2.32,0,2.32]){
     box(g,ink,x,.057,0,1.56,.082,1.38)
     box(g,wood,x,.1,0,1.36,.063,1.16)
     for(const side of sides)box(g,gold,x+side*.49,.14,0,.086,.061,1.18)
   }
   if(Math.abs(i)===1)for(const side of sides)
     box(g,white,side*.318,.068,z,.86,.054,.181).rotation.y=Math.sign(i)*side*.55
   box(g,red,0,-1.7,z,7.12,2.4,5.16)
   box(g,gold,0,-2.36,z,7.15,.22,5.21)
   for(const s of sides){
     for(let j=-1;j<=1;j++){
       box(g,ink,s*3.59,-1.48,z+j*1.52,.118,1.16,1.26)
       box(g,0x7fe6f5,s*3.669,-1.48,z+j*1.52,.047,.892,1)
     }
     for(const j of sides){
       cyl(g,ink,s*2.86,-3,z+j*1.49,.699,.53).rotation.z=PI/2
       cyl(g,chrome,s*3.15,-3,z+j*1.49,.425,.134).rotation.z=PI/2
     }
     for(let k=-2;k<=2;k++)box(g,gold,s*3.43,.033,z+k,.254,.067,.71)
   }
   if(Math.abs(i)===2){
     circle(0,.084,z,1.79,mint,.134);circle(0,.081,z,1.48,white,.049)
     const side=Math.sign(i)
     box(g,mint,0,.047,z,1.66,.08,.28)
     for(const s of sides)box(g,mint,s*.656,.068,z,.19,.085,.729)
     box(g,mint,0,.074,z+.429*side,.244,.09,.96)
     for(const s of sides)box(g,mint,s*.222,.081,z+.71*side,.669,.09,.202).rotation.y=side*s*.716
   }
 }
 cyl(g,ink,0,-1.96,-15.86,1.65,4.9).rotation.x=PI/2
 for(let i=0;i<4;i++)cyl(g,gold,0,-1.96,-14.1-i*1.18,1.69,.184).rotation.x=PI/2
 cyl(g,red,0,.04,-16.43,.55,2.4,.74)
 cyl(g,ink,0,1.33,-16.43,.89,.451)
 box(g,0xfacd80,0,-4.18,0,180,.46,180)
 for(const x of [-2.87,2.87])box(g,chrome,x,-3.82,0,.31,.248,170)
 pack(g)
 a.smoke=range(7,()=>egg(root,0xe9ebfc,0,2,-16.43,.69))
 a.desert=range(5,i=>{
   const scenery=group(root,0,0,(i-2)*24)
   for(let j=0;j<20;j++)box(scenery,wood,0,-3.942,(j-10)*1.2,8.43,.214,.39)
   for(const s of sides){
     const x=s*(10+i*1.77)
     for(let j=0;j<3;j++){
       const y=1.5+sin(i+j),u=x+sin(j*3+i)*2.65,z=j*7-7
       box(scenery,0x10956b,u,y-4,z,.667,y*2,.667)
       for(const t of sides){
         box(scenery,0x25bd6c,u+.572*t,y-4,z,1.09,.49,.59)
         box(scenery,0x25bd6c,u+.97*t,y-3.68,z,.45,1.19,.58)
       }
       egg(scenery,red,u,2*y-4,z,.29)
       egg(scenery,0xe39c48,u+s*4.7,-3.92,z+3,1.38,.84,1.23)
     }
     for(let j=0;j<4;j++)box(scenery,j%2?0xc15737:0xfa9351,x+s*17,j*2.83-3,i-3,18-2*j,2.85,15-j)
   }
   pack(scenery)
   return scenery
 })
 const gate=a.gate=group(root,0,0,-14)
 for(const s of sides){
   box(gate,ink,s*4.73,-.84,0,.47,6.11,.48)
   egg(gate,gold,s*4.73,2.31,0,.31)
 }
 for(let i=-9;i<=9;i++)box(gate,i%2?red:white,i*.501,.58,0,.5,.49,.293)
 pack(gate)
 a.bags=range(3,i=>{
   const bag=group(root)
   egg(bag,gold,0,0,0,.431,.48,.429)
   cyl(bag,wood,0,.42,0,.211,.12)
   cyl(bag,gold,0,.576,0,.124,.236,.31)
   for(const s of sides){
     egg(bag,white,0,0,s*.381,.265,.265,.094)
     box(bag,wood,0,0,s*.475,.18,.18,.033).rotation.z=PI/4
   }
   const home={x:(i-1)*2.32,z:0}
   bag.position.set(home.x,.648,home.z)
   return {g:bag,home}
 })
}

function robbery({m,layout,roster,spawn,fx,finish}){
 const pads=[{x:0,z:-10.72},{x:0,z:10.72}],speed=m.pace||1
 const {smoke,desert,gate}=layout
 const bags=layout.bags.map(b=>({...b,lock:0})),owned=new Map()
 const racers=roster.map((p,i)=>{
   const x=roster.length===2||roster.length===3&&i===1?0:i<2?-2.28:2.28,z=i%2?-6:6
   spawn(p,x,z)
   return {p,x,z}
 })
 function home(b,delay=0){
   owned.delete(b.owner);b.owner=null;b.dropped=0;b.lock=m.time+delay
   b.g.position.set(b.home.x,.647,b.home.z);b.g.visible=!delay;b.g.rotation.y=0
 }
 function drop(p){
   const b=owned.get(p)
   if(!b)return
   if(Math.abs(p.pos.x)>3.6||Math.abs(p.pos.z)>13.26||p.pos.y<0)return home(b,.64)
   b.owner=null;owned.delete(p)
   b.g.position.set(p.pos.x,.66,p.pos.z);b.dropped=m.time+4;b.lock=m.time+.19
   sound('pop',.36,.74,p.pan)
 }
 const nearestPad=p=>nearest(pads,v=>distance(v,p.pos))
 function plan(){
   for(const p of m.bots){
     const bag=nearest(bags,b=>distance(b.g.position,p.pos)+(b.owner?3:0)+(m.time<b.lock?5:0))
     const to=owned.has(p)?nearestPad(p):bag.g.position
     seek(p,to,m,speed)
     const rival=nearest(roster.filter(q=>q!==p),q=>distance(p.pos,q.pos))
     if(!owned.has(p)&&rival&&distance(p.pos,rival.pos)<1.76&&m.time>(p.cpu.hit||0)){
       p.request='shove';p.cpu.hit=m.time+[1.4,.72,.48][m.skill]
     }
     const ahead=p.pos.z-gate.position.z
     if(ahead>0&&ahead<(2.15+.34*m.skill)*speed&&m.time>(p.cpu.railJump||0)){
       p.action('Space');p.cpu.railJump=m.time+1.4
     }
   }
 }
 const can=p=>!p.disabled&&!p.holder&&!p.captive&&!p.flash&&!p.stagger
 const timeout=()=>best(racers,q=>m.points[q.p.slot],finish)
 function update(){
   const t=Math.max(0,m.time-go)*speed
   for(const [i,s] of desert.entries())s.position.z=(i*24+t*9)%120-48
   smoke.forEach((s,i)=>{
     const age=(i/7+m.time*.56)%1
     s.position.set(sin(i)*.27,1.56+age*3.32,-16.43+age*2.61)
     s.scale.setScalar(Math.sin(PI*age)*.86)
   })
   const last=gate.position.z
   gate.position.z=-22+t*8%44
   gate.visible=Math.abs(gate.position.z)<17
   if(last< -14&&gate.position.z>=-14)sound('bell',.43,.82)
   for(const {p,x,z} of racers){
     if(!t){
       p.pos.x=x;p.pos.z=z;p.core.velocity.setZero();p.guard=.2
       p.hint='Ready · '+Math.ceil(go-m.time);continue
     }
     if(!p.guard&&!p.disabled&&Math.abs(gate.position.z-p.pos.z)<.34&&p.pos.y<1.6){
       drop(p);p.releaseProps();p.fall(.423);p.doll.launch(0,3.8,4.27,1.64)
       fx.burst(p.pos,'hit',.83);sound('thump',.4,.94,p.pan)
     }
     if(!can(p))drop(p)
     const bag=owned.get(p)
     const danger=p.pos.z-gate.position.z
     p.hint=danger>0&&danger<6?'Jump the barrier!':bag?'Bank at either green pad':'Take a gold bag'
     if(bag){
       bag.g.position.copy(p.pos);bag.g.position.y+=1.46
       if(distance(p.pos,nearestPad(p))<1.78&&p.pos.y<1.54){
         home(bag,.86);fx.burst(p.pos,'score');sound('bell',.46,1.33,p.pan)
         m.points[p.slot]++
       }
     }
   }
   if(!t)return
   for(const b of bags){
     b.g.rotation.y+=.036
     if(b.owner||m.time<b.lock)continue
     if(b.dropped&&m.time>b.dropped)home(b)
     b.g.visible=true
     const v=b.g.position
     v.y=.675+.095*sin(m.time*4+b.home.x)
     const p=nearest(roster.filter(p=>can(p)&&!owned.has(p)&&p.pos.y<1.81),p=>distance(p.pos,v))
     if(p&&distance(p.pos,v)<.996){b.owner=p;owned.set(p,b);sound('pop',.3,1.56,p.pan)}
   }
   if(m.points.some(v=>v>=5))timeout()
 }
 return {plan,update,timeout,owned,bags,lost:drop,heading:'Gold / 5',
   status:()=>m.time<go?'Get ready!':'Gold to either green pad · Jump red barriers',
   close(){for(const b of bags)home(b);gate.position.z=-14;gate.visible=true}}
}
export function buildStunts(o){
 if(o.id==='robbery')return railway(o)
 return o.id==='trucks'?stadium(o):lagoon(o)
}
export function playStunts(o){
 return o.m.mode==='robbery'?robbery(o):vehicles(o)
}

// Frenet coordinates on two straights and two semicircles. Both the
// stadium mesh and the race use the same path and signed lane offset.
const R=16,straight=36,half=straight+PI*R,lap=2*half,goal=2*lap
function road(s,lane=0){
 const t=(s%lap+lap)%lap,h=t>=half?-1:1
 const u=t%half,b=Math.max(0,(u-straight)/R)
 return {x:h*(R+lane)*cos(b),z:h*(straight/2-Math.min(u,straight)-(R+lane)*sin(b)),
   yaw:(h<0?-PI:0)-b}
}
function stadium(o){
 const {a,group,box,egg}=o
 bounds(a,48,84)
 const g=group(a.root)
 box(g,0x964828,0,-.52,0,60,.85,97)
 box(g,0x66c955,0,.026,0,11,.16,39)
 for(const x of [-4,0,4])for(let i=-1;i<2;i++){
   box(g,ink,x,1.31,i*12,.17,3.54,.17)
   box(g,red,x+.95,2.52,i*12,1.91,1.056,.13)
   box(g,white,x+.96,2.52,i*12,.55,.55,.146).rotation.z=PI*.25
 }
 const asphalt=new T.BufferGeometry(),pts=[],rgb=[]
 const offsets=[-7.9,-7.2,-6.9,-3.3,3.3,6.9,7.2,7.9]
 for(let i=0;i<176;i++){
   const s=lap*i/176
   const colors=[ink,gold,0xc9793f,0xdd914f,0xc9793f,gold,ink]
   for(let j=0;j<7;j++){
     const tint=new T.Color(colors[j])
     for(const k of [0,1,2,2,1,3]){
       const p=road(s+(k>>1)*lap/176,offsets[j+k%2])
       pts.push(p.x,0,p.z);rgb.push(tint.r,tint.g,tint.b)
     }
   }
   for(const side of sides){
     if(i%3===0){
       const d=road(s,side*3.39)
       box(g,white,d.x,.015,d.z,.12,.021,1.11).rotation.y=-d.yaw
     }
   }
   if(i%2===0){
     const crowd=road(s,10.5)
     box(g,blue,crowd.x,.622,crowd.z,2.62,1.61,3.38).rotation.y=-crowd.yaw
     for(let j=-1;j<=1;j++){
       const p=road(s+j*.54,10+Math.abs(j)*.57)
       egg(g,[gold,white,...colors.slice(0,2),red,0x68ecbd,blue][(i+j+7)%7],
         p.x,1.614+Math.abs(j)*.37,p.z,.379,.65,.379)
     }
   }
 }
 for(const side of sides)raceRail(g,176,.45,.91,
   (i,edge)=>road(lap*(i-.5)/176,side*7.69+edge*.29),i=>(i&2)?ink:white)
 asphalt.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 asphalt.setAttribute('color',new T.Float32BufferAttribute(rgb,3));asphalt.computeVertexNormals()
 const mesh=new T.Mesh(asphalt,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
 mesh.receiveShadow=true;a.root.add(mesh)
 for(let i=0;i<18;i++)for(let row=0;row<2;row++){
   const p=road(.8*row,(i-8.5)*.8)
   for(const y of [.04,7.41+.8*row])box(g,(i+row)%2?white:ink,p.x,y,p.z,.8,y<1?.048:.8,y<1?.8:.4)
 }
 for(const s of sides)box(g,red,R+s*7.21,3.8,17.62,.49,8.52,.57)
 a.jumps=[];a.wrecks=[]
 for(const [s,lane] of [[18,3.54],[half-31,-2.61],[half+18,-3.54],[lap-31,2.61]]){
   const ramp={s,lane};a.jumps.push(ramp)
   // The red supports and striped top follow the same curve. Separate
   // steps used to poke through the paint on the inside of a bend.
   raceRail(g,10,0,.069,(i,edge)=>({
     ...road(s-(10-i)*.51,lane+edge*2.765),y:.14*(i+.5),floor:-.08
   }),(i,face)=>face?red:i%2?gold:ink,false)
   for(let i=0;i<5;i++){
     const p=road(s+1.26+i*.94,lane)
     box(g,0x6a371f,p.x,.027,p.z,5.83,.102,1.46).rotation.y=-p.yaw
     for(const side of sides)egg(g,0xb46a32,p.x+.69*side,.093,p.z,.43,.075,.22)
   }
   const v=road(s+7,-lane),wreck=group(a.root,v.x,0,v.z)
   wreck.rotation.y=-v.yaw
   box(wreck,0x4cb1c7,0,.368,0,4.52,.68,1.75,.12)
   box(wreck,ink,0,.958,0,2.73,.69,1.48)
   box(wreck,chrome,0,1.26,0,2.83,.154,1.53)
   for(const x of [-1.57,1.57])for(const z of [-.84,.84])egg(wreck,ink,x,.287,z,.42,.422,.21)
   a.wrecks.push({s:s+7,lane:-lane,g:wreck})
 }
 pack(g)
 a.models=colors.map(c=>machine(o,c,true))
 lineup(a,true)
}
function machine(o,paint,truck){
 const {a,group,box,cyl,egg}=o
 const g=group(a.root),cab=group(g),tires=[],lights=[]
 let muzzle
 if(truck){
   box(cab,ink,0,1.061,0,2.018,.423,3.54,.16)
   box(cab,paint,0,1.535,0,2.13,.731,3.57,.14)
   box(cab,ink,0,1.96,-.641,1.46,.63,.184)
   box(cab,paint,0,2.12,-.935,2.27,.167,.736)
   box(cab,ink,0,1.44,1.815,1.32,.52,.11)
   box(cab,chrome,0,1.106,-1.824,2.31,.246,.243)
   box(cab,ink,0,1.526,-1.802,1.46,.413,.098)
   for(let j=-2;j<=2;j++)box(cab,white,j*.248,1.611-Math.abs(j)*.04,-1.866,.148,.174,.059).rotation.z=PI*.25
   for(const s of sides){
     box(cab,ink,.88*s,1.565,-1.805,.239,.479,.084)
     box(cab,red,.88*s,1.618,-1.857,.162,.23,.087)
     box(cab,gold,.88*s,1.421,-1.857,.162,.083,.086)
   }
   for(let i=-2;i<=2;i++)box(cab,chrome,i*.244,1.437,1.88,.141,.373,.038)
   for(const s of sides){
     box(cab,white,s*.31,1.91,1.074,.243,.047,1.18)
     box(cab,white,s*.833,1.53,1.786,.387,.266,.119)
     box(cab,ink,s*1.07,1.53,-.351,.061,.477,.862)
     cyl(cab,chrome,s*.821,2.117,-1.45,.131,1.07)
     cyl(cab,ink,s*.821,2.65,-1.45,.121,.046)
     for(const side of sides){
       const w=group(g,s*1.136,.729,side*1.13)
       cyl(w,ink,0,0,0,.706,.797).rotation.z=PI/2
       cyl(w,paint,s*.41,0,0,.449,.062).rotation.z=PI/2
       cyl(w,chrome,s*.454,0,0,.26,.061).rotation.z=PI/2
       for(let j=0;j<10;j++){
         const angle=j*turn/10
         box(w,0x364c63,0,.69*cos(angle),.69*sin(angle),.819,.117,.171).rotation.x=angle
       }
       pack(w);tires.push(w)
     }
   }
 }else{
   // Stepped bow and stern, side ports, rigging and a short striped sail.
   for(let j=-3;j<=3;j++){
     const w=2.79-.173*j*j
     box(cab,wood,0,.05,.556*j,w,1.14,.596)
     box(cab,gold,0,.304,.556*j,w+.036,.128,.597)
     box(cab,0xe29d57,0,.66,.556*j,w+.047,.136,.532)
     if(j%2)for(const d of sides)egg(cab,ink,d*w*.5,.087,j*.555,.098,.203,.203)
   }
   cyl(cab,wood,0,2.05,.24,.102,2.89)
   for(const y of [2.236,3.071])box(cab,ink,0,y,.24,2.97,.108,.13)
   for(let j=-3;j<=3;j++)box(cab,j%2?white:paint,.371*j,2.652,.527-.031*j*j,.371,.825,.126)
   box(cab,paint,.574,3.39,.24,1.13,.475,.072)
   egg(cab,white,.621,3.436,.24,.173,.151,.078)
   for(const side of sides){
     box(cab,white,.621,3.254,.24,.478,.044,.111).rotation.z=side*.16
     for(const back of sides)egg(cab,ink,.621+.065*side,3.447,.24+back*.078,.033)
   }
   for(const s of sides)box(cab,white,0,2.649,.073,1.01,.113,.057).rotation.z=s*.425
   egg(cab,ink,0,2.661,.031,.326,.34,.075)
   for(const s of sides)egg(cab,white,.125*s,2.695,-.052,.065,.093,.05)
   box(cab,white,0,2.535,-.046,.22,.07,.033)
   for(const s of sides)box(cab,paint,s*1.151,.89,-.113,.161,.396,1.427)
   cyl(cab,ink,0,1.07,1.78,.332,1.142).rotation.x=PI/2
   cyl(cab,gold,0,1.07,2.279,.367,.11).rotation.x=PI/2
   muzzle=group(cab,0,1.07,2.39)
   for(let i=0;i<5;i++)lights.push(box(g,mint,(i-2)*.355,.802,-1.29,.273,.101,.48))
 }
 pack(cab)
 const jets=group(g)
 for(const s of sides)egg(jets,truck?gold:white,s*.71,truck?2.846:.03,truck?-1.45:-2.09,.164,truck?.34:.085,truck?.159:.92)
 jets.visible=false
 const sights=truck?[]:range(3,i=>egg(g,paint,0,.19,3.11+i*1.52,.109,.106,.277))
 return {g,cab,jets,lights,tires,muzzle,sights}
}
function lagoon(o){
 const {a,box,cyl,egg,group,circle}=o
 bounds(a,38,38)
 const g=group(a.root)
 cyl(g,0x1cabc0,0,-.46,0,19.5,.87)
 circle(0,.042,0,18.75,white,.059)
 for(let i=0;i<60;i++){
   const x=sin(turn*i/60),z=cos(turn*i/60)
   egg(g,i%2?red:white,x*18.78,.13,z*18.78,.322,.47,.322)
   box(g,0x7cebef,x*(i%13+4),.014,z*(i%13+4),1.286,.033,.112)
 }
 a.reefs=[]
 for(const x of [-5.62,5.62])for(const z of [-5.62,5.62]){
   a.reefs.push({x,z,r:2.31})
   cyl(g,0xffd989,x,.178,z,2.521,.654,2.03)
   cyl(g,wood,x,1.879,z,.247,2.88,.149).rotation.z=.15
   for(let i=0;i<7;i++){
     const angle=i*turn/7
     egg(g,i%2?0x3fba62:0x148b5c,x-.211+sin(angle)*.732,3.25,z+cos(angle)*.732,.381,.258,1.13).rotation.y=angle
     egg(g,ink,x+sin(angle)*1.956,.22,z+cos(angle)*1.956,.43,.58,.426)
   }
   for(const s of sides)egg(g,wood,x+s*.232,2.97,z,.225)
 }
 pack(g)
 a.kegs=range(3,i=>{
   const g=group(a.root,(i-1)*12,0,(i-1)*3.22)
   cyl(g,mint,0,.42,0,.498,.93)
   for(const y of [.071,.794])cyl(g,ink,0,y,0,.531,.119)
   for(const d of sides)box(g,white,0,.913,0,.674,.055,.188).rotation.y=d*PI*.25
   return g
 })
 a.shots=range(24,()=>{
   const ball=group(a.root)
   egg(ball,ink,0,0,0,.314)
   egg(ball,gold,0,0,-.369,.183,.182,.477)
   ball.visible=false;return ball
 })
 a.models=colors.map(c=>machine(o,c,false))
 lineup(a,false)
}

function lineup(a,truck){
 for(const [i,model] of a.models.entries()){
   const theta=i*PI/2
   model.g.position.set(truck?R+(i-1.5)*3.29:-sin(theta)*13,0,truck?18:cos(theta)*13)
   model.g.rotation.set(0,truck?PI:PI-theta,0)
 }
}
function vehicles({m,layout,roster,spawn,controls,finish,fx,knockOut,actionKey}){
 const truck=m.mode==='trucks',pace=m.pace||1,cars=new Map(),skill=m.skill
 for(const shot of layout.shots||[])shot.visible=false
 const shells=[],loot=(layout.kegs||[]).map(g=>({g,time:0})),wrecks=(layout.wrecks||[]).map(w=>({...w,wait:0}))
 const drivers=roster.map((p,i)=>{
   const lane=(i-(roster.length-1)/2)*3.29,yaw=turn*i/roster.length
   const c={p,...layout.models[p.slot],lane,s:0,yaw,speed:0,dx:0,dz:0,side:0,height:0,lift:0,hp:5,
     x:-sin(yaw)*13,z:cos(yaw)*13,brake:0,boost:0,wait:0,flash:0,nitro:true}
   if(truck)Object.assign(c,road(0,lane))
   spawn(p,c.x,c.z)
   p.gearHands={[-1]:new T.Vector3(-.334,.026,.495),1:new T.Vector3(.334,.026,.495)}
   cars.set(p,c);pose(c)
   return c
 })
 for(const model of layout.models)model.g.visible=drivers.some(c=>model.g===c.g)
 function pose(c){
   const {p,x,z,g,yaw,tires}=c
   const y=truck?c.height:.058*sin(m.time*3+p.slot)
   const tilt=truck?clamp(-c.lift*.031,-.28,.27):0
   g.position.set(x,y,z)
   g.rotation.set(tilt,PI-yaw,truck?-c.side*.015:sin(m.time*3+p.slot)*.052,'YXZ')
   c.jets.visible=truck?!!c.boost:Math.abs(c.speed)>2
   c.cab.rotation.z=c.flash*.27*sin(38*m.time)
   for(const w of tires)w.rotation.x=c.s/.736
   c.lights.forEach((v,i)=>{v.visible=i<c.hp})
   let clear=!c.wait
   for(const dot of c.sights){
     const d=dot.position.z,a=x+sin(yaw)*d,b=z-cos(yaw)*d
     clear=clear&&hypot(a,b)<18.5&&!layout.reefs.some(r=>hypot(a-r.x,b-r.z)<r.r+.24)
     dot.visible=clear
   }
   const seat=truck?-.12:-.71
   p.pos.set(x+sin(yaw)*seat,y+(truck?2.16:1.286),z-cos(yaw)*seat)
   p.core.quaternion.setFromAxisAngle(up,PI-yaw)
   for(const {arm,side,b} of p.limbs){
     const reach=arm?.41:.26,shift=-side*(arm?.36:.211)
     b.position.set(p.pos.x+shift*cos(yaw)+reach*sin(yaw),p.pos.y-(arm?0:.51),p.pos.z+shift*sin(yaw)-reach*cos(yaw))
     b.quaternion.copy(p.core.quaternion)
   }
   m.points[p.slot]=truck?Math.min(Math.floor(goal),Math.floor(c.s)):c.hp
 }
 function impact(c,k=1){
   c.flash=.39;fx.burst(c.p.pos,'hit',k)
   sound('thump',.49,.86,c.p.pan)
 }
 function race(c,dt,u){
   const {p}=c
   let steer=u.x,use=u.use
   if(p.cpu){
     const target=nearest(layout.jumps,k=>(k.s-c.s+3*lap)%lap)
     const lane=skill?target.lane+.52*sin(.08*c.s+p.slot):2.73*cos(c.s*.06+p.slot)
     steer=(lane-c.lane)*.821-c.side*.076
     use=skill>0&&!c.lift
   }
   if(use&&c.nitro&&!c.boost){
     c.boost=1.174;c.nitro=false;c.brake=0;sound('whip',.49,.72,p.pan)
   }
   const max=p.cpu?[10,12.48,14.31][skill]:14.4
   const top=(c.brake?2:c.boost?22:max)*pace,accel=(c.brake?33:c.boost?24:8)*dt
   c.speed+=clamp(top-c.speed,-accel,accel)
   c.side+=(clamp(steer,-1,1)*10.76-c.side)*Math.min(1,dt*(c.lift?3:8))
   c.lane+=c.side*dt
   if(Math.abs(c.lane)>5.89){
     if(!c.flash&&c.speed>7){impact(c,.61);c.speed*=.68}
     c.lane=Math.sign(c.lane)*5.89;c.side*=-.38
   }
   const prior=c.s
   c.s+=c.speed*dt/(1+.012*c.lane)
   if(c.lift||c.height>1.41){
     c.lift-=19.6*dt;c.height+=c.lift*dt
     if(c.height<=0){
       c.nitro=true;c.height=c.lift=0
       sound('bounce',.46,.69,p.pan);fx.burst(c.p.pos,'wind',.48)
     }
   }else c.height=0
   const pass=s=>prior<s&&c.s>=s,base=Math.floor(c.s/lap)*lap
   for(const jump of layout.jumps){
     const s=base+jump.s
     if(Math.abs(c.lane-jump.lane)>3.08)continue
     if(!c.lift&&c.s>=s-5&&c.s<s)c.height=1.4*(c.s-s+5)/5
     if(pass(s)){
       c.height=1.4;c.lift=2.84+.352*c.speed
       sound('swish',.32,1.15,p.pan)
     }
     if(pass(s+3.03)&&c.height<.59){
       c.speed*=.32;c.boost=0;impact(c,.77)
     }
   }
   for(const w of wrecks){
     if(!w.wait&&pass(base+w.s)&&Math.abs(c.lane-w.lane)<3.07&&c.height<.91){
       w.g.scale.y=.21;w.wait=6
       c.speed*=.72;impact(c);sound('crate',.48,.76,p.pan)
     }
   }
 }
 function helm(c,dt,u){
   let steer=u.x,gas=-u.z,use=u.use
   if(c.p.cpu){
     const target=nearest(drivers.filter(q=>q!==c&&q.hp),q=>distance(q,c))
     if(!target)return
     const range=distance(c,target),lead=range*[0,.61,.97][skill]/(21*pace)
     let angle=Math.atan2(target.x+target.dx*lead-c.x,c.z-target.z-target.dz*lead)
     const error=wrap(angle-c.yaw)
     use=Math.abs(error)<[.19,.113,.082][skill]&&range<30
     gas=range<5?-.56:range<9?.08:Math.abs(error)>1.16?.12:.79
     for(const reef of layout.reefs){
       const dx=reef.x-c.x,dz=reef.z-c.z,across=dx*cos(angle)+dz*sin(angle),ahead=dx*sin(angle)-dz*cos(angle)
       if(ahead>0&&ahead<Math.min(7,range)&&Math.abs(across)<3.92){
         angle-=Math.sign(across||1)*1.12;gas=.77;use=false;break
       }
     }
     steer=wrap(angle-c.yaw)*(2.1+skill*.69)
   }
   c.yaw+=clamp(steer,-1,1)*dt*(c.brake?3.38:2.33)
   const target=(c.brake?0:clamp(gas,-1,1)*6.89*pace)
   const f=dt*(c.brake?32:9.11)
   c.speed+=clamp(target-c.speed,-f,f)
   c.dx+=(c.speed*sin(c.yaw)-c.dx)*dt*5.2
   c.dz+=(-c.speed*cos(c.yaw)-c.dz)*dt*5.2
   c.x+=c.dx*dt;c.z+=c.dz*dt
   if(use&&!c.wait)fire(c)
   for(const reef of layout.reefs){
     const d=distance(c,reef)
     if(d<3.96){
       const axis=Math.atan2(c.x-reef.x,c.z-reef.z)
       c.x=reef.x+sin(axis)*3.96;c.z=reef.z+cos(axis)*3.96
       c.speed*=.74;c.dx=sin(axis)*2;c.dz=cos(axis)*2
     }
   }
   const edge=hypot(c.x,c.z)
   if(edge>17.15){
     c.x*=17.15/edge;c.z*=17.15/edge
     c.dx=-c.x*.166;c.dz=-c.z*.166;c.speed*=.71
   }
   for(const keg of loot)if(!keg.time&&c.hp<5&&distance(c,keg.g.position)<1.86){
     keg.time=13;keg.g.visible=false;c.hp++
     sound('bell',.43,1.28,c.p.pan);fx.burst(c.p.pos,'score',.59)
   }
 }
 function fire(c){
   const g=layout.shots.find(g=>!g.visible)
   if(!g)return
   // Fire from the animated bow, including list and swell.
   pose(c);c.muzzle.getWorldPosition(g.position)
   const v=new T.Vector3(0,0,1).applyQuaternion(c.g.quaternion)
   g.visible=true;g.quaternion.copy(c.g.quaternion)
   shells.push({g,c,age:0,v})
   c.dx-=v.x*1.17;c.dz-=v.z*1.17
   c.wait=c.p.cpu?[2.27,1.47,1.06][skill]:.94
   fx.burst(g.position,'hit',.38);sound('boom',.51,.94,c.p.pan)
 }
 function volley(dt){
   for(let i=shells.length-1;i>=0;i--){
     const shot=shells[i],{c,g,v}=shot,at=g.position
     shot.age+=dt*pace
     at.addScaledVector(v,21*dt*pace)
     at.y=1.07+1.52*shot.age-1.42*shot.age*shot.age
     const reef=layout.reefs.some(r=>distance(at,r)<r.r+.24)
     const victim=!reef&&drivers.find(q=>q!==c&&q.hp&&distance(q,at)<1.681)
     if(victim){
       if(!victim.flash){
         impact(victim,1.14);victim.hp--
         victim.dx+=v.x*5;victim.dz+=v.z*5
       }
     }else if(!reef&&at.y>0&&hypot(at.x,at.z)<19)continue
     else fx.burst(at,reef?'hit':'wind',.6)
     shells.splice(i,1);g.visible=false
   }
   // Resolve the whole volley before declaring the winner.
   for(const c of drivers)if(!c.hp&&!c.p.out){
     fx.burst(c.p.pos,'wind',1.8);sound('water',.59,.78,c.p.pan)
     c.g.visible=false;knockOut(c.p)
   }
 }
 function collide(a,b){
   if(truck){
     const ds=(a.s-b.s+lap*2.5)%lap-half
     const d=b.lane-a.lane
     if(Math.abs(ds)>=3.49||Math.abs(d)>=3||Math.abs(a.height-b.height)>1.33)return
     if(Math.abs(ds)>2&&Math.abs(d)<2.54){
       const [front,back]=ds>0?[a,b]:[b,a]
       const push=Math.max(0,back.speed-front.speed)*.72
       front.speed+=push;back.speed-=push
       front.s+=(3.49-Math.abs(ds))*.53;back.s-=(3.49-Math.abs(ds))*.47
     }else{
       const sign=Math.sign(d)||1,move=(3-Math.abs(d))*.5
       a.lane-=sign*move;b.lane+=sign*move
       a.side=-sign*3.32;b.side=sign*3.32
     }
   }else{
     const d=distance(a,b)
     if(d>=3.59)return
     const x=d?(a.x-b.x)/d:1,z=d?(a.z-b.z)/d:0,half=(3.59-d)*.5
     a.x+=x*half;a.z+=z*half;b.x-=x*half;b.z-=z*half
     a.dx+=x*2.36;a.dz+=z*2.36;b.dx-=x*2.36;b.dz-=z*2.36
   }
 }
 const timeout=()=>best(drivers,c=>truck?c.s:c.hp,finish)
 function update(dt){
   const ready=m.time<go
   for(const w of wrecks){
     w.wait=Math.max(0,w.wait-dt)
     if(!w.wait)w.g.scale.y=1
   }
   for(const k of loot){
     k.time=Math.max(0,k.time-dt);k.g.visible=!k.time
     k.g.position.y=.12*sin(m.time*2.9+k.g.position.x)
   }
   for(const c of drivers){
     if(!c.hp||ready)continue
     for(const key of ['brake','wait','boost','flash'])c[key]=Math.max(0,c[key]-dt)
     const u=controls.get(c.p)
     if(u.jump){c.brake=.48;c.boost=0}
     if(truck)race(c,dt,u)
     else helm(c,dt,u)
   }
   for(let i=0;i<drivers.length;i++)for(let j=i+1;j<drivers.length;j++){
     const a=drivers[i],b=drivers[j]
     if(a.hp&&b.hp)collide(a,b)
   }
   if(!truck)volley(dt)
   for(const c of drivers){
     if(!c.hp){m.points[c.p.slot]=0;continue}
     if(truck){
       Object.assign(c,road(c.s,c.lane))
       c.yaw+=Math.atan2(c.side,14)*.55
     }
     pose(c)
     const key=actionKey(c.p)
     c.p.hint=ready?'Ready · '+Math.ceil(go-m.time):truck?
       (c.s>=lap?'Final lap':'Lap 1')+(c.boost?' · Nitro!':c.nitro?' · '+key+' Nitro':' · Hit a ramp'):
       c.wait?'Loading · '+c.wait.toFixed(1)+'s':key+' · Fire'
   }
   if(truck&&drivers.some(c=>c.s>=goal))timeout()
   if(!truck&&drivers.filter(c=>c.hp).length<=1)timeout()
 }
 function view(p,camera,yaw,pitch,zoom){
   const c=cars.get(p),theta=(truck?road(c.s+4).yaw:c.yaw)-yaw
   const x=sin(theta),z=-cos(theta)
   const y=c.height*.62,reach=(truck?8.23:10.47)*zoom,look=truck?5.33:6.42
   camera.position.set(c.x-x*reach,y+((truck?6.86:10.86)+pitch*5)*zoom,c.z-z*reach)
   camera.lookAt(c.x+x*look,y+1.03,c.z+z*look)
 }
 function close(){
   lineup(layout,truck)
   for(const c of drivers)c.p.gearHands=null
   for(const obj of layout.shots||[])obj.visible=false
   for(const k of loot)k.g.visible=true
   for(const w of wrecks)w.g.scale.y=1
   for(const c of layout.models){
     c.g.visible=true;c.jets.visible=false;c.cab.rotation.z=0
     for(const h of [...c.lights,...c.sights])h.visible=true
   }
 }
 return {manual:true,cars,shells,timeout,update,view,close,heading:truck?'Meters / '+Math.floor(goal):'Hull / 5',
   status:()=>m.time<go?'Get ready!':truck?'Two laps · Jump the mud · Nitro on landing':'Sink rivals · Green barrels repair · Anchor to turn'}
}
