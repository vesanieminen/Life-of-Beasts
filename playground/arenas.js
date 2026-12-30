import * as C from 'cannon-es'
import {skyRoute} from './clouds.js'
import {registerBattles} from './battles.js'

// Each formation describes one corner (x, z, deck height). z=0 means
// four cardinal points. A duel always gets opposite points, even at height.
function formation([x,z,h=0],count){
 const spots=(z?[[x,z],[-x,-z],[x,-z],[-x,z]]:[[x,0],[-x,0],[0,x],[0,-x]])
   .map(([x,z])=>({x,z,h}))
 if(count===2){
   const first=Math.floor(Math.random()*4)
   return [spots[first],spots[first^1]]
 }
 for(let i=3;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[spots[i],spots[j]]=[spots[j],spots[i]]
 }
 return spots.slice(0,count)
}
// Draw without replacement. Prevent a repeat at a shuffle boundary too.
export function nextArena(match,count,firstNew){
 if(match.level>0)return match.level
 if(match.level===-2)return firstNew+match.round%(count-firstNew+1)
 const bag=match.bag ??= []
 if(!bag.length){
   for(let id=1;id<=count;id++)bag.push(id)
   for(let i=bag.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[bag[i],bag[j]]=[bag[j],bag[i]]
   }
   if(count>1&&bag.at(-1)===match.id){
     const j=Math.floor(Math.random()*(count-1))
     ;[bag[count-1],bag[j]]=[bag[j],bag[count-1]]
   }
 }
 return bag.pop()
}

// Integrate the speed ramp and cap it for unlimited rounds.
const up=new C.Vec3(0,1,0)
function sweep(g,b,initial,t){
 const time=Math.min(65,t),accel=Math.sign(initial)*.027
 const speed=initial+time*accel
 const angle=time*(initial+speed)/2+(t-time)*speed
 g.rotation.y=angle
 b.quaternion.setFromAxisAngle(up,angle)
 b.angularVelocity.y=speed;b.aabbNeedsUpdate=true
}

export function createArenas({world,scene,group,body,box,cyl,egg}){
 const maps=[{name:'Practice Pier'}]
 function register(name,tip,starts,build,options={}){
   maps.push({name,tip,starts,build,...options})
 }
 const ivory=0xfff4ce,navy=0x203759,yellow=0xffce36
 function arena(config){
   const root=group(scene),bodies=[],updates=[],tiles=[],pieces=[]
   root.visible=false
   function solid(x,y,z,w,h,d,g,material='metal',hp=5){
     const b=body(0,x,y,z,w,h,d)
     bodies.push(b);world.removeBody(b)
     if(!g)throw Error('Missing arena mesh in '+config.name)
     if(!g.piece){
       g.piece={g,material,hp,max:hp,bodies:[],extras:[]}
       pieces.push(g.piece)
     }
     b.piece=g.piece;b.piece.bodies.push(b)
     return b
   }
   function tile(x,z,w,d,color,height=0,whole=false){
     // Large decks have individually removable panels. Keep physics flush,
     // with hairline visual gaps so the seams cannot catch a foot.
     if(!whole&&(w>8||d>8)){
       const cols=Math.ceil(w/4.5),rows=Math.ceil(d/4.5)
       for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
         const px=x-w/2+w/cols*(i+.5),pz=z-d/2+d/rows*(j+.5)
         const t=tile(px,pz,w/cols,d/rows,color,height,'panel')
         for(const side of [-1,1]){
           if(i===(side<0?0:cols-1))box(t.g,ivory,side*(t.w/2-.17),.005,0,.06,.012,t.d-.074)
           if(j===(side<0?0:rows-1))box(t.g,ivory,0,.005,side*(t.d/2-.17),t.w-.074,.012,.06)
         }
       }
       return
     }
     const g=group(root,x,height,z)
     const mat=config.ice?'ice':config.wood?'wood':'stone'
     const b=solid(x,height-.35,z,w,.7,d,g,mat,mat==='ice'?3:whole==='panel'?4:6)
     const t={g,b,w,d,color}
     tiles.push(t);g.piece.floor=t
     const panel=whole==='panel'
     box(g,navy,0,-.45,0,w,.53,d,panel?0:.12)
     box(g,color,0,-.13,0,w-(panel?.042:0),.26,d-(panel?.042:0),panel?0:.09)
     if(!panel)for(const s of [-1,1]){
       box(g,ivory,0,.005,s*(d/2-.17),w-.3,.012,.06)
       box(g,ivory,s*(w/2-.17),.005,0,.06,.012,d-.3)
       for(const t of [-1,1])cyl(g,yellow,s*(w/2-.32),.01,t*(d/2-.32),.083,.026)
     }
     return t
   }
   return {root,solid,tile,updates,tiles,bodies,pieces,triggers:[]}
 }
 // Match painted markings to the panel below. They leave with that panel.
 function finish(a){
   for(const g of a.root.children){
     if(g.piece)continue
     const {x,y,z}=g.position
     const deck=a.tiles.find(t=>Math.abs(t.g.position.y-y)<.12&&
       Math.abs(t.g.position.x-x)<=t.w/2+.001&&Math.abs(t.g.position.z-z)<=t.d/2+.001)
     if(deck)deck.g.piece.extras.push(g)
   }
   // A fixture loses its footing when its supporting panel gives way.
   // The moving cars cross panels and can be smashed separately.
   for(const piece of a.pieces){
     const base=piece.bodies[0]
     if(piece.floor||piece.vehicle)continue
     const {x,y,z}=base.position,bottom=y-base.shapes[0].halfExtents.y
     const t=a.tiles.find(({g,w,d})=>Math.abs(g.position.x-x)<=w/2&&Math.abs(g.position.z-z)<=d/2&&
       Math.abs(g.position.y-bottom)<.38)
     if(t)(t.g.piece.fixtures??=[]).push(base)
   }
   const radius=4.5+Math.max(...a.tiles.map(t=>Math.hypot(Math.abs(t.g.position.x)+t.w/2,Math.abs(t.g.position.z)+t.d/2)))
   const elevation=(x,z)=>{
     let dist=Infinity,h=0
     for(const t of a.tiles){
       const r=Math.hypot(Math.max(0,Math.abs(x-t.g.position.x)-t.w/2),Math.max(0,Math.abs(z-t.g.position.z)-t.d/2))
       if(r<dist){dist=r;h=t.g.position.y}
     }
     return h+2.15
   }
   a.clouds=skyRoute(a.root,a.solid,radius,elevation,8*Math.max(1,Math.round(radius*Math.PI/34)))
   for(const t of a.clouds)t.g.piece.floor=t
 }
 register('Beacon Spin','Jump the accelerating sweeper. Watch for cargo from above.',
   [[5.7,5.7],[6.5,4.6],[6.8,6.8]],({root,solid,tile,updates})=>{
   tile(0,0,16,16,0x276aaa)
   for(let i=0;i<40;i++){
     const a=i*Math.PI/20
     box(root,yellow,7*Math.sin(a),.019,7*Math.cos(a),.69,.02,.15).rotation.y=a
   }
   const rotor=group(root,0,.47,0),bar=solid(0,.47,0,13,.62,.56,rotor)
   bar.type=C.Body.KINEMATIC;bar.updateMassProperties()
   box(rotor,0xff5634,0,0,0,13,.62,.56,.14)
   for(let i=-6;i<=6;i++)box(rotor,ivory,i,0,0,.32,.635,.575,.07)
   const hub=group(root)
   cyl(hub,navy,0,.54,0,.66,1.08);egg(hub,yellow,0,1.09,0,.48,.32,.48)
   solid(0,.54,0,1,1.08,1,hub)
   updates.push(t=>sweep(rotor,bar,.72,t))
 },{drops:[[3.7,3.7],[5.4,1.6],[1.65,5.4],[3.1,1.9]]})
 register('Reef Crossing','Leap between coral banks and the raised center island.',
   [[6.1,2.9],[5.6,5.7,.85],[6.65,6.05,.85]],({root,tile,solid})=>{
   tile(0,0,5.6,5.6,0xffaa34,.67)
   for(const s of [-1,1]){
     tile(s*6.1,0,4.65,14.6,0x0ca7a7)
     tile(0,s*5.9,4.9,2.8,0xff6558,.22)
     for(const t of [-1,1]){
       tile(s*6.1,t*5.85,3.3,2.8,0x20d2b6,.85)
       const buoy=group(root,s*9.6,0,t*7.3)
       solid(s*9.6,.08,t*7.3,1.12,1.2,1.12,buoy).piece.small=true
       cyl(buoy,0xed5342,0,-.25,0,.68,1.6,.32)
       cyl(buoy,ivory,0,.15,0,.45,.3)
       egg(buoy,yellow,0,.65,0,.22)
     }
   }
 },{drops:[[6,2.3],[6.4,5.8,.85],[0,0,.67]]})
 register('Breakaway Bay','Leave flashing panels before they sink. The center stays.',
   [[3.45,3.45],[6.9,3.45],[3.45,6.9],[6.9,0]],({tile,updates})=>{
   const order=[0,24,4,20,2,22,10,14,1,23,5,19,3,21,9,15,6,18,8,16,7,17,11,13]
   for(let i=0;i<25;i++){
     const {g,b}=tile((i%5-2)*3.45,(Math.floor(i/5)-2)*3.45,3.4,3.4,i%2?0x8462cc:0xb47cdf)
     const top=g.children[1],safe=top.material
     const warning=safe.clone();warning.color.setHex(0xff4029)
     const at=i===12?Infinity:5+order.indexOf(i)*1.6
     updates.push(t=>{
       top.material=t>at-2&&Math.sin(t*17)>0?warning:safe
       g.position.y=-Math.min(8,Math.max(0,t-at)**2*8)
       b.position.y=g.position.y-.35;b.aabbNeedsUpdate=true
     })
   }
 })
 // Large arenas share a 12 m starting square. All routes have a return
 // landing within one running double jump. Phase offsets stagger hazards.
 function moving(a,x,z,w,d,color,h,axis,amplitude,frequency,phase){
   const {b,g}=a.tile(x,z,w,d,color,h,true)
   b.type=C.Body.KINEMATIC;b.updateMassProperties()
   const start=g.position[axis]
   a.updates.push(t=>{
     const angle=t*frequency+phase
     g.position[axis]=start+amplitude*Math.sin(angle)
     b.position[axis]=g.position[axis]-(axis==='y'?.35:0)
     b.velocity[axis]=amplitude*frequency*Math.cos(angle)
     b.aabbNeedsUpdate=true
   })
   return g
 }
 function rotor(a,x,z,h,len,speed){
   const g=group(a.root,x,h+.55,z),b=a.solid(x,h+.55,z,len,.55,.49,g)
   b.type=C.Body.KINEMATIC;b.updateMassProperties()
   box(g,0xff4631,0,0,0,len,.55,.49,.09)
   for(let i=-len/2+.5;i<len/2;i++)box(g,ivory,i,0,0,.26,.56,.51)
   cyl(g,yellow,0,.15,0,.58,.84)
   a.updates.push(t=>sweep(g,b,speed,t))
 }
 function roof(a,x,z,w,d,h,color){
   const {g}=a.tile(x,z,w,d,color,h,true)
   box(g,navy,0,-(h+1)/2,0,w-.64,h+.75,d-.64)
   a.solid(x,(h-1)/2,z,w-.6,h+.7,d-.6,g)
   for(const s of [-1,1]){
     box(g,0xffb039,0,-.84,s*(d/2-.28),w-.85,.26,.07)
     box(g,0xffb039,s*(w/2-.28),-.84,0,.07,.26,d-.85)
     for(const u of [-1,1])box(g,0xb53539,s*(w/2-.49),-(h+1)/2,u*(d/2-.49),.42,h+.86,.42)
   }
   for(let i=1;i<w;i++)box(g,0x203759,i-w/2,.016,0,.033,.014,d-.56)
 }
 // Lantern Heights: linked temple roofs, narrow ridge bridges and high gates.
 register('Lantern Heights','Fight across temple roofs, narrow bridges and lifts.',
   [[4,3.8],[10,12.7,3.8],[18,18,6],[11,5,2.7]],a=>{
   const red=0xc33c42,jade=0x187d83
   roof(a,0,0,12,12,0,jade)
   for(const s of [-1,1]){
     roof(a,s*10,0,6,6,1.55,red)
     roof(a,0,s*11,7,7,2.1,red)
     roof(a,s*18,0,7,8,4,jade)
     roof(a,0,s*19,8,6,4.4,jade)
     for(const u of [-1,1]){
       roof(a,s*11,u*11,8,8,3.8,jade)
       roof(a,s*18,u*18,7,7,6,red)
       a.tile(s*5.25,u*11,3.4,1.8,0xda8b51,2.9)
       a.tile(s*11,u*5,1.9,4,0xda8b51,2.7)
       moving(a,s*18,u*9,3.6,4.2,yellow,3.9,'y',1.55,1,s*u)
       a.tile(s*9,u*18,7,2.25,0xda8b51,5.1)
       const gate=group(a.root,s*11,3.8,u*11)
       for(const j of [-1,1]){
         cyl(gate,red,j*2.35,1.88,0,.21,3.76)
         a.solid(s*11+j*2.35,5.68,u*11,.43,3.76,.43,gate,'wood')
         cyl(gate,yellow,j*1.67,2.95,0,.3,.64)
         cyl(gate,navy,j*1.67,2.6,0,.22,.11)
       }
       box(gate,red,0,3.45,0,6,.24,.46)
       box(gate,navy,0,3.9,0,6.6,.38,.77,.1)
       a.solid(s*11,7.53,u*11,6.5,.7,.76,gate)
     }
   }
 },{xl:true,stock:true})
 // Tidal Works: four spinning ship decks and shuttles along the outside.
 register('Tidal Works','Dodge four turbines and ride shuttles along the edge.',
   [[4.3,4.3],[7.6,7.6,1.4],[16.4,16.4,1.4],[19,14,1.1]],a=>{
   a.tile(0,0,12,12,0x167fa5)
   for(const s of [-1,1]){
     a.tile(s*11,0,8,3,0xe68b3b,.7)
     a.tile(0,s*11,3,8,0xe68b3b,.7)
     moving(a,s*19,0,5,6,yellow,1,'z',6,.79,s)
     moving(a,0,s*19,6,5,yellow,1,'x',6,.79,-s)
     for(const u of [-1,1]){
       const x=12*s,z=12*u
       a.tile(x,z,11,11,0x116c95,1.4)
       rotor(a,x,z,1.4,10,s*u*1.16)
       a.tile(x,u*4,2.4,4,0x19bca6,1)
       a.tile(s*4,z,4,2.4,0x19bca6,1)
       a.tile(s*19,u*14,3,7,0xf26a38,1.1)
       a.tile(s*14,u*19,7,3,0xf26a38,1.1)
       // Industrial gantry outside each corner.
       const crane=group(a.root,s*21,0,u*21)
       a.solid(s*21,4,u*21,1.3,10,1.3,crane)
       box(crane,yellow,0,4,0,1.3,10,1.3)
       for(let j=0;j<7;j++)box(crane,navy,0,j*1.36,0,1.38,.22,1.38)
       box(crane,yellow,-s*3,9,0,11,.75,1.25)
       box(crane,navy,0,9.95,0,2.1,1.4,2)
       box(crane,0x83eaff,0,10,0,2.15,.85,2.05)
       cyl(crane,navy,-s*7,7.25,0,.06,3.6)
       egg(crane,0xe94833,-s*7,5.5,0,.39)
     }
   }
 },{xl:true,stock:true})
 // Cloud Citadel: outer ring, suspended courts and a central lift.
 register('Cloud Citadel','Use the center lift to reach the outer courts.',
   [[3.35,3.35],[6,6,1.3],[11,11,3.55],[19,11,5.25],[19,0,5.25]],a=>{
   const purple=0x7051bc,pink=0xe24b89
   a.tile(0,0,12,12,purple)
   // The lift bottoms out flush with the purple deck. Keep the paint
   // just above it while preserving the original travel and collision.
   const lift=moving(a,0,0,4,4,yellow,2.93,'y',2.93,.62,-Math.PI/2)
   for(const part of lift.children)part.position.y+=.018
   for(const s of [-1,1]){
     a.tile(0,s*19,13,5,pink,5.25)
     a.tile(s*19,0,5,13,pink,5.25)
     a.tile(s*10,0,5,6,0x269dd2,2)
     a.tile(0,s*10,6,5,0x269dd2,2)
     for(const u of [-1,1]){
       a.tile(s*6,u*6,4,4,0x18b6ab,1.3)
       a.tile(s*11,u*11,6,6,purple,3.55)
       a.tile(s*6,u*11,3,2,pink,2.75)
       a.tile(s*11,u*6,2,3,pink,2.75)
       moving(a,s*15,u*10,2,4,ivory,4.2,'y',1.6,.87,s*u)
       a.tile(s*19,u*11,5,7,0x269dd2,5.25)
       a.tile(s*11,u*19,7,5,0x269dd2,5.25)
       a.tile(s*19,u*19,6,6,purple,6.55)
       rotor(a,s*19,u*19,6.55,5,s*1.55)
       for(const [x,z] of [[19,11],[11,19],[11,11],[19,19]]){
         const tower=group(a.root,x*s,0,z*u)
         cyl(tower,navy,0,1,0,1.32,4.6)
         cyl(tower,yellow,0,2.5,0,1.4,.32)
         a.tiles.find(t=>t.g.position.x===x*s&&t.g.position.z===z*u).g.piece.extras.push(tower)
       }
     }
   }
 },{xl:true,stock:true})
 const firstNew=maps.length
 registerBattles({register,group,box,cyl,egg,moving,rotor,ivory,navy,yellow})
 // Only construct an arena when selected or previewed.
 function load(id){
   const map=maps[id]
   if(!map.layout){
     const a=arena(map)
     map.build(a)
     finish(a)
     for(const update of a.updates)update(0)
     map.layout=a
   }
   return map.layout
 }
 let active,config
 return {
   maps,firstNew,load,
   get layout(){return active},
   get tiles(){return active?.tiles||[]},
   get current(){return config},
   starts(count){
     const choices=config.starts.length===1?config.starts:config.starts.filter(row=>row!==config.last)
     const row=choices[Math.floor(Math.random()*choices.length)]
     config.last=row
     return formation(row,count)
   },
   use(id){
     if(active){
       active.root.visible=false
       for(const b of active.bodies)if(b.world)world.removeBody(b)
       for(const part of active.pieces){
         part.hp=part.max;part.g.visible=true
         for(const g of part.extras)g.visible=true
       }
     }
     config=typeof id==='string'||id>0?maps[id]:null
     active=config?load(id):null
     if(active){active.root.visible=true;active.bodies.forEach(b=>world.addBody(b));this.step(0)}
   },
   step(t){
     if(!active)return
     for(const {b,g} of active.tiles)b.oldY=g.position.y
     for(const fn of active.updates)fn(t)
     // Use actual change in deck height, including scripted sinking tiles.
     for(const {b,g} of active.tiles)b.descending=t>0&&g.position.y<b.oldY-.00001
   },
   interact(p,fx,sound,t){
     if(!p.disabled&&!p.holder)for(const trigger of active.triggers)trigger(p,fx,sound,t)
   }
 }
}
