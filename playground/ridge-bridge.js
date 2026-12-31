// The old switchback ends at (-91, -98), 10.4 m above the bay. Three
// level bends leave turning room before the descent onto College Green.
export const ridgeRoute=[[-91,-98],[-98,-98],[-98,-120],[-76,-120],[-76,-155]]
export function ridgeBridge({site,solid,block,tiltBlock,post,sign,paint,streets}){
 const road=0x52667f,ivory=0xfff6d8,gold=0xffc239,blue=0x156290,steel=0x244562
 const parts=[],ends=[site.at(-90,-98),site.at(-76,-156)]
 const has=(x,z)=>ridgeRoute.slice(1).some(([a,b],i)=>{
   const [c,d]=ridgeRoute[i]
   return x>=Math.min(a,c)-2&&x<=Math.max(a,c)+2&&z>=Math.min(b,d)-2&&z<=Math.max(b,d)+2
 })
 function panel(x,z,north,slope=0){
   const h=10.4+(z+123)*slope,theta=Math.atan(slope),sec=1/Math.cos(theta)
   const part=solid('ridge bridge',x,h-.22*sec,z,2,.44,2*sec,'stone',7,false)
   part.supports=ends
   for(const end of ends)site.support(part,end)
   const b=part.bodies[0]
   b.quaternion.setFromEuler(-theta,0,0);b.aabbNeedsUpdate=true
   parts.push(part)
   // Align uphill and downhill edges with the flat bends at the top
   // surface. Rotation about the center leaves a lip across the crest.
   const dz=.22*Math.sin(theta),yaw=north?-Math.PI/2:0
   const depth=slope?(x===-76?1.968:2.032):2
   tiltBlock(road,x,h-.22*Math.cos(theta),z+dz,2*sec,.44,depth,yaw,theta)
   if(north?(x===-98||x===-76):(z===-98||z===-120))tiltBlock(gold,x,h+.026,z,1.21*sec,.021,.14,yaw,theta)
   for(const s of [-1,1])for(const axis of [0,1]){
     const a=x+s*axis*2,c=z+s*(1-axis)*2
     if(has(a,c)||a>-91&&c>-102||c< -155)continue
     const u=x+s*axis*.91,v=z+s*(1-axis)*.91
     const rail=solid('bridge rail',u,h+.39,v,axis?.16:1.99,.78,axis?1.99:.16,'metal',4,part)
     const bar=rail.bodies[0]
     bar.quaternion.copy(b.quaternion);bar.aabbNeedsUpdate=true
     post(blue,u,h+.38,v,.105,.76)
     block(gold,u,h+.84,v,.22,.21,.22)
     for(const y of [.22,.64])tiltBlock(ivory,u,h+y+axis*.014,v,2*sec,.127,slope?.147:.123,axis?-Math.PI/2:0,theta)
     paint(part)
   }
   if((north?z%8===0:x%8===0)&&(north?x===-98||x===-76:z===-98||z===-120)&&z> -140){
     post(steel,x,h/2-1.6,z,.6,h+2.2)
     block(blue,x,h-1,z,north?5:1.3,1.17,north?1.3:5)
   }
   return part
 }
 for(let x=-100;x<=-92;x+=2)for(let z=-100;z<=-96;z+=2)panel(x,z,false)
 for(let z=-102;z>=-122;z-=2)for(let x=-100;x<=-96;x+=2)panel(x,z,true)
 for(let x=-94;x<=-74;x+=2)for(let z=-122;z<=-118;z+=2)panel(x,z,false)
 for(let z=-124;z>=-154;z-=2)for(let x=-78;x<=-74;x+=2)panel(x,z,true,.1)
 streets.push([-96,-98,10,6],[-98,-112,6,22],[-84,-120,22,6],[-76,-139,6,32])
 function gantry(x,z,text){
   const deck=parts.find(p=>p.g.position.x===x&&p.g.position.z===z)
   const y=deck.g.position.y+.22
   for(const s of [-1,1]){
     solid('pass signpost',x+s*2.83,y+2.35,z,.18,4.7,.18,'metal',5,deck)
     post(steel,x+s*2.83,y+2.32,z,.104,4.76)
   }
   solid('pass sign',x,y+4.8,z,6.03,1.19,.17,'metal',5,deck)
   block(blue,x,y+4.8,z,6.03,1.19,.17)
   block(gold,x,y+4.155,z,6.03,.1,.17)
   sign(text,x,y+4.82,z+.096,5.86,blue)
 }
 gantry(-98,-108,'COLLEGE GREEN  ›')
 gantry(-76,-128,'COLLEGE GREEN')
 paint(null)
 function radar(c){
   c.beginPath()
   for(const [x,z] of ridgeRoute)c.lineTo(x,z)
   c.strokeStyle='#465c77';c.lineWidth=6;c.stroke()
   c.strokeStyle='#ffcf58';c.lineWidth=.34;c.stroke()
 }
 return {parts,radar}
}
