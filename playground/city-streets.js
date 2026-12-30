import * as T from 'three'
import {Vec3} from 'cannon-es'
import {playgrounds} from './playgrounds.js'
import {sound} from './audio.js'

const iron=0x203955,cream=0xfff6d9,wood=0xb26b42,gold=0xffb629,red=0xe64448,blue=0x2084bc

// Block fronts stay clear between the front doors and the crosswalks.
// Park furnishings, street lights and trees use the same damage owners
// and scenery batches as the surrounding buildings.
export function cityStreets(options,land,board){
 const {site,solid,paint,block,tiltBlock,post,add,ball,sign,wreck}=options
 const play=playgrounds(options,fixture,board)
 const leaves=new T.DodecahedronGeometry(1),springs=[],foundations=new Map()
 const earlier=land.refreshScenery
 land.refreshScenery=dirty=>{
   earlier(dirty)
   for(const {part} of dirty)for(const check of foundations.get(part)||[])check()
 }
 let y
 function support(x,z,part){
   const base=site.at(x,z)
   if(!foundations.has(base))foundations.set(base,[])
   const test=()=>base.hp&&land.height(x,z)>=y0-.13
   const y0=y
   if(part){
     part.canSupport=test
     foundations.get(base).push(()=>{if(part.hp&&!test())wreck.hit(part.bodies[0],part.max,part.g.position)})
   }else{
     const extras=[]
     paint({extras})
     const check=()=>{for(const g of extras)g.visible=!!test()}
     foundations.get(base).push(check)
     base.extras.push({set visible(on){check()}})
   }
 }
 function fixture(kind,x,z,w,h,d,material='metal'){
   const part=solid(kind,x,y+h/2,z,w,h,d,material,4)
   support(x,z,part)
   return part
 }
 function tree(x,z,c){
   fixture('tree',x,z,.56,3.8,.56,'wood')
   post(wood,x,y+1.91,z,.26,3.62)
   for(const s of [-1,1]){
     tiltBlock(wood,x+s*.4,y+2.56,z,.22,1.49,s<0?.19:.22,0,-s*.55)
     add(leaves,c,x+s*.77,y+3.46,z+s*.18,1.44,1.46,1.58)
   }
   add(leaves,0x77c34a,x,y+4.71,z,1.67,1.61,1.5)
   post(iron,x,y+.04,z,.77,.09)
   post(wood,x,y+.09,z,.66,.05)
 }
 function bench(x,z,s){
   fixture('bench',x,z,2.38,1.1,.85,'wood')
   for(const k of [-1,1]){
     block(iron,x+k*.85,y+.29,z,.146,.57,.72)
     block(iron,x+k*.85,y+.71,z-s*.34,.12,.82,.13)
     block(wood,x,y+.54,z+k*.17,2.38,.14,.31)
   }
   for(const h of [.84,1.09])block(0xec9551,x,y+h,z-s*.36,2.38,.19,.12)
 }
 function flowers(x,z){
   fixture('planter',x,z,2.15,.66,1.06,'stone')
   block(0xd46b46,x,y+.29,z,2,.58,.96);block(cream,x,y+.59,z,2.16,.16,1.07)
   for(let j=-2;j<=2;j++){
     const a=x+j*.39
     add(leaves,0x39a573,a,y+.83,z,.39,.33,.51)
     ball(j%2?gold:red,a,y+1.15,z,.14)
     ball(cream,a+.13,y+.98,z+.25,.13)
   }
 }
 function lamp(x,z){
   fixture('lamp',x,z,.32,4.3,.32)
   post(iron,x,y+2.38,z,.134,3.76)
   post(iron,x,y+.27,z,.247,.54)
   post(gold,x,y+3.83,z,.17,.22)
   post(iron,x,y+4.04,z,.362,.12)
   post(0xffdf83,x,y+4.37,z,.3,.64)
   post(iron,x,y+4.73,z,.43,.128);ball(iron,x,y+4.79,z,.29,.21,.29)
 }
 function tile(x,z,w,d,c,raise=0){
   support(x,z)
   block(c,x,y+.011+raise,z,w,.026,d)
 }
 function fountain(x,z){
   fixture('fountain',x,z,2.2,2.45,2.2,'stone')
   post(cream,x,y+.24,z,2.54,.48)
   post(blue,x,y+.5,z,2.33,.06)
   post(cream,x,y+1.06,z,.38,1.22)
   post(cream,x,y+1.69,z,1.16,.23)
   post(blue,x,y+1.82,z,1.07,.08)
   post(cream,x,y+2.04,z,.2,.4);ball(gold,x,y+2.56,z,.47)
   for(let i=0;i<12;i++){
     const a=i*Math.PI/6
     for(let j=0;j<5;j++){
       const r=1+j*.21
       ball(0x73ddfc,x+r*Math.cos(a),y+1.88-j*j*.082,z+r*Math.sin(a),.12,.15+j*.027,.12)
     }
   }
 }
 function ramp(x,z,s){
   const part=fixture('skate ramp',x,z,4.84,.32,3.9,'wood')
   const b=part.bodies[0]
   b.position.y=part.g.position.y=y+1.12
   b.quaternion.setFromAxisAngle(new Vec3(0,0,1),s*.495);b.aabbNeedsUpdate=true
   tiltBlock(0xd28049,x,y+1.12,z,4.84,.32,3.9,0,s*.495)
   for(const j of [-1,1])tiltBlock(gold,x,y+1.29,z+j*1.76,4.84,.06,.17,0,s*.495)
 }
 for(const district of land.city.districts){
   y=district.y
   for(const [i,p] of district.blocks.entries()){
     const {x,z,kind}=p
     lamp(x+7.7,z+10.55)
     tree(x-12.15,z+9.7,i%2?0x368d50:0x42ae62)
     if(p.door){
       tree(x+12.02,z-9.78,0x399a69)
       if(kind!=='supermarket'){
         flowers(x+4.9,z+9.68)
         bench(x-5.3,z+9.69,1)
         for(let k=0;k<3;k++)tile(x,z+8.52+k,5,.984,0xe9d7b6)
       }else tile(x,z+10.3,5,1.58,0xffddb5)
       continue
     }
     // The west end's parking bay sits on the east edge of the playground.
     const lot=x+(kind==='playground'?12:-12)
     // Leave the swing base clear of the north court edge.
     const courtHalf=2.95
     for(let j=-2;j<=2;j++)tile(lot,z+j*4,4,4,0x576a7a)
     for(const s of [-1,1]){
       // Stripe paint sits above the parking slabs, including at the joints.
       tile(lot+s*1.59,z,.13,5.6,cream,.019)
       tree(x+s*7.7,z-8.08,0x359e56)
       bench(x+s*5,z+8.7,-1)
       flowers(x+s*8.6,z+8.72)
       // Terminate the path at the court and butt the two center paving
       // stones together in the other parks. Each keeps its own support.
       for(let j=0;j<5;j++){
         const start=Math.max(kind==='court'?courtHalf+.05:0,j*2.15-.05),end=2.05+j*2.15
         if(end>start)tile(x,z+s*(start+end)/2,3.12,end-start,0xe7c49b)
       }
     }
     fixture('district board',x+5,z-6.1,4.75,2,.22,'wood')
     for(const s of [-1,1])post(wood,x+5+s*2,y+1,z-6.1,.119,2)
     block(cream,x+5,y+1.61,z-6.1,4.8,1.04,.21)
     sign(district.name.toUpperCase(),x+5,y+1.61,z-5.98,4.61,0x077979)
     if(kind==='square')fountain(x,z)
     if(kind==='playground'){
       play.park(x-3.4,y,z-5.3,x+8.2,z+2)
       for(const s of [-1,1]){
         const a=x+s*3.1
         const part=fixture('trampoline',a,z,3.2,.37,3.2)
         post(s<0?red:blue,a,y+.22,z,1.95,.38)
         post(iron,a,y+.425,z,1.54,.05)
         block(gold,a,y+.454,z,1.63,.023,.24,-.76)
         block(gold,a,y+.46,z,1.63,.044,.24,.76)
         springs.push({x:a,y,z,part})
       }
     }
     if(kind==='court'){
       play.park(x-2.7,y,z-6,x+8.8,z+2)
       for(let j=-3;j<=3;j++)tile(x+j*2.4,z,2.4,courtHalf*2,0x62aebe)
       for(const s of [-1,1])ramp(x+s*5.2,z,s)
     }
     if(kind==='garden')for(const s of [-1,1])for(let j=-1;j<=1;j++){
       flowers(x+s*3.46,z+j*2.36)
       flowers(x+s*5.98,z+j*2.36)
     }
   }
 }
 // The through lane opens onto visitor parking and a raised sign.
 const {plaza}=land.city
 y=plaza.y
 play.park(262,y,37,272,39)
 play.reset()
 for(const x of [224,228,232,236,240,244])tile(x,43,.12,5.55,cream)
 for(const x of [224,229,234,239,244])tile(x,36,2.62,.16,gold)
 for(const x of [218,228,238,248])for(const s of [-1,1])tile(x,36+s*3.58,10,.14,cream)
 for(let i=-4;i<=4;i++)tile(250,36+i*.81,3.2,.43,cream)
 for(const x of [225,231,237,243,257,263,269,275]){
   if(x%3===0)lamp(x,27.44)
   else flowers(x,27.44)
 }
 for(const x of [222,230,238,246,254,262,270,278])tree(x,49,0x52a855)
 for(const x of [223,276])bench(x,30,1)
 fixture('market sign',221,42,1.1,5.36,.91)
 post(iron,221,y+2.55,42,.35,5.1)
 block(red,221,y+4.93,42,6.43,1.74,.47)
 block(gold,221,y+4.03,42,6.47,.21,.51)
 sign('HARVEST HALL',221,y+4.94,42.244,6.21,red)
 paint(null)
 return {playgrounds:play,update(players,dt,fx){
   for(const p of players)for(const pad of springs){
     if(!pad.part.hp||p.disabled||p.holder||p.core.velocity.y>=1||Math.abs(p.pos.y-pad.y-1.24)>.14||
       Math.hypot(p.pos.x-pad.x,p.pos.z-pad.z)>1.65)continue
     p.core.velocity.y=15;fx.burst(p.pos,'wind',1.25);sound('bounce',.35,.78,p.pan)
   }
 }}
}
