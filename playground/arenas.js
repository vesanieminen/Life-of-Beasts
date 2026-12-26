import * as C from 'cannon-es'
export const titles=['Practice Pier','Beacon Spin','Reef Crossing','Breakaway Bay']
export function createArenas({world,scene,group,body,box,cyl,egg}){
 const sets=[]
 const ivory=0xfff4ce,navy=0x203759,yellow=0xffce36
 function arena(){
   const root=group(scene),bodies=[],updates=[]
   function solid(x,y,z,w,h,d){
     const b=body(0,x,y,z,w,h,d)
     bodies.push(b);world.removeBody(b);return b
   }
   function tile(x,z,w,d,color,height=0){
     const g=group(root,x,height,z),b=solid(x,height-.35,z,w,.7,d)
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
   sets.push({root,bodies,updates})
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
 let active
 return {
   use(id){
     if(active){active.root.visible=false;active.bodies.forEach(b=>world.removeBody(b))}
     active=sets[id-1]
     if(active){active.root.visible=true;active.bodies.forEach(b=>world.addBody(b));this.step(0)}
   },
   step(t){active?.updates.forEach(fn=>fn(t))}
 }
}
