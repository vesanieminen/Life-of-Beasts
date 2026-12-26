import * as T from 'three'

// Build the details into the current wall, awning, shelf or roof's instance
// slots. Removing that piece then takes its trim and interior with it.
export function architecture({add,cube,block,ball,post}){
 const paper=0xfff6d9,white=0xfffdf5,ink=0x203759,navy=0x155177,red=0xff463d,
   gold=0xffc235,leaf=0x16a263,glass=0x57cde4,wood=0xb65c34,mint=0x28cdb7
 const triangle=new T.Shape()
 triangle.moveTo(-.5,0);triangle.lineTo(0,1);triangle.lineTo(.5,0);triangle.closePath()
 const gable=new T.ExtrudeGeometry(triangle,{depth:1,bevelEnabled:false})
 const ring=new T.TorusGeometry(1,.27,7,18)
 function slat(c,x,y,z,w,h,d,angle){
   add(cube,c,x,y,z,w,h,d,0,angle)
 }
 function wheel(c,x,y,z,r){
   add(ring,c,x,y,z,r,r,r)
 }
 function windowBox(x,y,z,paint,style){
   block(paper,x,y,z+.28,1.72,.085,.055)
   for(const s of [-1,1]){
     block(paint,x+s*1.14,y,z+.08,.31,1.85,.13)
     for(const k of [-1,1])block(paper,x+s*1.14,y+k*.61,z+.16,.32,.065,.045)
   }
   if(style===1){
     for(let i=-2;i<=2;i++)block(ink,x+i*.38,y-.73,z+.5,.045,.54,.045)
     block(ink,x,y-.45,z+.5,1.85,.08,.08)
     return
   }
   block(wood,x,y-.97,z+.43,1.86,.34,.39)
   block(0xf38956,x,y-.81,z+.43,1.96,.095,.46)
   for(let i=-2;i<=2;i++){
     ball(i%2?leaf:0x82c840,x+i*.32,y-.72,z+.46,.27,.15,.21)
     ball([red,gold,white][(i+2+style)%3],x+i*.32,y-.54+(i%2)*.07,z+.5,.119)
   }
 }
 function doorstep(x,z,paint){
   block(paper,x,2.78,z+.17,2.31,.16,.42)
   block(paint,x,2.92,z+.32,2.44,.14,.83)
   block(paper,x,1.94,z+.25,.065,.84,.025)
   block(paper,x,1.3,z+.237,1.24,.08,.05)
   block(ink,x,.93,z+.24,.55,.16,.08)
   block(gold,x,1,z+.29,.61,.08,.105)
   for(const s of [-1,1])block(paper,x+s*.73,.73,z+.23,.045,.96,.04)
 }
 function roofline(x,z,w,h,front,paint,wall,style){
   // A shallow gable at the street edge leaves the main roof open to jump on.
   const span=Math.min(w-.36,style===1?3.7:5.25),rise=style===2?1.38:1.04
   const y=h+.41
   add(gable,wall,x,y,front-.32,span,rise,.81)
   for(const s of [-1,1]){
     const angle=-s*Math.atan2(rise,span*.5)
     slat(paper,x+s*span*.25,y+rise*.5,front+.16,Math.hypot(rise,span*.5)+.46,.21,1.12,angle)
     slat(paint,x+s*span*.25,y+rise*.5+.14,front+.14,Math.hypot(rise,span*.5)+.53,.14,1.22,angle)
   }
   ball(navy,x,y+.45,front+.53,.27,.27,.06)
   wheel(paper,x,y+.45,front+.56,.27)
   for(let i=-2;i<=2;i++)block(paper,x+i*w*.17,h-.19,front+.12,.15,.31,.51)
   for(let i=-2;i<=2;i++)block(paint,x+i*w*.17,h+.75,z,.11,.45,w*.41)
 }
 function inside(x,y,z,color){
   // Framed miniature seascape, sailboat, wainscoting and skirting.
   block(wood,x,y,z,2.5,1.43,.09)
   block(paper,x,y,z+.055,2.39,1.32,.04)
   block(glass,x,y,z+.09,2.14,1.1,.04)
   block(navy,x,y-.35,z+.13,2.14,.42,.04)
   ball(gold,x-.71,y+.26,z+.14,.18,.18,.045)
   add(gable,white,x+.24,y-.13,z+.16,.56,.58,.04)
   block(color,x+.24,y-.2,z+.19,.92,.16,.07)
 }
 function sofa(x,z,color){
   block(color,x,.42,z,2.43,.61,.87)
   block(color,x,.77,z-.29,2.43,.84,.33)
   for(const s of [-1,1]){
     block(paper,x+s*.48,.74,z+.11,.94,.18,.65)
     block(color,x+s*1.09,.75,z,.29,.45,.93)
     slat(s===1?gold:mint,x+s*.79,.94,z+.06,.4,.4,.22,s*.24)
   }
 }
 function shopWall(name,x,z,h,color,side){
   block(paper,x,h*.5,z+.02,1.72,h,.16)
   block(color,x,.48,z+.13,1.59,.95,.18)
   block(ink,x,1.99,z+.14,1.39,1.99,.11)
   block(navy,x,1.98,z+.2,1.21,1.81,.08)
   for(const s of [-1,1]){
     block(color,x+s*.81,h*.5,z+.17,.18,h,.26)
     block(paper,x+s*.81,.38,z+.2,.27,.74,.34)
   }
   if(name==='BAY THREADS'){
     const fabric=side<0?gold:mint
     post(gold,x,2.7,z+.31,.036,.34)
     for(const s of [-1,1]){
       slat(paper,x+s*.23,2.48,z+.29,.57,.047,.05,-s*.44)
       slat(fabric,x+s*.426,2.254,z+.37,.337,.363,.16,-s*.51)
     }
     block(fabric,x,1.97,z+.37,.729,1.037,.18)
     ball(navy,x,2.483,z+.41,.187,.109,.089)
     if(side<0){
       for(const y of [1.73,2.04])block(ink,x,y,z+.467,.73,.147,.035)
     }else slat(white,x,2.054,z+.46,.279,.279,.05,.785)
   }else if(name==='RESCUE'){
     wheel(white,x,2.04,z+.29,.55)
     for(const s of [-1,1]){
       block(red,x+s*.54,2.04,z+.31,.27,.24,.31)
       block(red,x,2.04+s*.54,z+.31,.24,.27,.31)
     }
   }else if(name==='SURF CLUB'){
     for(const s of [-1,1]){
       const a=x+s*.28
       ball(s>0?red:gold,a,1.99,z+.32,.26,1.31,.14)
       block(paper,a,2.02,z+.47,.046,1.89,.035)
       block(paper,a,1.44,z+.46,.43,.12,.04)
     }
   }else if(name==='GARAGE'){
     for(const y of [1.62,2.44]){
       wheel(0x192030,x,y,z+.34,.34)
       ball(0xb1c8cc,x,y,z+.35,.24,.24,.12)
       ball(ink,x,y,z+.47,.12,.12,.04)
     }
   }else{
     for(let j=0;j<3;j++){
       block(wood,x,1.28+j*.52,z+.29,1.38,.085,.24)
       for(let i=-1;i<=1;i++)ball([gold,red,0x82df4e][(j+side+2)%3],x+i*.38,1.52+j*.52,z+.37,.19)
     }
   }
 }
 function stock(name,x,z,side){
   for(let j=0;j<3;j++)for(let i=-2;i<=2;i++){
     const a=x-side*.35,y=.68+j*.8,b=z+i*.76
     if(name==='RESCUE'){
       block(white,a,y+.22,b,.54,.44,.55)
       block(red,a-side*.28,y+.22,b,.035,.28,.09)
       block(red,a-side*.28,y+.22,b,.035,.09,.28)
     }else if(name==='MARKET'){
       block(wood,a,y+.09,b,.63,.18,.72)
       for(const s of [-1,1])ball([gold,red,leaf][j],a,y+.25,b+s*.17,.196)
     }else if(name==='GARAGE'){
       post(j===1?gold:red,a,y+.25,b,.23,.5)
       post(paper,a,y+.23,b,.232,.13)
       post(ink,a,y+.53,b,.095,.07)
     }else{
       const shirts=[red,0x9851dd,0xffbb2b,mint,white]
       for(let k=0;k<3;k++){
         const color=name==='BAY THREADS'?shirts[(j+k+i+5)%5]:[mint,white,gold][(j+k)%3]
         block(color,a,y+.07+k*.145,b,.67,.13,.61)
       }
     }
   }
 }
 function shopRoof(name,x,front,w,h,color){
   for(const s of [-1,1]){
     const a=x+s*(w/2-.83)
     block(paper,a,h+.7,front-.2,1.66,.56,1.16)
     block(color,a,h+1.04,front-.2,1.86,.18,1.31)
     if(name==='BAY THREADS'){
       // Oversized caps on top of each window display.
       ball(s<0?mint:gold,a,h+1.24,front-.22,.612,.486,.56)
       ball(s<0?gold:mint,a,h+1.19,front+.16,.637,.09,.534)
       ball(paper,a,h+1.714,front-.22,.106)
     }else if(name==='RESCUE'){
       post(ink,a,h+1.2,front-.2,.41,.19)
       ball(s<0?red:glass,a,h+1.46,front-.2,.34,.44,.34)
     }else if(name==='MARKET'){
       ball(red,a,h+1.53,front-.2,.57,.53,.52)
       ball(leaf,a+.24,h+2.03,front-.2,.33,.15,.16)
     }else if(name==='SURF CLUB'){
       post(paper,a,h+2,front-.2,.055,2)
       block(s<0?red:gold,a+.39,h+2.62,front-.2,.76,.53,.04)
     }else{
       wheel(ink,a,h+1.59,front-.2,.42)
       ball(0xb1c8cc,a,h+1.59,front-.2,.33,.33,.14)
     }
   }
   if(name==='RESCUE'){
     post(ink,x-2.85,h+1.76,front-3,.057,2.76)
     for(let i=0;i<3;i++)block(ink,x-2.85,h+2.19+i*.4,front-3,1.6-.35*i,.07,.07)
     ball(red,x-2.85,h+3.26,front-3,.135)
   }
 }
 function canopy(name,x,front,w,h,color){
   for(let i=0;i<13;i++){
     const a=x+(i-6)*w/13,tint=i%2?white:color
     block(tint,a,h-.37,front+.72,w/13,.17,1.6)
     block(tint,a,h-.59,front+1.46,w/13,.46,.12)
     if(name!=='GARAGE')ball(tint,a,h-.79,front+1.46,w/26,.16,.067)
     if(i%3===0)ball(0xffe379,a,h-.59,front+1.55,.085)
   }
   for(const s of [-1,1]){
     const a=x+s*(w*.5-2.28)
     post(ink,a,h-.84,front+.54,.045,.94)
     post(ink,a,h-1.17,front+.54,.21,.15)
     ball(0xffdf83,a,h-1.39,front+.54,.16,.23,.16)
   }
 }
 return {windowBox,doorstep,roofline,inside,sofa,shopWall,stock,shopRoof,canopy}
}
