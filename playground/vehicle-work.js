import * as T from 'three'
import {Vec3} from 'cannon-es'
import {sound} from './audio.js'

const ink=0x172842,cream=0xfff3d9,gold=0xffc42d,steel=0x9eb7c9,red=0xe9332d
export const eastFleet=[
 // Longitudinal local forward is +Z. Position each tool by its work site.
 ['garbage','Bin truck',56.4,-7.2,0x0aaa71,2.4,1.14,4.76,11,0],
 ['ambulance','Ambulance',55.36,8,0xfffcf8,2.37,1.12,4.61,15,Math.PI],
 ['tow','Tow truck',70.5,6.8,0x015cce,2.38,1.11,4.39,12,Math.PI],
 ['pickup','Pickup',70.5,11.65,0xee4e4c,2.38,1.08,4.14,12,Math.PI],
 ['bulldozer','Bulldozer',76.8,-10.4,gold,2.5,1.13,3.54,8.5,Math.PI/2],
 ['tractor','Tractor',79.5,18,0x30ab45,2.29,1.44,3.29,10,0],
 ['plane','Mail plane',84,-37,0x147de2,2.25,1.24,4.38,19,-Math.PI/2],
 ['helicopter','Rescue helicopter',59,-17.4,0xff6345,2.3,1.19,3.4,14,0]
]

export function workBody(car,{batch,group,strip,box,cyl,egg,tube,seat,wheel,headlights}){
 const {kind,paint,g,shell,d}=car
 const tractor=kind==='tractor'
 const tool=car.tool=group(g)
 seat(0,tractor?1.13:.949,-.416,true)
 strip(ink,0,-.013,0,1.98,.401,2.95,.072)
 strip(paint,0,.252,0,1.79,.477,2.942,.119)
 strip(paint,0,.673,.864,1.414,.629,1.382,.115)
 strip(ink,0,.652,1.555,.679,.516,.055)
 for(let i=0;i<4;i++)strip(steel,0,.514+i*.095,1.589,.644,.043,.039)
 headlights(.572,1.527,.779)
 const top=tractor?2.54:2.319
 strip(paint,0,top,-.475,1.686,.176,1.586,.076)
 egg(shell,0xff8a16,0,top+.128,-.981,.144,.146,.144)
 cyl(shell,ink,-.609,1.289,.563,.073,.808)
 cyl(shell,steel,-.609,1.73,.563,.119,.122)
 for(const s of [-1,1]){
   for(const z of [-1.079,.136])strip(ink,s*.754,1.473,z,.076,1.643,.086)
   if(tractor){
     wheel(s*.956,-.924,.713,.426);wheel(s*.94,1.008,.463,.342)
     strip(paint,s*.953,.777,-.856,.546,.118,1.395,.044)
     strip(ink,s*.438,-.127,-1.774,.104,.154,.978)
   }else{
     for(const z of [-1.135,0,1.135])wheel(s*1.034,z,.469,.404)
     strip(ink,s*1.054,-.15,0,.551,.834,3.267,.278)
     for(let i=-5;i<=5;i++)strip(steel,s*1.327,-.143,i*.257,.044,.482,.132)
     strip(ink,s*.954,-.089,1.44,.245,.224,1.096)
   }
 }
 if(tractor){
   tool.position.z=-2
   box(tool,red,0,0,0,2.952,.279,.298,.061)
   for(let i=-4;i<=4;i++)box(tool,steel,i*.317,-.201,.044,.086,.416,.126).rotation.x=.34
 }else{
   tool.position.z=1.896
   box(tool,paint,0,.271,0,2.98,1.239,.237,.082)
   box(tool,steel,0,-.301,.165,3.006,.169,.246)
   for(let i=-3;i<=3;i++)box(tool,ink,i*.407,.816,.134,.173,.159,.059).rotation.z=.34
   for(const s of [-1,1])box(tool,paint,s*1.434,.27,.15,.111,1.233,.424,.042)
 }
 batch(tool)
}

export function truckBed(car,{batch,group,strip,box,cyl,egg,tube}){
 const {kind,paint,g,shell}=car
 if(kind==='garbage'){
   strip(paint,0,.916,-1.122,2.12,1.542,2.214,.132)
   for(const s of [-1,1]){
     strip(cream,s*1.064,.954,-1.133,.049,.245,2.021)
     for(let i=-2;i<=2;i++)strip(ink,s*1.076,.98,-1.069+i*.383,.061,1.298,.062)
     strip(gold,s*.983,.718,-2.17,.145,1.167,.319)
   }
   strip(ink,0,.943,-2.245,1.907,1.339,.119)
   const ram=car.ram=group(g,0,1.605,-2.325)
   box(ram,steel,0,0,0,1.805,.221,.371)
   for(let i=-3;i<=3;i++)box(ram,ink,.244*i,0,-.193,.094,.193,.026).rotation.z=.391
   batch(ram)
   const lift=car.scoop=group(g,0,.224,-2.173)
   box(lift,paint,0,.071,-.208,1.856,.186,.677)
   for(const s of [-1,1])box(lift,steel,s*.632,.224,-.466,.096,.46,.115)
   batch(lift)
 }else if(kind==='ambulance'){
   strip(paint,0,.996,-1.099,2.169,1.702,2.247,.157)
   for(const s of [-1,1]){
     strip(red,s*1.088,.717,-1.107,.046,.202,2.031)
     strip(red,s*1.096,1.252,-1.113,.046,.219,.764)
     strip(red,s*1.096,1.251,-1.115,.046,.753,.229)
     strip(ink,s*.485,.946,-2.202,.925,1.457,.114,.056)
     strip(paint,s*.485,.949,-2.26,.859,1.385,.057)
     strip(0x1081ac,s*.485,1.31,-2.298,.641,.414,.046)
     strip(red,s*.485,.688,-2.298,.853,.208,.036)
   }
   strip(steel,0,1.88,-.369,1.753,.119,.246)
 }else{
   strip(ink,0,.472,-1.146,1.895,.167,1.902)
   for(const s of [-1,1]){
     tube(shell,gold,[s*.77,.47,-.529],[s*.17,1.644,-1.523],.084)
     strip(paint,s*.909,.519,-1.038,.247,.473,1.82,.095)
   }
   tube(shell,gold,[0,.58,-.54],[0,2,-2.488],.145)
   cyl(shell,steel,0,2,-2.468,.197,.341).rotation.z=Math.PI/2
   cyl(shell,ink,0,1.597,-2.468,.032,.738)
   egg(shell,gold,0,1.251,-2.468,.113)
   const line=car.line=cyl(g,ink,0,0,0,.036,1)
   line.visible=false
 }
 if(kind!=='garbage'){
   const lights=car.beacon=group(g,0,kind==='ambulance'?1.991:1.886,-.371)
   for(const s of [-1,1])cyl(lights,s>0?0x00aeff:0xff312c,s*.721,0,0,.153,.202)
 }
}

const yAxis=new T.Vector3(0,1,0)
const local=(car,x,y,z)=>car.b.pointToWorldFrame(new Vec3(x,y,z))
export function workTools({world,cargo},fleet,tires,normal){
 function unlink(car){
   if(car.towedBy){unlink(car.towedBy);return}
   if(!car.tow)return
   car.tow.b.material=normal;car.tow.towedBy=null;car.tow=null
   car.line.visible=false
 }
 function tool(car){
   if(car.kind==='ambulance')return car.flashing?'Lights off':'Beacon'
   if(car.kind==='garbage')return 'Compact'
   if(car.line)return car.tow?'Release':'Hook'
   if(car.tool)return car.working?'Raise':car.kind==='tractor'?'Harvest':'Lower'
   return ''
 }
 function hook(car,announce){
   if(car.tow){unlink(car);announce('Tow released');return}
   if(car.b.velocity.length()>2.2)return announce('Stop to hitch')
   const aim=local(car,0,0,-4.75)
   let found,dist=2.27
   for(const k of fleet){
     if(k===car||!k.b.world||k.air||k.water||k.driver||k.load||k.tow||k.towedBy||k.b.velocity.length()>2.2)continue
     const d=aim.distanceTo(k.b.position)
     if(d<dist){found=k;dist=d}
   }
   if(!found)return announce('Back up to a parked vehicle')
   let blocked=false
   world.raycastAll(car.b.position,found.b.position,{collisionFilterMask:1},hit=>{
     if(hit.body!==car.b&&hit.body!==found.b)blocked=true
   })
   if(blocked)return announce('Clear the tow line')
   car.tow=found;found.towedBy=car;found.b.wakeUp();found.b.material=tires
   sound('clang',.46,.84,car.driver.pan);announce(found.name+' hitched')
 }
 function use(car,announce,wreck){
   if(car.line)hook(car,announce)
   else if(car.tool){
     car.working=!car.working
     sound('clang',.37,car.working?.78:1.12,car.driver.pan)
   }else if(car.beacon){
     car.flashing=!car.flashing
     sound('bell',.32,car.flashing?1.57:.84,car.driver.pan)
   }else if(car.ram){
     if(car.cycle>0)return
     if(car.b.velocity.length()>2.5)return announce('Stop to compact')
     car.cycle=1.1;sound('crate',.42,.88,car.driver.pan)
     const mouth=local(car,0,0,-3.04)
     const box=cargo.find(({b})=>b.world&&!b.loadedBy&&b.mass===2&&b.collisionFilterMask===-1&&b.position.distanceTo(mouth)<1.02)
     if(box)wreck.hit(box.b,box.b.piece.max,box.b.position,car.driver.pan)
   }
 }
 function update(car,dt,time,wreck){
   if(car.beacon){
     car.beacon.visible=!!(car.flashing||car.tow)
     car.beacon.rotation.y=time*6.86
   }
   if(car.ram){
     car.cycle=Math.max(0,car.cycle-dt)
     const t=car.cycle/1.1
     car.ram.position.y=1.605-1.11*Math.sin(Math.min(1,t*2)*Math.PI)
     car.scoop.rotation.x=1.18*Math.sin(t*Math.PI)
   }
   if(car.tool){
     const y=car.working?car.kind==='tractor'?-.374:-.216:.296
     car.tool.position.y+=(y-car.tool.position.y)*dt*8
     car.press=Math.max(0,car.press-dt)
     if(car.kind==='bulldozer'&&car.driver&&car.ground&&car.working&&!car.press&&(car.speed>.08||car.pushing)){
       // The blade presses into the first surface in each of three lanes.
       const struck=new Set()
       for(const x of [-1.012,0,1.012]){
         const near=local(car,x,.046,1.526),far=local(car,x,.046,2.531)
         let target,d=Infinity
         world.raycastAll(near,far,{collisionFilterMask:1},hit=>{
           if(hit.body!==car.b&&hit.distance<d){target=hit.body;d=hit.distance}
         })
         if(target?.piece&&!struck.has(target)){
           struck.add(target);wreck.hit(target,3,far,car.driver.pan);car.press=.23
           if(target.piece.kind==='barricade')target.piece.blade=car
         }
       }
     }
   }
   const other=car.tow
   if(!other)return
   if(!other.b.world||other.driver||car.b.position.distanceTo(other.b.position)>9){unlink(car);return}
   // A slack tow line only pulls. The trailer remains a live rigid body
   // and the line parts if a building wedges it behind the tow truck.
   const delta=car.b.position.vsub(other.b.position)
   const dist=delta.normalize(),v=other.b.velocity
   const pull=Math.min(16,Math.max(0,dist-car.d*.5-other.d*.5-.53)*9)
   v.x+=(pull*delta.x-v.x)*dt*13;v.z+=(pull*delta.z-v.z)*dt*13
   if(pull>.35){
     const angle=Math.atan2(delta.x,delta.z)-other.yaw
     other.yaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*dt*4.8
     other.b.quaternion.setFromAxisAngle(Vec3.UNIT_Y,other.yaw);other.b.aabbNeedsUpdate=true
   }
   const a=new T.Vector3(0,1.249,-2.468)
   const end=new T.Vector3().copy(car.b.pointToLocalFrame(other.b.position))
   car.line.visible=true;car.line.position.lerpVectors(a,end,.5)
   car.line.scale.y=a.distanceTo(end)
   car.line.quaternion.setFromUnitVectors(yAxis,end.sub(a).normalize())
 }
 return {tool,use,update,unlink}
}
