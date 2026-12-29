import * as T from 'three'

// Each itinerary follows the pavements from a real front door to a shop,
// then to work. The evening commute follows the same route in reverse.
const market=[-21.6,-5.04],tailor=[9,12.76],west=[-29.1,-4.32],east=[29.1,-4.32]
const crossNorth=[-1.6,-4.47],crossSouth=[-1.6,4.35]
const westRoute=x=>[[x,-26],[x,-24.76],[-30.9,-24.76],[-30.9,-11.2],west,market]
const eastRoute=x=>[[x,-26],[x,-24.76],[25,-24.76],[25,-17.4],[29.1,-16],east,[1.6,-4.47],[1.6,4.35],[1.6,13.6],tailor]
const toBeach=[[17,14.4],[22,14.4]]
const routes=[
 ['Surf club',[[40,11.1],[40,13.45],[26,13.45],tailor,[22.8,14.6],[18,12.67]]],
 ['Harbor',[[40,11.1],[40,13.45],[36.3,13.45],[36.3,4.34],[29,4.34],[29,13.42],tailor,...toBeach,[23,26]]],
 ['Market',[[-19.4,11.55],[-19.4,13.48],[-2,13.48],crossSouth,crossNorth,market,[-18,-4.4],[-18,-8.25]]],
 ['Garage',[[24,-26],[24,-24.76],[25,-24.76],[25,-17.4],[29.1,-16],east,[2,-4.45],[2,4.35],[2,13.6],tailor,[2.8,14.2],[2.8,4.35],[2.8,-4.45],[18,-4.45],[18,-8.98]]],
 ['Harbor',[...westRoute(-24),[-3,-4.47],crossNorth,crossSouth,[-2,14.4],[-21,14.4],[-21,25]]],
 ['Rescue',[...westRoute(-24),[-17,-4.49],[-1.3,-4.49],[-1.3,-9.6]]],
 ['Market',[...westRoute(0),[-15,-4.5],[-14.6,-5.1]]],
 ['Rescue',[...westRoute(0),[-14,-4.26],[1.24,-4.26],[1.24,-9.86]]],
 ['Surf club',[...eastRoute(0),[14.9,14.44],[16.4,12.9]]],
 ['Harbor',[...eastRoute(24),[16,14.13],[25,14.13],[24.6,22.72]]],
 ['Garage',[[-19.4,11.55],[-19.4,13.48],[-2,13.48],crossSouth,crossNorth,market,[-3,-4.56],[16.4,-4.35],[16.4,-7.77]]]
]
const duties={Garage:'Repairing',Market:'Sorting fruit',Rescue:'On duty',Harbor:'Loading', 'Surf club':'Waxing board'}
const blue=0x203758,gold=0xffc833,white=0xfff7dc,red=0xf95a44

// A small, shared set of sign textures. Only nearby players see the cues.
export function labels(){
 const materials=new Map()
 return title=>{
   if(!materials.has(title)){
     const canvas=document.createElement('canvas')
     canvas.width=256;canvas.height=72
     const c=canvas.getContext('2d')
     c.fillStyle='#153554';c.beginPath();c.roundRect(3,3,250,66,30);c.fill()
     c.strokeStyle='#ffefbc';c.lineWidth=4;c.stroke()
     c.font='900 34px sans-serif';c.textAlign='center';c.fillStyle='#fff9dc'
     c.fillText(title,128,48,214)
     const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
     materials.set(title,new T.SpriteMaterial({map,depthWrite:false}))
   }
   return materials.get(title)
 }
}
// Reject distant lanes before measuring exact clearance at a threshold.
export function within(x,z,v,r){
 const dx=x-v.x,dz=z-v.z
 return Math.abs(dx)<r&&Math.abs(dz)<r&&Math.hypot(dx,dz)<r
}
// Check the vehicle's actual width. A bus passing parallel to the
// pavement must not immobilize everyone within half its length.
function inLane(car,x,z){
 if(car.active===false||!car.part.hp)return false
 const {position,quaternion:q}=car.b
 const dx=x-position.x,dz=z-position.z
 if(Math.abs(dx)>4||Math.abs(dz)>4)return false
 const fx=2*(q.x*q.z+q.w*q.y),fz=1-2*(q.x*q.x+q.y*q.y)
 return Math.abs(dx*fx+dz*fz)<car.len*.5+.47&&Math.abs(dx*fz-dz*fx)<1.29
}
export function routines({people,walker,doors,group,box,egg,bake,site,traffic}){
 const label=labels()
 let shoppers=0,stalls=0
 for(const [i,[job,path]] of routes.entries()){
   const points=path.slice()
   const [x,z]=points[0],door=doors.find(d=>d.x===x&&Math.abs(d.z-z)<.1)
   // Distinct browsing spots keep neighbors from stacking at a counter.
   points[0]=[x,z+.91]
   // Roommates arrive via the same door and take separate places at home.
   const seats=routes.filter(([,r])=>r[0][0]===x&&r[0][1]===z)
   const spot=seats.findIndex(([,r])=>r===path)-(seats.length-1)/2
   points.unshift([x+spot*1.36,z-2.61])
   const shop=points.findIndex(p=>p===market||p===tailor)
   points[shop]=points[shop]===market?[-21.74+stalls++*1.25,-5.04]:[6.9+shoppers++*1.09,12.76]
   walker(points,i)
   const w=people[i],bag=group(w.g),tool=group(w.g)
   box(bag,gold,0,0,0,.37,.31,.25,.04)
   for(const s of [-1,1])box(bag,blue,.12*s,.18,0,.036,.14,.037)
   box(bag,blue,0,.26,0,.27,.036,.037)
   box(bag,red,0,0,.13,.21,.08,.011)
   bake(bag)
   if(job==='Garage'){
     box(tool,blue,0,.13,0,.075,.46,.085)
     box(tool,0xa9dce6,0,.4,0,.38,.16,.14,.04)
   }else if(job==='Rescue'){
     box(tool,white,0,0,0,.52,.33,.24,.055)
     box(tool,red,0,0,.13,.07,.224,.02)
     box(tool,red,0,0,.13,.21,.07,.02)
   }else if(job==='Surf club'){
     egg(tool,0x04b8ab,0,.24,0,.19,.7,.09)
     box(tool,white,0,.24,.075,.061,1,.026)
   }else{
     box(tool,0xba642f,0,0,0,.58,.35,.4,.031)
     box(tool,gold,0,0,0,.12,.362,.412)
     if(job==='Market')for(const s of [-1,0,1])egg(tool,s?red:0x98d344,s*.17,.187,0,.1)
   }
   bake(tool)
   const sign=new T.Sprite(label(duties[job]))
   sign.scale.set(1.86,.52,1);sign.position.y=2.13;w.g.add(sign)
   const book=group(w.g)
   for(const s of [-1,1]){
     box(book,i%2?red:blue,.144*s,0,0,.29,.26,.055).rotation.y=-s*.32
     box(book,white,.144*s,.01,-.035,.25,.23,.036).rotation.y=-s*.32
   }
   bake(book)
   Object.assign(w,{job,door,shop,bag,tool,sign,book,spot})
 }
 function reset(){
   for(const w of people){
     // Lunch begins with two residents out buying food, others on duty.
     const start=w.points.length-2
     const [x,z]=w.points[start]
     w.g.position.set(x,0,z);w.g.visible=true
     w.sign.visible=w.book.visible=w.bag.visible=w.tool.visible=false
     Object.assign(w,{fright:0,next:start,wait:w.i*.145,phase:0,activity:'Walking',opened:false,met:false,wave:0})
   }
 }
 function update(players,dt,time,signals){
   const hour=(12+time/20)%24
   for(const w of people){
     const {g,points,legs,arms,i,door,tool,bag,sign}=w,v=g.position
     w.book.visible=false
     if(w.custody||w.injured||w.carriedBy){
       sign.visible=tool.visible=bag.visible=false
       continue
     }
     const morning=6.1+(i%4)*.43,evening=18.45+(i%5)*.49
     const shopping=i===2||i===8?11.8:15.1+(i%4)*.4
     const home=hour<morning||hour>=evening
     const lunch=shopping<12&&hour<13
     const buying=!home&&hour>=shopping&&(lunch||hour>=15.1)
     const goal=home?0:buying?w.shop:points.length-1
     const [x,z]=points[w.next],d=Math.hypot(x-v.x,z-v.z)
     const at=w.next===goal&&d<.07
     let moving=false
     const nearby=players.find(p=>Math.abs(p.pos.y-1)<2&&within(v.x,v.z,p.pos,1.8))
     const attitude=nearby&&w.relation?.(nearby)
     if(!w.met&&nearby)w.wave=attitude==='Friend'?1.65:1.2
     w.met=!!nearby
     w.wave=Math.max(0,w.wave-dt)
     const greeting=w.wave&&nearby
     // Open the door only for the threshold step, and leave an already
     // open door alone. The regular door safety check protects players.
     const entering=w.next===0&&!at,leaving=w.next===1&&goal!==0
     const threshold=(entering||leaving)&&d>=.07&&door?.part.hp
     if(threshold&&!door.open){door.open=true;w.opened=true}
     if(w.opened&&!threshold){door.open=false;w.opened=false}
     const pace=(1.44+.18*(i%4))*dt
     w.wait=Math.max(0,w.wait-dt)
     if(w.fright>0){
       w.fright=Math.max(0,w.fright-dt)
       const a=v.x+w.fleeX*dt*3.1,b=v.z+w.fleeZ*dt*3.1
       if(site.at(a,b)?.hp&&!site.occupied(a,b)){v.x=a;v.z=b}
       w.phase+=dt*15;g.rotation.y=Math.atan2(w.fleeX,w.fleeZ)
     }else if(greeting)g.rotation.y=Math.atan2(greeting.pos.x-v.x,greeting.pos.z-v.z)
     else if(at)g.rotation.y=home?0:Math.PI
     else if(!w.wait){
       if(d<.07)w.next+=Math.sign(goal-w.next)
       else{
         const dx=(x-v.x)/d,dz=(z-v.z)/d
         const crossing=Math.abs(v.x)<3.2&&Math.abs(v.z)>4&&v.z*z<0?signals.harbor:
           Math.abs(v.x-25)<1.9&&(v.z< -24.21&&z> -18||v.z> -17.9&&z< -24)?signals.north:null
         const reach=Math.min(d,1)
         const blocked=threshold&&door.offset<1.55||crossing&&!crossing.walk||
           traffic.some(car=>inLane(car,v.x+dx*reach,v.z+dz*reach))
         g.rotation.y=Math.atan2(dx,dz)
         if(!blocked&&site.at(v.x+dx*Math.min(d,.48),v.z+dz*Math.min(d,.48))?.hp){
           const step=Math.min(d,pace)
           v.x+=dx*step;v.z+=dz*step;w.phase+=step*5.7;moving=true
         }
       }
     }
     w.activity=w.fright?'Help!':home?at?'At home':'Going home':buying?at?'Shopping':'To shop':at?duties[w.job]:'To work'
     const inside=home&&at&&!w.fright
     g.visible=!!site.at(v.x,v.z)?.hp
     if(!g.visible)continue
     const wave=greeting&&!w.fright&&attitude!=='Rival'
     const swing=w.fright?Math.sin(w.phase)*.83:moving?Math.sin(w.phase)*.5:0
     const beat=Math.sin(time*3.7+i)
     v.y=.05+Math.abs(swing)*.08
     if(legs[0].rotation.x!==swing)legs[0].rotation.x=swing
     if(legs[1].rotation.x!==-swing)legs[1].rotation.x=-swing
     let left=-swing,right=swing
     let leftZ=w.fright?-2.5:-.1,rightZ=w.fright?2.5:wave?2.3+Math.sin(time*8)*.21:.1
     bag.visible=!w.fright&&(buying&&at||home)
     if(bag.visible){
       const browse=buying&&at
       left=browse?-.92+beat*.34:-.35-swing*.7
       bag.position.set(-.37,browse?.56+.11*beat:.34,.17-Math.sin(left)*.29)
     }
     tool.visible=!w.fright&&!wave&&!home&&!buying&&at
     if(tool.visible){
       const hammer=w.job==='Garage',board=w.job==='Surf club'
       const lift=w.job==='Harbor'?Math.sin(time*1.95+i):beat
       left=-1.24-(hammer?.74:.38)*lift
       right=hammer?-.25:board?-1.26+.73*beat:left
       tool.position.set(hammer?-.3:0,.74+(board?0:.16)*lift,.47)
       tool.rotation.x=hammer?.82+beat*.79:.15*beat
       g.rotation.y+=Math.sin(time*1.95+i)*(w.job==='Harbor'?.69:.16)
     }
     if(inside){
       bag.visible=false
       if(!greeting){
         g.rotation.y=-w.spot*.75+.1*beat
         w.book.visible=true
         w.book.position.set(0,.82+.025*beat,.379)
         w.book.rotation.x=.52-.08*beat
         left=right=-1.24-.08*beat
       }
     }
     if(greeting&&attitude==='Rival'){
       left=right=-1.32
       leftZ=.62;rightZ=-.62
       g.rotation.y+=.36*beat
     }
     // Each Euler write rebuilds the quaternion. Apply the final pose once.
     arms[0].rotation.set(left,arms[0].rotation.y,leftZ)
     arms[1].rotation.set(right,arms[1].rotation.y,rightZ)
     sign.visible=players.some(p=>within(v.x,v.z,p.pos,7))
     if(sign.visible){
       const cue=w.fright?'Help!':greeting?attitude==='Rival'?'Back off':attitude==='Friend'?'Hi, friend!':'Hello!':w.activity
       sign.material=label(w.name?w.name+' · '+cue:cue)
       sign.scale.x=2.49
     }
   }
 }
 return {reset,update}
}
