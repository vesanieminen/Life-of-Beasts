import {pave} from './pavement.js'
import {Body} from 'cannon-es'
import {sound} from './audio.js'

const ink=0x203759,ivory=0xfffaeb,gold=0xffc239,mint=0x46dfbd,cyan=0x58bee1
const depth=-6.5,pitch=4.8
// The City Line spur overlaps the north lip of the last hatch.
// Step onto its street side when climbing out, clear of the track.
const hatches=[{x:54,z:-72},{x:80,z:-59},{x:80,z:-87,exitOffset:.85}]
const distance=(p,v)=>Math.hypot(p.pos.x-v.x,p.pos.z-v.z)
const free=p=>!p.disabled&&!p.captive&&!p.holder&&!p.haul&&!p.limbs.some(l=>l.item)

export function downtown(ctx){
 const {block,solid,ball,post,tree,paint,sign,streets,buildings,site,box,egg}=ctx
 const towers=[],cells=[],loot=new Set()
 let tell=()=>{}
 // Keep roads connected to both southern bridges and the northern port.
 const roads=[[68,-68.5,6,29],[63,-83,50,5.6],[62,-87,6,6],[51.5,-56.7,27,4.6]]
 pave(roads,(x,z,w,d)=>block(0x66768b,x,.0155,z,w,.027,d))
 for(const road of roads){
   const [x,z,w,d]=road
   streets.push(road)
   for(let i=1;i<Math.max(w,d)-1;i+=3.4){
     const u=w>d
     block(ivory,u?x-w/2+i:x,.036,u?z:z-d/2+i,u?1.7:.12,.012,u?.12:1.7)
   }
 }
 for(const x of [44,61,72,86])for(const z of [-59.6,-79.2])tree(x,z,.93)
 for(let i=0;i<6;i++)block(ivory,65.6+i*.96,.04,-62.2,.56,.018,2.1)

 // Glass and trim belong to their own breakable facing. Solid wall posts
 // carry the next storey and the lift shaft remains open through every slab.
 function tower(x,z,name,accent,levels){
   const rear=z-5.3,front=z+5.3,shaft=z-2.5
   const floors=['Lobby','Studio','Garden','Cafe','Gallery','Lounge'].slice(0,levels)
   floors.push('Roof')
   const base=new Map()
   for(let n=0;n<levels;n++){
     const y=n*pitch,roof=y+pitch
     function facing(a,b,side,i){
       const entry=!n&&side===1&&!i
       const key=side+':'+i
       const height=entry?1.31:pitch
       const turn=Math.abs(side)===2
       const s=Math.sign(side)
       const h=entry?height:height/2
       for(let row=0;row<(entry?1:2);row++){
         const middle=roof-height+(row+.5)*h
         const part=solid('tower glass',a,middle,b,turn?.34:2.4,h,turn?2.12:.34,'metal',5,base.get(key))
         base.set(key,part)
         // Let the frame finish just above the deck, preserving the
         // complete slab underneath when individual windows break.
         const rise=entry||row ? .02 : 0,baseInset=n&&!row ? .02 : 0
         block(ink,a,middle+(rise+baseInset)/2,b,turn?.33:2.4,h+rise-baseInset,turn?2.12:.3)
         if(entry)break
         const yy=y+1.23+row*2.08
         const tile=(row+i+n)%3?0x2a88ac:cyan
         block(tile,a+(turn?s*.18:0),yy,b+(turn?0:s*.18),turn?.09:2.13,1.77,turn?1.83:.09)
         block(0x8be4f3,a+(turn?s*.24:0),yy+.62,b+(turn?0:s*.24),turn?.05:2.12,.28,turn?1.82:.05)
         block(0x385578,a-(turn?s*.17:0),yy,b-(turn?0:s*.17),turn?.05:2.18,1.94,turn?1.9:.05)
       }
       block(n%2?ivory:accent,a,roof-.23,b,turn?.53:2.36,.4,turn?2.08:.53)
       if(entry)sign(name,x,3.98,front+.23,4.65,accent)
       if(side===-1&&!i){
         sign('LIFT  ·  '+floors[n].toUpperCase(),a,y+2.5,b+.24,3.74,accent)
         if(n)sign('← DOWN     UP →',a,y+1.66,b+.25,3.32,ink)
       }
       if(n===levels-1&&side===-1)buildings.push({x:a,z,w:2.4,d:10.6,c:accent,part:base.get(key)})
     }
     for(const side of [-1,1])for(let i=-2;i<=2;i++){
       facing(x+2.4*i,z+5.3*side,side,i)
       facing(x+5.84*side,z+i*2.12,side*2,i)
     }
     // Open shaft, split deck panels on either side.
     for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
       if(!i&&j<0)continue
       const a=x+i*2.4,b=z+j*2.06
       const side=i<0?-2:2
       solid('office slab',a,roof-.23,b,2.4,.46,2.06,'stone',6,base.get(side+':'+j))
       block(n%2?0xa9d2d7:0xffe6c6,a,roof-.23,b,2.4,.46,2.06)
       if(j===0&&!i)block(gold,a,roof+.01,b-.79,2.4,.02,.28)
     }
     for(const s of [-1,1]){
       const a=x+s*3.86,b=z+1.97
       if(n===2){
         solid('garden pot',a,y+.48,b,1.22,.96,1.22,'stone',4)
         post(ivory,a,y+.48,b,.61,.96)
         post(0x985032,a,y+1.31,b,.13,1.45)
         for(const k of [-1,0,1])ball(k?0x21a474:0x9aca43,a+k*.54,y+2.14-.34*Math.abs(k),b,.53,.76,.53)
       }else{
         solid('office desk',a,y+.51,b,2.15,1.02,1.14,'wood',4)
         block(accent,a,y+.49,b,1.83,.98,.92)
         block(ivory,a,y+.96,b,2.16,.16,1.15)
         if(n===3){
           for(let k=-1;k<=1;k++){post(gold,a+k*.5,y+1.17,b,.16,.29);ball(ivory,a+k*.5,y+1.34,b,.16,.13,.16)}
         }else{
           block(ink,a,y+1.44,b,1.18,.79,.18)
           block(cyan,a,y+1.46,b+.1,1.05,.6,.04)
           block(ink,a,y+1.08,b+.34,.77,.07,.29)
         }
       }
     }
   }
   for(const s of [-1,1]){
     const a=x+s*4.87,y=levels*pitch
     solid('roof mast',a,y+1.18,rear+1.1,.42,2.36,.42,'metal',4)
     post(ink,a,y+1.18,rear+1.1,.21,2.36)
     ball(gold,a,y+2.51,rear+1.1,.31)
   }
   const part=solid('elevator',x,-.06,shaft,2.35,.27,2.78,'metal',9)
   const {g,bodies:[b]}=part
   b.type=Body.KINEMATIC;b.updateMassProperties()
   box(g,accent,0,0,0,2.35,.27,2.78,.05)
   for(const s of [-1,1]){
     box(g,gold,s*1.03,.15,0,.18,.04,2.7)
     box(g,ivory,s*.25,.15,.02,.66,.05,.16).rotation.y=-s*.68
   }
   box(g,ink,0,.49,-1.28,2.28,.92,.16)
   egg(g,mint,0,.6,-1.16,.11)
   towers.push({x,z:shaft,name,floors,part,b,g,level:0,target:0})
   paint(null)
 }
 tower(52,-65,'SKYLINE',0x116caa,5)
 tower(79,-74,'PRISM',0x9643b0,6)

 // A connected cross with a hidden western branch. These platforms sit
 // under the land tiles, not in the surface respawn or traffic index.
 const spots=[[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[-1,0],[-2,0]]
 for(const s of [-1,1])for(let j=1;j<=3;j++)spots.push([5,j*s])
 for(const [i,j] of spots){
   const x=54+5.2*i,z=-72+5*j
   cells.push({x,z})
   for(const s of [-1,1])for(const k of [-1,1]){
     const a=x+s*1.3,b=z+k*1.25
     for(const y of [depth-.24,-1.61]){
       solid('drain tunnel',a,y,b,2.6,.48,2.5,'stone',5,false)
       block(0x445576,a,y,b,2.6,.48,2.5)
       if(y< -4)block(0x149ba1,a,depth+.03,b,i===5?1.1:2.6,.04,i===5?2.5:1.1)
     }
   }
   for(const s of [-1,1])for(const turn of [false,true]){
     if(spots.some(([a,b])=>a===i+(turn?s:0)&&b===j+(turn?0:s)))continue
     for(const k of [-1,1])for(let level=0;level<2;level++){
       const a=x+(turn?s*2.53:k*1.3),b=z+(turn?k*1.25:s*2.43),y=depth+1.13+level*2.26
       solid('drain wall',a,y,b,turn?.34:2.6,2.26,turn?2.5:.34,'stone',5,false)
       block(0x2c3e55,a,y,b,turn?.34:2.6,2.26,turn?2.5:.34)
       block(level?0xffba39:0x7d8ca0,a,y+.73,b,turn?.53:2.56,.16,turn?2.46:.53)
       if(level&&k===1)block(0xffdf83,a,y-.24,b,turn?.57:1.46,.36,turn?1.46:.57)
       if(!level&&k===-1)post(0x608986,a,y,b,.32,2.26)
     }
   }
 }
 for(const hole of hatches){
   const {x,z}=hole
   hole.tile=site.at(x,z);paint(hole.tile)
   post(ink,x,.055,z,1.06,.08);post(gold,x,.107,z,.9,.03);post(ink,x,.136,z,.78,.045)
   for(let j=-2;j<=2;j++)block(0x6a8291,x,.16,z+j*.22,1.13,.027,.09)
   const floor=site.pieces.find(p=>p.kind==='drain tunnel'&&p.g.position.y< -4&&Math.abs(p.g.position.x-x)<=1.31&&Math.abs(p.g.position.z-z)<=1.26)
   hole.floor=floor;paint(floor)
   for(const s of [-1,1])post(gold,x+s*.54,depth+2.3,z,.075,4.6)
   for(let j=0;j<10;j++)block(gold,x,depth+.28+j*.45,z,1.1,.1,.13)
   sign('STREET',x,depth+3.68,z+.09,2.23,0x098978)
 }
 const cache=solid('salvage chest',43.6,depth+.59,-72,1.59,1.18,1.07,'wood',3,false)
 block(0x984933,43.6,depth+.59,-72,1.59,1.18,1.07)
 for(const x of [43.04,44.16])block(gold,x,depth+.59,-72,.16,1.27,1.14)
 block(gold,43.6,depth+.6,-71.44,.42,.35,.09)
 paint(null)

 function underground(x,z,y){
   return y<-.48&&y>depth-1.6&&z< -54&&x>40&&cells.some(c=>Math.abs(x-c.x)<2.78&&Math.abs(z-c.z)<2.68)
 }
 function interaction(p){
   if(!free(p))return
   const y=p.pos.y
   for(const {x,z,tile,floor,exitOffset=0} of hatches){
     const down=y>.2&&y<1.8
     if(!tile.hp||!floor.hp||!down&&Math.abs(y-depth-.95)>1.05||distance(p,{x,z})>1.55)continue
     return {label:down?'Enter drain':'Climb to street',use(){
       p.spawn({x,z:down?z:z+exitOffset,h:down?depth:0,yaw:x===54?-Math.PI/2:z< -70?Math.PI:0})
       sound('pop',.45,down?.74:1.42,p.pan)
     }}
   }
   if(cache.hp&&y< -4&&distance(p,cache.g.position)<1.9&&!loot.has(p.profile)){
     return {label:'Open salvage chest',use(){
       if(loot.has(p.profile)||!cache.hp)return
       loot.add(p.profile);p.profile.earn(25,'treasure')
       tell(p.profile.name+' found 25 coins!');sound('bell',.54,1.49,p.pan)
     }}
   }
   for(const lift of towers){
     if(!lift.part.hp||lift.level!==lift.target)continue
     const floor=Math.round((y-.9)/pitch)
     if(floor<0||floor>=lift.floors.length||Math.abs(y-.95-floor*pitch)>.54||distance(p,lift)>2.49)continue
     const onboard=Math.abs(p.pos.x-lift.x)<.95&&Math.abs(p.pos.z-lift.z)<1.16
     const call=lift.level!==floor
     if(call&&Math.abs(p.pos.x-lift.x)<1.64&&Math.abs(p.pos.z-lift.z)<1.87&&floor<lift.level)
       return {label:'Stand clear',use(){tell('Call the lift from beside the shaft')}}
     if(!call&&!onboard)continue
     const dir=floor===0?1:floor===lift.floors.length-1?-1:p.pos.x<lift.x-.3?-1:1
     const target=call?floor:floor+dir
     return {requiresPower:true,label:call?'Call lift':(dir>0?'Up · ':'Down · ')+lift.floors[target],use(){
       lift.target=target;sound('bell',.3,.97,p.pan)
     }}
   }
 }
 function update(players,dt,fx,announce){
   tell=announce
   for(const l of towers){
     const {b,part}=l
     if(!part.hp){b.velocity.y=0;continue}
     const delta=l.target*pitch-.06-b.position.y
     const blocked=delta<0&&players.some(p=>Math.abs(p.pos.x-l.x)<1.64&&Math.abs(p.pos.z-l.z)<1.87&&
       p.pos.y<b.position.y&&p.pos.y>b.position.y-2)
     if(Math.abs(delta)<.002&&l.level!==l.target){
       l.level=l.target;sound('bell',.31,1.38)
     }
     b.velocity.y=blocked?0:Math.sign(delta)*Math.min(4.5,Math.abs(delta)/dt,Math.sqrt(Math.abs(delta)*14))
     l.g.position.copy(b.position)
   }
 }
 function reset(){
   for(const l of towers){
     l.target=l.level=0;l.b.position.y=-.06;l.b.aabbNeedsUpdate=true;l.b.velocity.setZero()
     l.g.position.copy(l.b.position)
   }
 }
 function radar(c){
   c.fillStyle='#ffcc31'
   for(const l of towers){c.beginPath();c.arc(l.x,l.z,1.35,0,Math.PI*2);c.fill()}
 }
 return {interaction,underground,update,reset,radar,towers,hatches,cache}
}
