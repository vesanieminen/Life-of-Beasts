import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const ink=0x172b48,steel=0x7994ae,silver=0xd4e4e9,cream=0xfff6dc,gold=0xffca24,
 red=0xf04338,blue=0x126ad9,sky=0x48deff,mint=0x46edab,green=0x249451,
 orange=0xff7623,wood=0xb86934,card=0xeaa557,coal=0x392c42
const half=Math.PI/2,turn=Math.PI*2

// Bake the handheld parts once. Four hands can share the same geometry,
// even when all players work on the same station in split screen.
function handheld(g){
 const parts=[]
 g.updateMatrixWorld()
 g.traverse(o=>{
   if(!o.isMesh)return
   const geo=o.geometry.index?o.geometry.toNonIndexed():new T.BufferGeometry().copy(o.geometry)
   geo.applyMatrix4(o.matrixWorld)
   const colors=new Float32Array(geo.attributes.position.count*3)
   for(let i=0;i<colors.length;i+=3)o.material.color.toArray(colors,i)
   geo.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geo)
 })
 return mergeGeometries(parts)
}

export function shiftProps({root,box,egg,cyl,mesh,group}){
 const layer=group(root),jobs={},hands=[]
 layer.name='Career equipment'
 const toolPaint=new T.MeshStandardMaterial({vertexColors:true})
 const tube=(g,c,x,y,z,r,h,t=r)=>{
   const m=mesh(g,new T.CylinderGeometry(t,r,h,12),c,x,y,z)
   m.rotation.x=half;return m
 }
 function cross(g,x,y,z,c,size){
   box(g,c,x,y,z,size,.31*size,.036)
   box(g,c,x,y,z,.31*size,size,.036)
 }
 function job(role,color,make){
   const tool=new T.Group(),site=group(layer)
   const tip=new T.Vector3(0,.18,.42)
   site.name=role;site.visible=false
   const animate=make(tool,site,tip)
   jobs[role]={site,tip,color,animate,model:handheld(tool)}
 }
 function grip(g,color){
   box(g,ink,0,-.013,0,.136,.4,.15,.025)
   box(g,color,0,-.185,0,.169,.065,.185)
 }
 function scanner(g,color){
   grip(g,color)
   box(g,color,0,.205,.072,.296,.233,.46,.046)
   box(g,ink,0,.21,.301,.252,.161,.063)
   box(g,red,0,.21,.337,.173,.035,.02)
   box(g,ink,0,.214,-.158,.213,.16,.022)
   box(g,mint,0,.215,-.173,.157,.089,.012)
   for(const i of [-1,0,1])box(g,cream,i*.068,.327,-.048,.043,.018,.065)
 }
 function bars(g,y,z){
   box(g,cream,0,y,z,.44,.237,.02)
   for(let i=-5;i<=5;i++)box(g,ink,i*.034,y,z+.014,i%3?.014:.029,.156,.013)
 }
 job('firefighter',sky,(g,s,tip)=>{
   tube(g,red,0,0,.05,.106,.76)
   for(const z of [-.23,.19,.305])tube(g,ink,0,0,z,.132,.066)
   tube(g,gold,0,0,.451,.15,.218,.088)
   tube(g,ink,0,0,.554,.061,.03)
   box(g,steel,0,.154,.14,.088,.16,.052)
   box(g,gold,0,.236,.095,.336,.061,.144)
   tip.set(0,0,.57)
   cyl(s,red,0,.46,0,.427,.87)
   for(const y of [.07,.43,.871])cyl(s,ink,0,y,0,.459,.069)
   for(const i of [-1,1])box(s,gold,i*.157,.632,.418,.099,.321,.042).rotation.z=-.42
   const flames=Array.from({length:6},(_,i)=>{
     const a=i*turn/5,f=group(s,i?.248*Math.sin(a):0,.88,i?.248*Math.cos(a):0)
     cyl(f,i%2?orange:red,0,.44,0,.225,.88,.015).rotation.z=.14
     egg(f,gold,0,.175,0,.209,.346,.209)
     return f
   })
   return (t,p,k)=>flames.forEach((f,i)=>{
     f.scale.y=(i?.86:1.55)*(1-.76*p)*(1+.18*Math.sin(t*13+i*5)-.28*k)
     f.rotation.z=.14*Math.cos(i+t*7)
   })
 })
 job('police',sky,(g,s)=>{
   scanner(g,blue)
   cyl(g,ink,-.113,.45,.161,.031,.31);cyl(g,silver,-.113,.633,.161,.021,.063)
   box(s,ink,0,.19,0,1.04,.34,.698,.05)
   for(const i of [-1,1]){
     box(s,gold,i*.317,.156,.356,.125,.18,.056)
     cyl(s,gold,i*.21,.387,0,.16,.101)
   }
   const lid=group(s,0,.344,-.338)
   box(lid,blue,0,.107,.342,1.05,.21,.693,.043)
   for(let i=-2;i<=2;i++)box(lid,cream,i*.172,.217,.34,.085,.029,.462).rotation.y=.32
   const beacon=group(lid,0,.31,.34)
   for(const i of [-1,1])box(beacon,i<0?red:sky,.161*i,0,0,.314,.133,.16,.031)
   return (t,p,k)=>{lid.rotation.x=-p*1.52;beacon.scale.y=1+.28*Math.sin(t*11)+k}
 })
 job('paramedic',gold,(g,s,tip)=>{
   grip(g,red)
   box(g,cream,0,.231,0,.32,.196,.43,.043)
   box(g,steel,0,.354,0,.364,.072,.49)
   cross(g,0,.221,-.221,red,.146)
   for(const i of [-1,1])box(g,red,i*.158,.237,0,.046,.144,.123)
   tip.set(0,.31,.24)
   box(s,red,0,.087,0,.91,.142,1.35,.048)
   box(s,cream,0,.178,0,.822,.088,1.26)
   const patient=group(s,0,.28,-.075)
   egg(patient,gold,0,.13,-.31,.24)
   for(const i of [-1,1]){
     egg(patient,ink,i*.081,.359,-.353,.027)
     egg(patient,gold,i*.246,.048,.12,.064,.067,.215)
     egg(patient,blue,i*.097,.015,.459,.085,.081,.192)
   }
   egg(patient,blue,0,.061,.124,.189,.128,.281)
   const sign=group(s,.232,.818,.168)
   cross(sign,0,0,0,red,.356)
   const reverse=group(sign);reverse.rotation.y=half;cross(reverse,0,0,0,red,.344)
   return (t,p,k)=>{patient.rotation.x=.39*k;sign.rotation.y=t*2;sign.scale.setScalar(.91+.14*Math.sin(t*6)+.48*k)}
 })
 job('pilot',mint,(g,s,tip)=>{
   box(g,ink,.12,.116,.016,.591,.419,.103,.042)
   box(g,blue,.128,.128,.077,.523,.296,.022)
   const map=group(g,.128,.131,-.045)
   box(map,mint,0,0,-.014,.493,.259,.021)
   for(let i=-1;i<=1;i++)box(map,ink,.103*i,.03*i,-.041,.067,.035,.018)
   tip.set(.119,.141,.083)
   cyl(s,ink,0,.342,0,.21,.669,.132)
   const desk=group(s,0,.843,0)
   desk.rotation.x=-.69
   box(desk,steel,0,0,0,1.028,.617,.249,.06)
   box(desk,ink,-.11,0,.12,.673,.488,.046)
   for(const i of [-1,0,1])box(desk,cream,i*.171-.11,0,.149,.014,.366,.021)
   for(let i=-1;i<=1;i++)egg(desk,i===1?red:gold,.358,i*.15,.151,.055)
   const radar=group(desk,-.111,0,.174)
   box(radar,mint,0,.103,0,.032,.205,.024)
   return (t,p,k)=>{radar.rotation.z=-t*(2+p*3);radar.scale.x=1+k}
 })
 job('builder',gold,(g,s,tip)=>{
   grip(g,orange)
   tube(g,orange,0,.209,.012,.16,.424)
   tube(g,steel,0,.209,.303,.064,.214)
   box(g,ink,0,.002,.205,.114,.231,.383).rotation.x=.33
   for(let i=-1;i<=1;i++)tube(g,ink,0,.209,i*.053-.089,.168,.026)
   tip.set(0,.209,.408)
   for(const i of [-1,1]){
     box(s,wood,i*.43,.651,0,.142,1.242,.32)
     box(s,ink,i*.43,.093,0,.248,.18,.59)
   }
   const boards=Array.from({length:4},(_,i)=>{
     const board=group(s,0,.259+i*.257,.199)
     box(board,i%2?card:gold,0,0,0,1.097,.229,.127)
     for(const sign of [-1,1])tube(board,steel,.434*sign,0,.069,.042,.036)
     return board
   })
   return (t,p,k)=>boards.forEach((b,i)=>{b.scale.x=.08+.92*Math.min(1,Math.max(0,1+3*p-i));b.rotation.z=i===Math.floor(3*p)?k*.15:0})
 })
 job('farmer',sky,(g,s,tip)=>{
   cyl(g,green,0,-.183,.168,.224,.342,.192)
   cyl(g,gold,0,-.31,.168,.231,.058)
   for(const i of [-1,1])box(g,gold,.135*i,.006,.087,.042,.215,.065)
   box(g,gold,0,.098,.087,.31,.048,.067)
   tube(g,green,0,-.153,.488,.06,.47).rotation.x=half-.395
   tube(g,gold,0,-.061,.709,.073,.102,.136).rotation.x=half-.395
   tip.set(0,-.039,.763)
   cyl(s,wood,0,.201,0,.353,.393,.49)
   cyl(s,orange,0,.391,0,.522,.105)
   cyl(s,coal,0,.45,0,.439,.019)
   const plant=group(s,0,.458,0)
   cyl(plant,green,0,.481,0,.051,.994)
   for(let i=0;i<5;i++){
     const a=group(plant,0,.246+i*.165,0)
     a.rotation.y=i*2.39
     egg(a,green,.189,.11,0,.246,.059,.141).rotation.z=.42
     egg(a,red,.244,-.022,0,.164,.143,.164)
     egg(a,mint,.244,.09,0,.077,.046,.081)
   }
   return (t,p,k)=>{plant.scale.setScalar(.34+.68*p+k*.17);plant.rotation.z=.066*Math.cos(t*2)+k*.118}
 })
 job('mechanic',gold,(g,s,tip)=>{
   box(g,red,0,.077,0,.122,.65,.128,.03)
   box(g,silver,0,.362,0,.344,.157,.129)
   for(const i of [-1,1])box(g,silver,i*.138,.473,0,.092,.183,.129).rotation.z=-i*.29
   tube(g,silver,0,-.225,0,.115,.126);tube(g,ink,0,-.225,0,.059,.144)
   tip.set(0,.54,0)
   box(s,ink,0,.209,0,1,.344,.752,.049)
   box(s,steel,0,.538,0,.818,.414,.563)
   box(s,red,0,.791,0,.884,.143,.615,.029)
   for(const i of [-1,0,1])cyl(s,silver,i*.303,.953,0,.093,.198)
   const fan=group(s,0,.48,.41)
   tube(fan,ink,0,0,0,.309,.099)
   for(let i=0;i<3;i++)box(fan,silver,0,0,.079,.087,.516,.064).rotation.z=i*Math.PI/3
   tube(fan,gold,0,0,.124,.099,.11)
   return (t,p,k)=>{fan.rotation.z=t*(.35+6*p)+k*3;s.rotation.z=.044*Math.sin(t*18)*(1-p)}
 })
 job('fisher',sky,(g,s,tip)=>{
   tube(g,wood,0,0,.154,.059,1.37)
   tube(g,blue,0,0,0,.078,.426)
   for(let i=-1;i<=1;i++){
     tube(g,steel,i*.103,0,.932,.038,.268)
     tube(g,silver,i*.103,0,1.092,.075,.148,.002)
   }
   box(g,steel,0,0,.817,.289,.078,.059)
   tip.set(0,0,1.158)
   cyl(s,sky,0,.053,0,.576,.055)
   const fish=group(s)
   egg(fish,blue,0,0,0,.373,.201,.151)
   egg(fish,cream,.048,-.068,0,.315,.142,.144)
   for(const i of [-1,1]){
     egg(fish,orange,-.377,i*.092,0,.138,.075,.044).rotation.z=-i*.649
     egg(fish,ink,.215,.034,i*.129,.038)
     egg(fish,gold,0,0,i*.128,.116,.056,.049)
   }
   return (t,p,k)=>{fish.position.y=.36+.152*Math.sin(t*4)+.48*k;fish.rotation.set(k,t*1.8,.31*Math.cos(t*4))}
 })
 job('criminal',gold,(g,s,tip)=>{
   tube(g,coal,0,0,-.029,.085,.446)
   tube(g,gold,0,0,.169,.094,.069)
   box(g,silver,0,0,.401,.049,.043,.436)
   box(g,silver,0,.04,.606,.049,.111,.048)
   box(g,gold,0,.087,.608,.066,.059,.053)
   tip.set(0,.091,.608)
   box(s,ink,0,.552,0,.985,1.043,.796,.072)
   box(s,gold,0,.415,0,.84,.127,.862)
   const door=group(s,-.461,.56,.403)
   box(door,steel,.461,0,0,.926,.867,.145,.05)
   const dial=group(door,.466,0,.067)
   tube(dial,ink,0,0,0,.271,.11)
   tube(dial,gold,0,0,.061,.203,.082)
   box(dial,coal,0,.135,.119,.052,.098,.044)
   for(let i=0;i<3;i++)box(dial,cream,0,0,.137,.062,.243,.047).rotation.z=i*Math.PI/3
   return (t,p,k)=>{dial.rotation.z=turn*p+k*1.62;door.rotation.y=-Math.max(0,p-.8)*5}
 })
 job('driver',red,(g,s)=>{
   scanner(g,orange)
   for(const i of [-1,1])box(g,ink,i*.149,.2,.073,.02,.074,.24)
   box(s,card,0,.363,0,1.021,.686,.799,.036)
   box(s,wood,0,.363,0,.154,.703,.811)
   bars(s,.373,.409)
   const tag=group(s,0,.735,0)
   box(tag,cream,0,0,0,.59,.031,.328)
   for(const i of [-1,0,1])box(tag,ink,0,.02,i*.073,.403,.012,.034)
   return (t,p,k)=>{tag.position.y=.735+k*.147;tag.rotation.y=k*.264}
 })

 const spray=group(layer),from=new T.Vector3(),to=new T.Vector3(),focus=new T.Vector3()
 const sparks=new T.MeshBasicMaterial()
 const drops=Array.from({length:13},()=>{
   const m=egg(spray,sky,0,0,0,.053)
   m.material=sparks;m.castShadow=false;return m
 })
 for(let i=0;i<4;i++){
   const tool=new T.Mesh(jobs.firefighter.model,toolPaint)
   tool.name='Career tool P'+(i+1)
   tool.castShadow=tool.receiveShadow=true
   layer.add(tool)
   hands.push({tool,grip:{[-1]:new T.Vector3(),1:new T.Vector3()}})
 }
 let station,last
 function hide(){
   for(const h of hands){
     if(h.owner?.gearHands===h.grip)h.owner.gearHands=null
     h.owner=null;h.tool.visible=false
   }
   if(station)station.visible=false
   station=null;layer.visible=spray.visible=false
 }
 // Arc between the actual nozzle and the objective. Dry tools throw
 // chips at the impact point instead of projecting a stream.
 function flash(tool,job,role,age){
   spray.visible=true;sparks.color.setHex(job.color)
   from.copy(job.tip).applyQuaternion(tool.quaternion).add(tool.position)
   const water=role==='firefighter'||role==='farmer'
   const scan=role==='police'||role==='driver'||role==='pilot'
   const zap=role==='paramedic'
   for(let i=0;i<drops.length;i++){
     const m=drops[i],u=(age*2.7+i/drops.length)%1
     const a=i*2.4,r=Math.sin(age*Math.PI)
     if(water||scan||zap||role==='fisher'){
       m.position.lerpVectors(from,to,u)
       if(water)m.position.y+=1.46*u*(1-u)+.073*Math.sin(a)
       else if(scan)m.position.x+=u*(age-.5)*.81
       else if(zap)m.position.y+=.117*Math.sin(a+age*59)
       m.scale.setScalar((scan?.034:.064)*r)
     }else{
       m.position.copy(to)
       m.position.x+=Math.cos(a)*age*.89
       m.position.z+=Math.sin(a)*age*.89
       m.position.y+=age*(1.9+i*.12-age*3.1)
       m.scale.set(.04*r,.113*r,.04*r);m.rotation.z=a
     }
   }
 }
 function reset(){hide();last=null}
 function pose(players,s){
   if(layer.visible)hide()
   if(!s?.target){last=null;return}
   // One-tap tasks change the route immediately. Finish the scan or
   // strike at the previous stop before drawing the next station.
   if(last&&s.stage!==last.stage&&s.flash>.28&&s.actor){
     last.actor=s.actor;last.flash=(s.flash-.28)*.55/.27;s=last
   }else if(!s.train&&s.work){
     if(!last||last.stage!==s.stage)last={stage:s.stage,role:s.role,target:s.target,step:s.step,progress:1}
   }else{
     last=null
     if(!s.train)return
   }
   const {role,target}=s,job=jobs[role]
   if(!job)return
   layer.visible=true
   const age=1-Math.min(.55,Math.max(0,s.flash||0))/.55
   const k=Math.sin(age*Math.PI),t=performance.now()*.001
   focus.set(target.x,target.y??1,target.z)
   to.copy(s.aim||focus)
   if(!s.train){
     station=job.site;station.visible=true
     station.position.set(target.x,s.step?.water?.09:focus.y-.945,target.z)
     to.y=station.position.y+(role==='firefighter'?1.23:role==='farmer'?.92:.59)
     job.animate(t,s.progress||0,k)
   }
   for(const p of players){
     if(s.carrier===p||p.disabled||p.holder||p.captive||p.citizen||p.haul||p.moving||p.fishing||p.attack||p.stagger||
        p.gearHands||p.weapon||p.spent||p.limbs.some(l=>l.item||l.reach)||focus.distanceToSquared(p.pos)>36)continue
     const h=hands[p.slot],{tool,grip}=h
     const acting=s.actor===p&&age<1
     const thrust=acting?k:0
     h.owner=p;p.gearHands=grip
     const support=role==='firefighter'||role==='fisher'
     grip[-1].set(support?-.17:-.335,.072+.075*thrust,.442+(support?.07:.214)*thrust)
     if(support)grip[1].set(-.043,.04+.075*thrust,.707+.07*thrust)
     else if(role==='pilot')grip[1].set(.058,.071,.445+.214*thrust)
     else grip[1].set(.41,-.185,.144)
     tool.visible=true;tool.geometry=job.model
     tool.position.copy(grip[-1]).applyQuaternion(p.core.quaternion).add(p.pos)
     if(acting)tool.lookAt(to)
     else tool.rotation.set(.078,p.face+(support?.418:0),0,'YXZ')
     if(role==='mechanic')tool.rotateX(.64+.82*thrust)
     if(role==='criminal')tool.rotateZ(2.2*thrust)
     if(role==='farmer')tool.rotateX(.51*thrust)
     if(acting)flash(tool,job,role,age)
   }
 }
 reset()
 return {pose,reset}
}
