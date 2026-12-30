// Local coordinates use the centre of each floor. Every display has one
// collision body, with its individual products attached as batched details.
const white=0xfffaeb,ink=0x203958,teal=0x008f82,wood=0xb87548,cream=0xffdfa4,steel=0x607a94,
      red=0xe9383c,blue=0x178dc8,mint=0x52d2b8,gold=0xffba24,leaf=0x79b638
const colors=[red,blue,gold,teal,cream,0xde78a0]
const sides=[-1,1]
const guides=[
 'Double jump · Press Jump again in the air to flip',
 'Wall climb · Hold both grips against a wall, then jump',
 'Throw farther · Spin with the punch buttons before throwing',
 'Fix a wall · Collect a scrap nut, then face the damage'
]
export function furnish({district,plot,x,y,z,accent,trim,level,fl,partition,furnishing}){
 const {paint,block,ball,post,sign}=district,{kind}=plot
 const B=(color,a,b,c,...size)=>block(color,x+a,y+b,z+c,...size)
 const O=(color,a,b,c,...size)=>ball(color,x+a,y+b,z+c,...size)
 const P=(color,a,b,c,...size)=>post(color,x+a,y+b,z+c,...size)
 const label=(title,a,b,c,w,bg=accent)=>sign(title,x+a,y+b,z+c,w,bg)
 const stand=(name,a,c,w,h,d,m)=>furnishing(name,a,h/2,c,w,h,d,m)
 function offer(part,product,price,service){plot.stock.push({part,product,price,service})}
 function counter(a,c,service,product,price){
   const q=stand('checkout',a,c,2.32,1.08,1.1,'metal')
   B(accent,a,.54,c,2.3,1.04,1.05);B(white,a,1.05,c,2.36,.14,1.17)
   B(ink,a-.48,1.14,c,1.14,.055,.87)
   B(ink,a+.64,1.4,c,.14,.56,.14)
   B(ink,a+.64,1.66,c,.84,.6,.16)
   B(0x58bee1,a+.64,1.66,c+.1,.72,.48,.06)
   for(let j=0;j<3;j++)B(white,a+.62,1.79-j*.115,c+.14,j===2?.29:.5,.044,.026)
   B(trim,a+.47,1.17,c+.4,.66,.1,.22)
   if(service==='checkout'){
     plot.checkout=q
     P(steel,a-1.02,1.88,c-.37,.043,1.82)
     B(accent,a-.28,2.71,c-.37,1.74,.47,.12)
     label('CHECKOUT',a-.28,2.71,c-.298,1.7)
   }
   label(service==='read'?'FIELD GUIDES':product.toUpperCase(),a,.61,c+.545,2.14)
   if(service)offer(q,product,price,service)
 }
 function shelf(a,c,title,price,product){
   const fresh={Apples:red,Oranges:0xff8627,Pears:0x9aca38,Tomatoes:0xdc3324,Lemons:gold,
     Peaches:0xff9876,Plums:0x804ba7,'Red onions':0xc05284}
   const low=!!fresh[title]||['Baguettes','Cheese','Cupcakes','Cookies','Bagels','Salmon','Melons'].includes(title)
   const part=stand('shelves',a,c,2.36,low?1.32:2.22,1.13,low?'wood':'metal')
   const h=low?1.02:2.22,col=low?wood:ink
   B(col,a,h/2,c-.49,2.34,h,.13)
   for(const s of sides)B(col,a+s*1.12,h/2,c+.065,.105,h,.98)
   if(low){
     B(wood,a,.46,c,2.33,.91,1.04)
     B(cream,a,.94,c,2.28,.13,1.03)
     for(const side of sides)B(wood,a,1.08,c+side*.49,2.34,.19,.09)
     for(let i=0;i<5;i++)for(let row=0;row<2;row++){
       const u=a+(i-2)*.416,v=c+(row-.5)*.416
       if(title==='Baguettes'){
         O(0xe08727,u,1.13,v,.167,.147,.45)
         for(let j=-1;j<=1;j++)B(cream,u,1.27,v+j*.12,.16,.026,.046,.33)
       }else if(title==='Cheese'){
         P(gold,u,1.1,v,.19,.22);P(cream,u,1.216,v,.129,.012)
       }else if(title==='Cupcakes'){
         P(cream,u,1.1,v,.135,.18);O(0xff91b5,u,1.23,v,.17,.12,.17);O(red,u,1.37,v,.052)
       }else{
         if(title==='Cookies'||title==='Bagels'){
           P(title==='Cookies'?0xd68b4b:0xf7ba66,u,1.109,v,.19,.11)
           for(let j=0;j<3;j++)P(title==='Cookies'?0x673117:wood,u+Math.cos(j*2.1)*.095,1.169,v+Math.sin(j*2.1)*.095,.032,.018)
           if(title==='Bagels')P(wood,u,1.173,v,.071,.02)
         }else if(title==='Salmon'){
           O(0xff9273,u,1.125,v,.14,.071,.22)
           for(let j=-1;j<=1;j++)B(white,u,1.19,v+j*.087,.21,.012,.02)
         }else if(title==='Melons'){
           O(teal,u,1.24,v,.204,.186,.214)
           O(leaf,u,1.24,v,.132,.193,.219)
         }else{
           O(fresh[title],u,1.18,v,.205)
           if(title==='Pears')O(fresh[title],u,1.32,v,.127)
           O(0x32854e,u+.053,1.38,v,.084,.03,.044)
         }
       }
     }
   }else{
     for(let row=0;row<3;row++){
       const up=.21+row*.635
       B(white,a,up,c,2.24,.088,1.07)
       for(let i=0;i<6;i++){
         const u=a+(i-2.5)*.346,color=colors[(row*2+i)%colors.length]
         if(['Apple juice','Orange juice','Sparkling water','Milk'].includes(title)){
           if(title!=='Milk'){
             P(title==='Apple juice'?leaf:title==='Orange juice'?gold:0x75d3e2,u,up+.235,c+.17,.128,.39)
             P(white,u,up+.28,c+.17,.132,.14);P(leaf,u,up+.457,c+.17,.087,.08)
           }else{
             B(white,u,up+.274,c+.16,.284,.45,.34)
             B(blue,u,up+.27,c+.33,.286,.19,.04);B(blue,u,up+.5,c+.16,.23,.084,.28)
           }
         }else if(title==='Paint'){
           P(color,u,up+.23,c+.16,.142,.4);P(white,u,up+.44,c+.16,.152,.04)
         }else if(title==='Hammers'){
           B(wood,u,up+.26,c+.21,.09,.43,.09)
           B(0x72829a,u,up+.48,c+.21,.28,.14,.15)
         }else{
           const height=.41+(i%3)*.035
           B(plot.regional?colors[(i%2+title.charCodeAt(1))%colors.length]:color,u,up+.047+height/2,c+.14,.29,height,.5)
           B(white,u,up+.32,c+.399,.23,.081,.032)
           B(cream,u,up+.18,c+.4,.164,.035,.034)
         }
       }
     }
   }
   label(title.toUpperCase()+(price?'  '+price:''),a,low?.56:2.13,c+.586,2.24)
   if(price)offer(part,title,price,kind==='supermarket'?'food':'meal')
   if(product)offer(part,product,0,'read')
 }
 function table(a,c,food=false){
   const part=stand('table',a,c,2.2,1.03,1.2)
   for(const s of sides)B(wood,a+s*.91,.48,c,.14,.96,1.06)
   B(cream,a,.965,c,2.24,.15,1.22)
   if(food){
     for(const s of sides){
       const u=a+s*.55
       P(white,u,1.073,c,.38,.06)
       for(let j=0;j<4;j++)P([gold,leaf,0x844022,gold][j],u,1.14+j*.073,c,.246,.078)
       P(red,u,1.27,c-.44,.112,.39);P(white,u,1.48,c-.44,.121,.046)
     }
   }
   return part
 }
 function seat(a,c,sign){
   stand('chair',a,c,1.13,.77,.91)
   B(ink,a,.325,c,.19,.64,.19);B(trim,a,.73,c,1.13,.17,.9)
   B(accent,a,1.06,c+sign*.38,1.09,.73,.15)
 }
 function desk(a,c){
   table(a,c)
   B(ink,a,1.29,c-.22,.13,.52,.11)
   B(ink,a,1.6,c-.22,1.34,.86,.14)
   B(0x58bee1,a,1.6,c-.137,1.21,.73,.04)
   B(steel,a,1.09,c+.31,1,.072,.38)
   P(red,a+.83,1.27,c+.05,.13,.43)
 }
 function bed(a,c,hospital=false){
   stand('bed',a,c,1.91,.871,2.38)
   B(hospital?ink:wood,a,.35,c,1.89,.69,2.38)
   B(white,a,.81,c,1.89,.23,2.37)
   B(white,a,1.055,c-.8,1.32,.27,.54)
   B(hospital?mint:trim,a,.943,c+.43,1.91,.16,1.55)
   B(hospital?teal:accent,a,1.03,c+.78,1.87,.04,.16)
   if(hospital)for(const u of sides)B(white,a+u*.88,1.07,c+.31,.08,.23,1.45)
 }
 function lounge(a,c){
   stand('sofa',a,c,2.39,1.01,1.04)
   B(accent,a,.39,c,2.39,.68,1.11)
   B(accent,a,.92,c-.43,2.39,.94,.24)
   for(const s of sides){
     B(trim,a+s*.53,.78,c,1.03,.22,.85)
     B(white,a+s*.8,1.11,c-.08,.46,.49,.21)
   }
   table(a,c+2.24)
   B(blue,a-.43,1.08,c+2.12,.8,.081,.58,-.19)
   P(white,a+.58,1.26,c+2.41,.2,.44)
   for(let i=-1;i<=1;i++)O(leaf,a+.58+i*.21,1.6,c+2.41,.16,.32,.16)
 }
 function kitchen(a,c){
   stand('fridge',a-1.82,c,1.44,2.39,1.15,'metal')
   B(white,a-1.82,1.19,c,1.44,2.38,1.15)
   B(ink,a-1.82,1.58,c+.59,1.46,.07,.07);B(steel,a-1.34,1.22,c+.62,.079,.52,.11)
   stand('oven',a,c,1.89,1.09,1.12,'metal')
   B(white,a,.54,c,1.84,1.08,1.11)
   B(ink,a,.44,c+.58,1.57,.66,.07)
   for(const s of sides){
     P(steel,a+s*.46,1.102,c,.344,.055)
     O(trim,a+s*.46,.944,c+.57,.09)
   }
 }
 if(plot.regional){
   // Products face south. Leave cross aisles between every pair of
   // stands and a clear route from the door to the refrigerated cases.
   const rows=[
     ['ORCHARD',0x39885a,['Apples','Pears','Oranges','Lemons','Peaches','Plums','Red onions','Tomatoes']],
     ['BAKERY',0xc45232,['Baguettes','Bagels','Cupcakes','Cookies','Melons','Orange juice','Apple juice','Sparkling water']],
     ['PANTRY',0xb47020,['Pasta','Rice','Oats','Granola','Corn flakes','Flour','Cocoa','Coffee']],
     ['CHILLED',0x137cb3,['Milk','Yogurt','Cheese','Butter','Salmon','Ice cream','Sorbet','Peas']]
   ]
   const prices=[2,2,2,1,3,2,2,2, 3,2,3,2,3,3,3,2, 3,2,2,3,2,2,4,4, 2,3,4,3,5,4,3,2]
   rows.forEach(([title,color,names],r)=>{
     const v=7-r*6.3
     names.forEach((product,i)=>{
       const u=(i-3.5)*5.11+(i<4?-1.35:1.35)
       shelf(u,v,product,prices[r*8+i])
       B(color,u,.08,v+.58,2.38,.15,.077)
       if(r===3){
         for(const s of sides)B(white,u+s*1.24,1.3,v,.13,2.6,1.26)
         B(mint,u,2.47,v,2.44,.2,1.25)
         B(0xffe379,u,2.35,v+.52,2.2,.055,.12)
       }
     })
     for(const s of sides){
       const u=s*4.04
       paint(fl.pick(x+u,y,z+v))
       B(color,u,3.21,v,4.14,.86,.15)
       for(const j of sides)P(ink,u+j*1.44,3.86,v,.034,.45)
       label((r+1)+'   '+title,u,3.21,v+.079,3.95,color)
     }
   })
   for(const s of sides){
     for(const i of [0,1]){
       const u=s*(4.4+i*5.76)
       counter(u,14.4,'checkout','Pay here')
       B(gold,u,1.87,14.01,.57,.53,.1)
       label(String(s<0?2-i:3+i),u,1.87,14.067,.47,accent)
       // Long conveyor, bagging end and lane divider.
       const lane=u+s*1.86
       stand('conveyor',lane,13.07,1.03,.86,3.69,'metal')
       B(steel,lane,.42,13.07,1.03,.84,3.69)
       B(ink,lane,.85,13.07,.91,.08,3.62)
       for(let n=-4;n<=4;n++)B(0x457087,lane,.9,13.07+n*.38,.87,.024,.048)
     }
     partition(s*14,-14.58,24.38,.23)
     for(let i=0;i<5;i++){
       const u=s*(4.8+i*4.62)
       stand('pallet',u,-16.53,2.17,1.62,1.52)
       for(let j=0;j<3;j++){
         B(wood,u,.27+j*.545,-16.53,2.13,.53,1.5)
         B(cream,u,.27+j*.545,-15.77,.25,.53,.02)
       }
     }
     for(const v of [-10.3,-4,2.3,8.6]){
       stand('freezer',s*24,v,1.52,1.17,4.52,'metal')
       B(white,s*24,.56,v,1.52,1.12,4.51)
       for(const j of [-1,0,1])B(0x89d7ee,s*24,1.115,v+1.5*j,1.39,.12,1.4)
     }
     // Café seating against the street windows.
     for(const u of [17,21.6]){
       table(s*u,14.5,true)
       for(const j of sides)seat(s*u,14.5+j*1.22,j)
     }
   }
   return
 }
 if(kind==='supermarket'){
   const groceries=[['Apples',2],['Oranges',2],['Baguettes',3],['Cheese',4],
     ['Milk',2],['Orange juice',3],['Oats',2],['Pasta',3]]
   groceries.forEach(([title,price],i)=>shelf([-8.5,-4,4,8.5][i%4],i<4?1.4:-3.35,title,price))
   counter(3.21,6.43,'checkout','Pay here')
   // Stock room with a central aisle, cold storage and a packing bench.
   for(const s of sides){
     partition(6.7*s,-5.73,9.97,.2)
     shelf(s*8,-7.77,'Pasta');shelf(s*4,-7.77,'Milk')
     for(let i=0;i<3;i++){
       const a=s*(7.1+i*1.42)
       stand('freezer',a,6.13,1.38,1.13,1.23,'metal')
       B(white,a,.55,6.13,1.35,1.1,1.19)
       B(0x87d9ef,a,1.09,6.13,1.22,.092,1.1)
       B(steel,a,1.16,6.13,.07,.08,1.11)
       label('FROZEN',a,.61,6.744,1.21,teal)
     }
   }
   // A wire cart by the front windows.
   stand('cart',-3.23,6.49,1.46,.99,.98,'metal')
   for(const s of sides){
     for(const t of sides)O(ink,-3.23+s*.56,.18,6.49+t*.37,.137)
     for(let i=0;i<4;i++)B(steel,-3.23,.42+i*.18,6.49+s*.43,1.44,.048,.054)
     B(red,-3.23+s*.72,.96,6.49,.08,.11,.95)
   }
   for(let i=-3;i<=3;i++)for(const s of sides)P(steel,-3.23+i*.221,.66,6.49+s*.43,.031,.64)
   B(steel,-3.23,.37,6.49,1.41,.07,.92)
   return
 }
 if(kind==='hardware'||kind==='bookstore'){
   const hardware=kind==='hardware'
   for(let i=0;i<4;i++){
     const a=[-6.46,-3.36,3.36,6.46][i]
     shelf(a,-4.76,hardware?i%2?'Paint':'Hammers':['Travel','Nature','Science','Comics'][i],0,hardware?null:guides[i])
     shelf(a,-.42,hardware?i%2?'Hammers':'Paint':['Sports','History','Art','Cooking'][i],0,hardware?null:guides[3-i])
   }
   counter(3.31,4.76,hardware?'helmet':'read',hardware?'Safety helmet':guides[1],3)
   if(hardware){
     paint(plot.stock[0].part)
     O(gold,2.8,1.35,4.76,.39,.27,.39);P(gold,2.8,1.25,4.76,.454,.07)
   }else lounge(-4.76,3.17)
   return
 }
 if(kind==='bakery'||kind==='diner'){
   const bakery=kind==='bakery'
   for(const s of sides){
     partition(5.12*s,-3.73,6.82,.22)
     kitchen(5*s,-6.29)
     table(5.8*s,4.15,true)
     for(const t of sides)seat(5.8*s,4.15+t*1.16,t)
   }
   counter(3.21,-.78,'meal',bakery?'Fruit tart':'Lunch plate',4)
   if(bakery){shelf(-3.57,-.78,'Baguettes',2);shelf(-6.43,-.78,'Cupcakes',3)}
   else {table(-5.36,-.73,true);for(const t of sides)seat(-5.36,-.73+t*1.16,t)}
   return
 }

 // Two rooms off the west side of a full-length hall. The east room
 // leaves clear landings at both ends of the stairway.
 partition(-5.22,0,7.12,.21)
 for(const s of sides){
   partition(-1.66,s*6.45,.21,2.5)
   partition(1.66,s*3.31,.21,3.71)
 }
 partition(-1.66,0,.21,5.25)
 for(const s of sides)partition(4.09,s*5.13,5.02,.21)
 partition(6.46,0,.21,10.28)
 if(kind==='apartment'){
   bed(-6.65,-5.82);desk(-3.16,-6.53)
   kitchen(-5.04,1.1)
   const host=district.residences.flat(x,y,z,stand,table(-5.13,5.12))
   if(level)host.slab=(a,c)=>fl.pick(a,y,c)
   paint(host.table)
   B(host.accent,-5.13,1.046,5.12,1.47,.014,1.24)
   seat(-5.13,6.39,1)
   lounge(4.12,-2.77)
 }else if(kind==='clinic'){
   for(const s of sides){
     bed(-7.3,s*4.05,true)
     bed(-4.1,s*4.05,true)
     const a=-5.74
     stand('heart monitor',a,s*4.05-.89,.71,1.75,.41,'metal')
     P(steel,a,.78,s*4.05-.89,.087,1.56)
     B(ink,a,1.61,s*4.05-.89,.79,.64,.21)
     for(let i=0;i<6;i++)B(mint,a+(i-2.5)*.11,1.61+(i===2?.16:i===3?-.13:0),s*4.05-.76,.11,.084,.064)
   }
   if(level)desk(4.2,-2.53)
   else counter(4.17,-2.6,'checkup','Check in')
   lounge(4.17,1.26)
 }else{
   for(const offset of [-4,4]){
     const a=-5.23,c=offset-3.24
     stand('blackboard',a,c,2.39,2.37,.17)
     B(wood,a,1.83,c,2.39,1.56,.14);B(0x136154,a,1.83,c+.09,2.2,1.37,.066)
     label(level?'A   B   C':'2 + 3 = 5',a,1.91,c+.133,2.12,0x136154)
     for(const s of sides){
       const u=a+s*1.34
       table(u,offset-.47);seat(u,offset+.68,1)
       B(blue,u-.46,1.077,offset-.51,.48,.08,.66)
       B(white,u-.46,1.12,offset-.51,.45,.019,.61)
       B(gold,u+.25,1.064,offset-.51,.042,.04,.48,.24)
     }
   }
   desk(4.18,-2.77);shelf(4.18,2.76,level?'Science':'Library')
 }
}
