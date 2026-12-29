import * as T from 'three'

const ink=0x20344a,gold=0xffb834,cream=0xfff7ce
const yaw=(dx,dz)=>Math.atan2(dx,dz)
const avenues=['Harbor','Cedar','Lake','Willow','Birch','Cherry','Maple']
const lanes=['Market','Quarry','Bay','Station','Grove']

// A single shared painted face per aspect. The sunshades, rims and
// reflective bands are solid, while the lit lenses stay bright at night.
function displays(){
 const cache=new Map()
 return function face(key){
   if(cache.has(key))return cache.get(key)
   const motor=typeof key==='number',plate=typeof key==='string'&&key.startsWith('[')
   const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
   const w=canvas.width=plate?512:128,h=canvas.height=motor?344:128
   if(motor){
     for(const [i,tint] of ['#ff334d','#ffc833','#26ffab'].entries()){
       const y=64+i*108
       c.beginPath();c.arc(64,y,51,0,Math.PI*2);c.fillStyle='#061320';c.fill()
       c.beginPath();c.arc(64,y,43,0,Math.PI*2)
       if(i===key){c.shadowBlur=15;c.shadowColor=tint}
       c.fillStyle=i===key?tint:'#334157';c.fill();c.shadowBlur=0
       c.beginPath();c.arc(64,y,33,3.8,5);c.lineWidth=7
       c.strokeStyle=i===key?'#ffffffb0':'#48556a';c.stroke()
     }
   }else if(plate){
     c.fillStyle='#126a69';c.fillRect(0,0,w,h)
     c.lineWidth=7;c.strokeStyle='#fffeec';c.strokeRect(9,9,w-18,h-18)
     c.fillStyle='#fffeec';c.font='900 72px sans-serif';c.textAlign='center'
     c.fillText(key.slice(1),w/2,89,w-52)
   }else if(key==='STOP'){
     c.beginPath()
     for(let i=0;i<8;i++){
       const a=(i+.5)*Math.PI/4;c.lineTo(64+61*Math.cos(a),64+61*Math.sin(a))
     }
     c.closePath();c.fillStyle='#da2b38';c.fill();c.lineWidth=7;c.strokeStyle='#fff9d8';c.stroke()
     c.fillStyle='white';c.font='900 36px sans-serif';c.textAlign='center';c.fillText('STOP',64,77,102)
   }else if(key!=='off'){
     const walk=key==='walk',tint=walk?'#31ffad':'#ff4652'
     c.strokeStyle=c.fillStyle=tint;c.lineCap='round';c.lineJoin='round'
     if(walk){
       c.beginPath();c.arc(75,21,12,0,Math.PI*2);c.fill()
       c.lineWidth=14;c.beginPath();c.moveTo(70,44);c.lineTo(58,72);c.lineTo(29,109)
       c.moveTo(58,72);c.lineTo(89,109);c.moveTo(27,65);c.lineTo(42,44)
       c.lineTo(69,43);c.lineTo(82,60);c.lineTo(102,61);c.stroke()
     }else{
       c.fillRect(41,57,62,40);c.fillRect(48,89,48,20)
       c.lineWidth=14;c.beginPath()
       for(let i=0;i<4;i++){c.moveTo(48+16*i,62);c.lineTo(48+16*i,[31,17,21,37][i])}
       c.moveTo(51,92);c.lineTo(23,54);c.stroke()
     }
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const m=new T.MeshBasicMaterial({map,alphaTest:.3,side:plate?T.DoubleSide:T.FrontSide})
   cache.set(key,m);return m
 }
}

export function streetSignals({root,site,body,group,box,cyl,bake,block,paint,power,wreck}){
 const junctions=[],face=displays()
 const plane=new T.PlaneGeometry()
 // Excavating the terrain should remove paint and poles just as breaking
 // a harbor pavement does. Only revisit the affected physics patches.
 const land=site.countryside,fixtures=new Map(),previous=land.refreshScenery
 land.refreshScenery=dirty=>{
   previous?.(dirty)
   for(const {part} of dirty)for(const check of fixtures.get(part)||[])check()
 }
 function support(x,z,y,part){
   const base=site.at(x,z)
   if(!base.floor?.terrain){if(!part)paint(base);return}
   if(!fixtures.has(base))fixtures.set(base,[])
   const intact=()=>base.hp&&land.height(x,z)>=y-.13
   if(part){
     part.canSupport=intact
     fixtures.get(base).push(()=>{if(part.hp&&!intact())wreck.hit(part.bodies[0],part.max,part.g.position)})
   }else{
     const extras=[]
     paint({extras})
     const check=()=>{for(const m of extras)m.visible=!!intact()}
     fixtures.get(base).push(check)
     base.extras.push({set visible(on){check()}})
   }
 }
 function panel(g,key,w,h,x,y,z,angle=0){
   const m=new T.Mesh(plane,face(key))
   m.scale.set(w,h,1);m.position.set(x,y,z);m.rotation.y=angle;g.add(m)
   return m
 }
 function pole(j,dx,dz,x,z,stop=false,street){
   const g=group(root),h=stop?2.45:3.88
   g.userData.viewRadius=7
   g.userData.fixedModel=true
   const curb=(x-j.x)*dz-(z-j.z)*dx>0?-1:1,top=h+.59
   cyl(g,ink,0,h*.5,0,.097,h)
   cyl(g,ink,0,.17,0,.23,.34,.15)
   for(let i=0;i<3;i++)cyl(g,gold,0,.5+.28*i,0,.111,.14)
   if(!stop){
     box(g,ink,0,3.15,0,.72,1.8,.46)
     box(g,gold,0,4.05,0,.79,.095,.55)
     for(let i=0;i<3;i++)box(g,ink,0,3.97-i*.54,.32,.66,.058,.26)
     box(g,ink,0,1.775,0,.76,.76,.76)
   }
   if(street){
     box(g,ink,0,h+.22,0,.12,.43,.12)
     box(g,ink,0,top,0,2.1,.56,.091)
   }
   bake(g)
   if(street)for(const s of [-1,1])panel(g,'['+street,2.08,.54,0,top,.055*s,s===1?0:Math.PI)
   if(stop)panel(g,'STOP',1.16,1.16,0,2,.122)
   else{
     const motor=panel(g,-1,.64,1.72,0,3.15,.236)
     const walk=[panel(g,'off',.7,.7,.389*curb,1.775,0,curb*Math.PI/2)]
     if(!j.single)walk.push(panel(g,'off',.7,.7,0,1.775,-.389,Math.PI))
     j.heads.push({motor,walk,axis:dx?'x':'z'})
   }
   g.position.set(x,j.y,z);g.rotation.y=yaw(dx,dz)
   const part=site.add(stop?'stop sign':'signal',body(0,x,j.y+h/2,z,.36,h,.36),g,'metal',4)
   site.support(part);support(x,z,j.y,part);j.parts.push(part)
 }
 function stripes(j,dx,dz){
   if(!block||!paint)return
   for(let i=-4;i<=4;i++){
     const x=j.x+dx*5.5+dz*i*.86,z=j.z+dz*5.5-dx*i*.86
     support(x,z,j.y);block(cream,x,j.y+.062,z,dx?1.69:.445,.015,dz?1.69:.445)
   }
   const x=j.x+dx*6.86+dz*2,z=j.z+dz*6.86-dx*2
   support(x,z,j.y);block(cream,x,j.y+.064,z,dx?.27:3.43,.017,dz?.27:3.43)
   paint(null)
 }
 function crossing(x,z,y,offset,single=false){
   const j={x,z,y,offset,single,parts:[],heads:[],pass:0,walk:false}
   junctions.push(j);return j
 }
 // Original promenade and westbound loop use one traffic phase each.
 // A long red allows a full crossing even for the slowest resident.
 const harbor=crossing(0,0,0,0,true),north=crossing(25,-21,0,7,true)
 pole(harbor,-1,0,-4.1,-3.9,false,'Bay St')
 pole(harbor,1,0,4.1,3.9,false,'Bay St')
 pole(north,1,0,28.85,-17.35,false,'North Row')
 pole(north,-1,0,21.15,-24.58,false,'North Row')
 if(block&&paint){
   for(let i=-3;i<=3;i++){
     paint(site.at(25,-21+i*.84));block(cream,25,.063,-21+i*.84,2.1,.015,.43)
   }
   for(const [x,z] of [[-3.8,-1.7],[28.57,-19.5]]){
     paint(site.at(x,z));block(cream,x,.063,z,.26,.015,2.85)
   }
   paint(null)
 }
 // The two towers share a real crossing between the two lobby entrances.
 const downtown=crossing(68,-62.2,0,13,true)
 pole(downtown,0,-1,71.5,-64.35,false,'Prism Rd')
 pole(downtown,0,1,64.5,-60.05,false,'Prism Rd')

 function grid(d,k){
   return d.zs.map((z,row)=>d.xs.map((x,col)=>{
     const j=crossing(x,z,d.y,(7*col+11*row+3*k)%32)
     const ew=col>0&&col<d.xs.length-1,ns=row>0&&row<d.zs.length-1
     const strip=d.zs.length===2
     // Through streets stay free at minor junctions. The side-street
     // driver must stop and yield even if the sign has been knocked down.
     j.full=ew&&ns||strip&&ew&&col%2===1
     j.major=ew?'x':ns?'z':null
     for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]){
       if(d.zs[row+b]===undefined||d.xs[col+a]===undefined)continue
       const minor=j.major&&(j.major==='x'?b:a)
       const sign=a?avenues[col]+' Ave':lanes[row]+' St'
       if(j.full||minor){
         // The pole is on the driver's right and the pedestrian display
         // faces the opposite curb, alongside the crossing itself.
         pole(j,a,b,x+(a+b)*4.37,z+(b-a)*4.37,!j.full,sign)
         stripes(j,a,b)
       }
     }
     return j
   }))
 }
 function update(t){
   const powerOn=power?.live()!==false
   for(const j of junctions){
     const u=(t+j.offset)%(j.single?20:32)
     const live=powerOn&&j.heads.length>0&&j.parts.every(part=>part.hp)
     j.live=live
     const x=!live?-1:u<(j.single?10:7.5)?2:u<(j.single?11:9)?1:0
     const z=j.single?x:!live?-1:u<10?0:u<17.5?2:u<19?1:0
     j.walk=!live||(j.single?u>=12&&u<15:u>=20&&u<27)
     j.remaining=(j.single?20:32)-u
     const flash=live&&!j.walk&&j.remaining<5&&u%1<.48
     const pedestrian=!live||flash?'off':j.walk?'walk':'wait'
     if(x===j.xLight&&z===j.zLight&&pedestrian===j.pedestrian)continue
     j.xLight=x;j.zLight=z;j.pedestrian=pedestrian
     for(const h of j.heads){
       h.motor.material=face(h.axis==='x'?x:z)
       for(const m of h.walk)m.material=face(pedestrian)
     }
   }
 }
 function reset(){
   for(const j of junctions){j.owner=null;j.pass=0}
   update(0)
 }
 return {grid,update,reset,junctions,harbor,north,downtown}
}
