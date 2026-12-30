import * as T from 'three'
import {Vec3} from 'cannon-es'
import {panels} from './panels.js'
import {clearReach} from './combat.js'
import {sound} from './audio.js'
import {furnish} from './city-interiors.js'

const stores={
 supermarket:['Fresh Basket',0x008864,0xffca38,0xffebce],
 apartment:['Sunrise Flats',0x285e8f,0xff885c,0xffcf9e],
 school:['Harbor School',0x25569b,0xffca33,0xea9064],
 clinic:['Care Clinic',0x008c9b,0xf55c62,0xdef0ee],
 bakery:['Butter & Crumb',0xb74632,0xffc65d,0xffd0a8],
 bookstore:['Page Turners',0x663899,0xd78fd5,0xffdbcb],
 hardware:['Bay Hardware',0xc44c1f,0xffbc2f,0x9ccbd6],
 diner:['Blue Plate',0x087d99,0xfb5041,0x87ddd5]
}

export function cityBuildings(district,plots,getVenues,getPower){
 const glass=glazing(district.root),register=foundations(district)
 for(const plot of plots){
   const {x,y,z,kind}=plot
   const [name,roofColor]=plot.regional?[plot.name,0xc73143]:stores[kind]
   const w=plot.w??(kind==='supermarket'?24:18),d=plot.d??(kind==='supermarket'?19:16)
   const levels=['school','clinic','apartment'].includes(kind)?2:1
   const door={x,y,z:z+d/2,dx:0,dz:1,name,kind,entry:district.site.at(x,z)}
   Object.assign(plot,{name,roofColor,w,d,h:levels*pitch,levels,door,roofs:[],walls:[]})
   construct(district,plot,glass,register)
 }
 glass.build()
 const baskets=new Map()
 const open=shop=>shop.stock.some(q=>q.service==='checkout'&&q.part.hp)
 function nearby(p){
   const {x,y,z}=p.pos
   return plots.find(q=>Math.abs(x-q.x)<q.w/2&&Math.abs(z-q.z)<q.d/2&&y>q.y&&y<q.y+head)
 }
 function update(players){
   for(const [p,basket] of baskets)if(!players.includes(p)||nearby(p)!==basket.shop||
     !open(basket.shop))baskets.delete(p)
 }
 function interaction(p,fx,announce){
   if(p.disabled||p.car||p.swim||p.holder||p.captive||p.citizen||p.haul)return
   const shop=nearby(p)
   if(!shop)return
   let item,best=2.14
   for(const q of shop.stock){
     const body=q.part.bodies[0],dist=p.pos.distanceTo(body.position)
     if(q.part.hp&&dist<best&&clearReach(p,body.position,body)){
       best=dist;item=q
     }
   }
   if(!item)return
   const {product,price,service}=item
   const lunch=getVenues().data[p.slot]
   function notify(text){
     sound('bell',.43,1.15,p.pan);fx.burst(p.pos,'score',.74)
     announce(p.profile.name+' · '+text)
   }
   if(service==='read')return {label:'Read a field guide',use:()=>announce(product)}
   if(service==='checkup')return {label:lunch.cool?'Checkup · '+Math.ceil(lunch.cool)+'s':'Free checkup',use:()=>{
     if(lunch.cool)return
     p.guard=15;lunch.cool=50;notify('Guard for 15s · Attacking ends it')
   }}
   if(!getPower().trading())return {label:'Power out',use:()=>announce('Check Mains by Garage')}
   if(service==='helmet')return {label:'Safety helmet · '+price,use:()=>{
     if(p.guard>0)return announce('Already protected')
     if(!p.profile.spend(price))return announce('Need '+price+' coins')
     p.guard=40;notify('Guard for 40s · Attacking ends it')
   }}
   function pay(total){
     const duration=total*15
     if(!p.profile.spend(total))return announce('Need '+total+' coins · Wallet '+p.profile.coins)
     lunch.food+=duration
     baskets.delete(p)
     notify('Paid '+total+' · 15% faster for '+Math.ceil(lunch.food)+'s')
   }
   if(service==='meal')return {label:product+' · '+price+' coins',use:()=>pay(price)}
   const items=baskets.get(p)?.items||new Set()
   const total=()=>Array.from(items).reduce((sum,q)=>sum+q.price,0)
   if(service==='checkout')return items.size?
     {label:'Pay for '+items.size+' · '+total()+' coins',use:()=>{
       if(baskets.get(p)?.items===items&&item.part.hp)pay(total())
     }}:{label:'Basket empty',use:()=>announce('Choose food from the displays first')}
   if(!open(shop))return {label:'Checkout closed',use:()=>announce('Repair the checkout to shop')}
   return {label:items.has(item)?'Remove '+product:'Add '+product+' · '+price,use:()=>{
     if(!items.delete(item))items.add(item)
     if(items.size)baskets.set(p,{shop,items})
     else baskets.delete(p)
     notify(items.size?'Basket '+total()+' coins · Pay at the front till':'Basket empty')
   }}
 }
 return {plots,baskets,interaction,reset:()=>baskets.clear(),update}
}

const pitch=4.52,head=4.08,steel=0x203958,white=0xfffaeb,
      wood=0xb87548,cream=0xffe6ad,gold=0xffbb27
const sides=[-1,1]

// One draw for all the panes. The interiors remain visible from the street,
// and removing a section of wall also opens its own half of the glass.
function glazing(root){
 const panes=[]
 function add(part,x,y,z,w,h,side){
   const matrix=new T.Matrix4().makeRotationY(side?Math.PI/2:0)
   matrix.scale(new T.Vector3(w,h,1)).setPosition(x,y,z)
   const bounds=new T.Box3(new T.Vector3(-.5,-.5,0),new T.Vector3(.5,.5,0))
   bounds.applyMatrix4(matrix).expandByScalar(.025)
   panes.push({part,matrix,bounds,on:true})
 }
 function build(){
   const mesh=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({
     color:0x70dcf5,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,forceSinglePass:true
   }),panes.length)
   // Keep one transparent sort key and the original pane order. Each
   // view can discard entire runs of glass before testing individual panes.
   const runs=[],views=[],first=mesh.instanceMatrix
   let revision=0
   for(let i=0;i<panes.length;i+=16){
     const panesInRun=panes.slice(i,i+16),bounds=new T.Box3()
     for(const pane of panesInRun){
       bounds.union(pane.bounds)
       pane.part.extras.push({set visible(on){if(pane.on!==on){pane.on=on;revision++}}})
     }
     runs.push({bounds,panes:panesInRun})
   }
   for(let i=0;i<panes.length;i++)mesh.setMatrixAt(i,panes[i].matrix)
   mesh.computeBoundingSphere()
   mesh.userData.selectGlass=(clip,slot,pv)=>{
     const view=views[slot]??={
       buffer:(slot?first.clone():first).setUsage(T.DynamicDrawUsage),
       list:[],projection:new T.Matrix4()
     }
     mesh.instanceMatrix=view.buffer
     if(view.revision===revision&&view.projection.equals(pv)){
       mesh.count=view.count
       return
     }
     view.revision=revision
     view.projection.copy(pv)
     const {buffer,list}=view
     let count=0,start=Infinity,end=0
     for(const run of runs)if(clip.intersectsBox(run.bounds)){
       for(const pane of run.panes)if(pane.on&&clip.intersectsBox(pane.bounds)){
         if(list[count]!==pane){
           list[count]=pane
           pane.matrix.toArray(buffer.array,16*count)
           start=Math.min(start,count)
           end=count+1
         }
         count++
       }
     }
     if(end){
       buffer.addUpdateRange(start*16,(end-start)*16)
       buffer.needsUpdate=true
     }
     mesh.count=view.count=count
   }
   root.add(mesh)
 }
 return {add,build}
}

function foundations({site,wreck}){
 const patches=new Map(),land=site.countryside,previous=land.refreshScenery
 function register(base,x,z,part){
   if(!base.floor?.terrain)return
   if(!patches.has(base))patches.set(base,[])
   const level=land.height(x,z)
   const supported=()=>base.hp&&land.height(x,z)>=level-.16
   if(part.hp)part.canSupport=supported
   patches.get(base).push(()=>{
     if(part.bodies){
       if(part.hp&&!supported())wreck.hit(part.bodies[0],part.max,part.g.position)
     }else for(const extra of part.extras)extra.visible=!!supported()
   })
 }
 land.refreshScenery=dirty=>{
   previous?.(dirty)
   for(const {part} of dirty)for(const check of patches.get(part)||[])check()
 }
 return register
}

function construct(district,plot,glass,register){
 const {site,paint,solid,sign,block,ball,post,buildings,tiltBlock}=district
 const {x,y,z,w,d,levels,kind,name,door,roofColor:accent}=plot
 const [, ,trim,wall]=plot.regional?['',0,0xffbb27,0xffedc5]:stores[kind]
 const shop=levels===1,front=z+d/2,back=z-d/2
 const dx=w/Math.ceil(w/2.4),dz=d/Math.ceil(d/2.4)
 const stairX=x+w/2-dx/2-.16,run=d-2*dz
 const apertures=new Map()
 plot.stock=[]
 function support(part,list){
   part.supports=list
   for(const base of list)site.support(part,base)
 }
 function piece(kind,a,v,c,width,height,depth,material,hp,base){
   const q=solid(kind,a,v,c,width,height,depth,material,hp,base)
   q.g.updateMatrix();q.g.matrixAutoUpdate=false
   if(q.base)register(q.base,a,c,q)
   return q
 }
 // The ground can be cratered independently of the foundations. Split
 // flooring and inlays on the same grid as the storey above.
 const floor=panels(x,y,z,w,.05,d,(a,v,c)=>{
   const base=site.at(a,c),tile={extras:[]}
   register(base,a,c,tile)
   base.extras.push({set visible(on){for(const e of tile.extras)e.visible=on}})
   return tile
 })
 paint(floor)
 // Stop at the inside face of the 30 cm walls, clear of the mullions.
 block(shop?0xf9dfae:0xf0cad0,x,y+.007,z,w-.6,.025,d-.6)
 for(let i=1;i<w/dx;i++)block(cream,x-w/2+i*dx,y+.02325,z,.024,.0075,d-.7)
 for(let i=1;i<d/dz;i++)block(cream,x,y+.02325,back+i*dz,w-.7,.0075,.024)
 block(accent,x,y+.033,front-.99,3.54,.02,1.58)
 for(const s of sides)block(trim,x+s*1.52,y+.051,front-.99,.082,.02,1.36)
 let deck
 for(let level=0;level<levels;level++){
   const h=y+level*pitch,upper=level>0
   const frame=[],final=level===levels-1
   const foundation=(a,c)=>upper?deck.pick(a,h,c):site.at(a,c)
   function furnishing(kind,a,b,c,width,height,depth,material='wood',hp=4){
     return piece(kind,x+a,h+b,z+c,width,height,depth,material,hp,foundation(x+a,z+c))
   }
   function partition(a,c,width,depth){
     const grid=panels(x+a,h+head/2,z+c,width,head,depth,(X,Y,Z,W,H,D)=>
       piece('partition',X,Y,Z,W,H,D,'wood',4,Y<h+head/2?foundation(X,Z):false))
     for(const {X,Y,Z,part} of grid.cells)if(Y.lo!==-Infinity)
       support(part,[grid.pick(X.center,h,Z.center)])
     paint(grid)
     block(white,x+a,h+(head+.828)/2,z+c,width,head-.812,depth)
     block(accent,x+a,h+.406,z+c,width+.02,.828,depth+.02)
     block(trim,x+a,h+3.46,z+c,width+.02,.14,depth+.02)
   }
   // The front lintel and every pair of glazed bays have distinct
   // supports. Only walls directly above the stair opening bridge the gap.
   function elevation(side,s,start,length){
     const X=side?x+s*(w/2-.15):start
     const Z=side?start:z+s*(d/2-.15)
     const grid=panels(X,h+head/2,Z,side?.3:length,head,side?length:.3,
       (a,b,c,width,height,depth)=>{
         const below=b<h+head/2
         const parent=below?foundation(a,c)||apertures.get(a+','+c):false
         return piece('wall',a,b,c,width,height,depth,'stone',6,parent)
       })
     for(const {X,Y,Z,part} of grid.cells){
       const a=X.center,c=Z.center,len=side?Z.size:X.size
       const high=Y.lo!==-Infinity
       if(high){
         frame.push(part)
         support(part,grid.cells.filter(cell=>cell.Y.hi===Y.lo&&
           Math.abs(X.center-cell.X.center)<2.41&&Math.abs(Z.center-cell.Z.center)<2.41).map(cell=>cell.part))
         apertures.set(a+','+c,part)
       }
       plot.walls.push(part)
       paint(part)
       function trimBox(color,off,up,push,width,height,depth){
         block(color,a+(side?push*s:off),h+up,c+(side?off:push*s),side?depth:width,height,side?width:depth)
       }
       // Seat the corner returns and door jambs 12 mm into the slabs.
       // Their joint sits just above the break between wall panels.
       const postY=Y.center-h+(high?.012:0),postH=Y.size+(high?0:.024)
       if(!side&&Math.abs(a-x)+len/2>w/2-.01){
         trimBox(white,Math.sign(a-x)*(len/2-.115),postY,.064,.84,postH,.76)
       }
       if(!side&&s===1&&!upper&&Math.abs(a-x)-len/2<1.81)
         trimBox(white,-Math.sign(a-x)*(len/2-.077),postY,.058,.206,postH,.73)
       const solidBay=side&&s===1&&!shop||!side&&s===-1&&shop
       if(solidBay){
         // Butt the cladding and liner against the base or cornice.
         // A damaged panel can expose any of the four cut edges.
         const panelY=Y.center-h+(high?-.16:.17),height=Y.size-(high?.32:.34)
         trimBox(wall,0,panelY,0,len,height,.292)
         trimBox(white,0,panelY,-.162,len,height,.032)
         trimBox(high?trim:accent,0,high?head-.16:.166,high?0:.02,len,high?.32:.348,high?.38:.34)
         trimBox(accent,-len/2+.084,panelY,.176,.168,height,.06)
         continue
       }
       const lip=shop?.52:1.04,top=shop?2.98:3.26
       const lower=high?head/2:lip,higher=high?top:head/2
       glass.add(part,a,h+(lower+higher)/2,c,len-.17,higher-lower,side)
       // Fill between the two 13 cm uprights. Keep trim joints just
       // inside the ends so even broken wall sections have clean edges.
       const span=len-.26,band=len-.032
       trimBox(wall,0,high?(top+head)/2:lip/2,0,span,high?head-top:lip,.3)
       // Keep the outside edge proud but the inside flush with the wall.
       const mullionY=Y.center-h+(high?.012:.006),mullionH=Y.size+(high?0:.012)
       for(const t of sides)trimBox(white,t*(len/2-.065),mullionY,.01,.13,mullionH,.32)
       trimBox(steel,0,high?top:lip,0,band,.102,.38)
       if(high){
         trimBox(upper?trim:accent,0,head-.19,.12,band,.34,.33)
         trimBox(white,0,top-.36,.017,span,.055,.12)
       }else{
         trimBox(accent,0,.17,.12,band,.3,.23)
         if(!shop)trimBox(white,0,lip-.091,.2,len-.06,.158,.41)
         if(kind==='apartment'&&upper&&!side&&s===1){
           trimBox(accent,0,.98,.44,len-.18,.29,.49)
           for(let j=-1;j<=1;j++){
             ball(0x66af40,a+j*.56,h+1.17,c+.46,.34,.19,.23)
             ball(j?trim:gold,a+j*.56,h+1.35,c+.48,.13)
           }
         }
         if(shop&&side)trimBox(white,0,lip-.11,.28,len-.05,.174,.36)
       }
     }
   }
   for(const s of sides)elevation(true,s,z,d-.6)
   elevation(false,-1,x,w)
   if(upper)elevation(false,1,x,w)
   else{
     for(const s of sides)elevation(false,1,x+s*(w/4+.9),w/2-1.8)
     const ends=frame.filter(q=>Math.abs(q.g.position.x-x)<3.1&&q.g.position.z>front-.3)
     const cross=panels(x,h+3.54,front-.15,3.6,1.08,.3,(...args)=>{
       const q=piece('lintel',...args,'metal',5,false)
       support(q,ends)
       return q
     })
     // A ray can clear the lintel but pass just under the awning,
     // hiding the player's head. Give each half its own camera margin.
     cross.split(x,h+3.1,front+.51,5.75,2.1,1.74,(part,a,v,c,W,H,D)=>{
       const box=new T.Box3().setFromCenterAndSize(new T.Vector3(a,v,c),new T.Vector3(W,H,D))
       district.blocks.push({part,box})
     })
     door.entry=cross.cells[0].part
     paint(cross)
     block(accent,x,h+3.54,front-.15,3.6,1.08,.3)
     block(steel,x,h+3.57,front+.23,5.75,1.15,.42)
     block(trim,x,h+3.59,front+.45,5.65,1.09,.12)
     sign(name.toUpperCase(),x,h+3.59,front+.522,5.24,accent)
     block(cream,x,h+3.038,front+.54,4.92,.1,1.32)
     for(let i=-5;i<=5;i++){
       const color=i%2?white:trim
       block(color,x+i*.43,h+3.107,front+.77,.425,.09,1.14)
       block(color,x+i*.43,h+3.01,front+1.31,.425,.19,.09)
     }
     if(shop){
       const a=x-3.28,c=front+.67
       piece('pavement board',a,y+.85,c,1.44,1.7,.53,'wood',3,site.at(a,c))
       for(const s of sides)block(wood,a+s*.66,y+.86,c,.14,1.72,.47)
       block(cream,a,y+1,c,1.24,1.45,.17)
       block(accent,a,y+1,c+.095,1.15,1.34,.052)
       const lines={bakery:['FRESH','BREAD'],hardware:['TOOLS','PAINT'],supermarket:['FRUIT','DAIRY'],
         diner:['TODAY','BURGERS'],bookstore:['FIELD','GUIDES']}[kind]
       for(const j of [0,1])sign(lines[j],a,y+1.29-j*.36,c+.129,1.14,accent)
       for(const s of sides)tiltBlock(trim,a+.29,y+.56+s*.09,c+.147,.38,.081,.05,0,-s*.55)
       block(trim,a,y+.56,c+.14,.77,.081,.05)
     }
   }
   // Upper floors decorate their own slab. A broken slab takes its
   // furnishing out with it, even when the rest of the room is sound.
   const room={district,plot,x,z,y:h,accent,trim,level,fl:upper?deck:floor,partition,furnishing}
   furnish(room)
   const roof=panels(x,h+head+.22,z,w,.44,d,(a,v,c,W,H,D)=>{
     if(!final&&a>x+w/2-dx&&Math.abs(c-z)<run/2)return null
     const part=piece('roof',a,v,c,W,H,D,'stone',6,false)
     support(part,frame)
     buildings.push({x:a,z:c,w:W,d:D,c:accent,part,rural:true})
     if(final)plot.roofs.push(part)
     const outerX=Math.abs(a-x)>w/2-dx,outerZ=Math.abs(c-z)>d/2-dz
     // The fascia replaces the middle of edge slabs. A stairwell or
     // missing neighbor can reveal all three layers of the slab.
     const edge=outerX||outerZ
     block(white,a,v-(edge?.1525:.1),c,W,edge?.135:.24,D)
     block(final?accent:wood,a,v+(edge?.1525:.12),c,W,edge?.135:.2,D)
     if(edge){
       // Only overhang the outside edge. Neighboring bands never overlap.
       const u=outerX?Math.sign(a-x)*.04:0,t=outerZ?Math.sign(c-z)*.04:0
       block(upper?wall:trim,a+u,v,c+t,W+2*Math.abs(u),.17,D+2*Math.abs(t))
       if(final){
         if(outerX)block(white,x+Math.sign(a-x)*(w/2-.16),v+.45,c,.32,.46,D)
         if(outerZ)block(white,a-(outerX?Math.sign(a-x)*.16:0),v+.45,z+Math.sign(c-z)*(d/2-.16),W-(outerX?.32:0),.46,.32)
       }
     }else if(Math.round((a-x+w/2)/dx)%2&&Math.round((c-z+d/2)/dz)%2){
       block(steel,a,h+head-.042,c,1.55,.09,.63)
       block(0xffe379,a,h+head-.103,c,1.39,.06,.47)
     }
     return part
   })
   if(!final){
     const angle=Math.atan2(pitch,run),length=Math.hypot(run,pitch),n=6
     const span=length/n,thick=.26
     const steps=plot.stairs={x:stairX,bottom:z+run/2,top:z-run/2,h:y+pitch,parts:[],deck:roof.cells.map(c=>c.part).filter(Boolean)}
     for(let i=0;i<n;i++){
       const t=(i+.5)/n,c=z+run*(.5-t),u=y+t*pitch
       const q=piece('stairs',stairX,u-thick/2*Math.cos(angle),c-thick/2*Math.sin(angle),
         dx-.34,thick,span,'wood',5,i?steps.parts.at(-1):site.at(stairX,c))
       const body=q.bodies[0]
       body.quaternion.setFromAxisAngle(new Vec3(1,0,0),angle);body.aabbNeedsUpdate=true
       steps.parts.push(q)
       for(let j=0;j<4;j++){
         const a=(i+(j+.5)/4)/n,v=y+a*pitch,b=z+run*(.5-a)
         // End each riser at its tread and the first one at the tile inlay.
         const bottom=Math.max(y+.027,v-.33),top=v-.032
         block(wood,stairX,(top+bottom)/2,b,dx-.34,top-bottom,run/(n*4))
         block(j%2?cream:white,stairX,v-.012,b,dx-.34,.04,run/(n*4))
       }
       post(steel,stairX-.92,u+.42,c,.055,1)
       tiltBlock(accent,stairX-.92,u+.88,c,span,.13,.14,Math.PI/2,angle)
     }
     const railX=stairX-1.05
     for(let i=0;i<5;i++){
       const c=z+(i-2)*dz
       piece('handrail',railX,y+pitch+.51,c,.18,1.02,dz,'metal',4,roof.pick(railX,h,c))
       for(let j=-1;j<=1;j++)post(steel,railX,y+pitch+.5,c+j*dz/3,.056,1)
       block(accent,railX,y+pitch+1,c,.18,.16,dz)
     }
     const lower=z+run/2+.47
     paint(roof.pick(stairX,h,lower))
     for(const s of sides)post(steel,stairX+s*.63,y+3.92,lower,.045,.36)
     block(accent,stairX,y+3.55,lower,1.94,.45,.17)
     sign('UPSTAIRS',stairX,y+3.55,lower+.098,1.82,accent)
   }
   deck=roof
 }
 // Street-facing emblems mark destinations from farther down the road.
 // Their own collision body rests on one replaceable roof panel.
 const roofY=y+plot.h,a=x+(kind==='apartment'?5.61:0),c=front-1.14
 piece('rooftop sign',a,roofY+1.19,c,2.38,2.38,1.4,'metal',5,deck.pick(a,roofY,c))
 block(steel,a,roofY+.27,c,2.4,.53,1.49)
 block(trim,a,roofY+.54,c,2.38,.11,1.53)
 const v=roofY+1.42
 if(kind==='school'){
   ball(accent,a,v,c,1.2,1.2,.38);ball(white,a,v,c+.225,1.05,1.05,.24)
   for(let j=0;j<12;j++){
     const b=j*Math.PI/6
     ball(steel,a+.85*Math.cos(b),v+.85*Math.sin(b),c+.399,.07,.07,.07)
   }
   tiltBlock(steel,a-.19,v+.19,c+.48,.64,.108,.086,0,-.8)
   tiltBlock(steel,a+.29,v+.23,c+.48,.79,.084,.085,0,.65)
   ball(gold,a,v,c+.57,.124)
 }else if(kind==='apartment'){
   post(0xb15b3e,a,v,c,1.12,1.89)
   for(const j of [-1,0,1])post(steel,a,v+j*.78,c,1.16,.11)
   post(accent,a,v+.99,c,1.21,.17)
   post(white,a,v+1.14,c,.47,.19)
 }else if(kind==='clinic'){
   ball(accent,a,v,c,1.24,1.24,.42)
   for(const s of sides){
     block(white,a,v,c+s*.42,.57,1.78,.11)
     block(white,a,v,c+s*.42,1.78,.57,.11)
   }
 }else if(kind==='bookstore'){
   for(let j=0;j<4;j++){
     const b=j*.54-1.06
     block(j%2?trim:accent,a+b+.27,v,c,.51,1.71,1.18)
     for(const t of sides)block(white,a+b+.27,v+t*.53,c+.61,.48,.12,.038)
   }
 }else if(kind==='supermarket'){
   for(const s of sides){
     ball(0xe93f37,a+s*.438,v,c,.78,.85,.82)
     ball(0xff8461,a+s*.41,v+.42,c+.71,.19,.12,.08)
   }
   tiltBlock(wood,a,v+.83,c,.16,.64,.18,0,-.27)
   ball(0x5bad31,a+.44,v+.99,c,.51,.22,.29)
 }else if(kind==='hardware'){
   tiltBlock(wood,a,v-.24,c,.31,1.93,.36,0,-.68)
   tiltBlock(steel,a+.45,v+.35,c,1.43,.57,.57,0,-.68)
 }else if(kind==='bakery'){
   ball(0xeb902e,a,v-.09,c,1.34,.73,.77)
   for(let j=-1;j<=1;j++)tiltBlock(cream,a+j*.57,v+.06,c+.69,.12,.61,.08,0,-.47)
 }else{
   for(const [j,color] of [gold,0x743c26,0xffd849,0x74ba4a,0xe63932].entries())
     post(color,a,v-.68+j*.212,c,1.08,.214)
   ball(gold,a,v+.42,c,1.12,.51,1.12)
 }
 paint(null)
}
