import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

const white=0xfff8dd,navy=0x203754,red=0xe84534,gold=0xffb521,glass=0x38b8dc
const road=0x647289,steel=0x9cb5c9,wood=0xb06a36,grass=0x41ae55,sea=0x009d9b
const orange=0xf27626

// Bake moving scenery separately from the city's static instance batches.
function bake(g){
 const data=g.children.map(m=>{
   m.updateMatrix()
   const geo=m.geometry.index?m.geometry.toNonIndexed():new T.BufferGeometry().copy(m.geometry)
   geo.applyMatrix4(m.matrix)
   const colors=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)m.material.color.toArray(colors,i)
   geo.setAttribute('color',new T.BufferAttribute(colors,3))
   return geo
 })
 const model=new T.Mesh(mergeGeometries(data),new T.MeshStandardMaterial({vertexColors:true}))
 model.castShadow=model.receiveShadow=true
 g.clear().add(model)
}

export function east({root,site,group,box,egg,cyl,block,solid,ball,post,tree,paint,sign,streets,buildings}){
 const roadways=[[71.5,0,39,6.12],[68.2,-4.25,4.7,34],[68.2,15.1,4.7,12.4],[72,-37,37.2,8.35]]
 const flat=(color,x,z,w,d,y=.031)=>block(color,x,y,z,w,.012,d)
 flat(0xdeb27c,81.7,-8.6,18.3,10.81,.018)
 flat(0xbbcfdd,72,-23.6,38,18.8,.019)
 flat(0xb07c49,72.3,16.55,33,3.8,.016)
 flat(0xc9bd9e,67,7.44,28,8.8,.018)
 for(const lane of roadways){
   const [x,z,w,d]=lane
   streets.push(lane)
   flat(road,x,z,w,d)
   for(let i=-Math.floor(Math.max(w,d)/5);i<=Math.floor(Math.max(w,d)/5);i++){
     const a=x+(w>d?i*2.35:0),b=z+(w>d?0:i*2.35)
     if(Math.abs(b)<2.7&&Math.abs(a-68)<2.4)continue
     flat(white,a,b,w>d?1.19:.122,w>d?.122:1.19,.06)
   }
 }
 // Edge lines stop before the intersection. The dashed amber lane runs
 // across the apron and into the center of each hangar.
 for(const s of [-1,1]){
   flat(white,58.8,s*2.849,13.4,.099,.06)
   flat(white,80.8,s*2.849,20,.099,.06)
   flat(gold,68.2+s*2.122,-13.44,.081,15.8,.062)
 }
 for(const x of [60.3,80.55]){
   for(let j=0;j<5;j++)flat(gold,x,-27.8+1.314*j,.105,.76,.072)
   for(const s of [-1,1])flat(white,x+3.46*s,-25.15,.095,6.11,.062)
 }
 for(const x of [55.36,56.4])for(const s of [-1,1]){
   flat(white,x+s*1.827,x<56?8:-7.2,.11,5.63,.061)
 }
 // Painted piano keys, inset landing lights and a marked helipad.
 for(const s of [-1,1]){
   flat(white,72,-37+s*3.86,36.98,.146,.06)
   for(let i=-4;i<=4;i++)flat(white,72+s*16.1,-37+i*.72,1.67,.343,.066)
   for(let i=0;i<12;i++){
     const x=54.96+i*3.09,z=-37+s*4.43
     paint(site.at(x,z));post(navy,x,.09,z,.146,.15);ball(0x58bee1,x,.186,z,.114);paint(null)
   }
   flat(white,59+s*.862,-17.4,.344,3.335,.06)
 }
 flat(navy,59,-17.4,6.35,6.35,.033);flat(white,59,-17.4,1.726,.344,.06)
 for(const s of [-1,1]){
   flat(gold,59+s*2.85,-17.4,.116,5.84,.069)
   flat(gold,59,-17.4+s*2.85,5.84,.116,.069)
 }
 for(let i=0;i<6;i++)flat(white,68.12,-4+i*.812,3.7,.45,.071)
 for(const [x,z] of [[88.7,12],[53.5,-13.1],[89.6,18.2],[73.15,41.2],[55.2,24.4],[61.3,41.3],[88.65,41.37],[55.5,-29.22]])tree(x,z,1.08)

 // All hangars and sheds are open at the front. Wall bays support their
 // neighbor's roof as well as their own. Hinges and trim follow the panels.
 function shed(x,z,width,depth,paintColor,roof,label,hangar=false){
   const h=hangar?4.8:4,cols=Math.ceil(width/2.3),rows=Math.ceil(depth/2.3)
   const dx=width/cols,dz=depth/rows,back=z-depth/2,front=z+depth/2
   const supports=[],frontPanels=[]
   function wall(a,c,w,d,side){
     let base=site.at(a,c)
     for(let i=0;i<2;i++){
       const y=(i+.5)*h/2
       base=solid('cladding',a,y,c,w,h/2,d,'metal',4,base)
       block(paintColor,a,y,c,w-.012,h/2-.012,d-.012)
       block(i?white:roof,a,y-h*.224,c,w+.057,.154,d+.057)
       for(let n=-1;n<=1;n++){
         const X=a+(side?0:n*w*.282),Z=c+(side?n*d*.282:0)
         block(i?white:roof,X,y,Z,side?w+.022:.031,h/2,side?.031:d+.022)
       }
       if(side&&i){
         block(navy,a,y,c,w+.076,.845,d*.711)
         block(glass,a,y,c,w+.102,.689,d*.584)
         block(white,a,y,c,w+.126,.742,.052)
       }
     }
     supports.push(base)
   }
   for(let n=0;n<cols;n++)wall(x-width/2+(n+.5)*dx,back,dx,.28,false)
   for(const s of [-1,1]){
     for(let n=0;n<rows;n++)wall(x+s*width/2,back+(n+.5)*dz,.284,dz,true)
     for(let n=0;n<7;n++)block(n%2?navy:gold,x+s*width/2,.3+n*.493,front,.394,.507,.145)
   }
   for(let n=0;n<cols;n++)for(let m=0;m<rows;m++){
     const a=x-width/2+(n+.5)*dx,c=back+(m+.5)*dz,top=h+.23
     const panel=solid('canopy',a,top,c,dx,.42,dz,'metal',5,false)
     panel.supports=supports
     for(const support of supports)site.support(panel,support)
     block(roof,a,top,c,dx-.013,.42,dz-.013)
     block(white,a,top-.172,c,dx,.081,dz+.107)
     block(roof,a,top+.223,c,.126,.103,dz)
     buildings.push({x:a,z:c,w:dx,d:dz,c:roof,part:panel})
     if(m===rows-1){frontPanels.push(panel);block(roof,a,h-.24,front,dx,1.047,.203)}
   }
   solid('nameplate',x,h-.218,front+.18,Math.min(width*.69,5.26),.836,.096,'metal',3,frontPanels[Math.floor(cols/2)])
   sign(label,x,h-.213,front+.235,Math.min(width*.69,5.26),navy)
   paint(null)
   return frontPanels
 }
 shed(60.3,-27.56,9.8,6.61,steel,0x087db9,'BAY AIR',true)
 shed(80.55,-27.56,10.55,6.61,0xe0e9ed,red,'AIR MAIL',true)
 shed(61.73,8.095,6.2,5.89,0xe9f9ff,red,'CLINIC')
 const barn=shed(62.1,26.8,9,7.41,red,0x864531,'ORCHARD')
 shed(85.83,6.12,8.83,4.815,0x51bdb5,sea,'RECYCLING')
 // A stepped barn roof and a corrugated grain silo set the farm apart
 // from the utility sheds. Each course falls with its supporting panel.
 let stack
 for(let i=0;i<3;i++){
   stack=solid('silo',54.62,1+i*2,27.56,2,2,2,'metal',4,stack)
   post(i===1?white:steel,54.62,1+i*2,27.56,1.22,2)
   for(let j=0;j<3;j++)post(navy,54.62,.12+i*2+j*.657,27.56,1.257,.082)
   for(const s of [-1,1])post(wood,54.62+s*.318,1+i*2,28.818,.057,2)
   for(let j=0;j<4;j++)block(white,54.62,.384+i*2+j*.5,28.849,.709,.073,.074)
 }
 ball(red,54.62,6.08,27.56,1.282,.758,1.282)
 for(let row=0;row<3;row++){
   const x=59.1+row*3
   const base=barn[Math.round(row*1.5)]
   const h=row===1?1.32:.55
   solid('hayloft',x,4.478+h/2,29.52,2.99,h,1.9,'wood',4,base)
   block(red,x,4.478+h/2,29.52,2.992,h,1.89)
   block(white,x,4.478+h,29.52,3,.157,2.055)
   if(row===1)for(const y of [5.017,5.225,5.434])block(navy,x,y,30.48,1.03,.099,.067)
 }
 paint(null)
 // Clinic crosses, runway windsocks and the rotating radar head.
 for(const x of [59.24,64.28]){
   const z=11.11
   solid('cross',x,2.68,z,.718,.76,.177,'metal',3)
   block(white,x,2.68,z,.813,.813,.165)
   block(red,x,2.68,z+.105,.581,.189,.067)
   block(red,x,2.68,z+.105,.189,.581,.067)
 }
 let tower
 for(let n=0;n<4;n++){
   tower=solid('control tower',88.9,1+n*2,-20.3,2.1,2,2.1,'stone',5,tower)
   post(n%2?white:0x457da5,88.9,1+n*2,-20.3,1.31,2)
   post(navy,88.9,1.84+n*2,-20.3,1.333,.12)
 }
 const cab=solid('control room',88.9,8.84,-20.3,2.4,1.68,2.4,'metal',5,tower)
 post(glass,88.9,8.84,-20.3,1.922,1.64)
 for(const y of [8.085,9.64])post(white,88.9,y,-20.3,2.047,.212)
 for(let i=0;i<10;i++)post(navy,88.9+1.876*Math.sin(i*.628),8.884,-20.3+1.876*Math.cos(i*.628),.058,1.526)
 const dish=group(root,88.9,9.823,-20.3);cab.extras.push(dish)
 cyl(dish,navy,0,.392,0,.097,.87)
 box(dish,red,0,.801,0,2.3,.926,.194,.073)
 box(dish,white,0,.801,.118,2.21,.154,.09)
 bake(dish)
 for(const x of [54.36,89.41]){
   const z=-31.54
   solid('windsock',x,1.652,z,.24,3.304,.24,'metal',3)
   post(steel,x,1.652,z,.113,3.304)
   for(let i=0;i<6;i++)block(i%2?white:orange,x+(x<70?1:-1)*(.261+.331*i),3.207-i*.079,z,.342,.65-i*.066,.65-i*.066)
 }
 // The wrecking ball follows a pendulum arc. A contact damages the same
 // individual wall sections that punches, vehicles and rockets can remove.
 const lot=[],consolePoint={x:87.8,z:-5.34},pivot={x:83.25,y:7.13,z:-8.81}
 for(let i=0;i<3;i++)for(let j=0;j<2;j++){
   const x=83.25,z=-10.64+i*1.829,y=.9+j*1.8
   const section=solid('test wall',x,y,z,.673,1.8,1.808,'stone',5,j?lot[lot.length-1]:undefined)
   lot.push(section)
   block(i%2?0xa9b8cb:0xf9d1a1,x,y,z,.663,1.782,1.798)
   for(let k=-1;k<=1;k++)block(white,x,y+k*.455,z,.692,.047,1.8)
   block(navy,x-.353,y,z,.041,.927,.927)
   block(gold,x-.383,y,z,.058,.686,.685,.785)
 }
 for(let i=0;i<3;i++){
   const x=80.91-i*1.403,z=-5.66
   const piece=solid('barricade',x,.557,z,1.322,1.114,.82,'stone',5)
   lot.push(piece)
   block(steel,x,.557,z,1.311,1.111,.803)
   block(red,x,.757,z,1.33,.42,.841)
   for(const s of [-1,1])block(white,x+s*.331,.757,z,.228,.416,.876)
 }
 const crane=solid('demolition rig',87.8,3.615,-8.81,1.535,7.23,1.535,'metal',8)
 for(const s of [-1,1])for(const t of [-1,1])block(gold,87.8+s*.628,3.64,-8.81+t*.628,.189,7.29,.182)
 for(let i=0;i<6;i++)for(const s of [-1,1]){
   block(gold,87.8,.74+i*1.11,-8.81+s*.644,1.698,.144,.146,0,(i%2?1:-1)*.719)
   block(navy,87.8+s*.644,.745+i*1.11,-8.81,.158,.178,1.554)
 }
 block(orange,86.224,7.413,-8.81,7.544,.551,1.041)
 block(navy,89.459,7.351,-8.81,1.313,1.043,1.417)
 block(glass,87.82,6.327,-8.81,1.612,1.291,1.547)
 const arm=group(root,pivot.x,pivot.y,pivot.z);crane.extras.push(arm)
 cyl(arm,navy,0,-2.62,0,.069,5.25)
 egg(arm,navy,0,-5.24,0,.911)
 cyl(arm,gold,0,-5.24,0,.928,.216)
 bake(arm)
 const panel=solid('swing switch',consolePoint.x,.563,consolePoint.z,1.16,1.126,.817,'metal',4)
 block(navy,consolePoint.x,.551,consolePoint.z,1.166,1.12,.817)
 block(gold,consolePoint.x,1.081,consolePoint.z,1.26,.142,.863)
 ball(0x22edac,consolePoint.x,1.271,consolePoint.z,.211,.17,.211)
 for(const [x,z] of [[74.3,-12.63],[81.3,-12.64],[89.83,-4.63],[76.92,-3.93]]){
   solid('cone',x,.474,z,.47,.948,.47,'rubber',2)
   block(orange,x,.115,z,.804,.19,.73)
   for(let n=0;n<4;n++)post(n===2?white:orange,x,.266+n*.194,z,.331-n*.073,.21)
 }
 paint(null)
 const swing={count:0,t:0,active:false}
 function prompt(p){
   if(p.disabled||p.holder||p.captive||p.car||!crane.hp||!panel.hp||swing.active)return
   if(p.pos.distanceTo(panel.bodies[0].position)>2.35||!clearReach(p,panel.bodies[0].position,panel.bodies[0]))return
   return {label:'Swing ball',use(){
     swing.t=0;swing.active=true;swing.count++
     sound('whip',.61,.71,p.pan)
   }}
 }
 function pendulum(players,dt,fx,wreck){
   arm.visible=!!crane.hp
   if(!swing.active||!crane.hp)return
   const t=swing.t+=dt
   const angle=.812*Math.cos(t*3.6)
   arm.rotation.x=angle
   const tip=new T.Vector3(pivot.x,pivot.y-5.24*Math.cos(angle),pivot.z-5.24*Math.sin(angle))
   for(const part of lot)if(part.hp&&tip.distanceTo(part.g.position)<1.715){
     wreck.hit(part.bodies[0],6,tip)
   }
   for(const p of players){
     if(p.car||p.disabled||p.pos.distanceTo(tip)>1.65)continue
     p.releaseProps();p.fall(.65);p.doll.launch(0,5.1,Math.sign(Math.sin(t*3.6))*10,5)
     fx.burst(p.pos,'hit',1.2)
   }
   if(t>=2*Math.PI/3.6)swing.active=false
 }
 // Individual corn stands turn into cut rows under the harvester.
 const crops=[]
 const ears=group(root)
 for(const x of [-.494,0,.481])for(const z of [-.49,.47]){
   cyl(ears,grass,x,.535,z,.061,1.08)
   egg(ears,gold,x,.912,z,.134,.316,.145)
   for(const s of [-1,1])egg(ears,0x68bb36,x+.151*s,.498,z,.103,.38,.118).rotation.z=-s*.56
 }
 bake(ears);ears.removeFromParent()
 for(let row=0;row<5;row++){
   const x=75.5+row*2
   flat(wood,x,30,1.94,19,.033)
   for(let j=0;j<7;j++){
     const z=22.3+j*2.52,g=ears.clone()
     g.position.set(x,0,z);root.add(g)
     const crop={x,z,g,tile:site.at(x,z),cut:false}
     crops.push(crop)
   }
 }
 function fence(x,z,width){
   const count=Math.ceil(width/2.1),w=width/count
   for(let i=0;i<count;i++){
     const a=x-width*.5+(i+.5)*w
     solid('fence',a,.494,z,w-.025,.986,.231,'wood',2)
     for(const y of [.394,.781])block(white,a,y,z,w,.138,.119)
     block(wood,a-w*.45,.543,z,.155,1.087,.173)
   }
 }
 fence(79.5,41.28,12.2);fence(67.922,41.54,8.52);fence(59.668,21.46,7.782)
 const mill=solid('windmill',56.9,3.027,35.6,2.38,6.055,2.38,'stone',7)
 for(let i=0;i<6;i++)post(i%2?white:0xffe6bc,56.9,.525+i,35.6,1.836-.133*i,1.052)
 for(let i=0;i<4;i++)post(red,56.9,6.19+i*.395,35.6,1.595-i*.381,.46)
 const blades=group(root,56.9,5.183,37.536)
 mill.extras.push(blades)
 for(let n=0;n<4;n++){
   const r=n*Math.PI/2
   box(blades,wood,1.71*Math.sin(r),1.71*Math.cos(r),0,.227,3.44,.123).rotation.z=-r
   box(blades,white,2.33*Math.sin(r),2.33*Math.cos(r),.106,.812,2.329,.111).rotation.z=-r
   box(blades,red,3.21*Math.sin(r),3.21*Math.cos(r),.177,.812,.249,.116).rotation.z=-r
 }
 egg(blades,gold,0,0,.212,.422)
 bake(blades)
 const animals=[]
 for(const [i,[x,z]] of [[63,35.4],[66.1,38.1],[69.3,36.57],[71.7,39.58],[71.2,32.14]].entries()){
   const g=group(root,x,0,z),pig=i>2,c=pig?0xff9aa9:white
   for(const a of [-1,1])for(const b of [-1,1]){
     cyl(g,navy,a*.228,.188,b*.289,.083,.392)
     if(!pig)egg(g,c,a*.193,.465,b*.261,.311)
   }
   egg(g,c,0,.547,0,.474,.406,.63)
   egg(g,pig?c:navy,0,.712,.586,.338,.311,.322)
   egg(g,pig?0xff7694:0x56647b,0,.619,.836,.187,.134,.112)
   for(const s of [-1,1]){
     egg(g,pig?0xff7481:navy,s*.319,.921,.545,.102,.164,.081).rotation.z=-s*.715
     egg(g,pig?navy:white,s*.142,.788,.847,.047)
     egg(g,navy,s*.068,.623,.927,.026)
   }
   if(!pig)egg(g,c,0,.952,.587,.308,.162,.254)
   bake(g);animals.push({x,z,g,tile:site.at(x,z)})
 }

 paint(null)
 let time=0
 function reset(){
   swing.t=swing.count=time=0;swing.active=false;arm.rotation.x=.812
   for(const a of animals)a.g.position.set(a.x,0,a.z)
   for(const crop of crops)crop.cut=false
 }
 reset()
 function update(players,dt,fx,announce,wreck){
   time+=dt;dish.rotation.y=time*1.1;blades.rotation.z=-time*.641
   pendulum(players,dt,fx,wreck)
   for(const crop of crops){
     crop.g.visible=!!crop.tile.hp
     crop.g.scale.y=crop.cut?.196:1
   }
   for(const a of animals){
     a.g.visible=!!a.tile.hp
     a.g.position.x=a.x+Math.sin(time*.513+a.z)*.73
     a.g.position.y=.044*Math.abs(Math.sin(time*4+a.z))
     a.g.rotation.y=time*.36+a.x
   }
 }
 function radar(c){
   for(const crop of crops)if(crop.tile.hp){
     c.fillStyle=crop.cut?'#af7846':'#e7b448'
     c.fillRect(crop.x-.804,crop.z-.97,1.608,1.908)
   }
   if(panel.hp){
     c.fillStyle='#17534e';c.fillRect(86.44,-6.69,2.7,2.7)
     c.fillStyle='#59ffc6';c.fillRect(87.11,-6.02,1.354,1.354)
   }
 }
 return {crops,animals,lot,swing,consolePoint,crane,panel,prompt,reset,update,radar}
}
