import * as C from 'cannon-es'
export const titles=['Practice Pier','Beacon Spin','Reef Crossing','Breakaway Bay','Lantern Heights','Tidal Works','Cloud Citadel']
export function createArenas({world,scene,group,body,box,cyl,egg}){
 const sets=[]
 const ivory=0xfff4ce,navy=0x203759,yellow=0xffce36
 function arena(){
   const root=group(scene),bodies=[],updates=[],tiles=[]
   function solid(x,y,z,w,h,d){
     const b=body(0,x,y,z,w,h,d)
     bodies.push(b);world.removeBody(b);return b
   }
   function tile(x,z,w,d,color,height=0){
     const g=group(root,x,height,z),b=solid(x,height-.35,z,w,.7,d)
     tiles.push({g,w,d})
     box(g,navy,0,-.45,0,w,.53,d,.12)
     box(g,color,0,-.13,0,w,.26,d,.09)
     for(const s of [-1,1]){
       box(g,ivory,0,.005,s*(d/2-.17),w-.3,.012,.06)
       box(g,ivory,s*(w/2-.17),.005,0,.06,.012,d-.3)
       for(const t of [-1,1])cyl(g,yellow,s*(w/2-.32),.01,t*(d/2-.32),.083,.026)
     }
     return {g,b}
   }
   root.visible=false
   sets.push({root,bodies,updates,tiles})
   return {root,solid,tile,updates}
 }
 {
   const {root,solid,tile,updates}=arena()
   tile(0,0,13,13,0x276aaa)
   for(let i=0;i<32;i++){
     const a=i*Math.PI/16
     box(root,yellow,5.75*Math.sin(a),.019,5.75*Math.cos(a),.69,.02,.15).rotation.y=a
   }
   const rotor=group(root,0,.47,0),bar=solid(0,.47,0,11,.62,.56)
   bar.type=C.Body.KINEMATIC;bar.updateMassProperties()
   box(rotor,0xff5634,0,0,0,11,.62,.56,.14)
   for(let i=-5;i<=5;i++)box(rotor,ivory,i,0,0,.32,.635,.575,.07)
   cyl(root,navy,0,.54,0,.66,1.08);egg(root,yellow,0,1.09,0,.48,.32,.48)
   solid(0,.54,0,1,1.08,1)
   updates.push(t=>{
     const angle=t*.72+.008*t*t
     rotor.rotation.y=angle
     bar.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),angle)
     bar.angularVelocity.y=.72+.016*t;bar.aabbNeedsUpdate=true
   })
 }
 {
   const {root,tile}=arena()
   tile(0,0,4.6,4.6,0xffaa34,.67)
   for(const s of [-1,1]){
     tile(s*5.1,0,3.8,12,0x0ca7a7)
     tile(0,s*4.85,4,2.3,0xff6558,.22)
     for(const t of [-1,1]){
       tile(s*5.1,t*4.8,2.7,2.3,0x20d2b6,.85)
       const buoy=group(root,s*8,0,t*6)
       cyl(buoy,0xed5342,0,-.25,0,.68,1.6,.32)
       cyl(buoy,ivory,0,.15,0,.45,.3)
       egg(buoy,yellow,0,.65,0,.22)
     }
   }
 }
 {
   const {tile,updates}=arena()
   const order=[0,24,4,20,2,22,10,14,1,23,5,19,3,21,9,15,6,18,8,16,7,17,11,13]
   for(let i=0;i<25;i++){
     const {g,b}=tile((i%5-2)*2.85,(Math.floor(i/5)-2)*2.85,2.8,2.8,i%2?0x8462cc:0xb47cdf)
     const top=g.children[1],safe=top.material
     const warning=safe.clone();warning.color.setHex(0xff4029)
     const at=i===12?Infinity:5+order.indexOf(i)*1.6
     updates.push(t=>{
       top.material=t>at-2&&Math.sin(t*17)>0?warning:safe
       g.position.y=-Math.min(8,Math.max(0,t-at)**2*8)
       b.position.y=g.position.y-.35;b.aabbNeedsUpdate=true
     })
   }
 }
 // Large arenas share a 12 m starting square. All routes have a return
 // landing within one running double jump. Phase offsets stagger hazards.
 function moving(a,x,z,w,d,color,h,axis,amplitude,frequency,phase){
   const {b,g}=a.tile(x,z,w,d,color,h)
   b.type=C.Body.KINEMATIC;b.updateMassProperties()
   const start=g.position[axis]
   a.updates.push(t=>{
     const angle=t*frequency+phase
     g.position[axis]=start+amplitude*Math.sin(angle)
     b.position[axis]=g.position[axis]-(axis==='y'?.35:0)
     b.velocity[axis]=amplitude*frequency*Math.cos(angle)
     b.aabbNeedsUpdate=true
   })
 }
 function rotor(a,x,z,h,len,speed){
   const g=group(a.root,x,h+.55,z),b=a.solid(x,h+.55,z,len,.55,.49)
   b.type=C.Body.KINEMATIC;b.updateMassProperties()
   box(g,0xff4631,0,0,0,len,.55,.49,.09)
   for(let i=-len/2+.5;i<len/2;i++)box(g,ivory,i,0,0,.26,.56,.51)
   cyl(g,yellow,0,.15,0,.58,.84)
   a.updates.push(t=>{g.rotation.y=t*speed;b.quaternion.setFromAxisAngle(new C.Vec3(0,1,0),t*speed);b.angularVelocity.y=speed;b.aabbNeedsUpdate=true})
 }
 function roof(a,x,z,w,d,h,color){
   const {g}=a.tile(x,z,w,d,color,h)
   box(g,navy,0,-(h+1)/2,0,w-.6,h+.75,d-.6)
   a.solid(x,(h-1)/2,z,w-.6,h+.7,d-.6)
   for(const s of [-1,1]){
     box(g,0xffb039,0,-.84,s*(d/2-.28),w-.85,.26,.07)
     box(g,0xffb039,s*(w/2-.28),-.84,0,.07,.26,d-.85)
     for(const u of [-1,1])box(g,0xb53539,s*(w/2-.49),-(h+1)/2,u*(d/2-.49),.42,h+.86,.42)
   }
   for(let i=1;i<w;i++)box(g,0x203759,i-w/2,.016,0,.033,.014,d-.56)
 }
 // Lantern Heights: linked temple roofs, narrow ridge bridges and high gates.
 {
   const a=arena(),red=0xc33c42,jade=0x187d83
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
         a.solid(s*11+j*2.35,5.68,u*11,.43,3.76,.43)
         cyl(gate,yellow,j*1.67,2.95,0,.3,.64)
         cyl(gate,navy,j*1.67,2.6,0,.22,.11)
       }
       box(gate,red,0,3.45,0,6,.24,.46)
       box(gate,navy,0,3.9,0,6.6,.38,.77,.1)
       a.solid(s*11,7.53,u*11,6.5,.7,.76)
     }
   }
 }
 // Tidal Works: four spinning ship decks and shuttles along the outside.
 {
   const a=arena()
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
       box(crane,yellow,0,4,0,1.3,10,1.3)
       for(let j=0;j<7;j++)box(crane,navy,0,j*1.36,0,1.38,.22,1.38)
       box(crane,yellow,-s*3,9,0,11,.75,1.25)
       box(crane,navy,0,9.95,0,2.1,1.4,2)
       box(crane,0x83eaff,0,10,0,2.15,.85,2.05)
       cyl(crane,navy,-s*7,7.25,0,.06,3.6)
       egg(crane,0xe94833,-s*7,5.5,0,.39)
     }
   }
 }
 // Cloud Citadel: outer ring, suspended courts and a central lift.
 {
   const a=arena(),purple=0x7051bc,pink=0xe24b89
   a.tile(0,0,12,12,purple)
   moving(a,0,0,4,4,yellow,2.93,'y',2.93,.62,-Math.PI/2)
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
         cyl(a.root,navy,x*s,1,z*u,1.32,4.6)
         cyl(a.root,yellow,x*s,2.5,z*u,1.4,.32)
       }
     }
   }
 }
 let active
 return {
   get tiles(){return active?.tiles||[]},
   use(id){
     if(active){active.root.visible=false;active.bodies.forEach(b=>world.removeBody(b))}
     active=sets[id-1]
     if(active){active.root.visible=true;active.bodies.forEach(b=>world.addBody(b));this.step(0)}
   },
   step(t){active?.updates.forEach(fn=>fn(t))}
 }
}
