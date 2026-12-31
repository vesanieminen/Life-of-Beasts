import {ridgeBridge} from './ridge-bridge.js'
import {sound} from './audio.js'
import {clearReach} from './combat.js'

const road=0x52667f,ivory=0xfff6d8,gold=0xffc239,snow=0xe6faff,wood=0x814636,deep=0x163754
const rock=[0x69718e,0x737994,0x565c7d,0x79849b,0x8e92a1]
const noise=(x,z)=>.5+.5*Math.sin(12.37*x+3.12*z+Math.sin(z*12.18)*5)

export function highlands({root,site,solid,block,tiltBlock,post,ball,sign,streets,paint,group,egg,cyl}){
 const arches=[],strata=new Map(),crystals=[]
 const key=(x,z)=>x+':'+z
 // The street running below the pass connects to both mainland bridges.
 // Stop each side street at the edge of the through road. Painting the
 // whole junction twice also duplicated the breakable asphalt panels.
 for(const lane of [[-72,-63.5,6,7],[-65.5,-70,51,6],[-43,-79.5,6,13],[-39.5,-83,1,6],[-88,-80,6,14]]){
   streets.push(lane)
   block(road,lane[0],.022,lane[1],lane[2],.018,lane[3])
 }
 for(let x=-84;x<=-46;x+=3)block(ivory,x,.05,-70,1.37,.024,.15)
 for(const x of [-88,-43,-72])for(let i=0;i<4;i++){
   const z=x===-72?-61-i*2:-73-i*3
   block(ivory,x,.05,z,.15,.024,1.14)
 }
 for(const lane of [[-70,-84,36,6],[-56,-91,6,10],[-72,-98,38,6]])streets.push(lane)
 function board(title,x,y,z,c,base){
   const pole=solid('trail sign',x,y+1.12,z,.24,2.24,.24,'wood',3,base)
   post(wood,x,y+1.12,z,.14,2.24)
   block(wood,x,y+1.97,z,3.98,.93,.22)
   sign(title,x,y+1.97,z+.16,3.84,c)
   return pole
 }
 board('‹  SUMMIT ROAD',-75.8,0,-66,0x176955)
 board('CRYSTAL CAVES',-67.4,0,-73.8,0x473a93)

 // Rock is built from independent, supported courses. Hollow galleries
 // branch inside the mountain, leaving the road overhead intact.
 function column(x,z,top,hollow,cap){
   const bottom=hollow?3.2:0
   if(top<=bottom)return site.at(x,z)
   let base=hollow?false:site.at(x,z),first
   const n=Math.ceil((top-bottom)/2.22),h=(top-bottom)/n
   for(let j=0;j<n;j++){
     const y=bottom+(j+.5)*h
     base=solid('cliff',x,y,z,2,h,2,'stone',7,base)
     first??=base
     const c=rock[Math.floor(noise(x+j,z)*4.99)]
     // Stack the stone, seam and surface within this course. Oversize
     // cladding used to intersect the next column and the snow cap.
     const lid=j===n-1&&cap?.24:0,seam=h>.7?.11:0
     block(c,x,y-(lid+seam)/2,z,2,h-lid-seam,2)
     if(seam)block(rock[(j+1)%5],x,y+h/2-lid-seam/2,z,2,seam,2)
     if(lid){
       block(top>=10?snow:0x50a270,x,top-lid/2,z,2,lid,2)
       for(let i=0;i<3;i++)ball(c,x-.62+i*.61,top-.43,z+.9,.31,.29,.19)
     }
   }
   if(!hollow&&first)strata.set(key(x,z),base)
   if(hollow&&first)arches.push({x,z,part:first})
   return base
 }
 function roadPanel(x,z,y,slope,hollow){
   const angle=Math.atan(slope),cos=Math.cos(angle),width=2/cos
   const base=column(x,z,y-.42/cos-Math.abs(slope),hollow,false)
   const part=solid('mountain road',x,y-.21/cos,z,width,.42,2,'stone',7,base)
   const b=part.bodies[0]
   b.quaternion.setFromAxisAngle({x:0,y:0,z:1},angle);b.aabbNeedsUpdate=true
   const lane=z===-98||z===-84,horizontal=x<=-60
   // Pivot around the driving surface. Rotating about the slab center
   // pulled the upper edge 4 cm downhill at a crest. The shoulders
   // still overhang the cladding by 16 mm to keep the sides separate.
   const depth=slope?(lane?1.968:2.032):2
   const sin=Math.sin(angle)
   tiltBlock(road,x+.21*sin,y-.21*cos,z,width,.42,depth,0,angle)
   if(horizontal&&lane)tiltBlock(gold,x,y+.019,z,1.22,.024,.115,0,angle)
   if(!horizontal&&x===-56&&z<=-84&&z>=-98)block(gold,x,y+.019,z,.115,.024,1.17)
   for(const s of [-1,1]){
     if(horizontal&&(z===-98+2*s||z===-84+2*s)){
       tiltBlock(ivory,x+.01*sin,y+.03-.01*cos,z+.78*s,width,.02,slope?.124:.1,0,angle)
       if(x%4===0){
         post(wood,x,y+.29,z+.88*s,.087,.58)
         post(gold,x,y+.55,z+.88*s,.106,.23)
       }
     }
   }
   return part
 }
 function hollow(x,z){
   return (x===-64||x===-62)&&z>=-100&&z<=-82||
     x>=-78&&x<=-54&&(z===-92||z===-90)||
     x>=-74&&x<=-70&&(z===-88||z===-94)
 }
 for(let x=-90;x<=-54;x+=2)for(let z=-100;z<=-82;z+=2){
   const tunnel=hollow(x,z)
   if(z<=-96){
     const y=5.2+Math.min(26,Math.max(0,-59-x))*.2
     roadPanel(x,z,y,x<=-60&&x>=-84?-.2:0,tunnel)
   }else if(x>=-58)roadPanel(x,z,5.2,0,tunnel)
   else if(z>=-86){
     if(x>=-84)roadPanel(x,z,(x+85)*.2,.2,tunnel)
   }else if(x>=-84){
     const y=5.2+Math.max(0,8.5-Math.hypot((x+74)*.86,(z+92)*1.46))+noise(x,z)
     column(x,z,y,tunnel,true)
   }
 }
 // Tie cave ceilings to the nearest solid abutments on either side.
 for(const {x,z,part} of arches){
   const supports=[]
   for(const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2],[2,2],[-2,2],[2,-2],[-2,-2]]){
     for(let i=1;i<=5;i++){
       const q=strata.get(key(x+dx*i,z+dz*i))
       if(q&&q.g.position.y+q.bodies[0].shapes[0].halfExtents.y>=3.2){supports.push(q);break}
     }
   }
   part.supports=supports
   for(const q of supports)site.support(part,q)
 }
 // Snow-capped lookout, broken ridges and pine groves around the bend.
 for(let x=-90;x<=-52;x+=2)for(let z=-110;z<=-102;z+=2){
   if(x===-64||x===-62)continue
   const h=Math.max(0,11-Math.abs(x+86)*.81+noise(x,z)*3.2-(-102-z)*1.48,
     9-Math.abs(x+56)*1.1+noise(x,z)*2-(-102-z)*.88)
   if(h>.8)column(x,z,x===-88&&z===-102?10.4:h,false,true)
 }
 for(let x=-80;x<=-52;x+=2)for(let z=-80;z<=-76;z+=2){
   if(x===-64||x===-62)continue
   const h=7-Math.abs(x+56)*.27-(z+80)*1.03+noise(x,z)*2.1
   if(h>1.3)column(x,z,h,false,true)
 }
 for(const [x,z] of [[-90,-64],[-85,-65],[-82,-64],[-79,-63],[-59,-65],[-50,-65],[-92,-77],[-83,-78],[-86,-93],[-49,-92],[-47,-87],[-48,-100],[-46,-104],[-73,-106],[-68,-109]]){
   solid('fir',x,1.16,z,.54,2.32,.54)
   post(wood,x,1.16,z,.27,2.32)
   for(let i=0;i<3;i++){
     const r=1.47-.32*i,y=2.27+.88*i
     ball(i===0?0x116c61:0x1e9867,x,y,z,r,1.19,r)
     ball(snow,x,y+.48,z,r*.84,.79,r*.84)
   }
 }

 const crossing=ridgeBridge({site,solid,block,tiltBlock,post,sign,paint,streets})
 // Three resonant stones share one objective for the active party.
 const mast=solid('summit beacon',-88,11.56,-102,.57,2.32,.57,'metal',5,strata.get(key(-88,-102)))
 post(deep,-88,11.56,-102,.27,2.32)
 for(const y of [10.8,11.6,12.4])post(ivory,-88,y,-102,.29,.32)
 post(gold,-88,12.8,-102,.78,.26)
 const beacon=group(root,-88,13,-102)
 for(let i=0;i<3;i++){
   const ring=cyl(beacon,[0xffce34,ivory,0x8be4f3][i],0,1.8+i*1.8,0,.61-i*.12,3.6,.38-i*.12)
   ring.material=ring.material.clone();ring.material.emissive.setHex(0x875a03)
 }
 for(const [x,z,c] of [[-60.56,-91,0x57cde4],[-77.47,-91,0xb7a3ff],[-63,-98,0xffdf83]]){
   const part=solid('echo stone',x,.62,z,.81,1.24,.81,'stone',4)
   post(deep,x,.23,z,.59,.46)
   for(let i=-1;i<=1;i++)ball(c,x+i*.32,.75,z,.21,i?.38:.73,.22)
   const orb=egg(root,c,x,1.74,z,.24)
   crystals.push({part,orb,x,z,lit:false})
 }
 for(let x=-76;x<=-54;x+=2)for(const z of [-92.72,-89.28]){
   paint(site.at(x,z));ball(0x8be4f3,x,.065,z,.145,.096,.145)
 }
 for(let z=-100;z<=-82;z+=2)for(const x of [-64.72,-61.28]){
   paint(site.at(x,z));ball(0xffdf83,x,.065,z,.145,.096,.145)
 }
 paint(null)
 let count=0,time=0,notice=''
 function pose(){
   beacon.visible=!!mast.hp&&count===3
   beacon.scale.y=.94+.15*Math.sin(time*4)
   for(const q of crystals){
     q.orb.visible=!!q.part.hp
     q.orb.position.y=1.85+Math.sin(time*3+q.x)*.18
     q.orb.scale.setScalar(q.lit?.39:.18)
   }
 }
 function reset(){
   count=0;notice=''
   for(const stone of crystals)stone.lit=false
   pose()
 }
 function interaction(p){
   if(p.car||p.disabled||p.holder||!p.core.world)return
   if(mast.hp&&Math.hypot(p.pos.x+88,p.pos.z+102)<4.8&&p.pos.y>9)
     return {label:count===3?'Summit beacon lit':'Beacon · '+count+'/3 echo stones',use(){
       notice=count===3?'Gem Ridge · Follow the bridge to College Green':'Ring three glowing stones in the caves below'
     }}
   const q=crystals.find(s=>!s.lit&&s.part.hp&&p.pos.distanceTo(s.part.bodies[0].position)<2.05)
   if(!q||!clearReach(p,q.part.bodies[0].position,q.part.bodies[0]))return
   return {label:'Ring stone · '+count+'/3',use(){
     if(q.lit||!q.part.hp)return false
     q.lit=true;count++;sound('bell',.56,.84+.24*count,p.pan)
     notice=count===3?'Summit beacon lit!':'Echo stones · '+count+'/3 to light the summit'
     return true
   }}
 }
 function update(players,dt,fx,announce){
   time+=dt
   if(notice){
     announce(notice);notice=''
     for(const q of crystals)if(q.lit)fx.burst(q.orb.position,'score',.7)
   }
 }
 reset()
 return {update,reset,pose,interaction,crystals,beacon,crossing,radar:crossing.radar}
}
