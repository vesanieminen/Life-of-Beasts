import {pave} from './pavement.js'
import * as T from 'three'
import {Body} from 'cannon-es'
import {unmountScenery} from './breakables.js'
import {cottages,pearls,upgrades} from './catalog.js'

export {cottages}

const cream=0xfff5d6,wood=0xb75f31,ink=0x203456,gold=0xffc72a
const padOffset=h=>h.villa?-1.84:0
const spot=(p,h)=>Math.hypot(p.pos.x-h.x,p.pos.z-h.z-h.d/2)
export function doorstep(p){
 return p&&!p.disabled&&!p.holder&&!p.car?
   cottages.find(h=>spot(p,h)<2.1&&Math.abs(p.pos.y-(h.floor||0)-1.1)<.7):undefined
}

export function housing({residences,solid,root,world,site,blocks=[],buildings=[],profiles=[],body,group,box,cyl,egg}){
 const rooms=[],signs=[],shells=[]
 // Two studios over a public arcade. Each storey is a separate structural
 // frame, so holes can undermine the upstairs walls and their roof.
 function panel(kind,x,y,z,w,h,d,color,base){
   const b=body(0,x,y,z,w,h,d),g=group(root,x,y,z)
   g.userData.viewRadius=6
   g.userData.fixedModel=true
   const part=site.add(kind,b,g,'stone',6)
   if(Array.isArray(base)){
     part.supports=base
     for(const support of base)site.support(part,support)
     buildings.push({part,x,z,w,d,c:color})
   }else site.support(part,base)
   box(g,color,0,0,0,w,h,d)
   blocks.push({part,box:new T.Box3().setFromCenterAndSize(g.position,new T.Vector3(w,h,d))})
   return part
 }
 function slabAt(kind,x,z){
   return site.pieces.find(part=>{
     if(part.kind!==kind)return false
     const panel=part.bodies[0]
     if(panel.aabbNeedsUpdate)panel.updateAABB()
     const {lowerBound:l,upperBound:u}=panel.aabb
     return x>=l.x&&x<=u.x&&z>=l.z&&z<=u.z
   })
 }
 for(const h of cottages.filter(h=>h.apartment)){
   const {x,z,roof,color,floor}=h,columns=[],walls=[],tiles=[]
   const reef=h.id==='reef'
   // Two framed prints, each a child of one wall, so a missing panel
   // never leaves a floating painting or hides its neighbor.
   function print(g,s){
     box(g,wood,0,0,.191,1.78,1.37,.096)
     box(g,cream,0,0,.245,1.67,1.26,.036)
     box(g,reef?0x127caa:0x5c487d,0,0,.278,1.53,1.12,.044)
     if(reef){
       for(let j=0;j<2;j++){
         const a=(j?.159:-.22)*s,y=j?.191:-.188,tint=j?gold:0xff784d
         egg(g,tint,a,y,.31,.309,.177,.058)
         egg(g,tint,a-.31*s,y,.302,.084,.162,.051)
         egg(g,ink,a+.15*s,y+.031,.37,.036)
         egg(g,cream,a+.38*s,y+.122,.31,.052)
       }
     }else{
       egg(g,s>0?cream:gold,.317*s,.176,.303,.262,.256,.068)
       for(let j=0;j<3;j++)box(g,j%2?roof:0xfe9b67,0,-.214+j*.133,.362,1.53,.057,.031)
       for(let j=-2;j<=2;j++){
         const height=.271+(j%2?.185:0)
         box(g,ink,j*.291,-.545+height/2,.397,.296,height,.026)
         box(g,gold,j*.291,height-.678,.416,.081,.082,.021)
       }
     }
   }
   for(const a of [-3.6,3.6])for(const b of [-2.6,2.6]){
     const foot=panel('column',x+a,.8,z+b,.68,1.6,.68,roof)
     const top=panel('column',x+a,2.4,z+b,.68,1.6,.68,cream,foot)
     box(top.g,roof,0,.62,0,.86,.35,.86)
     box(foot.g,cream,0,-.6,0,.86,.36,.86)
     columns.push(top)
   }
   for(const a of [-3,-1,1,3])for(const b of [-2,0,2,4]){
     const tile=panel('balcony',x+a,floor-.2,z+b,2,.4,2,b===4?roof:cream,columns)
     tiles.push(tile)
     if(b===4)box(tile.g,cream,0,.07,1.01,2,.1,.02)
     if(Math.abs(a)===1&&b===0){
       box(tile.g,roof,0,.215,0,2,.018,1.9)
       box(tile.g,color,-Math.sign(a)*.1,.232,0,1.8,.016,1.53)
       for(const b of [-.528,.528])box(tile.g,cream,0,.247,b,2,.014,.078)
       for(const u of [-.41,.41])box(tile.g,roof,u,.247,0,.336,.014,.336).rotation.y=Math.PI/4
     }
   }
   function wall(a,b,w,d,window=false){
     const u=x+a,v=z+b
     const low=panel('wall',u,floor+.9,v,w,1.8,d,color,slabAt('balcony',u,v))
     const high=panel('wall',u,floor+2.7,v,w,1.8,d,color,low)
     walls.push(high)
     if(b< -2.8&&Math.abs(a)===1)print(high.g,Math.sign(a))
     if(!b&&Math.abs(a)>3){
       const dir=-Math.sign(a)
       box(high.g,ink,dir*.196,-.16,0,.091,.914,1.481)
       box(high.g,reef?0x60dcde:0xffc44e,dir*.255,-.16,0,.052,.802,1.394)
       box(high.g,cream,dir*.295,-.16,0,.046,.078,1.44)
       for(const v of [-.347,.347])box(high.g,cream,dir*.295,-.16,v,.046,.902,.066)
       box(high.g,wood,dir*.233,-.699,0,.222,.086,1.581)
     }
     box(low.g,cream,0,-.68,0,w+.03,.4,d+.03)
     if(window)for(const half of [low,high]){
       const dy=half===low?.41:-.41
       for(const s of [-1,1]){
         box(half.g,cream,0,dy,s*.18,1.6,.95,.08)
         box(half.g,0x459ad3,0,dy,s*.23,1.39,.81,.05)
         box(half.g,cream,0,dy,s*.26,.08,.84,.04)
       }
     }
   }
   const step=(h.d-.68)/3
   for(const a of [-3,-1,1,3])wall(a,-2.83,2,.34,Math.abs(a)===3)
   for(const s of [-1,1]){
     for(const b of [-step,0,step])wall(s*3.83,b,.34,step)
     wall(s*3,2.83,2,.34,true)
     wall(s*1.6,2.83,.8,.34)
   }
   for(const a of [-3,-1,1,3])for(const b of [-2,0,2]){
     const tile=panel('roof',x+a,floor+3.8,z+b,2,.4,2,roof,walls)
     box(tile.g,cream,0,-.11,0,2.05,.15,2.05)
   }
   const host=residences.cottage(h,(name,a,b,c,...size)=>solid(name,a,b,c,...size,slabAt('balcony',a,c)))
   host.slab=(a,c)=>tiles.find(t=>Math.abs(t.g.position.x-a)<=1&&Math.abs(t.g.position.z-c)<=1)
   panel('lintel',x,floor+3.18,z+2.83,2.4,.84,.34,roof,slabAt('roof',x,z+2.83))
 }
 // A shared sloping walkway lets visitors walk up from the waterfront.
 const rise=3.6,run=6,angle=Math.atan2(rise,run)
 panel('landing',-50,3.4,-49,2,.4,2,cream,slabAt('balcony',-51,-49))
 let ramp
 for(let i=0;i<4;i++){
   const k=(i+.5)/4,length=Math.hypot(run,rise)/4
   const part=panel('ramp',-50,rise*k-.12,-42-run*k,2,.2,length,wood,ramp)
   ramp=part
   part.g.rotation.x=angle
   const b=part.bodies[0]
   b.quaternion.copy(part.g.quaternion);b.updateAABB()
   blocks.at(-1).box.min.copy(b.aabb.lowerBound);blocks.at(-1).box.max.copy(b.aabb.upperBound)
   for(const s of [-1,1])box(part.g,gold,s*.92,.11,0,.12,.02,length)
   for(const dz of [-.5,0,.5])box(part.g,cream,0,.11,dz,1.35,.02,.08)
 }
 // Register every potential collider before the harbor broadphase is built.
 // Inactive pieces leave the world and cannot be selected by the repair tool.
 function furnishing(home,id,dx,dz,w,h,d,y=home.floor||0){
   const x=home.x+dx,z=home.z+dz
   const b=body(0,x,h/2+y,z,w,h,d),g=group(root,x,h/2+y,z)
   g.userData.viewRadius=8
   const support=y?slabAt(y===home.floor?'balcony':'roof',x,z):undefined
   const part=site.support(site.add(id,b,g,'wood',4),support)
   rooms.push({home,id,part,base:part.base,b,active:false})
   return group(g,0,-h/2,0)
 }
 function plaque(home){
   const z=home.z+home.d/2
   const wall=site.pieces.find(t=>t.kind==='lintel'&&Math.abs(t.g.position.x-home.x)<1.1&&Math.abs(t.g.position.z-z)<.6)
   if(!wall)return
   const canvas=document.createElement('canvas')
   canvas.width=512;canvas.height=120
   const ctx=canvas.getContext('2d')
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const board=new T.Mesh(new T.PlaneGeometry(3.35,.785),new T.MeshBasicMaterial({map,transparent:true}))
   board.position.set(home.x,(home.floor||0)+3.33,z+.24);root.add(board);wall.extras.push(board)
   let previous=''
   signs.push(()=>{
     const owners=profiles.filter(p=>p.ownsHome(home.id)).map(p=>p.name)
     const label=owners.join(' + ')||'FOR SALE  ·  '+home.price+' COINS'
     if(previous===label)return
     previous=label
     ctx.fillStyle='#153554';ctx.beginPath();ctx.roundRect(2,2,508,116,29);ctx.fill()
     ctx.strokeStyle='#fff5d6';ctx.lineWidth=7;ctx.stroke()
     ctx.textAlign='center';ctx.fillStyle='#fff5d6';ctx.font='900 57px sans-serif'
     ctx.fillText(home.name,256,57,465)
     ctx.fillStyle=owners.length?'#81ffda':'#ffce38';ctx.font='900 37px sans-serif'
     ctx.fillText(label,256,101,451);map.needsUpdate=true
   })
 }
 for(const home of cottages){
   plaque(home)
   const edge=home.w/2-1.42,depth=home.d/2-3
   const bed=furnishing(home,'bed',-edge,-.98-depth,1.58,.85,2.77)
   box(bed,wood,0,.26,0,1.59,.48,2.79,.084)
   box(bed,wood,0,.65,-1.29,1.6,.93,.19,.082)
   box(bed,cream,0,.6,0,1.53,.28,2.7,.12)
   box(bed,home.roof,0,.725,.473,1.56,.234,1.8,.11)
   box(bed,home.color,0,.834,-.243,1.51,.06,.22,.025)
   box(bed,cream,0,.828,-.843,1.26,.215,.548,.105)
   const pot=furnishing(home,'plant',-edge,1.55+depth,.76,1.75,.76)
   cyl(pot,0xcb6747,0,.347,0,.279,.62,.416)
   cyl(pot,cream,0,.58,0,.43,.127)
   cyl(pot,0x704125,0,.664,0,.39,.036)
   cyl(pot,wood,0,1.144,0,.057,.973)
   for(let i=0;i<7;i++){
     const stem=group(pot,0,1.54-i%3*.164,0);stem.rotation.y=i*2.39
     egg(stem,i%2?0x17a97b:0x77cd3d,.21,.172,0,.172,.434,.119).rotation.z=-.65-i%3*.35
   }
   const lamp=furnishing(home,'lampstand',edge,1.47+depth,.65,2.2,.65)
   cyl(lamp,wood,0,.121,0,.352,.173)
   cyl(lamp,gold,0,.949,0,.057,1.82)
   egg(lamp,0xffdc71,0,1.635,0,.198)
   cyl(lamp,0xffda73,0,1.897,0,.483,.581,.279)
   for(const [y,r] of [[1.63,.489],[2.181,.289]])cyl(lamp,home.roof,0,y,0,r,.059)
   const arcade=furnishing(home,'arcade',edge,-1.69-depth,1.41,2.23,1.12)
   box(arcade,ink,0,1.1,-.116,1.37,2.2,.854,.079)
   for(const s of [-1,1])box(arcade,home.roof,s*.639,1.122,0,.12,2.22,1.087,.044)
   box(arcade,0x71ddff,0,1.497,.327,1.059,.651,.058,.024)
   box(arcade,0x11af81,0,1.24,.374,1.055,.128,.03)
   for(const s of [-1,1]){
     box(arcade,cream,s*.33,1.684,.366,.256,.068,.024,.01)
     egg(arcade,s===1?0xff6452:gold,s*.242,1.387,.376,.112,.12,.026)
   }
   box(arcade,gold,0,2.027,.417,1.198,.205,.229,.034)
   box(arcade,cream,0,.989,.358,1.236,.161,.397,.042)
   cyl(arcade,ink,-.294,1.178,.432,.038,.234)
   egg(arcade,0xff4644,-.294,1.32,.432,.089)
   for(const x of [.174,.372])cyl(arcade,x<.2?gold:0xff4644,x,1.09,.451,.08,.063)

   const music=furnishing(home,'stereo',edge,0,.78,1.13,1.44)
   music.rotation.y=-Math.PI/2
   box(music,wood,0,.24,0,1.44,.48,.78,.05)
   box(music,ink,0,.78,0,1.4,.67,.67,.06)
   box(music,home.roof,0,.78,.34,.47,.42,.04)
   for(const s of [-1,1]){
     for(const [z,r,c] of [[.35,.207,cream],[.384,.158,ink],[.41,.066,gold]])
       egg(music,c,s*.46,.785,z,r,r,.037)
     egg(music,cream,s*.11,.69,.38,.049)
   }
   for(let i=-2;i<=2;i++)box(music,0x82ffca,i*.07,.89,.372,.042,i%2?.13:.07,.03)
   const bedBox=furnishing(home,'garden',-home.w*.31,home.d/2+.92,2.14,.91,.9)
   box(bedBox,wood,0,.21,0,2.14,.42,.9,.07)
   box(bedBox,0x714431,0,.41,0,1.93,.11,.73,.041)
   for(let i=0;i<5;i++){
     const x=(i-2)*.388,z=i%2?.13:-.13,y=.81+.093*(i%3)
     cyl(bedBox,0x228743,x,.585,z,.038,.52)
     egg(bedBox,0x6ab331,x+.13,.59,z,.092,.225,.07).rotation.z=-.9
     egg(bedBox,[0xff6291,gold,cream][i%3],x,y,z,.175,.162,.135)
     egg(bedBox,0xee792c,x,y,z+.108,.077)
   }

   const tank=furnishing(home,'tank',0,-home.d/2+.92,2.33,1.81,.9)
   box(tank,wood,0,.31,0,2.23,.62,.89,.06)
   box(tank,0x33cdf5,0,1.15,0,2.19,1.11,.86,.06)
   for(const y of [.64,1.72])box(tank,ink,0,y,0,2.33,.16,.956,.04)
   for(let i=0;i<3;i++){
     const x=(i-1)*.59,y=1.14+.14*Math.cos(i*4),tint=[gold,0xff6d49,cream][i]
     egg(tank,tint,x,y,.438,.218,.14,.054)
     egg(tank,tint,x-.219,y,.443,.078,.152,.036)
     egg(tank,ink,x+.105,y+.024,.491,.032)
     egg(tank,cream,x+.184,y+.137,.438,.038)
   }

   const pad=furnishing(home,'pad',1,padOffset(home),3.8,.14,3.8,home.height+1.08)
   box(pad,ink,0,.067,0,3.8,.14,3.8,.065)
   cyl(pad,gold,0,.145,0,1.73,.014);cyl(pad,ink,0,.155,0,1.58,.015)
   for(const x of [-.56,.56]){
     box(pad,cream,x,.165,0,.29,.02,2.03)
     for(const z of [-1.62,1.62])cyl(pad,0x89ffe6,x*2.88,.18,z,.09,.09)
   }
   box(pad,cream,0,.165,0,1.03,.02,.28)
 }
 // The hedge path is open at alternating ends. Like the surrounding
 // buildings each section can also be knocked out or repaired.
 function hedge(x,z,w,d){
   const b=body(0,x,.79,z,w,1.58,d),g=group(root,x,.79,z)
   g.userData.viewRadius=6
   g.userData.fixedModel=true
   site.support(site.add('hedge',b,g,'wood',3))
   box(g,0x238750,0,0,0,w,1.58,d,.24)
   box(g,0x5bc555,0,.598,0,w+.022,.47,d+.022,.21)
   for(let i=-1;i<=1;i++)egg(g,i?0xffacda:cream,i*w*.29,.49,d*.5,.092)
 }
 for(const x of [-24.5,-21.5,-18.5,-15.5])hedge(x,-34.54,3,.69)
 for(const x of [-23,-20,-17])hedge(x,-38.81,3,.68)
 hedge(-26,-36.52,.68,4.61);hedge(-14,-36.52,.68,4.61)
 hedge(-22,-35.59,.68,2.18);hedge(-18,-35.59,.68,2.18)

 for(const info of pearls){
   const shell=group(root,info.x,info.y,info.z)
   const orb=group(shell,0,0,0)
   egg(orb,0xfff4e3,0,0,0,.302)
   egg(orb,0xaffbff,.058,.103,.119,.201)
   egg(orb,0xffffff,.127,.148,.204,.085)
   for(let i=-2;i<=2;i++){
     const blade=group(shell,0,-.418,0)
     blade.rotation.y=i*.604
     egg(blade,i%2?0xa669e4:0xd599ff,0,0,.208,.201,.094,.392)
     egg(blade,gold,0,.043,.53,.069)
   }
   shells.push({info,shell,orb})
 }
 function pose(time){
   for(const {orb,shell} of shells)if(shell.visible){
     orb.position.y=.091*Math.sin(time*2.5)
     orb.rotation.y=time*2.6
   }
 }
 function update(players,fx,announce){
   for(const {info,shell} of shells){
     shell.visible=players.some(p=>!p.profile.discovered(info.id))
     if(!shell.visible)continue
     for(const p of players){
       const {x,y,z}=p.pos
       if((p.disabled&&!p.swim)||Math.hypot(info.x-x,info.y-y,info.z-z)>1.14)continue
       for(const q of players)q.profile.pearl(info.id)
       shell.visible=false;fx.burst(shell.position,'score')
       announce('Pearl found · '+info.name)
       break
     }
   }
 }
 function empty(b){
   if(b.aabbNeedsUpdate)b.updateAABB()
   for(const q of world.broadphase.mobile||world.bodies){
     if(q.type===Body.STATIC)continue
     if(q.aabbNeedsUpdate)q.updateAABB()
     if(q.aabb.overlaps(b.aabb))return false
   }
   return true
 }
 function sync(){
   // Unowned furniture is static. Clear it together after checking
   // purchased slots against the players, props and moving vehicles.
   const gone=[]
   signs.forEach(paint=>paint())
   for(const slot of rooms){
     const {home,id,b,base,part}=slot
     const upgrade=upgrades.some(u=>u.id===id)
     const bought=profiles.some(p=>upgrade?p.upgraded(home.id,id):p.furnished(home.id,id==='lampstand'?'lamp':id))
     if(bought&&slot.active)continue // Keep the current damage state.
     if(bought&&base?.hp&&empty(b)){
       slot.active=true;part.base=base;site.restore(part)
     }else{
       slot.active=false;part.base=null;part.g.visible=false;part.hp=0
       if(b.world)gone.push(b)
     }
   }
   if(gone.length)unmountScenery(world,gone)
 }
 function radar(dot,c,visible){
   for(const h of cottages){
     if(visible&&!visible(h.x,h.z,6,6))continue
     const owned=profiles.some(p=>p.ownsHome(h.id))
     dot(h,2.61,'#183656');dot(h,2.19,owned?'#67ffca':'#ffcf37')
     if(!c)continue
     c.fillStyle='#183656'
     c.beginPath();c.moveTo(h.x-1.68,h.z);c.lineTo(h.x,h.z-1.58);c.lineTo(h.x+1.68,h.z);c.fill()
     c.fillRect(h.x-1.11,h.z-.11,2.22,1.23)
   }
 }
 function visit(p,h,roof=false){
   if(!p||!p.profile.ownsHome(h.id))return 'Join the open world to visit.'
   if(p.car||p.disabled||p.holder||p.captive||p.limbs.some(l=>l.item))return 'Stand up with both hands free to travel.'
   const z=roof?h.z+padOffset(h):h.z+h.d/2+1.51,y=roof?h.height+1.22:h.floor||0
   if(roof&&(!p.profile.upgraded(h.id,'pad')||!rooms.some(r=>r.home===h&&r.id==='pad'&&r.part.hp)))return 'Rebuild your roof pad to travel there.'
   for(const offset of roof?[1,.1,1.9]:[0,-1.65,1.65]){
     const x=h.x+offset
     if(!(h.apartment?slabAt(roof?'roof':'balcony',x,z):site.at(x,z))?.hp)continue
     const clear=world.bodies.every(q=>{
       if(q.terrain||q===p.core||p.limbs.some(l=>l.b===q))return true
       if(q.aabbNeedsUpdate)q.updateAABB()
       const {lowerBound:l,upperBound:u}=q.aabb
       return u.y<y+.1||l.y>y+2.65||l.x>x+.65||l.z>z+.65||u.x<x-.65||u.z<z-.65
     })
     if(clear){
       p.spawn({x,z,h:y,yaw:h.apartment&&!roof?0:undefined})
       return p.profile.name+' arrived at '+h.name+'.'
     }
   }
   return roof?'Clear your landing pad.':'Clear the doorstep or rebuild the area.'
 }
 return {near:p=>!!doorstep(p),sync,radar,visit,rooms,update,pose}
}

export function estateDistrict({floor,block,house,tree,lamp,streets}){
 floor(-20,-49,40,30,0x8ed76b)
 floor(-50,-50,20,24,0x89d7aa)
 block(0xfdeacb,-50,.012,-41,19,.024,4)
 for(const x of [-58,-42])lamp(x,-44.5)
 for(const x of [-57,-53,-47,-43])tree(x,-59,.92)
 const roads=[[-20,-42,38,5],[-43,-42,8,5],[-30,-36.79,4.6,5.58],[-6,-36.79,4.6,5.58]]
 streets.push(...roads)
 pave(roads.map(([x,z,w,d])=>[x,z,w+.75,d]),(x,z,w,d)=>block(0xfdeacb,x,.014,z,w,.022,d))
 pave(roads,(x,z,w,d)=>block(0x89949d,x,.032,z,w,.012,d))
 for(let x=-37;x<=-3;x+=3)block(0xffffff,x,.05,-42,1.35,.012,.13)
 for(const h of cottages.filter(h=>h.villa)){
   house(h.x,h.z,h.w,h.d,h.height,h.color,h.roof)
   block(0xffedc4,h.x,.027,-45.5,2.4,.022,2)
 }
 for(const x of [-38.4,-21.5,-18.5,-1.6])lamp(x,-45.4)
 for(const [x,z] of [[-38,-60],[-36,-62],[-30,-61],[-26,-62],[-21,-61],[-3,-61],[-37,-37],[-2,-37]])tree(x,z,.95)
}
