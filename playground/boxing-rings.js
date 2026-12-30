const red=0xf53741,blue=0x1662d5,ivory=0xfff8de,navy=0x182e53,gold=0xffbc22
const sides=[-1,1],half=4.5

// Everything, including the markings, belongs to a breakable in the normal
// district batches. Piers meet the existing shoreline at z - 8.
export function boxingRings({site,floor,solid,paint,block,post,ball,sign}){
 const rings=site.countryside.city.boxing.map(({name,x,z,width,canvas,trim})=>{
   floor(x,z,width,16,0xb3673e)
   for(let i=0;i<16;i++)block(i%2?0xe5a46b:0xf2bc7e,x,.012,z-7.5+i,width,.022,.975)
   const y=.48
   const mat=solid('boxing ring',x,y/2,z,9.5,y,9.5,'wood',9,false)
   mat.supports=[]
   for(const a of sides)for(const b of sides){
     const base=site.at(x+a*4,z+b*4)
     mat.supports.push(base);site.support(mat,base)
   }
   const parts=[mat]
   block(navy,x,.19,z,9.46,.38,9.46)
   block(trim,x,.36,z,9.48,.06,9.48)
   block(canvas,x,.435,z,9.5,.09,9.5)
   for(const s of sides){
     block(ivory,x,y,z+s*4.06,8.19,.018,.07)
     block(ivory,x+s*4.06,y,z,.07,.018,8.05)
     // Contrasting corner marks are also visible from above.
     block(s<0?red:blue,x+s*3.47,y,z-s*3.47,.72,.018,.72,Math.PI/4)
   }
   // A championship belt with a bright diamond buckle at center ring.
   block(navy,x,y,z,4.22,.02,.76)
   for(const s of sides)block(gold,x+s*1.72,y+.01,z,.44,.02,.48)
   post(gold,x,y+.015,z,1.21,.02)
   post(navy,x,y+.023,z,1.05,.02)
   block(gold,x,y+.035,z,1.14,.017,1.14,Math.PI/4)
   block(ivory,x,y+.042,z,.68,.017,.68,Math.PI/4)

   // A door at either end leaves a straight walk onto the mat. Keep the
   // ropes separate for punches, jumping out and cameras near the apron.
   function pad(a,b,c,r){
     const part=solid('ring post',x+a,y+.83,z+b,2*r,1.66,2*r,'metal',6,mat)
     parts.push(part)
     post(navy,x+a,y+.78,z+b,r*.7,1.56)
     post(c,x+a,y+.94,z+b,r,1.44)
     for(const h of [.34,1.54])post(gold,x+a,y+h,z+b,r+.007,.074)
     post(navy,x+a,y+1.67,z+b,r+.008,.08)
     return part
   }
   function ropes(base,a,b,w,d){
     for(const [h,c] of [[.45,blue],[.88,ivory],[1.31,red]]){
       const rope=solid('ring rope',x+a,y+h,z+b,w,.092,d,'wood',4,base)
       parts.push(rope);block(c,x+a,y+h,z+b,w,.092,d)
     }
   }
   for(const s of sides){
     const corner=pad(s*half,-s*half,s<0?red:blue,.245)
     pad(s*half,s*half,ivory,.215)
     ropes(corner,s*half,0,.092,8.74)
     for(const t of sides){
       const end=pad(t*1.36,s*half,navy,.14)
       ropes(end,t*2.93,s*half,2.95,.092)
     }
     for(let i=0;i<2;i++){
       const h=.32-i*.16,b=z+s*(5+i*.5)
       solid('ring step',x,h/2,b,2.38,h,.5,'wood',4,mat)
       block(navy,x,h/2,b,2.38,h,.5)
       block(gold,x,h,b+s*.19,2.34,.025,.1)
     }
   }
   // An illuminated entrance arch frames the bay from inside the ring.
   const feet=[]
   for(const s of sides){
     const a=x+s*2.92,b=z-6.75
     feet.push(solid('boxing arch',a,1.65,b,.32,3.3,.32,'metal',6))
     post(navy,a,1.65,b,.16,3.3)
     post(trim,a,.42,b,.26,.84)
     post(gold,a,.88,b,.23,.09)
   }
   const arch=solid('boxing sign',x,3.68,z-6.75,6.65,1.44,.38,'metal',5,false)
   arch.supports=feet
   for(const foot of feet)site.support(arch,foot)
   block(trim,x,3.68,z-6.75,6.65,1.44,.38)
   block(navy,x,3.68,z-6.75,6.43,1.23,.42)
   sign(name.toUpperCase(),x,3.68,z-6.522,5.86,navy)
   for(let i=-5;i<=5;i++)ball(0xffe379,x+i*.59,4.41,z-6.75,.11)
   // On the landward face, a pair of gloves touch above the steps.
   for(const s of sides){
     const c=s<0?red:blue,b=z-6.96
     ball(c,x+s*.47,3.8,b,.46,.39,.17)
     ball(c,x+s*.63,3.53,b-.08,.21,.17,.13)
     block(c,x+s*.94,3.53,b,.43,.45,.2)
     block(ivory,x+s*1.04,3.53,b,.1,.47,.21)
     for(let i=0;i<3;i++)block(gold,x+s*(1.71+i*.52),3.68,b,.36-i*.07,.36-i*.07,.09)
   }
   // Ringside bell and timekeeper's stool on the seaward end.
   const a=x+3.46,b=z+6.05
   solid('ringside bell',a,.62,b,1.29,1.24,.77,'metal',4)
   block(navy,a,.43,b,1.18,.86,.72)
   block(trim,a,.84,b,1.32,.11,.84)
   post(navy,a,.94,b,.34,.1)
   ball(gold,a,1,b,.3,.28,.3)
   post(gold,a,1.02,b,.35,.085)
   ball(navy,a,1.29,b,.068)
   solid('stool',a-1.23,.29,b,.66,.58,.66,'wood',3)
   post(navy,a-1.23,.24,b,.16,.48)
   post(red,a-1.23,.49,b,.35,.18)
   paint(null)
   return {name,x,z,y,half,parts,intact:()=>parts.every(p=>p.hp>0)}
 })
 rings.radar=(c,large,visible)=>{
   for(const ring of rings){
     const {x,z}=ring
     if(!visible(x,z,14,16)||!ring.intact())continue
     c.save();c.translate(x,z)
     c.fillStyle='#192e53';c.fillRect(-4.75,-4.75,9.5,9.5)
     c.strokeStyle='white';c.lineWidth=.6;c.strokeRect(-4,-4,8,8)
     c.fillStyle='#fa3846';c.fillRect(-5,2,3,3)
     c.fillStyle='#2892ff';c.fillRect(2,-5,3,3)
     if(large){
       c.font='900 4px sans-serif';c.textAlign='center';c.textBaseline='middle'
       c.fillStyle='white';c.fillText('BOX',0,0)
     }
     c.restore()
   }
 }
 return rings
}
