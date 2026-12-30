// Fixed furnishings share the building batches and damage owners. Keep a
// central aisle clear in cottages and leave purchased furniture slots free.
const cream=0xfff2d3,wood=0xb06d42,gold=0xffba24,ink=0x203854,red=0xe94352,mint=0x29b699
const colors=[0xbf4967,0x3075b2,0xf38b31,0x2d9974,0x8e55bf,0x2b99b6,0xc8623b,0x75963e,0xb04639]
const timber=[0x864532,0xc98348,0x705048,0xe4ae70,0x395872]
const interests=['piano','fish tank','potting bench','easel','sewing desk','record player','model boat','writing desk']
export function homeDecor({solid,block,ball,post}){
 const homes=[]
 function style(x,y,z,w,d,type){
   const id=homes.length,n=id*37
   const h={id,x,y,z,w,d,type,accent:colors[n%colors.length],oak:timber[n%timber.length],
     hobby:interests[n%interests.length],side:Math.floor(n/8)%2?1:-1}
   homes.push(h)
   return h
 }
 // A different piece of furniture tells each host's story. The same
 // details fit a studio console, a full workbench or an upstairs flat.
 function workshop(h,stand,a,c,size){
   const {x,y,z,accent,oak,hobby}=h
   const B=(col,u,b,v,w,t,d,r)=>block(col,x+a+u*size,y+b,z+c+v*size,w*size,t,d*size,r)
   const O=(col,u,b,v,w,t,d)=>ball(col,x+a+u*size,y+b,z+c+v*size,w*size,t,d*size)
   const P=(col,u,b,v,r,t)=>post(col,x+a+u*size,y+b,z+c+v*size,r*size,t)
   h.work=stand(hobby,a,c,2.1*size,1.04,.93*size)
   for(const s of [-1,1])B(oak,s*.84,.506,0,.19,1.028,.79)
   B(oak,0,.94,0,2.1,.19,.95)
   B(accent,0,.68,0,1.7,.32,.72);O(gold,0,.68,.39,.066,.061,.053)
   switch(hobby){
     case 'piano':
       B(ink,0,1.43,-.22,2.08,.96,.49)
       B(oak,0,1.96,-.21,2.16,.11,.56)
       for(let i=0;i<14;i++){
         const u=(i-6.5)*.14
         B(cream,u,1.06,.22,.13,.09,.43)
         if(i%7!==2&&i%7!==6)B(ink,u+.07,1.14,.11,.081,.083,.237)
       }
       B(cream,0,1.53,.04,.68,.48,.04);B(gold,0,1.56,.07,.45,.056,.03)
       break
     case 'fish tank':
       B(0x64ceef,0,1.54,0,1.88,.97,.78)
       for(const t of [1.12,2.03])B(ink,0,t,0,2,.15,.87)
       for(const s of [-1,1]){
         O(mint,s*.74,1.4,.4,.12,.27,.055)
         O(s<0?gold:red,s*.28,1.6+s*.15,.41,.203,.13,.058)
         O(cream,s*.49,1.6+s*.15,.41,.09,.112,.05)
         O(ink,s*.18,1.63+s*.15,.47,.03,.03,.025)
       }
       break
     case 'potting bench':
       for(let i=-1;i<=1;i++){
         const a=i*.68
         P(i===0?cream:accent,a,1.23,0,.262,.39)
         P(oak,a,1.41,0,.301,.097)
         P(0x3e8440,a,1.62,0,.038,.49)
         for(const s of [-1,1])O(mint,a+s*.13,1.56+s*.068,0,.142,.094,.1)
         O([red,gold,cream][i+1],a,1.87,0,.187,.18,.18)
       }
       break
     case 'easel':
       B(wood,0,1.73,-.08,.12,1.45,.14)
       B(oak,0,1.8,.01,1.45,1.11,.12);B(cream,0,1.8,.09,1.34,.99,.05)
       O(gold,-.31,1.99,.14,.21,.203,.04);B(accent,0,1.52,.14,1.34,.4,.048)
       O(mint,.41,1.71,.15,.203,.323,.044)
       for(let i=0;i<4;i++)P([gold,red,mint,ink][i],i*.31-.5,1.132,.31,.11,.18)
       break
     case 'sewing desk':
       B(cream,-.45,1.19,0,.8,.31,.51);B(cream,-.45,1.65,0,.88,.25,.38)
       B(cream,-.132,1.34,0,.24,.56,.42);P(ink,-.7,1.41,0,.021,.34)
       P(red,-.28,1.86,0,.082,.23)
       for(let i=0;i<4;i++)B([cream,mint,accent,gold][i],.52,1.105+i*.144,0,.83,.14,.75,i*.13)
       B(accent,-.52,1.13,.478,.56,.48,.035)
       break
     case 'record player':
       for(const s of [-1,1]){
         B(ink,s*.779,1.46,0,.47,.86,.54)
         O(accent,s*.779,1.33,.27,.189,.189,.065)
         O(cream,s*.779,1.68,.27,.115,.115,.065)
       }
       B(accent,0,1.16,0,1.04,.235,.89);P(ink,0,1.295,0,.394,.055)
       P(gold,0,1.335,0,.148,.026);B(cream,.28,1.4,-.04,.052,.054,.558,-.26)
       break
     case 'model boat':
       B(ink,0,1.112,0,1.76,.18,.63)
       B(accent,0,1.34,0,1.52,.28,.46);B(cream,0,1.51,0,1.69,.097,.56)
       P(oak,0,1.96,0,.044,1.11);B(red,.18,2.44,0,.36,.19,.07)
       for(let i=0;i<6;i++)B(cream,-.056*(6-i),1.61+i*.12,0,.112*(6-i),.124,.068)
       B(gold,.32,1.79,0,.4,.41,.08)
       break
     case 'writing desk':
       B(ink,-.266,1.38,0,1.1,.699,.104);B(0x84e1ed,-.266,1.38,.059,.97,.573,.035)
       B(ink,-.266,1.074,.211,1.1,.086,.454)
       for(let i=0;i<4;i++)B([cream,gold,accent,mint][i],.641,1.113+i*.15,0,.55,.146,.724,-i*.12)
   }
 }
 function cottage({x,y=0,z,w,d,floor},fixture=solid,rural=false){
   y=floor||y
   const h=style(x,y,z,w,d,rural?'country':'harbor')
   const {oak,accent,side}=h
   const stand=(name,a,c,width,height,depth)=>fixture(name,x+a,y+height/2,z+c,width,height,depth,'wood',4)
   const large=rural||w>=11,compact=w<=8
   const a=side*(rural?3.13:large?2.54:compact?1.52:1.75)
   const c=rural?2.33:large?1.12:1
   const width=rural?2.06:large?1.56:compact?.94:1.21,depth=rural?1.16:.76
   const tx=x+a,tz=z+c
   const table=stand('kitchen table',a,c,width,.98,depth)
   for(const s of [-1,1])block(oak,tx+s*width*.38,y+.456,tz,.107,.928,depth*.8)
   block(oak,tx,y+.89,tz,width,.14,depth)
   block(accent,tx,y+.967,tz,width*.61,.024,depth+.025)
   for(const s of [-1,1])block(cream,tx+s*width*.26,y+.982,tz,width*.038,.016,depth+.024)
   if(rural){
     const u=x+a,v=z+.11
     stand('kitchen',a,.11,2.8,1.04,1.06)
     block(accent,u,y+.505,v,2.8,1,1.03)
     block(cream,u,y+1.01,v,2.86,.13,1.11)
     block(ink,u-.68,y+.51,v+.523,1.16,.61,.077)
     for(const s of [-1,1]){
       post(ink,u-.69+s*.31,y+1.096,v,.246,.05)
       ball(gold,u+.66+s*.14,y+.72,v+.57,.073)
     }
     block(oak,u+.66,y+.52,v+.529,.047,.89,.047)
     post(cream,u-.47,y+1.32,v,.261,.4);post(ink,u-.47,y+1.54,v,.289,.07)
     ball(red,u-.47,y+1.618,v,.074)
     for(let i=0;i<3;i++)ball([gold,mint,red][i],u+.46+i*.23,y+1.21,v,.135)
     stand('dining bench',a,c+1.22,1.91,.58,.54)
     for(const s of [-1,1])block(oak,tx+s*.68,y+.26,tz+1.22,.15,.52,.52)
     block(accent,tx,y+.55,tz+1.22,1.91,.17,.54)
   }
   workshop(h,stand,-a,rural?.27:c,compact?.45:large?1:.6)
   const near=rural?1.34:.22,offset=rural?2.18:Math.abs(a)-.36
   h.table=table;h.top=y+.99
   h.path=[[a,near,Math.PI],[0,near,0],[-offset,near,rural?Math.PI:0],[0,near,0]]
   h.place=[rural?a:side*.54,rural?1.31:c,rural?0:side*Math.PI/2]
   return h
 }
 function flat(x,y,z,stand,table){
   const h=style(x,y,z,18,16,'flat')
   workshop(h,stand,4.14,3.72,1.15)
   h.table=table;h.top=y+1.052
   h.path=[[-5,2.37,Math.PI],[-3.46,3.83,0],[-6.74,3.68,Math.PI],[-5,3.34,0]]
   h.place=[-5.13,4.03,0]
   return h
 }
 return {homes,cottage,flat}
}
