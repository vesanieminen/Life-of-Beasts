import * as T from 'three'
import {Body,Box,Vec3} from 'cannon-es'
import {batch} from './vehicles.js'
import {pier} from './ocean.js'

export const deck=1.6
const navy=0x14395b,cream=0xfff6df,gold=0xffc33c,glass=0x60ceef,tomato=0xfa5139
export const lines=[
 {kind:'cargo',name:'Boxcar Belle',color:0xe75638,game:'Match the cargo'},
 {kind:'trawl',name:'Flying Fish',color:0x00a589,game:'Net three fish'},
 {kind:'relay',name:'Sunbeam',color:0x6559ce,game:'Beacon dash'}
]

function banner(g,title,subtitle,x,y,z,w){
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 canvas.width=512;canvas.height=148
 c.fillStyle='#153756';c.strokeStyle='#ffcb36';c.lineWidth=7
 c.beginPath();c.roundRect(5,5,502,138,26);c.fill();c.stroke()
 c.textAlign='center';c.fillStyle='#fff6dd';c.font='900 57px sans-serif';c.fillText(title,256,69,472)
 c.fillStyle='#63fcd7';c.font='800 37px sans-serif';c.fillText(subtitle,256,118,472)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 sprite.position.set(x,y,z);sprite.scale.set(w,w*148/512,1);g.add(sprite)
 return sprite
}

export function pierDeck({root,site,group,body,box,cyl,egg}){
 for(let i=0;i<8;i++)for(let j=0;j<4;j++){
   const x=pier.x-7+i*2,z=pier.z-3+j*2
   const g=group(root,x,0,z)
   const part=site.floor('dock',body(0,x,-.62,z,2,1.24,2),g,2,2,0xbe7744,'wood',6)
   part.floor.pier=true
   box(g,navy,0,-.7,0,1.99,1,1.99)
   for(let k=0;k<4;k++)box(g,(i+j+k)%2?0xd89b58:0xf2b56c,0,-.112,k*.5-.75,1.996,.224,.487)
   if(i===0||i===7){
     const u=i?.8:-.8
     box(g,cream,u,.013,0,.25,.04,2)
     box(g,gold,u,.038,0,.26,.02,.78)
     if(!j||j===3){
       cyl(g,navy,u,.652,0,.16,1.31)
       cyl(g,gold,u,1.3,0,.28,.18)
       egg(g,cream,u,1.56,0,.236)
     }
   }
   if((i===1||i===5)&&j>1)for(const d of [-1,1])
     box(g,cream,1+d*.31,.018,0,.176,.038,1.12).rotation.y=-d*.68
   batch(g)
   if(i===0&&j===3)banner(g,'Bluewater Pier','Follow a ship • Board at sea',.24,2.38,0,4.4)
 }
}

function shipModel(ctx,line){
 const {group,box,cyl,egg}=ctx
 const g=new T.Group(),paint=line.color
 // A low stern keeps the deck visible from the boarding spot. The tall
 // bridge at the bow has a matching second shape on the moving collider.
 box(g,navy,0,-.38,0,10.96,2.38,27.94,.39)
 box(g,paint,0,.61,0,11.02,1.59,27.96,.21)
 box(g,cream,0,.99,0,11.04,.192,27.98)
 egg(g,paint,0,.17,12.41,5.48,1.34,4.52)
 box(g,navy,0,1.39,0,11.1,.287,28.09,.084)
 for(let i=0;i<32;i++)box(g,i%2?0xe1b478:0xecc288,0,1.548,-13.56+i*.875,10.925,.104,.859)
 for(const s of [-1,1]){
   box(g,cream,s*4.91,1.616,0,.159,.033,27.31)
   for(let i=-6;i<=6;i++){
     if(i!==-4&&i!==-3){
       cyl(g,navy,s*5.396,1.91,i*2,.065,.692)
       box(g,cream,s*5.397,2.23,i*2,.105,.112,2.05)
     }
     if(i%2===0){
       cyl(g,navy,s*5.54,.431,i*2,.38,.15).rotation.z=Math.PI/2
       cyl(g,glass,s*5.617,.431,i*2,.268,.162).rotation.z=Math.PI/2
     }
   }
   for(const z of [-8,-6])cyl(g,gold,s*5.608,.436,z,.074,2.92)
   for(let i=0;i<8;i++)cyl(g,cream,s*5.608,-.811+i*.35,-7,.052,2.048).rotation.x=Math.PI/2
   for(const z of [1,9]){
     const buoy=new T.Mesh(new T.TorusGeometry(.493,.145,7,18),new T.MeshStandardMaterial({color:tomato}))
     buoy.position.set(s*5.768,1.72,z);buoy.rotation.y=Math.PI/2;g.add(buoy)
     for(const a of [-1,1])box(g,cream,s*5.769,1.72+a*.488,z,.31,.324,.19)
   }
 }
 box(g,cream,0,3.43,11.462,9.15,3.64,4.65,.21)
 box(g,paint,0,2.04,11.43,9.18,.81,4.78)
 box(g,navy,0,4.245,11.46,9.22,1.12,4.747)
 for(let i=-3;i<=3;i++)for(const s of [-1,1])box(g,glass,1.237*i,4.24,11.46+s*2.39,1.088,.873,.098)
 for(const s of [-1,1])for(let i=-1;i<=1;i++)box(g,glass,s*4.611,4.24,11.46+1.311*i,.098,.873,1.119)
 box(g,paint,0,5.282,11.462,9.67,.318,5.22,.136)
 box(g,navy,0,2.62,9.07,1.26,2.052,.286)
 egg(g,gold,.394,2.587,8.902,.096)
 for(const s of [-1,1]){
   cyl(g,navy,s*4.36,5.79,11.32,.072,1.029)
   egg(g,s===1?0x22ed95:0xff3225,s*4.36,6.392,11.32,.164)
 }
 cyl(g,navy,0,7.351,11.423,.109,4.24)
 box(g,paint,1.148,8.882,11.423,2.396,1.106,.102)
 box(g,cream,.787,8.882,11.356,.244,1.106,.106)
 if(line.kind==='cargo'){
   for(const s of [-1,1])for(let i=0;i<2;i++){
     const x=s*2.52,y=6.126+i*1.387,c=[0x1b8ddb,gold,paint,0x1aac88][i+(s+1)]
     box(g,c,x,y,11.614,3.742,1.376,3.41)
     for(let j=-4;j<=4;j++)box(g,c,x+j*.401,y,9.877,.166,1.25,.134)
   }
 }else if(line.kind==='trawl'){
   for(const s of [-1,1]){
     cyl(g,gold,s*2.68,7.961,11.44,.197,6.078).rotation.z=-s*.534
     cyl(g,navy,s*4.202,8.48,11.44,.056,4.056)
     for(let i=0;i<3;i++)egg(g,[gold,cream,tomato][i],s*(2.88-i*.76),6.125,10.72,.536,.616,.536)
   }
 }else{
   for(const s of [-1,1]){
     cyl(g,navy,s*2.637,6.391,11.462,.548,2)
     egg(g,cream,s*2.637,7.758,11.462,1.381,1.381,1.381)
     cyl(g,paint,s*2.637,7.736,11.462,1.403,.193)
   }
 }
 batch(g)
 const bridge=group(g,0,7.129,11.43)
 box(bridge,navy,0,0,0,4.085,.211,.365)
 box(bridge,cream,0,0,.19,3.976,.179,.048)
 batch(bridge)
 banner(g,line.name,line.game,0,6.981,8.69,7)
 return g
}

// Ships of the same line share merged geometry and materials. Only the
// antenna, challenges and wake need updating while a vessel is nearby.
export function makeFleet(ctx){
 const {root,body,site}=ctx
 const ships=[]
 for(const line of lines){
   const model=shipModel(ctx,line)
   for(let i=0;i<2;i++){
     const g=i?model.clone():model
     root.add(g)
     const b=body(0,0,0,0,11,deck*2,28)
     b.type=Body.KINEMATIC
     b.addShape(new Box(new Vec3(4.62,1.84,2.37)),new Vec3(0,3.44,11.46))
     b.updateMassProperties()
     const part=site.add('ocean ship',b,g,'metal',28)
     ships.push({...line,b,part,pos:b.position,g,antenna:g.children[1],crew:new Map()})
   }
 }
 return ships
}
