import * as T from 'three'
import {Box,Quaternion,Vec3} from 'cannon-es'
import {panels} from './panels.js'

// District colors, from the plaster up through the roof and the trim.
const styles={
 alpine: [[0xf5c990,0xf5e6ca,0xe68c69],[0xc53e4a,0x236582],0x773f32],
 pine:   [[0xc77c42,0xd99051,0xebad76],[0x116c61,0x284660],0x653930],
 orchard:[[0xe45548,0xb93937,0xf6a348],[0x264f67,0x236460],0xffedbf],
 dunes:  [[0xffefe0,0xffd5a4,0xffe6c6],[0x0d99aa,0x3065bc],0x126e91],
 mesa:   [[0xff9666,0xffc270,0xeb6c4a],[0x9e4441,0x674564],0x048584],
 marsh:  [[0x83dbc9,0x71bee2,0xa5d483],[0x236384,0xe7544c],0x245785],
 meadow: [[0xffedcb,0xffc567,0xff9f86],[0xe45a45,0x237c73],0x75462f],
 moor:   [[0xc4b9d1,0xffdaae,0xeca5b3],[0x604996,0x2a466d],0x574376]
}
const cream=0xfff3d9,snow=0xf5faff,wood=0xb57148,ink=0x20385a,gold=0xffbf32,red=0xe94339
const sides=[-1,1]
const variant=(index,multiplier)=>Math.abs(Math.sin((index+1)*multiplier)*817.43)%1

export function ruralScenery(district,landscape){
 const {site,paint,solid,buildings,add,block,tiltBlock,post,ball,wreck}=district
 const leaves=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,9)
 const peak=new T.Shape()
 peak.moveTo(0,0);peak.lineTo(1,0);peak.lineTo(0,1);peak.closePath()
 const wedge=new T.ExtrudeGeometry(peak,{depth:1,bevelEnabled:false}).translate(0,0,-.5)
 const crown=(...args)=>add(leaves,...args)
 const spire=(c,x,y,z,r,h)=>add(cone,c,x,y,z,r,h,r)
 const slope=(c,x,y,z,w,h,d,angle)=>tiltBlock(c,x,y,z,w,h,d,0,angle)
 // Only test foundations on patches touched by an excavation. Fixtures
 // follow normal damage and repair rules. Thin surface details need no
 // extra colliders, but must disappear if their soil is dug away.
 const foundations=new Map()
 function watch(base,refresh){
   if(!foundations.has(base))foundations.set(base,[])
   foundations.get(base).push(refresh)
 }
 landscape.refreshScenery=dirty=>{
   for(const {part} of dirty)for(const refresh of foundations.get(part)||[])refresh()
 }
 function surface(x,y,z){
   const base=site.at(x,z),extras=[]
   function refresh(){
     const visible=!!base.hp&&landscape.height(x,z)>=y-.082
     for(const extra of extras)extra.visible=visible
   }
   watch(base,refresh)
   base.extras.push({set visible(on){refresh()}})
   paint({extras})
 }
 function fixture(...args){
   const part=solid(...args)
   part.g.updateMatrix();part.g.matrixAutoUpdate=false
   if(part.base){
     const {x,z}=part.g.position
     const planted=part.kind==='tree'||part.kind==='outcrop'
     const min=landscape.height(x,z)-(planted?.39:.18)
     part.canSupport=()=>!!part.base.hp&&landscape.height(x,z)>=min
     watch(part.base,()=>{
       if(part.hp&&!part.canSupport())wreck.hit(part.bodies[0],part.max,part.g.position)
     })
   }
   return part
 }
 function house(lot){
   const {x,y,z,biome,index}=lot
   const [colors,roofs,trim]=styles[biome]
   const plaster=colors[Math.floor(variant(index,7.79)*3)]
   const roof=roofs[+(variant(index,3.8)>.5)]
   const alpine=biome==='alpine',barn=biome==='orchard',pine=biome==='pine'
   const adobe=biome==='mesa'||biome==='dunes',marsh=biome==='marsh'
   const w=10.4+Math.floor(variant(index,11.9)*5)*.36
   const d=9.6+Math.floor(variant(index,17.1)*4)*.41
   const h=barn?4.49+variant(index,6.1)*.26:3.74+variant(index,6.1)*.84
   const f=z+d/2,b=z-d/2,l=w/2,door=barn?1.83:1.26
   const r=y+h,frame=adobe?trim:cream,base=pine||barn?'wood':'stone'
   const walls=[],caps=[],topWalls=[]
   Object.assign(lot,{w,d,h,roofColor:roof,roofs:caps,walls})
   function sections(kind,a,v,c,width,height,depth,hp){
     const grid=panels(a,v,c,width,height,depth,(X,Y,Z,W,H,D)=>
       fixture(kind,X,Y,Z,W,H,D,base,hp,kind==='wall'&&Y-H/2<y+.01?site.at(X,Z):false))
     paint(grid)
     return grid
   }
   function restOn(piece,supports){
     piece.supports=supports
     for(const p of supports)site.support(piece,p)
   }
   function wall(a,c,width,depth){
     const grid=sections('wall',a,y+h*.5,c,width,h,depth,5)
     for(const {Y,part} of grid.cells){
       walls.push(part)
       if(Y.hi===Infinity)topWalls.push(part)
       if(Y.lo!==-Infinity)restOn(part,grid.cells.filter(cell=>cell.Y.hi===Y.lo).map(cell=>cell.part))
     }
     // The plinth is the bottom course of the wall, including the
     // underside exposed when the ground beneath it gives way.
     block(plaster,a,y+(h+.56)/2,c,width,h-.56,depth)
     block(trim,a,y+.28,c,width+.036,.56,depth+.036)
     return grid
   }
   function window(a,c,dx,dz,width){
     // The layered glass meets the frame and crossbars edge to edge,
     // even if a break cuts across the narrow top pane.
     function pane(color,v,push,u,vsize,t){
       block(color,a+dx*push,y+v,c+dz*push,dz?u:t,vsize,dx?u:t)
     }
     pane(frame,2.1,0,width,1.71,.085)
     pane(0x2a88ac,2.1,.0775,width-.27,1.44,.07)
     pane(0x74d9ee,2.43,.1375,width-.31,.66,.05)
     pane(frame,2.1,.1775,.084,1.42,.03)
     pane(frame,2.1,.1775,width-.24,.094,.03)
     pane(trim,1.18,.16,width+.19,.14,.085)
   }
   const fronts=[],rearPanels=[]
   for(const s of sides){
     const rear=x+s*l*.5
     rearPanels.push(wall(rear,b+.18,l,.36))
     window(rear,b,0,-1,1.98)
     for(const side of sides){
       const mid=z+side*(d-.72)/4
       wall(x+s*(l-.18),mid,.36,(d-.72)/2)
       window(x+s*l,mid,s,0,1.84)
       block(frame,x+s*l,y+h*.5,mid+side*((d-.72)/4-.12),.18,h-.04,.27)
       // Framed panes on the room side keep even a broken-open cottage furnished.
       block(trim,x+s*(l-.37),y+2.01,mid,.102,1.82,1.97)
       block(0x58bee1,x+s*(l-.43),y+2.01,mid,.051,1.57,1.72)
       block(cream,x+s*(l-.47),y+2.01,mid,.05,1.6,.096)
     }
     const mid=x+s*(door+l)*.5
     fronts.push(wall(mid,f-.18,l-door,.36).pick(x+s*door,r,f))
     for(const dx of [door+.085,l-.1])block(frame,x+s*dx,y+h*.5,f+.055,.19,h-.04,.18)
     if(pine){
       for(let j=0;j<7;j++){
         const v=y+(.5+j)*h/7
         crown(wood,x+s*(l-.12),v,f+.15,.27,.25,.19)
         crown(0xffc073,x+s*(l-.12),v,f+.266,.18,.17,.1)
       }
     }
     if(barn){
       const brace=l-door-.36
       for(const t of sides)for(const half of sides)slope(cream,
         mid+half*brace/4,y+h*.5+t*half*.665,f+.105,Math.hypot(brace,2.66)*.5,.18,.145,t*Math.atan2(2.66,brace))
       block(cream,mid,y+.72,f+.066,l-door,.19,.13)
     }else{
       window(mid,f,0,1,Math.min(1.86,l-door-.54))
       if(adobe){
         for(let j=0;j<3;j++)block(j%2?cream:roof,mid+(j-1)*.68,y+3,f+.31,.66,.23,.72)
       }else if(marsh){
         for(const t of sides){
           const shutter=mid+t*1.04
           block(trim,shutter,y+2.12,f+.083,.26,1.52,.12)
           block(cream,shutter,y+2.12+t*.51,f+.17,.23,.12,.08)
         }
         block(trim,mid,y+.85,f+.063,l-door-.04,.11,.13)
       }else{
         block(wood,mid,y+1.06,f+.24,1.66,.25,.42)
         for(let j=-1;j<=1;j++){
           crown(0x41ae55,mid+j*.49,y+1.25,f+.24,.32,.195,.21)
           ball(j?red:gold,mid+j*.49,y+1.43,f+.25,.13)
         }
       }
     }
     block(trim,mid,y+h-.29,f+.04,l-door-.04,.086,.092)
   }
   // The open passage stays 2.52 m wide, even in the smallest cottage.
   const opening=barn?3.48:2.85
   const lintel=sections('lintel',x,y+(h+opening)/2,f-.18,door*2,h-opening,.36,4)
   for(const {part} of lintel.cells)restOn(part,fronts)
   block(plaster,x,y+(h+opening)/2,f-.18,door*2,h-opening,.36)
   block(frame,x,y+opening+.07,f+.09,door*2+.32,.16,.3)
   block(trim,x,y+opening+.42,f+.073,1.31,.39,.14)
   block(0xffe379,x,y+opening+.42,f+.16,.91,.2,.08)
   const plank=(w-.65)/3
   for(const i of [-1,0,1])for(const j of [-1,0,1]){
     const a=x+i*plank,c=z+j*(d-.67)/3
     surface(a,y,c)
     block(0xf0bd7d,a,y+.015,c,plank-.01,.04,(d-.67)/3-.01)
   }
   surface(x,y,z+.39)
   block(roof,x,y+.045,z+.39,3.65,.025,2.7)
   block(cream,x,y+.063,z+.39,3.43,.021,2.47)
   block(plaster,x,y+.075,z+.39,3.18,.012,2.26)
   for(const s of sides)block(roof,x,y+.092,z+.39,1.24,.015,.29,s*.77)
   surface(x,y,f+.54)
   block(trim,x,y+.036,f+.5,door*1.93,.077,.87)
   block(gold,x,y+.08,f+.5,door*1.53,.022,.13)
   const fit=index%3
   const room=b+1.1
   fixture(fit===0?'hearth':fit===1?'sofa':'workbench',x,y+.58,room,2.85,1.16,1,'wood',4)
   if(fit===0){
     block(ink,x,y+.61,room,2.71,1.22,.96)
     for(const s of sides)block(0xaa6958,x+s*1.07,y+.61,room+.49,.43,1.19,.22)
     block(wood,x,y+1.27,room,3.07,.23,1.28)
     block(0x6a3641,x,y+.11,room+.47,1.79,.16,.39)
     for(let j=-1;j<=1;j++)crown(j?0xff832e:0xffe379,x+j*.4,y+.49,room+.49,.29,j?.35:.5,.16)
   }else if(fit===1){
     block(wood,x,y+.23,room,2.86,.39,1.12)
     block(trim,x,y+.82,room-.37,2.8,.96,.33)
     for(const s of sides){
       block(roof,x+s*.68,y+.56,room,1.29,.34,.92)
       slope(cream,x+s*.96,y+.96,room,.54,.52,.19,-s*.28)
     }
   }else{
     for(const s of sides)block(wood,x+s*1.18,y+.47,room,.19,.94,.88)
     block(trim,x,y+.94,room,2.89,.18,1)
     for(let j=0;j<3;j++)block([red,gold,cream][j],x-.67+j*.074,y+1.09+j*.12,room,.75,.115,.52)
     post(ink,x+.84,y+1.27,room,.065,.63)
     spire(0xffdf83,x+.84,y+1.65,room,.41,.62)
   }
   // A furnished bedroom behind a full-height partition. Keep both
   // doorways on the same axis for a clear route to the back room.
   const divider=z-.74,passage=1.36
   for(const s of sides){
     const u=x+s*(l+passage-.35)/2,panel=l-passage-.35
     const partition=sections('partition',u,y+h/2,divider,panel,h,.2,4)
     for(const {part,X,Y} of partition.cells){
       if(Y.lo===-Infinity)site.support(part,site.at(X.center,divider))
       else restOn(part,partition.cells.filter(q=>q.X===X&&q.Y.hi===Y.lo).map(q=>q.part))
     }
     block(frame,u,y+(h+.96)/2,divider,panel-.02,h-.96,.2)
     block(trim,u,y+.48,divider,panel-.02,.96,.23)
     block(wood,x+s*passage,y+1.61,divider,.18,3.18,.31)
     block(roof,u,y+2,divider+.12,1.67,1.23,.1)
     block(cream,u,y+2,divider+.19,1.45,1.02,.08)
     ball(gold,u,y+2.17,divider+.26,.25,.25,.04)
     block(0x35a48c,u,y+1.73,divider+.27,1.44,.45,.05)
   }
   const host=district.residences.cottage({x,y,z,w,d},fixture,true)
   const left=x-l+1.68,mid=b+1.91
   fixture('bed',left,y+.46,mid,2.03,.92,2.36,'wood',4)
   block(wood,left,y+.31,mid,2.1,.62,2.38)
   block(cream,left,y+.71,mid,2.05,.32,2.33)
   block(host.accent,left,y+.86,mid+.34,2.08,.22,1.57)
   for(let i=0;i<1+index%4;i++)block(cream,left,y+.98,mid+.92-i*.2,2.05,.029,.083)
   block(trim,left,y+1.15,mid-1.11,2.12,.91,.16)
   ball(cream,left,y+.92,mid-.65,.81,.21,.33)
   const shelf=x+l-1.55
   fixture('cabinet',shelf,y+1.1,b+1.06,2.1,2.2,.93,'wood',4)
   block(wood,shelf,y+1.1,b+1.06,2.1,2.2,.93)
   for(const s of sides){
     block(plaster,shelf+s*.51,y+1.14,b+1.54,.95,1.94,.07)
     ball(gold,shelf+s*.13,y+1.16,b+1.64,.073)
   }
   // The rear artwork consists of two silhouettes and a sun cut from the
   // same shapes as the roof. Each side vanishes with its own rear wall.
   for(const s of sides){
     paint(rearPanels[(s+1)/2])
     const u=x+s*.74
     block(trim,u,y+2.53,b+.404,1.45,1.36,.088)
     block(0x71d2de,u,y+2.53,b+.457,1.31,1.18,.062)
     add(wedge,0x30776b,x,y+2,b+.52,1.29,s<0?.93:.79,.045,s===1?0:Math.PI)
     if(s>0)ball(gold,x+1,y+2.76,b+.56,.19,.19,.036)
   }

   const width=l+.4,depth=d+.84
   const rise=adobe?0:(pine?3.11:alpine||barn?2.54:marsh?1.18:1.89)
   // The sloping surface can be longer than its horizontal cell. Split
   // along the actual pitch, keeping each shape on its owner's rigid body.
   function collider(part,a,v,c,w,h,d,angle=0){
     const body=part.bodies[0],p=body.position
     const nx=Math.ceil(w/2.4),ny=Math.ceil(h/2.4)
     for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
       const dx=w*((i+.5)/nx-.5),dy=h*((j+.5)/ny-.5)
       const offset=new Vec3(a-p.x+dx*Math.cos(angle),v-p.y+dx*Math.sin(angle)+dy,c-p.z)
       body.addShape(new Box(new Vec3(w/nx/2,h/ny/2,d/2)),offset,new Quaternion().setFromEuler(0,0,angle))
     }
   }
   for(const s of sides){
     const a=x+s*width*.5
     // Survey the level beams as one span across both faces. Register
     // only the top course of masonry as potential load-bearing anchors.
     const top=sections('roof',a,r+.24,z,width,.48,depth,6)
     const shape=(...args)=>top.split(...args,collider)
     block(frame,a,r+.12,z,width,.24,depth)
     block(roof,a,r+.36,z,width,.24,depth)
     for(const {X,Z,part} of top.cells){
       caps.push(part);restOn(part,topWalls)
       buildings.push({x:X.center,z:Z.center,w:X.size,d:Z.size,c:roof,part,rural:true})
       if(!rise)continue
       paint(part)
       const angle=-s*Math.atan2(rise,width)
       const step=rise*X.size/width
       const u=X.center-s*X.size/2
       const fill=Math.max(0,rise*(1-Math.abs(X.center-x)/width)-step*.5)
       const mid=r+.57+fill+step*.5
       const start=Math.max(b,Z.lo),end=Math.min(f,Z.hi),center=(start+end)/2
       if(fill>.001){
         block(plaster,X.center,r+.48+fill*.5,center,X.size,fill,end-start)
         collider(part,X.center,r+.48+fill*.5,center,X.size,fill,end-start)
       }
       add(wedge,plaster,u,r+.48+fill,center,X.size,step,end-start,s>0?0:Math.PI)
       // Extend the inner edge just enough for the pitched upper faces
       // to meet over the ridge instead of leaving a notch down the seam.
       const ridge=s<0?X.hi===Infinity:X.lo===-Infinity
       const overlap=ridge?.135*rise/width+.01:0
       const len=Math.hypot(X.size,step)+overlap
       const sx=X.center-s*.5*overlap*Math.cos(angle),sy=mid-s*.5*overlap*Math.sin(angle)
       slope(roof,sx,sy,Z.center,len,.27,Z.size,angle)
       collider(part,sx,sy,Z.center,len,.27,Z.size,angle)
       if(alpine)slope(snow,X.center,mid+.18,Z.center,len,.18,Z.size,angle)
       if(Z.hi===Infinity||Z.lo===-Infinity){
         const edge=z+(Z.hi===Infinity?1:-1)*depth*.5
         slope(frame,sx,sy,edge,len,.27,.12,angle)
       }
     }
     paint(top)
     if(rise){
       block(alpine?snow:roof,x+s*.085,r+rise+(alpine?.75:.61),z,.17,.21,depth)
       if(!marsh)block(trim,x+s*.12,r+.48+rise*.43,f+.055,.2,rise*.89,.12)
       if(pine||barn||alpine){
         slope(trim,x+s*.74,r+.48+rise*.19,f+.055,1.54,.135,.11,-s*.68)
         block(trim,a,r+.46,f+.08,width-.04,.19,.16)
       }else if(marsh){
         // Half a life ring on each gable. Its colored bands follow
         // their own half if the opposite side is knocked down.
         for(let j=0;j<4;j++){
           const angle=(j-1.5)*Math.PI/4
           slope(j%2?red:cream,x+s*.385*Math.cos(angle),r+.96+s*.385*Math.sin(angle),f+.22,.19,.39,j%2?.18:.16,angle)
         }
       }else if(biome==='meadow'){
         for(let j=0;j<4;j++){
           const angle=(j-1.5)*Math.PI/4
           crown(cream,x+s*.45*Math.cos(angle),r+1.24+.45*Math.sin(angle),f+.17,.28,.18,.11,0,s*angle)
         }
         crown(gold,x+s*.085,r+1.24,f+.24,.24,.31,.16)
       }else if(biome==='moor'){
         slope(trim,x+s*.83,r+1.06,f+.09,.68,.68,.16,Math.PI/4)
         slope(0xffe379,x+s*.83,r+1.06,f+.19,.46,.46,.12,Math.PI/4)
       }
     }else{
       block(plaster,x+s*(l-.06),r+.67,z,.32,.56,d)
       shape(x+s*(l-.06),r+.67,z,.32,.56,d)
       for(const end of sides)block(plaster,a,r+.67,z+end*(d/2-.14),l,.53,.27)
       for(let j=1;j<=4;j++)block(trim,x+s*l*j/5,r-.15,f+.13,.18,.18,.49)
     }
     if(s===-1){
       post(ink,x-.53,r-.23,z,.058,.51)
       ball(0xffe379,x-.53,r-.56,z,.28,.24,.28)
     }
     if(s>0&&biome==='dunes'){
       const u=x+l*.39
       ball(roof,u,r+.52,z-.58,1.74,2.09,1.74)
       ball(gold,u,r+2.65,z-.58,.19)
       collider(top.pick(u,r,z-.58),u,r+1.26,z-.58,2.4,1.67,2.4)
     }else if(s<0&&biome==='mesa'){
       const u=x-l*.52
       block(plaster,u,r+1.76,z-1.11,1.81,2.69,1.81)
       block(trim,u,r+3.09,z-1.11,2.14,.29,2.14)
       block(0xffe379,u,r+2.48,z-.19,.76,.64,.06)
       shape(u,r+1.76,z-1.11,1.86,2.88,1.86)
     }else if(s<0&&biome==='moor'){
       const u=x-l*.51
       post(plaster,u,r+2.07,z-.87,1.06,3.98)
       post(0xffe379,u,r+3.6,z-.87,1.08,.56)
       spire(roof,u,r+5.23,z-.87,1.44,2.5)
       ball(gold,u,r+6.53,z-.87,.19)
       collider(top.pick(u,r,z-.87),u,r+2.71,z-.87,1.87,4.52,1.87)
     }else if(s<0&&!adobe&&!marsh){
       const u=x-l*.55
       block(0x975044,u,r+1.58,z-1.28,.88,2.75,.95)
       block(frame,u,r+3,z-1.28,1.06,.22,1.14)
       block(ink,u,r+3.12,z-1.28,.75,.07,.8)
       shape(u,r+1.61,z-1.28,.89,2.88,.96)
     }
   }
 }

 function grow(plant){
   const {x,y,z,biome,index}=plant
   const dry=biome==='dunes'||biome==='mesa',marsh=biome==='marsh'
   const scale=.75+variant(index,35.6)*.67,kind=variant(index,11.27)
   const ground=site.at(x,z),rock=kind>.89
   const tall=kind<(dry?.31:biome==='pine'?.71:.48)
   if(!ground)return
   if(rock||tall){
     const height=rock?1.64:dry?2.75:3.37
     const radius=rock?1.21:.31
     const h=height*scale,w=radius*scale
     plant.part=fixture(rock?'outcrop':'tree',x,y+h*.5-.19,z,w*2,h+.38,w*2,
       rock?'stone':'wood',rock?5:3,ground)
   }else{
     surface(x,y,z);plant.part=ground
   }
   const s=scale
   if(rock){
     crown(dry?0xcf7544:0x71879e,x,y+.52*s,z,1.58*s,1.3*s,1.29*s)
     crown(dry?0xf9aa5c:biome==='alpine'?snow:0x779956,x,y+1.5*s,z,.98*s,.35*s,.85*s)
   }else if(!tall){
     // Small plants sit only on the ground part. They are passable,
     // and disappear with it just like the city pavement markings.
     const flower=biome==='moor'?0xbd7fd5:biome==='alpine'?snow:index%2?gold:0xfd7a79
     if(marsh){
       for(const j of [-1,0,1]){
         const h=(.69+.19*j)*s
         block(0x548331,x+j*.21,y+h*.43,z,.067,h*1.14,.067)
         crown(0x985938,x+j*.21,y+h,z,.095,.23,.09)
       }
     }else if(dry){
       for(const j of [-1,0,1])
         crown(j?0x28896d:0x63ac62,x+j*.28*s,y+.26*s,z,.16*s,(.64-.17*j*j)*s,.19*s,0,-.82*j)
     }else{
       for(const j of [-1,0,1])
         crown(j?0x599845:0x87be42,x+j*.34*s,y+.16*s,z,.41*s,(.49-.14*j*j)*s,.46*s)
       for(const j of [-1,1])crown(flower,x+j*.25*s,y+.54*s,z+.12*s,.14*s,.14*s,.14*s)
     }
   }else if(biome==='mesa'){
     const cactus=index%2?0x239978:0x48824f
     post(cactus,x,y+1.18*s,z,.29*s,3.18*s)
     crown(cactus,x,y+2.75*s,z,.29*s,.26*s,.29*s)
     for(const j of sides){
       const h=y+(1.46+j*.31)*s
       block(cactus,x+j*.43*s,h,z,.78*s,.38*s,.39*s)
       post(cactus,x+j*.66*s,h+.35*s,z,.20*s,.89*s)
       crown(0xff5974,x+j*.66*s,h+.86*s,z,.15*s,.22*s,.15*s)
     }
   }else{
     post(wood,x,y+1.21*s,z,.284*s,3.31*s)
     if(biome==='alpine'||biome==='pine'){
       for(let j=0;j<3;j++){
         const r=(2.06-.41*j)*s,t=y+(2.95+1.41*j)*s
         spire([0x0d6258,0x138267,0x3eaf79][j],x,t,z,r,3.41*s)
         if(biome==='alpine')spire(snow,x,t+.47*s,z,r*.87,2.88*s)
       }
     }else if(biome==='dunes'){
       for(let j=0;j<8;j++){
         const a=j*2.39+x,r=(j%2?1.04:.75)*s
         crown(j%2?0x148b65:0x7bbd38,x+r*Math.cos(a),y+(3.15-.32*(j%2))*s,z-r*Math.sin(a),
           1.24*r,.27*s,.49*s,a,j%2?-.31:.45)
       }
       crown(0x8c5433,x,y+2.62*s,z+.24*s,.27*s,.28*s,.27*s)
     }else if(biome==='moor'){
       for(let j=0;j<2;j++)crown(j?0x417646:0x205d56,x,y+(3.14+j*1.64)*s,z,(1.25-j*.33)*s,2.1*s,(1.18-j*.31)*s)
     }else if(marsh){
       crown(0x3e9a72,x,y+3.41*s,z,2.11*s,1.32*s,1.77*s)
       for(let j=0;j<5;j++){
         const a=j*Math.PI*.4+x
         crown(j%2?0x77c14a:0x4ea950,x+1.37*s*Math.cos(a),y+2.51*s,z+1.27*s*Math.sin(a),
           .62*s,1.69*s,.47*s)
       }
     }else{
       const bloom=biome==='orchard'&&index%3===0
       const shades=bloom?[0xe65885,0xf982a5,0xffcbcd]:[0x268f5e,0x46b946,0x95d53b]
       for(let j=0;j<3;j++)crown(shades[j],x+(j===2?0:j?1:-1)*.86*s,y+(2.71+j*.61)*s,z,1.55*s,1.47*s,1.56*s)
       if(biome==='orchard')for(let j=0;j<5;j++){
         const a=j*2.4+x
         crown(bloom?cream:red,x+1.85*s*Math.cos(a),y+(3+j%2*.54)*s,z+1.37*s*Math.sin(a),.22*s,.24*s,.22*s)
       }
     }
   }
 }
 for(const lot of landscape.lots)house(lot)
 for(const plant of landscape.plants)grow(plant)
 paint(null)
}
