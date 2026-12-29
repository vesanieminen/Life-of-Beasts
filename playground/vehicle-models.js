import {pier} from './ocean.js'
import {eastFleet,truckBed,workBody} from './vehicle-work.js'
import * as T from 'three'

const ink=0x172842,cream=0xfff3d9,gold=0xffc42d,orange=0xff920e,red=0xf03434,steel=0x9eb7c9
const pickup=(x,z,paint,heading,region)=>['pickup','Pickup',x,z,paint,2.38,1.08,4.14,12,heading,region]
const wagon=(x,z,paint,heading,region)=>['wagon','Wagon',x,z,paint,2.1,1.08,3.8,14,heading,region]
const helicopter=(x,z,paint,heading,region)=>['helicopter','Helicopter',x,z,paint,2.3,1.19,3.4,14,heading,region]
const specs=[
 // kind, label, x, z, paint, width, height, length, speed, direction
 pickup(25,-8.5,0x1283c8,Math.PI),
 ['fire','Fire engine',-7.6,-7.7,red,2.4,1.14,4.36,13,0],
 ['forklift','Forklift',-30,29.8,gold,1.66,1.04,2.12,8,0],
 ['bike','Bicycle',-61.8,-17.5,0xd6319c,.72,.92,2.02,10,0], // Zip tower
 ['scooter','Pizza scooter',-12.15,-5.7,0x00b88d,.8,.93,2.23,16,0],
 ['boat','Speedboat',28.2,31.2,0xf45139,2.25,1.18,3.98,15,0],
 ['boat','Speedboat',pier.x-4,pier.z+6.4,0xffa512,2.25,1.18,3.98,23,0,'ocean'],
 ['boat','Speedboat',pier.x+4,pier.z+6.4,0x04b897,2.25,1.18,3.98,23,0,'ocean'],
 helicopter(37,15.3,gold,Math.PI),
 ['plane','Airplane',-37,24.5,0xe44238,2.25,1.24,4.38,19,Math.PI/2],
 ['coupe','Coupe',-33.4,-36.8,0xec3371,2.1,1.08,3.8,18,Math.PI], // North Gardens
 ['coupe','Coupe',54.7,-96,0x8061ed,2.1,1.08,3.8,18,Math.PI], // Container port
 wagon(-19,-76.5,0xfb7d3b,Math.PI), // Twin Rivers orchard
 ['airliner','Airliner',70,-29.3,0x1397cf,2.95,1.67,7.56,16,Math.PI],
 // One free two-seater in view of each countryside arrival. Park on the
 // shoulder facing along the route, leaving the full road and stop open.
 helicopter(-3.5,-217,0xe83944,-2.51,'alpine'),
 pickup(166.5,-117,0xff7832,-2.51,'pine'),
 pickup(247.5,-25,0x169790,1.72,'orchard'),
 wagon(149.5,144.5,0xea497e,1.38,'dunes'),
 wagon(-40,141.25,0x24b787,-2.03,'marsh'),
 pickup(-179.5,164.5,0x1884ea,-2.5,'mesa'),
 wagon(-236,-12,0x9656de,2.2,'meadow'),
 pickup(-200.9,-212,0xffbc22,Math.PI,'moor'),
 // Local transport in the four city parks.
 wagon(140,18,0x1d94c3,0,'city'),
 pickup(-140,18,0xff784d,0,'city'),
 wagon(12,-180,0x128764,0,'city'),
 pickup(-32,106,0x916de2,0,'city'),
 wagon(242,43,0xfab335,Math.PI,'plaza'),
 ...eastFleet.map(spec=>[...spec,'east'])
]

// The rigid chassis stays in Cannon. Only articulated parts (wheels, prop,
// turret, fork carriage) need their own draw calls in split screen.
export function workVehicles({root,site,group,body,box,cyl,egg},batch){
 const tires=new Map()
 function ring(g,color,x,y,z,r,w){
   const m=new T.Mesh(new T.TorusGeometry(r,w,8,24),new T.MeshStandardMaterial({color}))
   g.add(m);m.position.set(x,y,z);return m
 }
 function tube(g,c,a,b,r){
   const start=new T.Vector3(...a),end=new T.Vector3(...b)
   const m=cyl(g,c,0,0,0,r,start.distanceTo(end))
   m.position.lerpVectors(start,end,.5)
   m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),end.sub(start).normalize())
 }
 function make([kind,name,x,z,paint,w,h,d,maxSpeed,heading,region]){
   const bike=kind==='bike',scooter=kind==='scooter',two=bike||scooter
   const air=kind==='helicopter'||kind==='plane'||kind==='airliner',water=kind==='boat'
   const b=body(two?11:air?27:40,x,water?-.38:h/2+.06,z,w,h,d)
   b.fixedRotation=true;b.updateMassProperties()
   const g=group(root,x,b.position.y,z),shell=group(g)
   g.userData.viewRadius=12
   const part=site.add(kind,b,g,'metal',two?5:air?8:10)
   const wheels=[],seats=[]
   const car={kind,name,x,z,paint,w,h,d,maxSpeed,heading,region,water,air,b,part,g,shell,wheels,seats}
   const strip=(c,x,y,z,w,h,d,r)=>box(shell,c,x,y,z,w,h,d,r)
   function seat(x,y,z,steering=false){
     seats.push({x,y,z})
     strip(ink,x,y-.34,z,.83,.15,.69,.07)
     strip(ink,x,y-.05,z-.365,.8,.64,.19,.09).rotation.x=-.14
     strip(cream,x,y-.04,z-.278,.57,.45,.067,.033).rotation.x=-.14
     if(!steering)return
     ring(shell,ink,x,y,z+.51,.232,.038).rotation.x=-.48
     strip(ink,x,y,z+.51,.45,.045,.066)
     tube(shell,ink,[x,y,z+.51],[x,y-.35,z+.68],.041)
     egg(shell,gold,x,y,z+.49,.07)
   }
   function wheel(x,z,r,width){
     const front=Math.sign(z),axle=group(g,x,r-h/2,z),wheel=group(axle)
     // Wheels never take paint or dents. Keep the hub and axle transforms
     // independent, sharing only the rigid model for a given tread.
     const key=(bike?'spokes':'solid')+':'+r+':'+width
     if(tires.has(key))wheel.add(tires.get(key).clone(false))
     else{
       const tire=(color,rad,len)=>cyl(wheel,color,0,0,0,rad,len).rotation.z=Math.PI/2
       if(bike){
         ring(wheel,ink,0,0,0,r-.049,.049).rotation.y=Math.PI/2
         ring(wheel,cream,0,0,0,r-.092,.016).rotation.y=Math.PI/2
         for(let i=0;i<5;i++)box(wheel,steel,0,0,0,.022,(r-.075)*2,.024).rotation.x=i*Math.PI/5
       }else{
         tire(ink,r,width);tire(cream,r*.63,width+.025);tire(steel,r*.48,width+.056)
         box(wheel,ink,0,r*.39,0,width+.085,r*.14,r*.126)
       }
       tire(gold,r*.2,width+.092)
       batch(wheel)
       tires.set(key,wheel.children[0])
     }
     wheels.push({front,axle,wheel,r,width})
   }
   function headlights(x,z,y){
     for(const s of [-1,1]){
       egg(shell,ink,s*x,y,z,.177,.157,.08)
       egg(shell,0xffef99,s*x,y,z+.032,.148,.131,.08)
     }
   }
   if(two){
     const r=bike?.362:.3
     for(const s of [-1,1])wheel(0,s*.717,r,.17)
     const rear=[0,r-h/2,-.717],fork=[0,.57,.466],base=[0,r-h/2,-.05]
     const axle=[0,r-h/2,.717],post=[0,.455,-.175]
     tube(shell,ink,axle,[0,.771,.423],.048)
     tube(shell,ink,[-.34,.759,.42],[.34,.759,.42],.047)
     tube(shell,ink,base,post,.051)
     for(const s of [-1,1])tube(shell,paint,[s*.34,.759,.42],[s*.23,.759,.42],.064)
     if(bike){
       for(const [a,b] of [[rear,base],[rear,post],[base,fork],[post,fork]])tube(shell,paint,a,b,.046)
       ring(shell,steel,.087,base[1],base[2],.122,.017).rotation.y=Math.PI/2
       for(const s of [-1,1])strip(ink,s*.14,base[1]+s*.11,-.05,.15,.025,.089)
       strip(ink,0,.47,-.175,.32,.115,.348,.052)
     }else{
       strip(ink,0,-.077,.033,.52,.142,1.56,.067)
       strip(paint,0,.157,-.35,.61,.536,.9,.16)
       strip(ink,0,.452,-.267,.6,.158,.73,.079)
       strip(paint,0,.237,.53,.62,.709,.244,.118).rotation.x=-.19
       strip(cream,0,.737,-.806,.77,.564,.637,.059)
       strip(red,0,1.038,-.806,.784,.092,.654,.044)
       // Pizza badge and pepperoni on the insulated delivery box.
       for(const s of [-1,1]){
         cyl(shell,gold,s*.39,.737,-.806,.212,.025).rotation.z=Math.PI/2
         for(let j=0;j<3;j++)egg(shell,red,s*.409,.737+.108*Math.cos(j*2.09),-.806+.108*Math.sin(j*2.09),.018,.048,.048)
       }
     }
     egg(shell,cream,0,.707,.536,.125,.115,.114)
     seats.push({x:0,y:.823,z:-.119})
   }else if(water){
     egg(shell,ink,0,-.27,.048,1.095,.4,2)
     egg(shell,paint,0,-.03,.026,1.164,.402,2.125)
     strip(cream,0,.23,-.163,2.04,.252,2.97,.115)
     strip(0xcf8e57,0,.354,-.065,1.82,.066,2.56)
     for(const s of [-1,1]){
       strip(cream,s*.996,.397,-.235,.163,.353,2.75,.076)
       ring(shell,red,s*1.088,.287,-.88,.21,.067).rotation.y=Math.PI/2
     }
     strip(ink,0,.27,-1.778,.633,.642,.412,.092)
     strip(cream,0,.485,-1.783,.654,.106,.431)
     egg(shell,cream,0,.364,1.146,.995,.246,.848)
     seat(.495,.762,-.358,true);seat(-.495,.762,-.358)
     headlights(.53,1.746,.428)
   }else if(kind==='airliner'){
     // Open cabin keeps all four riders visible. A pair of swept
     // turbofans and a split tail frame the chase camera.
     car.jetliner=true
     egg(shell,paint,0,.13,0,1.425,.84,3.98)
     egg(shell,cream,0,.314,.03,1.45,.743,3.97)
     strip(ink,0,.968,.45,2.435,.202,3.24,.099)
     egg(shell,0x15426a,0,.895,2.438,1.026,.536,.81)
     strip(cream,0,.984,2.996,.072,.75,.112).rotation.x=.26
     for(const s of [1,-1]){
       seat(s*.584,1.406,1.228,s>0)
       seat(s*.584,1.406,-.222)
       for(let j=0;j<4;j++){
         const z=-1.342+j*.785
         egg(shell,ink,s*(1.448-.062*z*z),.418,z,.071,.165,.196)
       }
       strip(paint,s*2.59,.188,-.414,4.12,.224,1.211,.108).rotation.y=s*.218
       strip(red,s*4.538,.458,-.843,.132,.642,1.2,.063).rotation.z=-s*.18
       egg(shell,s>0?0x2def8d:red,s*4.58,.806,-.38,.096)
       for(const [color,z,r,len] of [[cream,.125,.437,1.409],[paint,.684,.456,.291],[ink,.85,.39,.083],[gold,.907,.116,.106]]){
         cyl(shell,color,s*2.682,-.224,z,r,len).rotation.x=Math.PI/2
       }
       strip(paint,s*1.181,.612,-3.129,2.202,.202,.943,.1).rotation.y=s*.17
       strip(paint,s*1.979,1.124,-3.295,.159,1.178,.872,.072).rotation.x=-.32
       strip(cream,s*1.979,1.389,-3.382,.173,.158,.915).rotation.x=-.32
       wheel(.986*s,-.69,.325,.302)
       wheel(.258*s,2.373,.27,.189)
     }
     headlights(.657,3.568,.34)
   }else if(air){
     const plane=kind==='plane'
     egg(shell,paint,0,.222,.263,1.113,.585,1.544)
     egg(shell,cream,0,.142,.281,1.135,.418,1.566)
     strip(ink,0,.553,.179,1.938,.255,1.269,.104)
     // Keep the cockpit open so each player's outfit is visible.
     seat(.485,.979,.171,true);seat(-.485,.979,.171)
     tube(shell,paint,[0,.29,-.632],[0,.61,-3.04],.235)
     strip(paint,0,.538,-2.74,2.026,.127,.541,.061)
     strip(paint,0,.936,-2.859,.169,.851,.587,.072).rotation.x=-.25
     strip(cream,0,1.079,-2.928,.18,.124,.567)
     if(plane){
       strip(paint,0,.146,.119,6.11,.196,1.003,.094)
       for(const s of [-1,1]){
         for(const offset of [2.4,2.72])strip(cream,s*offset,.147,.117,.15,.213,.986)
         wheel(s*.798,.456,.307,.19)
       }
       wheel(0,-1.666,.206,.16)
       tube(shell,ink,[0,.138,-1.185],[0,-.394,-1.658],.078)
       const prop=car.prop=group(g,0,.331,1.895)
       for(let n=0;n<3;n++){
         const a=n*2*Math.PI/3
         box(prop,ink,-.446*Math.sin(a),.446*Math.cos(a),0,.136,.824,.098,.048).rotation.z=a
         box(prop,gold,-.83*Math.sin(a),.83*Math.cos(a),0,.14,.133,.107).rotation.z=a
       }
       egg(prop,gold,0,0,.044,.182,.182,.214);batch(prop)
     }else{
       for(const s of [-1,1]){
         for(const z of [-.547,.68])tube(shell,ink,[s*.61,-.085,z],[s*.929,-.521,z],.05)
         strip(ink,s*.929,-.511,.043,.115,.153,2.574,.052)
         strip(ink,s*.929,-.438,1.457,.115,.153,.379,.052).rotation.x=-.416
         tube(shell,ink,[s*.823,.403,-.522],[s*.855,2.267,-.61],.071)
       }
       strip(paint,0,2.275,-.052,2.153,.208,1.648,.103)
       cyl(shell,ink,0,2.447,0,.091,.336)
       const rotor=car.rotor=group(g,0,2.633,0)
       for(let i=0;i<2;i++)box(rotor,ink,0,0,0,5.86,.062,.197).rotation.y=i*Math.PI/2
       for(const s of [-1,1])for(const axis of [0,1])
         box(rotor,red,axis?2.798*s:0,0,axis?0:2.798*s,.271,.075,.271)
       egg(rotor,gold,0,0,0,.217,.117,.217);batch(rotor)
       const tail=car.tail=group(g,.22,.955,-2.91)
       for(let i=0;i<2;i++)box(tail,ink,0,0,0,.066,.829,.095).rotation.x=i*Math.PI/2
       batch(tail)
     }
   }else if(kind==='coupe'||kind==='wagon'){
     const sporty=car.private=kind==='coupe'
     strip(ink,0,-.17,0,2.059,.282,3.61,.12)
     strip(paint,0,.117,0,2.08,.472,3.781,.122)
     strip(paint,0,.423,1.18,2.008,.279,1.381,.139)
     const height=sporty?.826:1.123
     strip(ink,0,.349,-1.245,1.76,.083,1.201,.036)
     strip(paint,0,(height+.31)*.5,-.658,2.034,height-.27,.123,.056)
     const lid=group(g,0,height,-.64)
     car.trunk={g:lid,w:2.037,h:.176,d:1.251,open:false}
     box(lid,paint,0,0,-.624,2.036,.154,1.247,.072)
     box(lid,ink,0,-.165,-1.159,.41,.136,.101,.047)
     box(lid,paint,0,-.192,-1.153,1.94,.298,.117,.049)
     box(lid,cream,0,-.166,-1.218,.416,.082,.054,.021)
     for(const s of [-1,1]){
       strip(paint,s*.929,(height+.282)/2,-1.237,.191,height-.302,1.28,.071)
       if(!sporty)strip(0x235778,s*1.019,.791,-1.227,.034,.421,1.042)
       box(lid,cream,s*.181,.084,-.615,.156,.024,1.186)
       if(sporty)box(lid,ink,s*.693,.154,-.963,.097,.302,.172)
       else box(lid,ink,s*.778,.135,-.63,.085,.136,1.043,.036)
     }
     if(sporty)box(lid,ink,0,.317,-.973,2.16,.116,.359,.049)
     batch(lid)
     strip(ink,0,.211,1.89,.883,.201,.06)
     for(const s of [-1,1]){
       for(const z of [-1.22,1.22])wheel(s*.971,z,.427,.261)
       seat(s*.481,.789,-.019,s>0)
       strip(cream,s*.181,.569,1.18,.199,.026,1.241)
       strip(red,s*.655,.413,-1.869,.566,.142,.077)
       strip(cream,s*.67,.376,1.843,.503,.163,.096)
       strip(gold,s*1.04,-.093,-.159,.066,.059,1.476)
     }
   }else if(kind==='tractor'||kind==='bulldozer'){
     workBody(car,{batch,group,strip,box,cyl,egg,tube,seat,wheel,headlights})
   }else if(kind==='forklift'){
     strip(ink,0,-.053,0,1.424,.284,1.88,.099)
     strip(paint,0,.211,-.36,1.44,.535,1.152,.142)
     for(const s of [-1,1]){
       for(const z of [-.611,.582])wheel(s*.675,z,.328,.277)
       for(const z of [-.81,.579])strip(ink,s*.559,1.15,z,.069,2.111,.079)
       strip(steel,s*.485,1.07,.862,.13,2.893,.149)
       strip(ink,s*.485,1.07,.935,.087,2.898,.09)
     }
     strip(gold,0,2.192,-.111,1.331,.117,1.726,.052)
     egg(shell,orange,0,2.319,-.634,.121,.092,.121)
     seat(0,.866,-.211,true)
     const carriage=car.forks=group(g,0,0,.967)
     box(carriage,ink,0,.332,0,1.445,.313,.111)
     for(const s of [-1,1]){
       box(carriage,steel,s*.385,.265,0,.15,.619,.13)
       box(carriage,steel,s*.385,0,.691,.151,.093,1.421)
     }
     batch(carriage)
   }else{
     const fire=kind==='fire'
     strip(ink,0,-.168,0,2.184,.29,d-.247,.141)
     strip(paint,0,.101,0,2.089,.507,d-.191,.111)
     strip(paint,0,.436,1.531,2.078,.411,.887,.148)
     strip(ink,0,.201,1.988,1.005,.305,.078,.029)
     for(let i=-1;i<=1;i++)strip(steel,0,.212+i*.086,2.033,.805,.023,.024)
     headlights(.738,1.961,.37)
     for(const s of [-1,1]){
       strip(cream,0,-.034,s*(d/2-.086),2.182,.187,.198,.077)
       for(const z of [-1.312,1.312])wheel(s*1.013,z,.452,.346)
       strip(0xffdf84,s*.904,.605,-1.961,.19,.16,.08)
     }
     seat(.52,.79,.493,true);seat(-.52,.79,.493)
     if(!fire&&kind!=='pickup'){
       truckBed(car,{batch,group,strip,box,cyl,egg,tube})
     }else if(!fire){
       strip(ink,0,.366,-.979,1.865,.072,1.791)
       for(const s of [-1,1])strip(paint,s*.984,.587,-.988,.152,.478,1.855,.068)
       strip(paint,0,.592,-1.89,2.078,.479,.142,.051)
       strip(cream,0,.65,-1.971,.487,.094,.069)
     }else{
       strip(red,0,.741,-1.001,2.082,1.074,1.933,.102)
       for(const s of [-1,1]){
         strip(steel,s*1.046,.82,-1,.056,.568,1.582)
         for(let j=-2;j<=2;j++)strip(ink,s*1.079,.82+j*.102,-1,.012,.017,1.582)
         strip(cream,s*.261,1.313,-1.078,.074,.081,1.659)
         strip(cream,s*.512,.691,-1.968,.202,.773,.048)
       }
       for(let j=0;j<7;j++)strip(cream,0,1.308,-1.841+j*.238,.53,.075,.063)
       const lights=car.lights=group(g,0,1.384,-.226)
       for(const s of [-1,1])cyl(lights,s>0?0x059eff:0xff9a05,s*.826,0,0,.146,.254)
       cyl(shell,steel,0,1.647,-.787,.095,.655)
       const turret=car.turret=group(g,0,1.988,-.787)
       egg(turret,ink,0,0,0,.156)
       cyl(turret,cream,0,0,.6,.094,1.311).rotation.x=Math.PI/2
       cyl(turret,red,0,0,1.239,.138,.26).rotation.x=Math.PI/2
       batch(turret)
     }
   }
   batch(shell)
   car.lamp=box(shell,0xff4933,0,two?.341:.184,-d/2,.394,.109,.063)
   return car
 }
 return specs.map(make)
}
