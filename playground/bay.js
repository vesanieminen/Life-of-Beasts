import {pave} from './pavement.js'
import {boxingArenas} from './boxing.js'
import {cityRail} from './city-rail.js'
import {maritime as shipping} from './maritime.js'
import {cityBuildings as buildCity} from './city-buildings.js'
import {homeDecor} from './home-decor.js'
import {households} from './households.js'
import {cityStreets} from './city-streets.js'
import {countryMap} from './country-map.js'
import {terrain} from './terrain.js'
import {ruralScenery} from './rural-scenery.js'
import {bridgeY,riverX,crossings,span,stripeOffset} from './countryside.js'
import {signAtlas} from './sign-atlas.js'
import {coastalScenery} from './coastal-scenery.js'
import {cameraClearance} from './follow-camera.js'
import {shiftBoard} from './shifts.js'
import {venues as facilities} from './venues.js'
import {neighbors as community} from './neighbors.js'
import {rescue as lifesaving} from './rescue.js'
import {transit as transport} from './transit.js'
import {utilities} from './power.js'
import {construction} from './construction.js'
import {sundries} from './sundries.js'
import {highlands} from './highlands.js'
import {downtown} from './downtown.js'
import {port} from './port.js'
import {valley} from './valley.js'
import {worldSave} from './world-save.js'
import {tradeLedger} from './businesses.js'
import {lawEnforcement} from './law.js'
import {bankHeist} from './bank.js'
import {truckHeist} from './heist-truck.js'
import {structuralSupport} from './structures.js'
import {constructionCrews} from './crews.js'
import {cityEvents} from './dispatch.js'
import {restLoads} from './rest.js'
import {renderDistricts,sceneryBatches} from './district-render.js'
import {freightLoads} from './haul.js'
import {contracts} from './contracts.js'
import {city} from './city.js'
import * as estate from './housing.js'
import {east} from './east.js'
import {west} from './west.js'
import {incidents} from './incidents.js'
import {lagoon} from './lagoon.js'
import {vehicles} from './vehicles.js'
import {repairs} from './repairs.js'
import {panels} from './panels.js'
import {makeFace} from './costumes.js'
import {architecture} from './architecture.js'
import {interiors} from './interiors.js'
import {harborJobs,rotation,difficulty,payRange} from './harbor-jobs.js'
import {recycling} from './recycling.js'
import {breakables,unmountScenery} from './breakables.js'
import {skyRoute} from './clouds.js'
import * as T from 'three'
import {Body,Box,Vec3} from 'cannon-es'
import {sound} from './audio.js'

// One continuous neighborhood. Its colliders live in the same Cannon world
// as the players. Batch the fixed scenery by geometry to keep four views cheap.
export function createBay({scene,surface,world,normal,body,group,box,egg,cyl,mesh,props,award,profiles,wreck,getProps}){
 const root=group(scene),start=world.bodies.length
 // A matching T-shirt on the shop sign, minimaps and harbor chart.
 function shirtIcon(ctx,x,y,r){
   ctx.save();ctx.translate(x,y);ctx.scale(r/20,r/20)
   ctx.fillStyle='#ffdc55';ctx.beginPath()
   ctx.moveTo(-6,-16);ctx.quadraticCurveTo(0,-6,6,-16)
   for(const [a,b] of [[19,-10],[15,0],[10,-2],[10,15],[-10,15],[-10,-2],[-15,0],[-19,-10]])ctx.lineTo(a,b)
   ctx.closePath();ctx.fill();ctx.restore()
 }
 const cream=0xfff1cc,white=0xfffdf5,ink=0x203759,sea=0x008f9c,red=0xf75248,
   gold=0xffc239,wood=0xb3673e,grass=0x83ce63,sand=0xffdb91,road=0x71819b
 const doors=[],blocks=[],batches=new Map(),regions=[],buildings=[],pads=[],stars=[],cargo=[],clerks=[]
 const cube=new T.BoxGeometry(),round=new T.SphereGeometry(1,10,7),pole=new T.CylinderGeometry(1,1,1,12)
 // Isolate illuminated surfaces by geometry so they share one material
 // per shape and still disappear with their own breakable panel.
 const lamps=new Map([[cube,cube.clone()],[pole,pole.clone()],[round,round.clone()]])
 const bulbs=new Set([0x58bee1,0x2a88ac,0x74d9ee,0x48a6cc,0x409eca,0x8be4f3,0x57cde4,0xffe379,0xffdf83])
 const lit=[]
 function lights(n,t=0,wind=0){
   planting.weather(t,wind)
   landscape.wind(t,wind)
   for(const material of lit)material.emissiveIntensity=power.live()?n:0
 }
 const dummy=new T.Object3D()
 const site=breakables(world,root,body)
 let owner
 function add(geo,c,x,y,z,w,h,d,angle=0,tilt=0){
   if(owner?.split&&geo===cube&&!angle&&!tilt){
     owner.split(x,y,z,w,h,d,(part,a,b,e,width,height,depth)=>{
       instance(part,geo,c,a,b,e,width,height,depth,0,0)
     },true)
   }else instance(owner?.pick?.(x,y,z)||owner||site.at(x,z),geo,c,x,y,z,w,h,d,angle,tilt)
 }
 function instance(part,geo,c,x,y,z,w,h,d,angle,tilt){
   if(bulbs.has(c)||part?.kind==='lamp'&&c===cream||part?.kind==='beacon'&&c===gold)
     geo=lamps.get(geo)||geo
   if(!batches.has(geo))batches.set(geo,[])
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,angle,tilt)
   dummy.updateMatrix()
   if(!part)throw Error('Missing support at '+x+', '+z)
   batches.get(geo).push([dummy.matrix.clone(),new T.Color(c),part])
 }
 // Split painted surfaces at the same boundaries as their collision panels.
 // A broken street must take its crosswalk, curb and lane markings with it.
 function block(c,x,y,z,w,h,d,angle=0){
   if(owner||h>.09||angle)return add(cube,c,x,y,z,w,h,d,angle)
   // floor() adds tiles to site.land in column order. Visit only the
   // intersected rows and columns, including both sides of any seam.
   for(const r of regions){
     if(Math.abs(x-r.x)>=(r.w+w)/2||Math.abs(z-r.z)>=(r.d+d)/2)continue
     const i0=Math.max(0,Math.floor((x-w/2-r.left)/r.dx)),i1=Math.min(r.cols,Math.ceil((x+w/2-r.left)/r.dx))
     const j0=Math.max(0,Math.floor((z-d/2-r.top)/r.dz)),j1=Math.min(r.rows,Math.ceil((z+d/2-r.top)/r.dz))
     for(let i=i0;i<i1;i++)for(let j=j0;j<j1;j++){
       const tile=site.land[r.start+i*r.rows+j],p=tile.g.position
       const x0=Math.max(x-w/2,p.x-r.dx/2),x1=Math.min(x+w/2,p.x+r.dx/2)
       const z0=Math.max(z-d/2,p.z-r.dz/2),z1=Math.min(z+d/2,p.z+r.dz/2)
       if(x1-x0>.001&&z1-z0>.001){
         owner=tile;add(cube,c,(x0+x1)/2,y,(z0+z1)/2,x1-x0,h,z1-z0);owner=null
       }
     }
   }
 }
 const ball=(c,x,y,z,r,h=r,d=r)=>add(round,c,x,y,z,r,h,d)
 const post=(c,x,y,z,r,h)=>add(pole,c,x,y,z,r,h,r)
 // The batched surfaces have their own transforms. Their collision and
 // repair anchors need no scene traversal until a crack, sign or other
 // child is actually drawn. Keep local coordinates identical to the root.
 class Anchor extends T.Group{
   add(...objects){
     if(!this.parent)root.add(this)
     return super.add(...objects)
   }
 }
 function anchor(x,y,z){
   const g=new Anchor()
   g.position.set(x,y,z)
   return g
 }
 function solid(kind,x,y,z,w,h,d,material='wood',hp=4,base){
   const b=body(0,x,y,z,w,h,d)
   owner=site.add(kind,b,anchor(x,y,z),material,hp)
   if(base!==false)site.support(owner,base?.pick?.(x,y,z)||base)
   if(h>.4)blocks.push({part:owner,box:new T.Box3().setFromCenterAndSize(new T.Vector3(x,y,z),new T.Vector3(w,h,d))})
   return owner
 }
 function floor(x,z,w,d,c,y=0){
   const cols=Math.ceil(w/2),rows=Math.ceil(d/2),dx=w/cols,dz=d/rows
   regions.push({x,z,w,d,c,cols,rows,dx,dz,left:x-w/2,top:z-d/2,start:site.land.length})
   for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
     const a=x-w/2+dx*(i+.5),b=z-d/2+dz*(j+.5)
     const g=anchor(a,y,b),wooden=c===wood
     // Static collision groups remain addressable for repairs, while
     // their visible surfaces are already drawn in the district batches.
     g.updateMatrix();g.matrixAutoUpdate=false
     owner=site.floor(wooden?'dock':'land',body(0,a,y-.62,b,dx,1.24,dz),g,dx,dz,c,wooden?'wood':'stone',wooden?4:6)
     block(c,a,y-.62,b,dx,1.24,dz)
   }
   owner=null
 }
 function deck(x,z,w,d){
   floor(x,z,w,d,wood)
   for(let i=0;i<d;i++)block(i%2?0xe8a361:0xf1b672,x,.012,z-d/2+i+.5,w,.022,.974)
   for(const s of [-1,1])for(let i=1;i<d;i+=4){
     const a=x+s*(w/2-.2),b=z-d/2+i
     solid('bollard',a,-.1,b,.42,1.94,.42)
     post(wood,a,-.18,b,.21,1.9);post(cream,a,.75,b,.24,.21)
   }
   owner=null
 }
 const signs=signAtlas(root)
 function sign(title,x,y,z,w,c){
   const el=document.createElement('canvas')
   el.width=512;el.height=96
   const ctx=el.getContext('2d')
   ctx.fillStyle='#'+c.toString(16).padStart(6,'0')
   ctx.fillRect(0,0,512,96);ctx.fillStyle='white';ctx.textAlign='center'
   const accent={'BAY THREADS':'#9d53ee',RESCUE:'#ed443b',GARAGE:'#ffb641',MARKET:'#39d6ac','SURF CLUB':'#30c5ff'}[title]
   if(accent){
     ctx.fillStyle=accent
     for(const a of [46,466]){
       ctx.beginPath();ctx.arc(a,48,29,0,Math.PI*2);ctx.fill()
       ctx.save();ctx.translate(a,48);ctx.fillStyle='white'
       if(title==='BAY THREADS')shirtIcon(ctx,0,0,23)
       if(title==='RESCUE'){ctx.fillRect(-6,-18,12,36);ctx.fillRect(-18,-6,36,12)}
       if(title==='MARKET'){ctx.fillRect(-15,-4,30,18);ctx.fillRect(-19,-8,38,5);ctx.fillRect(-8,-16,16,6)}
       if(title==='SURF CLUB'){
         ctx.beginPath();ctx.moveTo(-20,5);ctx.bezierCurveTo(-3,6,0,-23,18,-11);ctx.bezierCurveTo(-4,-7,8,7,18,8);ctx.lineTo(-20,12);ctx.fill()
       }
       if(title==='GARAGE'){
         ctx.fillRect(-18,-4,36,13);ctx.fillRect(-10,-12,20,11)
         for(const d of [-11,11]){ctx.beginPath();ctx.arc(d,10,5,0,Math.PI*2);ctx.fill()}
       }
       ctx.restore()
     }
     ctx.fillRect(82,6,348,3);ctx.fillRect(82,87,348,3)
   }
   ctx.fillStyle='white';ctx.font='900 62px sans-serif';ctx.fillText(title,256,70,accent?330:485)
   const section=signs.add(el,c,x,y,w)
   if(owner.split)owner.split(x,y,z,w,w*96/512,.01,section)
   else section(owner,x,y,z,w,w*96/512)
 }
 const planting=coastalScenery({root,add,ball,block,post,wood,cream,gold,red,ink})
 function tree(x,z,s=1){
   const part=solid('tree',x,1.4*s,z,.52*s,2.8*s,.52*s)
   blocks.push({part,box:new T.Box3().setFromCenterAndSize(new T.Vector3(x,3.35*s,z),new T.Vector3(3.55*s,3.56*s,2.38*s))})
   planting.tree(x,z,s)
   owner=null
 }
 function lamp(x,z){
   solid('lamp',x,1.8,z,.25,3.6,.25,'metal',3)
   post(ink,x,1.8,z,.09,3.6);post(ink,x,.3,z,.18,.6)
   ball(cream,x,3.75,z,.36,.49,.36);post(ink,x,4.14,z,.42,.13);owner=null
 }
 function counter(x,z,color){
   const part=solid('counter',x,.58,z,2.12,1.16,1.5)
   block(wood,x,.52,z,2.1,1.04,1.46);block(cream,x,1.06,z+.29,2.22,.13,.92)
   block(color,x,.68,z+.74,1.76,.35,.04)
   decor.till(x,z,color)
   const face=group(root,x,1.65,z-.26)
   const skin=0xffb624
   egg(face,color,0,-.63,0,.4,.47,.33)
   egg(face,skin,0,0,0,.503,.48,.483)
   for(const s of [-1,1]){
     egg(face,skin,s*.38,-.47,.36,.13)
   }
   makeFace(face,egg)
   cyl(face,color,0,.32,0,.53,.2,.44)
   egg(face,color,0,.38,0,.46,.23,.46)
   egg(face,color,0,.27,.39,.45,.052,.32)
   egg(face,white,0,.4,.45,.105)
   clerks.push(face);owner.extras.push(face);owner=null
   return part
 }
 const residences=homeDecor({solid,block,ball,post})
 let houseCount=0
 const trim=architecture({add,cube,block,ball,post})
 const decor=interiors({block,ball,post,trim})
 function house(x,z,w,d,h,c,roof,name='',open=false){
   const front=z+d/2,back=z-d/2,walls=[],style=houseCount++%3
   function sections(kind,x,y,z,w,h,d,material,hp,base){
     owner=panels(x,y,z,w,h,d,(...box)=>solid(kind,...box,material,hp,base))
     return owner
   }
   function wall(a,b,width,depth){
     const grid=sections('wall',a,h/2,b,width,h,depth,'stone',6,false)
     for(const {X,Y,Z,part} of grid.cells){
       walls.push(part)
       if(Y.lo===-Infinity)site.support(part)
       else{
         // The masonry can bridge a single hole. Wider gaps bring down the
         // sections above them without pulling down the opposite wall.
         part.supports=grid.cells.filter(cell=>cell.Y.hi===Y.lo&&
           Math.abs(X.center-cell.X.center)<=X.size*1.01&&Math.abs(Z.center-cell.Z.center)<=Z.size*1.01)
           .map(cell=>cell.part)
         for(const below of part.supports)site.support(part,below)
       }
     }
     block(c,a,h/2,b,width,h,depth)
     return grid
   }
   const rear=wall(x,back+.2,w,.4)
   if(open){
     for(let i=-1;i<=1;i++){
       const a=x+i*w*.28
       block(cream,a,2.46,back,2.32,1.64,.18)
       block(0x278abc,a,2.46,back-.11,2.08,1.4,.09)
       block(cream,a,2.46,back-.17,.13,1.41,.08)
       block(cream,a,2.46,back-.17,2.09,.12,.08)
     }
     block(roof,x,.5,back,w+.04,.96,.17)
     const panel={'BAY THREADS':'FITTING ROOM',RESCUE:'FIRST AID',MARKET:'FRESH TODAY',GARAGE:'PIT STOP','SURF CLUB':'CATCH A WAVE'}[name]
     decor.shop(name,x,back+.512,w,h,roof)
     const labelY=name==='BAY THREADS'?2.63:2.14
     block(cream,x,labelY,back+.44,w*.5,name==='BAY THREADS'?.91:1.4,.12)
     sign(panel,x,labelY,back+.52,w*.47,roof)
     for(let i=0;i<5;i++)block(roof,x,.19+i*.18,back+.44,w-.8,.14,.12)
     for(const s of [-1,1])block(cream,x+s*w*.26,1.53,back+.48,.114,3.02,.21)
   }else{
     residences.cottage({x,z,w,d})
     owner=rear
     const home=estate.cottages.find(q=>q.x===x&&q.z===z)
     decor.home(x,back,w,roof,home?.id,houseCount%4)
     block(cream,x,.49,back+.44,w-.6,.89,.12)
     solid('sofa',x, .59,back+1.03,2.46,1.18,.92,'wood',4)
     trim.sofa(x,back+1.03,roof)
     owner=rear
     for(const s of [-1,1])for(let y=1.84;y<h-1;y+=3){
       block(cream,x+s*w*.31,y,back-.08,2,1.88,.18)
       block(0x58bee1,x+s*w*.31,y,back-.18,1.73,1.6,.08)
     }
   }
   for(const s of [-1,1]){
     wall(x+s*(w/2-.2),z,.4,d)
     if(open){
       // Clerestory windows and a painted plinth along the side streets.
       const side=x+s*w*.5
       block(roof,side,.44,z,.14,.84,d+.04)
       for(let i=-1;i<=1;i++){
         const a=z+i*d*.295
         block(cream,side,2.3,a,.17,1.88,d*.24)
         block(0x2a88ac,side+s*.09,2.3,a,.075,1.62,d*.21)
         block(0x74d9ee,side+s*.13,2.69,a,.06,.74,d*.207)
         block(cream,side+s*.15,2.3,a,.09,1.66,.08)
         block(roof,side+s*.05,1.35,a,.17,.13,d*.26)
       }
       sections('shelves',x+s*(w/2-1),1.1,z,1.3,2.2,d-2,'wood',4)
       for(let i=0;i<3;i++)block(wood,x+s*(w/2-1),.6+i*.8,z,1.3,.14,d-2)
       trim.stock(name,x+s*(w/2-1),z,s)
       const a=x+s*(w/2-.91)
       wall(a,front-.2,1.81,.4)
       trim.shopWall(name,a,front,h,roof,s)
     }else{
       decor.windows(x+s*w*.5,z,d,s,roof)
       for(const end of [-1,1])block(cream,x+s*w*.5,h*.5,z+end*(d/2-.14),.25,h-.04,.32)
       for(let y=1.84;y<h-1;y+=3)for(let k=-1;k<=1;k++){
         block(cream,x+s*(w/2+.03),y,z+k*d*.29,.14,1.92,1.65)
         const a=x+s*(w/2+.11),b=z+k*d*.29
         block(0x48a6cc,a,y,b,.08,1.62,1.33)
         block(cream,a+s*.04,y,b,.08,.08,1.37)
         block(cream,a+s*.04,y,b,.08,1.66,.08)
         block(roof,a+s*.06,y-.91,b,.26,.16,1.79)
       }
       const a=x+s*(w/4+.5)
       wall(a,front-.2,w/2-1,.4)
       block(cream,a,.27,front-.18,w/2-.96,.5,.52)
       for(let i=0;i<5;i++)block(cream,x+s*(w*.5-.3),h-.23-i*.54,front+.01,.47,.23,.13)
       for(let y=.8;y<h-.2;y+=.38)block(c,a,y,front,w/2-1,.065,.09)
       for(let y=1.84;y<h-1;y+=3){
         block(white,a,y,front+.06,1.94,1.94,.18)
         block(0x409eca,a,y,front+.16,1.64,1.64,.1)
         block(0x8be4f3,a,y+.35,front+.22,1.59,.78,.05)
         block(cream,a,y,front+.26,.12,1.72,.05)
         block(cream,a,y-.96,front+.24,2.16,.19,.39)
         trim.windowBox(a,y,front,roof,style)
       }
     }
   }
   if(!open){
     const door=solid('door',x,1.38,front,2,2.76,.36,'wood',3)
     const b=door.bodies[0]
     b.type=Body.KINEMATIC;b.updateMassProperties()
     doors.push({part:door,b,x,z:front,bounds:blocks.at(-1).box})
     box(door.g,white,0,0,.04,2,2.76,.18)
     box(door.g,roof,0,-.06,.14,1.65,2.6,.12)
     box(door.g,0x75dbea,0,.57,.22,1.15,.84,.04)
     egg(door.g,gold,.55,-.28,.24,.11)
     box(door.g,white,0,.56,.25,.065,.84,.025)
     box(door.g,white,0,-.08,.237,1.24,.08,.05)
     box(door.g,ink,0,-.45,.24,.55,.16,.08)
     box(door.g,gold,0,-.38,.29,.61,.08,.105)
     for(const s of [-1,1])box(door.g,white,s*.73,-.65,.23,.045,.96,.04)
     trim.doorstep(x,front,roof)
   }
   owner=null;block(cream,x,.027,z,w-.8,.004,d-.8)
   if(!open){
     block(roof,x,.036,z+.53,2.95,.014,2.03)
     block(cream,x,.0475,z+.53,2.72,.009,1.83)
     block(c,x,.056,z+.53,2.61,.008,1.7)
   }
   decor.floor(name,x,z,w,d,roof)
   const top=sections('roof',x,h+.22,z,w+.65,.44,d+.65,'stone',6,false)
   for(const {X,Z,part} of top.cells){
     buildings.push({x:X.center,z:Z.center,w:X.size,d:Z.size,c:roof,part})
     part.supports=walls
     for(const side of walls)site.support(part,side)
   }
   decor.ceiling(name,x,z,w,d,h,roof)
   // Bay Threads and Surf Club share a narrow alley. Stop both
   // cornices short of its midpoint, leaving the other eaves intact.
   const alley=name==='BAY THREADS'?1:name==='SURF CLUB'?-1:0
   block(cream,x-alley*.13,h+.075,z,w+(alley?.52:.78),.15,d+.78)
   block(roof,x-alley*.12,h+.295,z,w+(alley?.44:.68),.29,d+.68)
   if(!name){
     sections('lintel',x,(h+2.76)/2,front-.2,2,h-2.76,.4,'stone',6,top)
     block(c,x,(h+2.76)/2,front-.2,2,h-2.76,.4)
     owner=top
     top.split(x,h+.76,z,w-.46,.64,d-.56,(part,a,y,b,width,height,depth)=>{
       const body=part.bodies[0],p=body.position
       body.addShape(new Box(new Vec3(width/2,height/2,depth/2)),new Vec3(a-p.x,y-p.y,b-p.z))
     })
     block(roof,x,h+.73,z,w-.46,.67,d-.56)
     trim.roofline(x,z,w,h,front,roof,c,style)
     solid('chimney',x-w*.24,h+1.6,z-.87,1,1.24,1,'stone',3,top)
     block(c,x-w*.24,h+1.4,z-.87,1,1.6,1)
     block(cream,x-w*.24,h+2.25,z-.87,1.24,.23,1.24)
   }else{
     trim.shopRoof(name,x,front,w,h,roof)
     sections('awning',x,h-.37,front+.72,w,.4,1.6,'wood',3,top)
     trim.canopy(name,x,front,w,h,roof)
     sections('sign',x,h+.83,front+.34,6.45,1.45,.31,'metal',3,top)
     block(cream,x,h+.83,front+.34,6.45,1.45,.31)
     sign(name,x,h+.83,front+.51,6.18,ink)
   }
   owner=null;return top
 }
 // The promenade, loop road and side streets are flush with the ground.
 floor(0,-3,88,62,grass)
 block(sand,0,.007,21,88,.014,14)
 block(0xffedb5,0,.0155,14,88,.003,3.6)
 const streets=[[0,0,72,7],[0,-21,68,6],[0,1.5,7,27],[-33,-4,6,36],[33,-4,6,36]]
 // Stop the center spur at the Rescue doors, clear of the lobby.
 const roads=streets.slice()
 roads[2]=[0,2.75,7,24.5]
 const sidewalks=roads.map(([x,z,w,d],i)=>[x,z,(i===0?74:w)+2.6,d+2.6])
 pave(sidewalks,(x,z,w,d)=>block(0xcfd4d8,x,.0205,z,w,.007,d))
 pave(roads,(x,z,w,d)=>block(road,x,.031,z,w,.012,d))
 for(const [x,z,w,d] of streets){
   for(let i=-Math.max(w,d)/2+1;i<Math.max(w,d)/2;i+=3){
     const a=x+(w>d?i:0),b=z+(w>d?0:i)
     if(a===0&&b< -9.5||Math.abs(a)===33&&b===-21||Math.abs(b)<4&&(Math.abs(a)<5||Math.abs(a)>29))continue
     block(cream,a,.047,b,w>d?1.55:.13,.012,w>d?.13:1.55)
   }
 }
 for(const z of [-3,3])for(let i=-4;i<=4;i++)block(white,i*.77,.058,z,.47,.01,1.36)
 for(const [x,z] of [[5,5],[-5,5],[5,-5],[-5,-5],[-28,5],[28,5],[-22,-17.78],[28,-17]])lamp(x,z)
 // End the paths at the thresholds, leaving the floors and rugs clear.
 for(const x of [-18,18]){
   const back=x<0?5.05:4.2,front=x<0?11.55:12
   block(cream,x,.0345,(3.78+back)/2,5,.005,back-3.78)
   block(cream,x,.0345,(13.22+front)/2,5,.005,13.22-front)
   const end=x<0?-7:-8.5
   block(cream,x,.0345,(end-4.175)/2,4.8,.005,-4.175-end)
 }
 for(let i=-5;i<=5;i++){
   block(0xf8ba70,i*1.14,.039,19.5,1.09,.002,9)
   for(let j=0;j<2;j++)post(0xcc8d54,i*1.14,.05,15.4+8.2*j,.042,.012)
 }
 for(let i=0;i<105;i++){
   const x=43*Math.cos(i*13.9),z=16+11*Math.abs(Math.sin(i*3.1))
   if(Math.abs(x)>6.7)ball(i%2?0xf9bf7e:cream,x,.02,z,.06+i%4*.06,.047,.09)
 }
 house(0,-13.6,11.4,8.2,4.3,0xffdca2,red,'RESCUE',true)
 house(-17.5,-12.1,12.2,10.2,4,0xffbc47,sea,'MARKET',true)
 for(const s of [-1,1]){
   solid('fruit stand',-18+s*3.6,.44,-6.34,1.78,.85,1.58)
   for(let i=0;i<12;i++)ball([red,gold,grass][i%3],-18+s*(3.28+(i%3)*.33),.93,-6.8+Math.floor(i/3)*.34,.22)
   block(wood,-18+s*3.6,.44,-6.34,1.78,.85,1.58)
   owner=null
 }
 house(18,8.1,10.2,7.8,3.9,0x90e7dd,0x137cb3,'SURF CLUB',true)
 house(17.25,-13,12.1,9,4,0xf5a083,0x9b4951,'GARAGE',true)
 counter(2,-12,red);counter(-16,-11,sea);counter(16,8,0x137cb3);counter(19.8,-13,ink)
 house(-19.4,8.3,11.6,6.5,4,0xffec94,0x2aaeac)
 const paint=[0xff9f73,0x8fe7cb,0xf5c673,0xf89aaa,0x9bc7ff,0xffe6a2]
 for(let i=0;i<6;i++)house(-36+i*12,-29,9.3,6,4+(i%3)*1.5,paint[i],[red,sea,ink][i%3])
 for(const s of [-1,1])for(let i=0;i<3;i++)house(s*40,-17+i*12,6.8,8.2,4+i,paint[i+1],[sea,red,ink][i])
 // Bay Threads faces the starting promenade. The checkout follows the
 // counter's damage state. Removed ground never acts as a shop trigger.
 const violet=0x8c43dd
 house(9,7.85,7.2,7.3,4,0xffbbd0,violet,'BAY THREADS',true)
 estate.estateDistrict?.({floor,block,house,tree,lamp,streets})
 const till=counter(9,7.45,violet)
 const mat=group(root,9,.087,12.5)
 for(const [inner,outer,color] of [[0,1.39,violet],[1.39,1.51,gold],[1.51,1.59,cream]]){
   const ring=mesh(mat,new T.RingGeometry(inner,outer,48),color,0,0,0)
   ring.rotation.x=-Math.PI/2;ring.castShadow=false
 }
 box(mat,cream,0,.01,0,.86,.021,1.33)
 for(const side of [-1,1])box(mat,cream,side*.54,.01,-.33,.48,.021,.5).rotation.y=-side*.38
 const entrance=site.at(9,12.5)
 const shop={
   till,entrance,
   get open(){return !!(till.hp&&entrance.hp)},
   near(p){
     const {x,y,z}=p.pos
     return !p.disabled&&!p.holder&&y>.5&&y<1.6&&Math.abs(x-9)<1.64&&z>8.22&&z<14
   }
 }
 for(const [x,z] of [[-26,9],[-10.6,-7.2],[-10,-13],[9,-14],[27,-10],[27,10],[-9,9],[-40,18],[39,19],[-11,22],[12,21],[-29,-26],[6,-29],[18,-28],[-6,-27],[-42,-27]])tree(x,z,1+(x*x%7)*.07)
 for(let i=0;i<90;i++){
   const x=41*Math.sin(i*37),z=-13+5*Math.sin(i*29)
   if(Math.abs(x)<6||Math.abs(x)>29||Math.abs(Math.abs(x)-18)<6)continue
   ball(i%2?gold:white,x,.16,z,.13)
 }
 // South docks and a walkable lighthouse island across the footbridge.
 deck(-35,36,16,16);deck(-21,36,9,16);deck(23,35,7,14);deck(0,32,8,8)
 // Five seconds alongside each dock, nine seconds underway. A kinematic
 // hull carries loose cargo and provides the floor velocity for walkers.
 const ferry=group(root),hull=body(0,16.5,-.35,38.85,5.96,.7,4.9)
 const boat=site.add('ferry',hull,ferry,'metal',6)
 hull.type=Body.KINEMATIC;hull.updateMassProperties()
 box(ferry,sea,0,-.52,0,5.96,.89,4.88,.18)
 box(ferry,cream,0,-.09,0,5.96,.18,4.9,.05)
 for(let i=-4;i<=4;i++)box(ferry,i%2?0xe4a15f:0xf3b772,0,.006,i*.42,5.91,.013,.412)
 for(const s of [-1,1]){
   for(let i=-2;i<=2;i++){
     cyl(ferry,ink,i,.35,s*2.28,.062,.76)
     if(i!==0)mesh(ferry,new T.TorusGeometry(.24,.09,7,16),ink,i,-.39,s*2.5)
   }
   box(ferry,red,0,.74,s*2.28,5,.13,.16,.05)
   hull.addShape(new Box(new Vec3(2.5,.4,.09)),new Vec3(0,.75,s*2.28))
 }
 cyl(ferry,ink,-2,1.23,-2.28,.048,2.38)
 box(ferry,gold,-1.55,2.15,-2.28,.9,.51,.055)
 function sail(dt){
   town.before(dt);eastSide.before?.(dt);westSide.before(dt)
   if(!boat.hp)return
   const next=(time+dt)%28
   const u=T.MathUtils.clamp((next%14-5)/9,0,1)
   const x=1.5+(next<14?15:-15)*Math.cos(Math.PI*u)
   hull.velocity.x=(x-hull.position.x)/dt
 }
 deck(12,-39,5,10);floor(12,-50,17,12,grass)
 let tower
 for(let i=0;i<6;i++){
   const r=2.35-i*.16
   tower=solid('lighthouse',12,1+i*2,-51,r*1.86,2,r*1.86,'stone',6,tower)
   post(i%2?red:cream,12,1+i*2,-51,r,2)
   if(!i)block(ink,12,1.35,-48.7,1.46,2.7,.17)
 }
 solid('beacon',12,13.4,-51,3.2,2.8,3.2,'metal',4,tower)
 post(ink,12,12,-51,2.32,.62);post(gold,12,13,-51,1.44,1.7);post(red,12,14,-51,1.86,.48)
 ball(red,12,14.14,-51,1.61,.91,1.61)
 owner=null;tree(6,-48);tree(18,-52)
 for(const [x,z] of [[-32,21],[-17,18],[18,23],[34,21]]){
   const part=solid('parasol',x,1.4,z,.22,2.8,.22,'wood',2)
   blocks.push({part,box:new T.Box3().setFromCenterAndSize(new T.Vector3(x,2.69,z),new T.Vector3(3.54,.8,3.54))})
   post(wood,x,1.4,z,.08,2.8)
   for(let i=0;i<10;i++){
     const a=i*Math.PI/5
     ball(i%2?white:x>0?red:sea,x+1.04*Math.sin(a),2.6,z+1.04*Math.cos(a),.84,.32,.84)
   }
   ball(cream,x,2.85,z,1.12,.34,1.12)
   block(x>0?red:sea,x,.04,z+1.28,1.48,.06,2.6);owner=null
 }
 for(const [x,z] of [[-12,7],[8.6,-10.1],[-28,11],[25,10]]){
   const part=solid('trampoline',x,.04,z,3.28,.08,3.28,'metal',4)
   pads.push({x,z,part})
   post(ink,x,.12,z,1.78,.24);post(gold,x,.255,z,1.64,.05);post(sea,x,.29,z,1.4,.05)
   for(const s of [-1,1])block(white,x+s*.39,.325,z,.99,.04,.29,-s*.59)
 }
 // Garage recycling bank. The colored front is visible from the loop road.
 solid('recycler',14.7,1.15,-7.7,2.8,2.3,1.35,'metal',5)
 block(0x086451,14.7,1.02,-7.7,2.8,2.04,1.35)
 block(0x9bfd43,14.7,2.12,-7.7,3,.26,1.5)
 block(ink,14.7,1.49,-7,2.14,.42,.14)
 for(const s of [-1,1])block(cream,14.7+s*1.2,.65,-7,.16,.9,.13)
 sign('RECYCLE',14.7,.8,-6.98,2.15,0x087759)
 const recycle=recycling({root,site,group,mesh,award})
 // Bridges keep the outer islands traversable without loading another map.
 floor(72,0,40,88,0x93d867)
 floor(-72,0,40,68,0x78cd91)
 for(const x of [-48,48]){
   floor(x,0,8,7,road)
   for(const s of [-1,1])block(cream,x,.04,s*3.23,8,.045,.22)
   for(const a of [-2,2])block(cream,x+a,.04,0,1.8,.04,.16)
 }
 const setOwner=p=>{owner=p}
 const district={residences,add,normal,tiltBlock:(...args)=>add(cube,...args),root,world,site,cargo,group,body,box,egg,cyl,mesh,profiles,block,solid,ball,post,tree,paint:setOwner,setOwner,sign,streets,buildings,wreck}
 // The northeast corner meets Downtown at x=38 on the northern row.
 floor(30,-55,14,2,0x94d580)
 floor(37.5,-55,1,2,0x94d580)
 floor(31,-47,16,14,0x94d580)
 floor(31,-37,4,6,wood)
 const eastSide=east(district)
 owner=null
 const westSide=west(district)
 owner=null
 const landscape=terrain(district)
 const seaLife=district.seaLife=lagoon(district)
 owner=null
 const trouble=incidents(district)
 owner=null
 // The northern coast connects both side islands and the gardens.
 // Follow the existing edge of North Quay so no two ground panels overlap.
 floor(-66.5,-88,55,48,0x68bb74)
 floor(-67,-63,54,2,0x68bb74)
 floor(-77,-61,34,2,0x68bb74)
 floor(63,-84,50,60,0x9acaac)
 for(const [x,z,w,d] of [[-72,-47,7,26],[68,-49,7,10],[-14,-66.5,7,5]]){
   floor(x,z,w,d,road)
   for(const s of [-1,1])block(cream,x+s*(w/2-.25),.03,z,.19,.04,d)
   for(let i=1;i<d;i+=3)block(gold,x,.03,z-d/2+i,.13,.04,1.35)
 }
 // Two channels divide the orchard, forest and grain fields.
 floor(-25,-90.5,28,43,0x8bc954)
 floor(5,-90.5,20,43,0x68bf69)
 floor(29.5,-90.5,17,43,0xa9d963)
 // Planks continue onto the bank, but the river itself is six metres wide.
 floor(-8,-83,6,7,wood);floor(18,-83,6,7,wood)
 floor(-8,-103,6,3,wood);floor(18,-73,6,3,wood)
 house(-25,-96,9,7,4.4,0xffd883,0xd95138)
 house(29,-94,8,7,4.3,0xffc399,0x158490)
 const farms=valley(district)
 owner=null
 const mountain=highlands(district)
 owner=null
 const metro=downtown(district)
 owner=null
 const docks=port(district)
 const power=utilities({...district,trouble})
 const venues=facilities({...district,power})
 const north=[mountain,metro,docks,farms,power,venues]
 owner=null
 // Four level approaches carry the old streets out onto the hilly ring.
 // The decks sit above the tidal channel, keeping a route out to sea.
 function connector(x,z,w,d,y=0){
   const east=w>d
   floor(x,z,w,d,road,y);streets.push([x,z,w,d])
   for(const s of [-1,1]){
     block(cream,x+(east?0:s*stripeOffset),y+.019,z+(east?s*stripeOffset:0),east?w:.13,.025,east?.13:d)
   }
   for(let i=2;i<(east?w:d);i+=4)
     block(gold,x+(east?i-w/2:0),y+.022,z+(east?0:i-d/2),east?1.82:.14,.026,east?.14:1.82)
 }
 for(const s of [-1,1])connector(s*102,0,20,7)
 connector(4,-120,7,16)
 connector(40,46,7,36)
 for(const z of crossings){
   connector(riverX,z,span,8,bridgeY)
   for(const s of [-1,1])for(let i=1;i<span;i+=2){
     const x=riverX+i-span/2,a=z+s*3.8
     solid('river rail',x,bridgeY+.5,a,2,1,.25)
     post(ink,x,bridgeY+.5,a,.113,1)
     block(cream,x,bridgeY+.95,a,2,.19,.26)
     block(red,x,bridgeY+.55,a,2,.14,.18)
     if(i===5||i===35)post(ink,x,-.36,a,.47,5)
   }
   owner=null
 }
 // Leave both lanes clear at the new causeways.
 for(let i=0;i<15;i++){
   const x=i<8?(i%2?1:-1)*104:i===8?-46:(i-11)*12-(i===14?5:0),z=i<8?-30+i*9-(i===3?5:0):47+3*(i%3)
   solid('sailboat',x,1.46,z,3.6,4.65,.85,'wood',4,false)
   planting.sailboat(x,z,i)
 }
 owner=null
 ruralScenery(district,landscape)
 owner=null
 const {districts,plots}=landscape.city
 const cityBuildings=buildCity({...district,blocks},plots,()=>venues,()=>power)
 north.push(cityBuildings)
 for(const d of districts)d.doors=d.blocks.flatMap(p=>p.door?[p.door]:[])
 const streetscape=cityStreets(district,landscape,westSide.board)
 const playgrounds=streetscape.playgrounds
 north.push(streetscape,playgrounds)
 owner=null
 planting.finish()
 const shape=new T.Shape()
 for(let i=0;i<10;i++){
   const a=Math.PI*i/5,r=i%2?.28:.52
   shape[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)
 }
 shape.closePath()
 const starGeo=new T.ExtrudeGeometry(shape,{depth:.085,bevelSegments:2,bevelSize:.038,bevelThickness:.045})
 for(const [x,y,z] of [[0,1.2,6],[-9,1,0],[9,1,0],[0,1,-14],[-20,1,-10],[19,1,9],[-17,6.2,8],[18,5.6,-12],[-21,1,42],[23,1,40],[33,1,-21],[-33,1,-21],[12,1,-39],[12,1,-46],[0,1,34]]){
   const m=mesh(root,starGeo,0xffca17,x,y,z)
   stars.push({m,x,y,z,id:stars.length})
 }
 function loose(g,b,x,z){
   const o={g,b,x,z};cargo.push(o)
   site.cargo(o,b.mass<1?'ball':b.mass===2?'crate':'parcel')
   return b
 }
 for(const [x,z,index] of [[-6,17,0],[31,23,1],[-32,15,2],[15,-11,3],[21,-10,3],[-20,36,3],[25,-5.8,3],[-30,34,3],[-32,34,3],[-82,-15,3],[-83.18,-15,3]]){
   const ball=index<3
   const g=props[index].g.clone();root.add(g)
   loose(g,body(ball?.8:2,x,.6,z,...(ball?[.46]:[1,1,1])),x,z)
 }
 const haul=freightLoads(district)
 const stops=[
   {x:0,z:14,name:'Promenade'},{x:0,z:-7,name:'Rescue'},
   {x:-18,z:-5,name:'Market'},{x:18,z:14,name:'Surf Club'},
   {x:23,z:38,name:'East Dock'},{x:-21,z:38,name:'West Dock'},
   {x:12,z:-46,name:'Lighthouse'},{x:21,z:-5,name:'Garage'},{x:-32,z:18,name:'West Beach'}
 ]
 const parcel=group(root)
 box(parcel,0xffa517,0,0,0,1,.97,1,.085)
 box(parcel,cream,0,0,0,.21,1.01,1.015)
 box(parcel,cream,0,0,0,1.015,1.01,.21)
 for(const s of [-1,1]){
   box(parcel,ink,.24,.08,s*.51,.32,.23,.027,.01)
   box(parcel,white,.24,.11,s*.534,.2,.04,.02)
 }
 const item=loose(parcel,body(1.3,0,.56,14,1,1,1),0,14)
 const small=sundries({...district,scene})
 north.push(small)
 const build=construction({...district,scene,blocks})
 const jobs=harborJobs({root,site,cargo,group,mesh,box,cyl,egg,award})
 const goal=group(root)
 const ring=mesh(goal,new T.RingGeometry(1.75,2,56),0x00d7b4,0,.075,0)
 ring.rotation.x=-Math.PI/2
 const pointer=group(root)
 const tip=mesh(pointer,new T.ConeGeometry(.37,.58,5),gold,0,0,0);tip.rotation.z=Math.PI
 box(pointer,cream,0,.41,0,.34,.34,.34,.05)
 const clouds=skyRoute(root,site.cloud,51,(x,z,i)=>{
   // Leave standing room above the villa roofs and their landing pads.
   if(x<0&&x> -40&&z< -44||x>22&&x<40&&z< -32)return 11
   return Math.abs(x)>39?2.45+i%2:4.9+i%3
 },40)
 const repair=repairs({root,site,recycle,world,group})
 const cars=vehicles({root,site,world,group,body,egg,cyl,box,cargo,profiles,seaLife})
 const maritime=shipping({...district,cars})
 const homes=estate.housing({residences,solid,root,world,site,profiles,body,group,box,cyl,egg,blocks,buildings})
 const trade=tradeLedger(site,profiles,power)
 const town=city({root,site,world,cars,group,body,box,egg,cyl,mesh,doors,wreck,districts,power,block,paint:setOwner})
 const hosts=households(district,venues,town.walker,landscape.city.hall)
 owner=null
 const work=contracts({root,world,site,cargo,group,body,box,egg,cyl,mesh,cars,jobs,east:eastSide,profiles,wreck})
 const law=lawEnforcement({...district,cars,town})
 const local={...district,town,cars,blocks,law}
 const neighbors=community(local)
 const rescue=lifesaving({...local,neighbors})
 const transit=transport(local)
 const heistOptions={...district,cars,town,award,law,getProps}
 const branchStart=site.pieces.length
 const bank=bankHeist(heistOptions),truck=truckHeist(heistOptions)
 for(const part of site.pieces.slice(branchStart)){
   const b=part.bodies[0]
   if(b.type!==Body.STATIC||!b.shapes[0]?.halfExtents)continue
   b.updateAABB()
   const bounds=b.aabb
   blocks.push({part,box:new T.Box3(new T.Vector3().copy(bounds.lowerBound),new T.Vector3().copy(bounds.upperBound))})
 }
 const caper=()=>bank.active?bank:truck.active||truck.chop&&!work.active?truck:null
 function resetCrime(){bank.reset();truck.reset();law.reset()}
 const shifts=shiftBoard({...local,work,jobs,bank,truck})
 owner=null
 const boxing=boxingArenas({...district,floor})
 const structures=structuralSupport(district)
 const crews=constructionCrews({...district,repair,work,jobs,trouble})
 const rail=cityRail(district,westSide)
 const history=worldSave(site,homes,crews,wreck)
 const events=cityEvents({...district,power,town,work,trouble,crews})
 const scenery=sceneryBatches(root,batches,lamps,lit)
 batches.clear() // The renderer now owns immutable, per-cell copies.
 signs.build()
 renderDistricts(scene,root,scenery)
 const rest=restLoads(world,cargo,work.works.seat,westSide.park.bumpers)
 const bodies=world.bodies.slice(start)
 function mount(on){
   seaLife.mount(surface,on)
   if(!on){boxing.reset();maritime.reset();shifts.off();build.reset();rescue.reset();transit.reset();rail.reset();neighbors.reset()}
   world.broadphase.setHarbor(on?bodies:[])
   if(!on){resetCrime();structures.reset();rest.clear();work.off();cars.reset();westSide.clear();haul.clear();trouble.reset()}
   root.visible=on
   if(!on)unmountScenery(world,bodies)
   else for(const b of bodies)if(!b.world)world.addBody(b)
 }
 // createBay is called only on entry. The new bodies are already
 // present, so the first mount can index them without removing them all.
 let deliveries=0,collected=0,time=0,held=false,picked=false
 let goalDirty=false,from,to,draw,elapsed=0,expressCoins=0,preferJob=false
 const origin=()=>from,destination=()=>to
 const express=()=>deliveries%2===1
 let deliveryTier=0
 const seconds=()=>Math.max(0,20-deliveryTier*2-Math.floor(elapsed))
 function nextStop(){
   from=to
   to=draw()
   elapsed=0
 }
 function recall(place){
   if(held)return
   const s=origin(),v=site.safe(s.x,s.z,item)
   site.restore(item.piece)
   place(item,v.x,.58,v.z);item.cooldown=0;picked=false
   moveGoal()
 }
 function moveGoal(){
   const t=destination(),v=site.safe(t.x,t.z)
   goalDirty=!v;goal.visible=!!v
   if(v)goal.position.set(v.x,0,v.z)
 }
 function reset(place,keep){
   if(!keep){
     preferJob=false;deliveries=collected=elapsed=expressCoins=0;stars.forEach(({m})=>m.visible=true)
     from=stops[0];to=stops[1]
     draw=rotation(stops,to)
   }
   boxing.reset();seaLife.reset();maritime.reset();shifts.off();build.reset();rescue.reset();transit.reset();rail.reset();neighbors.reset()
   hosts.reset()
   for(const district of north)district.reset?.()
   resetCrime();structures.reset();crews.reset();events.reset();rest.clear();cars.reset();repair.reset();homes.sync();town.reset();work.reset();eastSide.reset?.();westSide.reset();haul.clear();trouble.reset()
   jobs.reset(keep)
   recycle.reset(keep)
   time=0;held=picked=false
   place(hull,16.5,-.35,38.85)
   for(const {b,x,z} of cargo){place(b,x,.56,z);b.cooldown=0}
   recall(place)
 }
 function update(players,dt,fx,announce,weather){
   time+=dt
   maritime.update(players,dt,fx,announce)
   build.update(players,dt,fx,announce)
   hosts.update(players,dt)
   for(const district of north)district.update?.(players,dt,fx,announce)
   eastSide.update?.(players,dt,fx,announce,wreck,cars)
   rail.update(players,dt)
   westSide.update(players,dt,fx,announce)
   homes.update?.(players,fx,announce)
   trouble.update(players,dt,fx,cars,town,work)
   town.update(players,dt,fx)
   transit.update(players,dt,fx,announce)
   neighbors.update(players,dt,fx,announce)
   rescue.update(players,dt,fx,announce,events.auto)
   history.update(dt)
   trade.update(players,dt,announce)
   law.update(dt,players,fx,announce)
   bank.update(dt,players,fx,announce)
   truck.update(dt,players,fx,announce)
   structures.update(dt,players,fx,announce)
   crews.update(dt,players,fx)
   if(events.current||!caper())events.update(dt,players,fx,announce,weather)
   if(shifts.active)shifts.update(players,dt,fx,announce)
   else if(!bank.active&&!truck.active)work.update(players,dt,fx,announce)
   if(goalDirty)moveGoal()
   for(const p of players){
     if(p.disabled||p.holder)continue
     for(const {x,z,part} of pads){
       if(part.hp&&p.pos.y>.68&&p.pos.y<1.17&&p.core.velocity.y<1&&Math.hypot(p.pos.x-x,p.pos.z-z)<1.64){
         p.core.velocity.y=15.8
         fx.burst({x,y:.34,z},'wind',1.8);sound('bounce',.35,.76,p.pan)
       }
     }
   }
   for(const {x,y,z,m,id} of stars){
     if(!m.visible)continue
     for(const p of players){
       if(Math.hypot(x-p.pos.x,z-p.pos.z,y-p.pos.y)>.99||p.pos.y<0)continue
       m.visible=false;collected++;fx.burst(m.position,'score');sound('bell',.24,1.38,p.pan)
       for(const q of players)q.profile.star(id)
       if(collected===stars.length)announce('All '+collected+' stars found!')
       break
     }
   }
   if(!bank.active&&!truck.active)jobs.update(players,dt,time,fx,announce)
   recycle.update(players,time,fx,announce)
   deliveryTier=difficulty(players,'delivery')
   ring.scale.setScalar(1-.055*deliveryTier)
   if(!recycle.ready)preferJob=false
   if(express()&&(picked||elapsed>0))elapsed+=dt
   if(!item.world){held=picked=false;return}
   held=!!item.loadedBy||players.some(p=>p.limbs.some(l=>l.item===item))
   if(held)picked=true
   const t=goal.position,v=item.position
   if(v.y<-1.05&&!held){recall(players[0].place);announce('Parcel returned to '+origin().name)}
   if(goal.visible&&picked&&!held&&v.y<1.3&&v.y>.22&&Math.hypot(t.x-v.x,t.z-v.z)<2*ring.scale.x&&item.velocity.length()<2.3){
     fx.burst(v,'score',1.6);sound('bell',.36)
     const bonus=express()&&seconds()?10:0
     expressCoins+=bonus
     const rewards=award(players,25+bonus,'delivery')
     announce(destination().name+' delivered!  +'+payRange(rewards)+' coins')
     deliveries++;nextStop();recall(players[0].place)
   }
 }
 function pose(players){
   const watch=(town.citizens||town.people)[venues.pin]?.g
   venues.marker.visible=!!watch?.visible
   if(watch)venues.marker.position.copy(watch.position).y+=3.14+.15*Math.sin(time*5)
   build.pose(players);transit.pose?.(players);rescue.pose?.(players)
   for(const district of north)district.pose?.(players)
   shifts.pose(players);work.pose();homes.pose?.(time);seaLife.pose(time);westSide.pose(time)
   repair.pose(players,time)
   mat.visible=shop.open
   ferry.position.set(hull.position.x,0,hull.position.z)
   for(const clerk of clerks){
     const v=clerk.position
     let closest=10,angle=0
     for(const {pos} of players){
       const d=Math.hypot(pos.x-v.x,pos.z-v.z)
       if(pos.z>v.z&&d<closest){closest=d;angle=Math.atan2(pos.x-v.x,pos.z-v.z)}
     }
     clerk.rotation.y=T.MathUtils.clamp(angle,-.84,.84)
     clerk.position.y=1.65+.045*Math.sin(time*3+v.x)
   }
   for(const {m,y,x} of stars)if(m.visible){m.rotation.y=time*2+x;m.position.y=y+.13*Math.sin(time*3+x)}
   pointer.visible=!shifts.active&&(!!caper()||!work.active&&(!!item.world||recyclingTrip()||onJob()))
   const t=target()
   pointer.position.set(t.x,(caper()?Math.max(3.9,(t.y||0)+2.5):onJob()?jobs.offer.id==='hoops'?6.6:4.15:held||recyclingTrip()?2.45:(t.y||0)+1.38)+.16*Math.sin(time*4),t.z)
   tip.material=caper()?heistMarker:held?ring.material:recyclingTrip()?greenMarker:onJob()?jobMarker:parcelMarker
 }
 const heistMarker=new T.MeshStandardMaterial({color:0xff5362})
 const parcelMarker=tip.material,greenMarker=new T.MeshStandardMaterial({color:0x9bfd43})
 const jobMarker=new T.MeshStandardMaterial({color:0xff4b91})
 function onJob(){return !held&&!recyclingTrip()&&jobs.active&&!!jobs.target}
 function recyclingTrip(){return !held&&recycle.ready&&!(preferJob&&jobs.active)}
 function target(){return shifts.target||caper()?.target||work.target|| (held?goal.position:recyclingTrip()?recycle.zone.position:onJob()?jobs.target:!item.world?origin():item.position)}
 const avoidWalls=cameraClearance(blocks)
 function cameraDistance(aim,dir,dist){
   dist=avoidWalls(aim,dir,dist)
   dist=maritime.cameraDistance(aim,dir,dist)
   // Sample only the short chase-camera arm. Pitching down behind a
   // ridge must not put a camera below the ground or hide its player.
   for(let t=.5;t<=dist+.49;t+=.5){
     const h=landscape.height(aim.x+dir.x*t,aim.z+dir.z*t)
     if(h!==undefined&&aim.y+dir.y*t<h+.22)return Math.max(.66,t-.5)
   }
   return dist
 }
 const chart=countryMap(landscape,maritime.stop)
 // The countryside layer draws outlying roofs at lot granularity.
 // Keep each roof panel independent for damage. Consecutive panels
 // commonly share a paint color, so change canvas state once per run.
 const tint=c=>'#'+c.toString(16).padStart(6,'0')
 // Neighboring roof panels and floor pieces tend to be created
 // together. Cull whole runs without reordering overlapping map pixels.
 function mapRuns(items,runs=[]){
   let count=0
   for(let i=0;i<items.length;i+=32){
     const row=runs[count++]??={run:[]}
     const end=Math.min(i+32,items.length)
     row.run.length=end-i
     let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
     for(let j=i;j<end;j++){
       const q=items[j]
       row.run[j-i]=q
       const {x,z}=q.g?q.g.position:q
       left=Math.min(left,x-q.w/2);right=Math.max(right,x+q.w/2)
       top=Math.min(top,z-q.d/2);bottom=Math.max(bottom,z+q.d/2)
     }
     row.x=(left+right)/2;row.z=(top+bottom)/2
     row.w=right-left;row.d=bottom-top
   }
   runs.length=count
   return runs
 }
 const harborRoofs=mapRuns(buildings.filter(q=>!q.rural).map(({x,z,w,d,c,part})=>({x,z,w,d,paint:tint(c),part})))
 const gaps=[],brokenFloors=[]
 let gapVersion=-1
 function radar(c,large=false,focus={x:0,z:large?-37:0},scale=large?1.09:2.35){
   c.fillStyle='#208eb0';c.fillRect(0,0,240,240)
   c.translate(120,120)
   c.scale(scale,scale);c.translate(-focus.x,-focus.z)
   chart.base(c,focus,scale,!large)
   c.textBaseline='alphabetic'
   // The north-up minimap is 240 units square before scaling. Leave
   // room for antialiased edges and let the full chart clip itself.
   const range=large?Infinity:122/scale
   const visible=(x,z,w,d)=>Math.abs(x-focus.x)<=range+w/2&&Math.abs(z-focus.z)<=range+d/2
   // Paint continuous coastlines first to avoid seams on the small map.
   for(const {x,z,w,d,c:color} of regions)if(visible(x,z,w,d)){
     c.fillStyle=tint(color);c.fillRect(x-w/2,z-d/2,w,d)
   }
   let paint
   for(const row of harborRoofs)if(visible(row.x,row.z,row.w,row.d)){
     for(const {x,z,w,d,paint:color,part} of row.run)if(visible(x,z,w,d)&&part.hp){
       if(paint!==color)c.fillStyle=paint=color
       c.fillRect(x-w/2,z-d/2,w,d)
     }
   }
   c.fillStyle='#809ba3'
   for(const [x,z,w,d] of streets)if(visible(x,z,w,d))c.fillRect(x-w/2,z-d/2,w,d)
   c.fillStyle='#208eb0'
   // Port ship decks are also named dock. They have no floor metadata
   // and disappear with their own colored deck panels above.
   if(gapVersion!==site.damageVersion){
     brokenFloors.length=0
     for(const part of site.damaged){
       if(part.hp||!part.floor||part.floor.pier)continue
       if(part.kind==='land'||part.kind==='dock')brokenFloors.push(part.floor)
     }
     mapRuns(brokenFloors,gaps)
     gapVersion=site.damageVersion
   }
   for(const row of gaps)if(visible(row.x,row.z,row.w,row.d))for(const {g,w,d} of row.run){
     const {x,z}=g.position
     if(visible(x,z,w,d))c.fillRect(x-w/2,z-d/2,w,d)
   }
   maritime.radar(c,large,focus,scale)
   rail.radar(c,scale,large?null:visible)
   boxing.rings.radar(c,large,visible)
   if(scale<1)return
   c.fillStyle='#ffdd75'
   for(const {x,z,part} of pads)if(part.hp)c.fillRect(x-1.6,z-1.6,3.2,3.2)
   c.fillStyle='#fffef4';if(boat.hp)c.fillRect(hull.position.x-3,hull.position.z-2.5,6,5)
   const dot=(p,r,color)=>{
     if(!visible(p.x,p.z,2*r,2*r))return
     c.fillStyle=color;c.beginPath();c.arc(p.x,p.z,r,0,Math.PI*2);c.fill()
   }
   for(const {x,z,m} of stars)if(m.visible){
     if(large){
       c.font='bold 4.5px sans-serif';c.textAlign='center'
       c.lineWidth=.6;c.strokeStyle='#905417';c.fillStyle='#ffed60'
       c.strokeText('★',x,z+1.6);c.fillText('★',x,z+1.6)
     }else dot({x,z},1.35,'#fff6b0')
   }
   const radius=large?3.4:5.3
   dot(mat.position,radius+.6,'#fff6db');dot(mat.position,radius,shop.open?'#6722b9':'#67718c')
   if(visible(9,12.5,10,10))shirtIcon(c,9,12.5,radius*.79)
   if(work.offer){
     dot(work.incident,3.8,'#143c56');dot(work.incident,2.77,'#ff453d')
   }
   for(const district of north)district.radar?.(c,large)
   eastSide.radar?.(c,visible)
   // Warehouse, ladder, bumper cars, wheel and the entire coaster loop.
   if(visible(-75,0,50,80))westSide.radar(c,large)
   homes.radar(dot,c,visible)
   rescue.radar?.(c,large)
   const watch=(town.citizens||town.people)[venues.pin]?.g
   if(watch?.visible){
     const x=watch.position.x-focus.x,z=watch.position.z-focus.z
     const r=large?1:Math.min(1,43/(Math.hypot(x,z)||1))
     const v={x:focus.x+x*r,z:focus.z+z*r}
     dot(v,3.8,'#143653');dot(v,2.7,'#ffec34')
   }
   transit.radar?.(c,large?null:visible);cars.radar(c,focus,range);events.radar(c);trade.radar(c)
   law.radar(c);bank.radar(c);truck.radar(c)
   recycle.radar(dot)
   if(item.world)dot(item.position,2.05,'#ffb314')
   jobs.radar(dot)
   let t=target()
   if(!large){
     const x=t.x-focus.x,z=t.z-focus.z,d=Math.hypot(x,z)
     if(d>45)t={x:focus.x+x*45/d,z:focus.z+z*45/d}
   }
   dot(t,3.9,'#213558');dot(t,2.85,shifts.active?'#00ffda':caper()?'#ff5362':work.active?'#00ffda':held?'#00ffda':recyclingTrip()?'#a8ff37':onJob()?'#ff82b7':'#ffb314')
 }
 function map(canvas,players){
   chart.show(canvas,players,(c,focus,scale,wide)=>{
     radar(c,true,focus,scale)
     if(wide)return
     const destinationPoint=goal.position
     c.beginPath();c.arc(destinationPoint.x,destinationPoint.z,2.45,0,Math.PI*2)
     c.lineWidth=.93;c.strokeStyle='#00ffda';c.stroke()
     c.font='bold 5.2px sans-serif';c.textAlign='center';c.lineJoin='round'
     function label(text,x,z){
       c.lineWidth=1.74;c.strokeStyle='#143354';c.fillStyle='white'
       c.strokeText(text,x,z);c.fillText(text,x,z)
     }
     for(const [text,x,z] of [['Gem Ridge',-72,-106],['Orchard',-25,-106],['Pine Woods',5,-95],['Mill',29,-101],['Downtown',63,-80],['Port',63,-111],['Flats',-50,-59],['Jail',32,-62],['Bank',-28,-12],['Airport',73,-41],['Works',76,-8],['Farm',76,40],['Warehouse',-73,-32],['Funfair',-70,33],['North Gardens',-20,-66],['Lighthouse',11,-56],['Garage',23,-17],['Market',-18,-17],
       ['Rescue',0,-23],['Surf Club',26,5],['Shop',16,20],['Promenade',-20,25],['East Dock',32,51],
       ['West Beach',-35,12],['Crane',-42,41],['Fish',0,36],['West Dock',-23,45],['Ferry',1,49],['N ↑',-88,-56]]){
       if(text!=='Ferry'||boat.hp)label(text,x,z)
     }
     if(recycle.zone.visible)label('Recycle',recycle.zone.position.x,recycle.zone.position.z+4.4)
     if(scale>1.1)return
     for(const p of players){
       c.fillStyle=p.color;c.strokeStyle='white';c.lineWidth=.42
       c.beginPath();c.arc(p.pos.x,p.pos.z,1.66,0,Math.PI*2);c.fill();c.stroke()
       label('P'+(p.slot+1),p.pos.x,p.pos.z-2.65)
     }
   })
   if(shifts.active)return shifts.task
   return origin().name+'  →  '+destination().name
 }
 function broken(part,point){
   if(part.built)return
   structures.broken(part);crews.broken(part,point);recycle.broken(part,point);eastSide.broken?.(part,point);trouble.broken(part,point)
   if(part.floor)jobs.damage()
   if(part.floor&&part===site.at(goal.position.x,goal.position.z))goalDirty=true
 }
 return {root,rail,boxing,landscape,maritime,cityBuildings,hosts,playgrounds,districts,shifts,north,power,venues,transit,neighbors,rescue,build,sundries:small,highlands:mountain,downtown:metro,port:docks,valley:farms,site,town,homes,history,trade,work,law,bank,truck,get caper(){return caper()},structures,crews,events,rest,east:eastSide,west:westSide,haul,seaLife,trouble,buildings,lights,get time(){return time},shop,cars,repair,recycle,jobs,broken,clouds,mount,reset,update,pose,cargo,item,recall,cameraDistance,radar,map,sail,hull,
   resume(players){
     const count=history.read()
     if(!count)return
     if(!site.at(item.position.x,item.position.z)?.hp)recall(players[0].place)
     moveGoal();jobs.damage()
     for(const p of players)p.spawn()
   },
   get held(){return held},
   get destination(){return goal.position},
   summary(coins){
     return collected+' / '+stars.length+'  ★'+(coins===null?'':'　'+coins+' coins')+(recycle.stock?' · '+recycle.stock+'/3 scrap':'')
   },
   get score(){return this.summary(deliveries*25+expressCoins+recycle.coins+jobs.coins)},
   get express(){return express()&&seconds()},
   selectJob(action){
     const wasContract=!!work.active
     if(wasContract)work.off()
     if((action==='toggle'&&!wasContract)||!jobs.active)jobs.toggle()
     if(action==='next')jobs.next()
     preferJob=jobs.active
   },
   get recyclingTrip(){return recyclingTrip()},
   get onJob(){return onJob()},
   get job(){
     if(shifts.active)return shifts.task
     if(caper())return caper().task
     if(work.active)return work.task
     if(held)return 'Drop at '+destination().name+(this.express?' · '+seconds()+'s':'')
     if(recyclingTrip())return 'Recycle at '+recycle.stop
     if(jobs.active)return jobs.task
     return item.world?'Pick up the parcel':'Replacing parcel…'
   },
   distance(p){const t=target();return Math.round(Math.hypot(t.x-p.pos.x,t.z-p.pos.z))}
 }
}
