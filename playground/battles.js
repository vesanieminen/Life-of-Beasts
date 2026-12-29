import * as C from 'cannon-es'

// Coordinates are in meters. Starts and crate targets are mirrored into the
// other quadrants. Keep them on clear decks, away from moving geometry.
export function registerBattles({register,group,box,cyl,egg,moving,rotor,ivory,navy,yellow}){
 const signs=[-1,1]
 const coral=0xf84a39,orange=0xff8525,jade=0x18b693,blue=0x2573bc,ink=0x132341,pink=0xf33980
 function corners(fn){for(const x of signs)for(const z of signs)fn(x,z)}
 function wall(a,x,z,w,d,h,c,y=0,owner){
   const g=owner||group(a.root)
   a.solid(x,y+h/2,z,w,h,d,g)
   const m=box(a.root,c,x,y+h/2,z,w,h,d,.08)
   g.piece.extras.push(m)
   return g
 }
 function stripes(root,x,z,n,color){
   for(let i=0;i<n;i++)box(root,color,x+(i-(n-1)/2)*.48,.038,z,.21,.03,.62).rotation.y=-.46
 }
 function tower(a,x,z,w,d,h,c){
   const {g}=a.tile(x,z,w,d,c,h,true)
   wall(a,x,z,w-.46,d-.46,h+.25,navy,-.65,g)
   for(let j=1;j<h;j+=1.2)for(const s of signs){
     box(g,0x55cbdf,0,-j,s*(d/2-.2),w-.86,.49,.09)
     box(g,0x55cbdf,s*(w/2-.2),-j,0,.09,.49,d-.86)
   }
 }
 // Alternate submerged and raised routes with a flashing edge before descent.
 function tide(a,x,z,w,d,c,phase){
   const {g,b}=a.tile(x,z,w,d,c,0,true)
   const top=g.children[1],safe=top.material,warning=safe.clone()
   for(const side of signs)stripes(g,0,side*(d/2-.62),Math.floor(w*1.52),ivory)
   warning.color.setHex(0xff473f)
   a.updates.push(t=>{
     const u=(t+phase)%10
     top.material=u>4&&u<5.4&&Math.sin(20*u)>0?warning:safe
     const depth=Math.max(0,Math.min(1,(u-5.4)*1.6,(10-u)*1.6))
     g.position.y=-3.3*depth
     b.position.y=g.position.y-.35;b.aabbNeedsUpdate=true
   })
 }
 function bumper(a,x,z,c){
   const g=group(a.root)
   cyl(g,ink,x,.3,z,1.02,.6)
   cyl(g,c,x,.68,z,1.16,.33)
   cyl(g,ivory,x,.91,z,.84,.17)
   const cap=cyl(g,c,x,1,z,.66,.15)
   a.solid(x,.47,z,1.55,.94,1.55,g)
   let flash=0
   a.updates.push(t=>{
     if(!t)flash=0
     cap.position.y=1+.22*Math.max(0,1-(t-flash)/.18)*(flash>0)
   })
   a.triggers.push((p,fx,sound,t)=>{
     if(!g.visible)return
     const dx=p.pos.x-x,dz=p.pos.z-z,d=Math.hypot(dx,dz)
     if(d>1.63||d<.01||p.pos.y>1.66||p.pos.y<.3||p.stagger>0)return
     p.core.velocity.set(9*dx/d,4.4,9*dz/d);p.stagger=.18
     flash=t;fx.burst(p.pos,'hit',.65);sound('bounce',.28,1.27,p.pan)
   })
 }
 function spring(a,x,z,h=0){
   const g=group(a.root)
   a.solid(x,h+.015,z,2.52,.03,2.52,g,'metal',4)
   cyl(g,ink,x,h+.09,z,1.43,.18)
   cyl(g,yellow,x,h+.21,z,1.31,.1)
   cyl(g,pink,x,h+.27,z,1.06,.08)
   for(const s of signs)box(g,ivory,x+s*.28,h+.32,z,.83,.03,.18).rotation.y=-s*.69
   a.triggers.push((p,fx,sound)=>{
     if(!g.visible)return
     const v=p.core.velocity
     if(p.pos.y<h+.58||p.pos.y>h+1.16||v.y>1||Math.hypot(p.pos.x-x,p.pos.z-z)>1.38)return
     p.doubleLanding=true
     v.y=15.8;fx.burst({x,y:h+.31,z},'wind',1.8);sound('bounce',.37,.78,p.pan)
   })
 }
 register('Cargo Clash','Use the freight containers for cover. Crates fall in the lanes.',
   [[6.9,6.8],[10,8],[4.2,6]],a=>{
   a.tile(0,0,23,20,0x4c6986)
   corners((s,t)=>{
     const x=s*5,z=t*2.35,c=s===t?orange:0x159eac
     const crate=wall(a,x,z,5,2,2,c)
     for(let j=-5;j<=5;j++)box(crate,navy,x+j*.41,1,z+t, .095,1.78,.11)
     for(const side of signs)box(crate,ivory,x+side*2.4,1,z, .12,2.1,2.09)
     stripes(a.root,x,9.12*t,11,yellow)
   })
   for(const s of signs){
     for(let i=-6;i<=6;i++)box(a.root,ivory,1.69*s,.018,1.32*i,.09,.02,.71)
     const x=s*13,crane=group(a.root)
     a.solid(x,2.6,0,.78,7,.78,crane)
     box(crane,yellow,x,2.6,0,.78,7,.78)
     box(crane,yellow,x-.85*s,6,0,3.8,.51,.7)
     box(crane,navy,x,5.43,0,1.42,1.23,1.22)
     box(crane,0x68ddff,x,5.49,0,1.45,.62,1.28)
   }
 },{drops:[[0,0],[.8,6.2],[6.2,6.2],[4.8,0],[10,5.8]]})
 register('Twin Turbines','Two counter-rotating arms guard a pair of narrow crossings.',
   [[11.6,5.4],[2.5,5.55],[10.9,5.75]],a=>{
   for(const s of signs){
     a.tile(7.15*s,0,12.6,14,s>0?0x125ba3:0x057e89)
     rotor(a,7.15*s,0,0,10.3,s*1.14)
     for(let i=0;i<30;i++){
       const angle=i*Math.PI/15
       box(a.root,yellow,7.15*s+5.57*Math.sin(angle),.03,5.57*Math.cos(angle),.76,.04,.16).rotation.y=angle
     }
     a.tile(0,s*4.2,1.7,2.6,yellow)
   }
 },{drops:[[3.7,2.1],[10.3,3.9],[7,4.8]]})
 register('Sundial Peak','Climb the terraced summit or ride the four lifts.',
   [[9.4,9.4],[4.7,4.7,1.6],[8,10]],a=>{
   const sand=0xf5bd58
   a.tile(0,0,23,23,sand)
   for(let i=1;i<=3;i++){
     const w=20.6-i*4.8
     const {g}=a.tile(0,0,w,w,i===3?0x12b49d:i===2?0xf78e49:0xf7a851,i*.8,true)
     wall(a,0,0,w-.2,w-.2,.24,navy,i*.8-.88,g)
   }
   for(const s of signs){
     moving(a,s*9.7,0,3.3,4.9,jade,1.85,'y',1.85,.93,s)
     moving(a,0,s*9.7,4.9,3.3,jade,1.85,'y',1.85,.93,-s)
   }
   for(let i=0;i<12;i++){
     const r=i*Math.PI/6
     box(a.root,ivory,2.15*Math.sin(r),2.43,2.15*Math.cos(r),.17,.03,.45).rotation.y=r
   }
   corners((s,t)=>{
     const x=12.5*s,z=12.5*t
     const post=group(a.root)
     a.solid(x,2,z,1.1,5.7,1.1,post)
     cyl(post,sand,x,1.8,z,.56,5.6,.38);cyl(post,jade,x,4.55,z,.76,.44)
     egg(post,yellow,x,5.05,z,.46)
   })
 },{drops:[[0,0,2.4],[4.2,4.2,1.6],[6.7,2.4,.8],[9.4,7.2]]})
 register('Driftwood Docks','Time your jump from the floating pontoons to the central raft.',
   [[7.5,7.5],[11.7,11.7],[9.7,6.6]],a=>{
   const wood=0xc47a40
   a.tile(0,0,7,7,0xed9f50)
   corners((s,t)=>{
     const x=9.1*s,z=9.1*t
     const {g}=a.tile(x,z,8.3,8.3,wood,0,true)
     for(let i=-6;i<=6;i++)box(g,0xe29b5d,0,.023,i*.58,7.76,.032,.48)
     for(const u of signs){
       cyl(g,navy,u*3.75,.32,t*3.75,.23,1.24)
       cyl(g,ivory,u*3.75,.88,t*3.75,.245,.21)
     }
   })
   for(const s of signs){
     moving(a,0,8.2*s,5.1,4.1,jade,.2,'x',2.24,.86,s)
     moving(a,8.2*s,0,4.1,5.1,yellow,.2,'z',2.24,.86,-s)
   }
 },{wood:true})
 register('Rush Hour','Jump the speeding cars. A direct hit launches you off the road.',
   [[6,6,.18],[9.4,9.4,.18],[8.2,5.4,.18]],a=>{
   a.tile(0,0,22,22,0x465269)
   corners((s,t)=>a.tile(7.16*s,7.16*t,7.68,7.68,0xa9bbc0,.18))
   for(const s of signs){
     for(let i=0;i<7;i++){
       box(a.root,ivory,4.22*s,.025,i*.8-2.4,1.32,.031,.41)
       box(a.root,ivory,i*.8-2.4,.025,4.22*s,.41,.031,1.32)
     }
     // Two full-length roads cross on the central platform.
     for(const vertical of [false,true]){
       const x=vertical?0:s*16.5,z=vertical?s*16.5:0
       a.tile(x,z,vertical?6.5:11,vertical?11:6.5,0x465269)
       for(const edge of signs)for(let i=0;i<12;i++){
         const pos=s*(11+(i+.5)*11/12),side=edge*3.03
         box(a.root,i%2?ivory:coral,vertical?side:pos,.045,vertical?pos:side,
           vertical?.32:.89,.07,vertical?.89:.32)
       }
     }
     for(let i=0;i<16;i++){
       box(a.root,yellow,(6.3+i)*s,.032,0,.64,.03,.1)
       box(a.root,yellow,0,.032,(6.3+i)*s,.1,.03,.64)
     }
   }
   for(const vertical of [false,true]){
     const car=group(a.root),c=vertical?coral:yellow
     const b=a.solid(0,.66,0,vertical?1.8:3.3,1.32,vertical?3.3:1.8,car)
     b.piece.vehicle=true
     b.type=C.Body.KINEMATIC;b.updateMassProperties()
     if(vertical)car.rotation.y=-Math.PI/2
     box(car,c,0,.61,0,3.3,.73,1.83,.21)
     box(car,0x85e9fd,0,1.08,0,1.93,.74,1.62,.24)
     box(car,c,0,1.43,0,1.91,.18,1.68,.083)
     corners((s,t)=>{
       egg(car,ink,s*1.05,.34,t*.885,.38,.38,.19)
       box(car,s>0?ivory:0xcc1923,s*1.62,.68,t*.5,.1,.22,.33)
     })
     const axis=vertical?'z':'x'
     a.updates.push(t=>{
       // Turn around beyond the curb while keeping the 13 m/s crossing speed.
       const phase=t*13/24+(vertical?Math.PI/2:0)
       car.position[axis]=b.position[axis]=24*Math.sin(phase)
       b.velocity[axis]=13*Math.cos(phase);b.aabbNeedsUpdate=true
       car.rotation.y=(vertical?-Math.PI/2:0)+(b.velocity[axis]<0?Math.PI:0)
     })
   }
 })
 register('High Tide','The striped causeways flood in pairs. Watch for red flashes.',
   [[8,8],[11.1,11.1],[6.1,10.9]],a=>{
   a.tile(0,0,8.2,8.2,0x12a8bc)
   corners((s,t)=>{
     a.tile(8.4*s,8.4*t,8.2,8.2,s===t?0x377cba:0x1aa892)
     const x=13.5*s,z=13.5*t
     const post=group(a.root)
     a.solid(x,1.2,z,.7,3,.7,post).piece.small=true
     for(let i=0;i<5;i++)cyl(post,i%2?ivory:coral,x,i*.53,z,.35,.53)
     egg(post,yellow,x,2.57,z,.36)
   })
   for(const s of signs){
     tide(a,0,s*8.4,8.2,8.2,yellow,0)
     tide(a,s*8.4,0,8.2,8.2,orange,5)
   }
 },{drops:[[0,0],[8.2,8.2],[6.8,10.5]]})
 register('Pinball Plaza','The round bumpers launch players. Aim a rival at one.',
   [[7.3,7.3],[8.5,5.4],[5,8]],a=>{
   a.tile(0,0,20.5,20.5,0x6439bb)
   bumper(a,0,0,yellow)
   for(const s of signs){bumper(a,6*s,0,pink);bumper(a,0,6*s,jade)}
   corners((s,t)=>{
     for(let i=0;i<6;i++)cyl(a.root,i%2?ivory:pink,s*(3+i*.88),.033,t*(8-i*.84),.129,.05)
     const post=wall(a,9.84*s,9.84*t,.71,.71,1.31,pink)
     post.piece.small=true
     egg(post,ivory,9.84*s,1.35,9.84*t,.42)
   })
 },{drops:[[4.4,4.4],[8.2,2.9],[2.8,8.2]]})
 register('Slipstream','Follow the arrows around the express belts. Mind the open center.',
   [[8,8],[11.7,11.7],[7.6,11.5]],a=>{
   corners((s,t)=>a.tile(s*9.6,t*9.6,7.6,7.6,0x226797))
   for(const s of signs)for(const vertical of [false,true]){
     const x=vertical?s*9.6:0,z=vertical?0:s*9.6
     const w=vertical?5.6:11.5,d=vertical?11.5:5.6
     const {g}=a.tile(x,z,w,d,ink,0,true)
     const axis=vertical?'z':'x',dir=vertical?s:-s
     const arrows=[]
     for(let i=0;i<6;i++)for(const r of signs){
       const m=box(g,yellow,vertical?r*.52:0,.04,vertical?0:r*.52,1.56,.055,.34)
       m.rotation.y=(vertical?Math.PI/2:0)+(vertical?-1:1)*dir*r*.74
       arrows.push({m,i})
     }
     a.updates.push(t=>{for(const {m,i} of arrows)m.position[axis]=dir*((i*1.8+t*4)%10.8-5.4)})
     a.triggers.push(p=>{
       if(!g.visible||p.pos.y>.97||p.pos.y<.65||Math.abs(p.pos.x-x)>w/2||Math.abs(p.pos.z-z)>d/2)return
       p.core.velocity[axis]+=dir*1.32
     })
   }
 })
 register('Bounce Brigade','Launch from pink trampolines to the high center platform.',
   [[6.6,6.6],[11.5,11.5],[6.8,11.6]],a=>{
   tower(a,0,0,7.6,7.6,3.5,0xf68730)
   corners((s,t)=>{
     a.tile(9*s,9*t,8.3,8.3,0x1ab8ae)
     spring(a,9*s,9*t)
   })
   for(const s of signs){
     a.tile(s*8.4,0,5.8,6.2,pink,1.6);a.tile(0,s*8.4,6.2,5.8,0x956ada,1.6)
     spring(a,s*8.4,0,1.6);spring(a,0,s*8.4,1.6)
   }
 })
 register('Frostbite Floes','Glide on blue ice. Snowbanks give you traction.',
   [[7.2,7.2,.29],[10.2,10.2,.29],[7,10.1,.29]],a=>{
   a.tile(0,0,12,12,0x57cef1)
   for(const s of signs){
     a.tile(0,s*9,5,5.9,0x57cef1);a.tile(9*s,0,5.9,5,0x57cef1)
     for(let i=1;i<6;i++)box(a.root,ivory,s*i,.025,0,.1,.026,1.4).rotation.y=.76
   }
   corners((s,t)=>{
     a.tile(8.5*s,8.5*t,6.2,6.2,0xf7ffff,.29)
     for(let i=0;i<3;i++){
       const x=s*(13.2+i*.84),z=t*(11-i*1.4)
       const tree=group(a.root)
       a.solid(x,1.5,z,1.5,4+i,1.5,tree,'ice',3).piece.small=true
       cyl(tree,0x93d9ed,x,.32,z,1.14,2.1)
       cyl(tree,ivory,x,2+i*.5,z,1.16,2.42+i,.05)
     }
   })
 },{ice:true,drops:[[0,0],[3.8,3.8],[8.5,0]]})
 register('Galleon Gap','Board the other ship before the gangways retract.',
   [[8,6.5],[10.4,9.4],[5.9,4.35]],a=>{
   for(const s of signs){
     const x=s*8
     const {g}=a.tile(x,0,8.5,22,0xc57843,0,true)
     for(let j=-10;j<=10;j++)box(g,0xe3994a,0,.023,j,8.1,.032,.86)
     const mast=wall(a,x,0,.64,.64,5.2,navy)
     mast.position.x=x
     box(mast,navy,0,4.67,0,3.4,.15,.15)
     for(let i=0;i<4;i++)box(mast,i%2?ivory:s===1?coral:blue,i*.74-1.11,3.82,0,.74,1.62,.09)
     for(let i=-4;i<=4;i++){
       cyl(g,navy,s*4.05,.27,i*2.38,.18,.61)
       cyl(g,ivory,s*4.05,.56,i*2.38,.195,.16)
     }
     tide(a,0,s*6.4,7.47,3.1,0xd39861,s>0?0:5)
   }
   a.tile(0,0,7.47,2,0x864127)
 },{wood:true,drops:[[6.5,4],[5,7],[8,6]]})
 register('Skyline Rush','Fight across towers and ride the gold lifts to the helipad.',
   [[4.7,4.7,3],[11,11,5.4],[18.8,18.8,7.2],[18,0,4.2]],a=>{
   tower(a,0,0,12,12,3,0x475873)
   for(const s of signs)box(a.root,ivory,s*1.32,3.044,0,.62,.06,4.8)
   box(a.root,ivory,0,3.04,0,2.8,.05,.6)
   for(let i=0;i<32;i++){
     const r=i*Math.PI/16
     box(a.root,yellow,4.51*Math.sin(r),3.04,4.51*Math.cos(r),.84,.045,.18).rotation.y=r
   }
   corners((s,t)=>{
     tower(a,s*11,t*11,8,8,5.4,s===t?0x1db598:0xc3508f)
     tower(a,s*18.6,t*18.6,6,6,7.2,0xf68036)
     a.tile(s*18,t*10,3.4,10,blue,5.6)
     a.tile(s*10,t*18,10,3.4,blue,5.6)
     a.tile(s*6.46,t*6.46,2.35,2.35,pink,4.1)
   })
   for(const s of signs){
     tower(a,s*18,0,7,8,4.2,blue);tower(a,0,s*18,8,7,4.2,blue)
     moving(a,s*11,0,6,5,yellow,4.25,'y',2,1,s)
     moving(a,0,s*11,5,6,yellow,4.25,'y',2,1,-s)
   }
 },{xl:true,drops:[[0,0,3],[3.5,3.5,3],[11,11,5.4],[18.6,18.6,7.2],[17.7,0,4.2]]})
}
