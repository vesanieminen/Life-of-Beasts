// These details go through the district instance batches. Call each
// decorator while its supporting panel is selected. Floor markings use
// plain, shallow boxes so a missing tile cuts through every layer of paint.
const cream=0xfff5dc,white=0xfffdf5,ink=0x203759,gold=0xffc13b,wood=0xb3673e,
 sky=0x57cde4,glow=0xffdf83,teal=0x00a891,leaf=0x64bf48,red=0xf75248

export function interiors({block,ball,post,trim}){
 const {slat,wheel,peak}=trim
 function till(x,z,color){
   // The register, customer display, printed slip and shopping bag stay
   // inside the physical footprint of the existing counter.
   const a=x+.73,b=z+.37
   block(ink,a,1.196,b,.46,.15,.43)
   block(ink,a,1.407,b-.07,.42,.29,.12)
   block(0x75edbc,a,1.418,b,.33,.18,.03)
   for(let i=0;i<3;i++)block(ink,a+i*.077-.052,1.406,b+.02,.045,.095,.023)
   block(white,a,1.28,b+.13,.231,.019,.26)
   block(white,a,1.188,b+.266,.231,.196,.019)
   for(let i=0;i<3;i++)block(ink,a,1.236-i*.048,b+.278,.14,.017,.013)
   const bag=x-.694
   block(0xffcd85,bag,1.33,b,.39,.42,.31)
   block(0x915530,bag,1.55,b,.38,.032,.3)
   wheel(wood,bag,1.58,b+.059,.112)
   block(color,bag,1.34,b+.16,.29,.27,.03)
   slat(cream,bag,1.34,b+.181,.14,.14,.02,.785)
   for(const s of [-1,1])block(color,x+s*.982,.54,z+.738,.085,.89,.053)
   block(cream,x,.393,z+.742,1.73,.062,.047)
   for(let i=-1;i<=1;i++)slat(white,x+i*.32,.685,z+.77,.154,.154,.034,.785)
 }

 function shop(name,x,z,w,h,color){
   const medic=name==='RESCUE',market=name==='MARKET',fashion=name==='BAY THREADS'
   const garage=name==='GARAGE'
   const y=1.84
   for(const s of [-1,1]){
     const a=x+s*w*.343
     // Two different window-like illustrations behind the shelves.
     block(cream,a,y,z,.152*w,2.39,.092)
     block(garage?ink:fashion?0x65399d:medic?0x11608a:market?0x187564:0x168fd2,
       a,y,z+.067,.143*w,2.24,.056)
     const b=z+.119
     if(medic){
       if(s<0){
         for(let j=0;j<3;j++){
           const v=y+.6-j*.61
           block(white,a,v,b,.449,.449,.039)
           block(red,a,v,b+.029,.303,.091,.022)
           block(red,a,v,b+.029,.091,.303,.022)
         }
       }else{
         block(gold,a,y,b,.13,1.74,.073)
         for(let j=-1;j<2;j++){
           wheel(white,a,y+j*.694,b+.03,.314)
           for(const k of [-1,1])block(red,a+k*.31,y+j*.694,b+.034,.146,.119,.23)
         }
       }
     }else if(garage){
       if(s===1){
         for(const dy of [-.54,.54]){
           wheel(0x111730,a,y+dy,b,.426)
           ball(0xa6bac4,a,y+dy,b,.315,.315,.109)
           wheel(gold,a,y+dy,b+.117,.135)
         }
       }else for(const j of [-1,0,1]){
         const u=a+j*.36,v=y+.17*(j%2)
         block(0xb7d3de,u,v,b,.118,1.16,.06)
         if(j)wheel(white,u,v+.64,b,.12)
         else block(gold,u,v+.64,b,.48,.21,.115)
         block(j?red:gold,u,v-.52,b+.018,.196,.64,.115)
       }
     }else if(fashion){
       // A rail of striped fabric samples above a hanging garment.
       for(let j=-1;j<=1;j++)block([gold,teal,red][j+1],a+j*.232,y+.84,b,.191,.17,.047)
       const tint=s<0?gold:0x54f0b5
       for(const k of [-1,1]){
         slat(cream,a+k*.151,y+.37,b,.362,.057,.046,-k*.44)
         slat(tint,a+k*.315,y+.21,b+.02,.225,.392,.063,-k*.51)
       }
       block(tint,a,y-.163,b+.045,.537,.934,.049)
       for(let j=-1;j<=1;j++)block(s<0?ink:cream,a,y-.236+.189*j,b+.081,.515,.074,.052)
     }else if(market){
       for(let j=-1;j<=1;j++){
         const v=y+j*.67
         block(wood,a,v-.24,b,1.14,.087,.218)
         for(let k=-1;k<=1;k++){
           const u=a+k*.347
           ball([red,gold,leaf][(j+s+3)%3],u,v-.011,b,.18,.194,.164)
           ball(leaf,u+.055,v+.177,b,.105,.054,.072)
         }
       }
     }else{
       ball(gold,a+s*.33,y+.78,b,.21,.21,.04)
       for(const k of [-1,1]){
         const u=a+k*.26
         ball(s*k>0?0xff6746:0x5dece1,u,y-.07,b,.224,1.01,.102)
         block(cream,u,y-.054,b+.092,.039,1.64,.045)
         block(cream,u,y-.47,b+.102,.352,.093,.042)
       }
     }
   }
   const band=medic?0xfffdf5:garage?ink:market?0x096657:color
   block(band,x,h-.565,z,w-.78,.714,.091)
   if(garage){
     for(let i=-10;i<=10;i++)block(white,x+i*.41,h-.565+(i%2?.164:-.164),z+.056,.41,.329,.037)
   }else if(medic){
     // A pulse trace crossing the top of the first-aid wall.
     for(let j=-2;j<=2;j++){
       const u=x+j*1.52,v=h-.565
       block(red,u-.455,v,z+.062,.62,.055,.033)
       slat(red,u-.078,v+.133,z+.062,.345,.056,.033,1.093)
       slat(red,u+.104,v+.037,z+.062,.517,.056,.033,-1.154)
       slat(red,u+.313,v-.098,z+.062,.274,.055,.033,.852)
       block(red,u+.582,v,z+.062,.382,.055,.033)
     }
   }else{
     for(let j=-5;j<=5;j++){
       const u=x+j*(w-.92)/12
       if(fashion)slat(j%2?gold:cream,u,h-.565,z+.059,.272,.272,.034,.785)
       else if(market)ball(j%2?cream:gold,u,h-.565,z+.066,.132,.132,.062)
       else ball(j%2?cream:sky,u,h-.565+(j%2?.108:-.108),z+.062,.44,.155,.05)
     }
   }
 }
 function floor(name,x,z,w,d,color){
   if(name){
     const shade=name==='GARAGE'?0x668097:name==='RESCUE'?0xd1e8e5:name==='MARKET'?0xeeba78:
       name==='SURF CLUB'?0xffd697:0xf9d9f0
     block(shade,x,.038,z,w-.7,.014,d-.74)
     // A contrasting checkered edge frames the open central aisle.
     for(const s of [-1,1]){
       const u=x+s*(w/2-1.812)
       block(color,u,.0495,z,.317,.009,d-.8)
       for(let i=-3;i<=3;i++)block(white,u,.058,z+i*(d-.8)/7,.326,.008,(d-.8)/14)
     }
     const v=z+d*.5-.914,span=Math.min(3.2,w-4.1)
     block(color,x,.053,v,span,.012,1.069)
     for(const s of [-1,1])block(cream,x,.064,v+s*.39,span-.23,.009,.057)
     for(let i=-1;i<=1;i++)block(cream,x+i*.419,.063,v,.221,.008,.221)
   }else{
     for(let j=-2;j<=2;j++){
       if(!j)continue
       block(color,x+j*.477,.065,z+.53,.052,.009,1.64)
     }
     for(const s of [-1,1])for(let i=-2;i<=2;i++)
       block(cream,x+i*.492,.075,z+.53+s*.67,.142,.008,.197)
   }
 }
 function ceiling(name,x,z,w,d,h,color){
   // Keep the entire fixture above the normal camera ray.
   const top=h-.16
   for(const s of [-1,1]){
     const a=x+s*w*.251
     block(color,a,top-.036,z,.416,.074,d-.94)
     for(const k of [-1,1]){
       const b=z+k*d*.207
       block(ink,a,top-.083,b,.329,.076,1.317)
       block(name?glow:0xffe379,a,top-.134,b,.25,.058,1.14)
     }
   }
 }
 function feature(x,y,z,color,theme){
   if(theme===0)return trim.inside(x,y,z,color)
   block(wood,x,y,z,2.66,1.54,.099)
   block(cream,x,y,z+.059,2.55,1.43,.054)
   const b=z+.13
   if(theme===1){
     block(0x7550ab,x,y,b,2.3,1.23,.083)
     ball(0xffce52,x,y+.095,b+.06,.444,.444,.062)
     for(let i=0;i<3;i++)block(0xf3796d,x,y-.27+i*.119,b+.13,2.3,.047,.039)
     block(ink,x,y-.465,b+.14,2.3,.31,.069)
     for(let i=-2;i<=2;i++){
       const u=x+i*.438,h=.155+(i%2?.157:.021)
       block(ink,u,y-.34+h*.5,b+.148,.36,h,.046)
       for(const s of [-1,1])block(gold,u+s*.08,y-.272,b+.184,.067,.067,.048)
     }
   }else if(theme===2){
     block(0xb8ecd5,x,y,b,2.3,1.23,.093)
     ball(0xff8653,x+.746,y+.344,b+.046,.188,.188,.05)
     for(let i=-1;i<=1;i++){
       const a=x+i*.69,h=i?.76:1.04,c=i?0x228d87:0x245d70
       peak(c,a,y-.469,b+(i?.064:.106),i?.92:1.39,h,.042)
       peak(white,a,y-.469+h*.721,b+.16,(i?.92:1.39)*.28,h*.28,.032)
     }
     block(teal,x,y-.529,b+.17,2.3,.177,.04)
   }else{
     block(ink,x,y,b,2.3,1.23,.09)
     for(let i=-1;i<=1;i++){
       const a=x+i*.71,tint=[0xff9691,0xffd558,0x68e8c4][i+1]
       block(leaf,a,y-.242,b+.067,.052,.587,.048)
       for(let j=0;j<5;j++){
         const angle=j*Math.PI*.4
         ball(tint,a+Math.sin(angle)*.188,y+.147+Math.cos(angle)*.188,b+.098,.149,.158,.061)
       }
       ball(wood,a,y+.147,b+.155,.122,.128,.057)
     }
   }
 }
 function home(x,z,w,color,id,variant){
   const theme={lemon:1,mint:2,rose:3,honey:1,orchid:3,tide:0}[id]??variant
   feature(x,2.38,z+.436,color,theme)
   for(const s of [-1,1]){
     // Preserve headroom above every optional bed and arcade cabinet.
     const a=x+s*Math.max(1.86,w*.28),y=2.546,b=z+.567
     block(wood,a,y,b,1.026,.091,.315)
     if(s>0){
       for(let i=-2;i<=2;i++){
         const tint=[red,teal,ink,gold,color][i+2],u=a+i*.165,height=.38+(i%2)*.072
         block(tint,u,y+.05+height/2,b,.151,height,.237)
         block(cream,u,y+.156,b+.122,.13,.047,.021)
       }
     }else{
       post(color,a,y+.173,b,.172,.24)
       post(cream,a,y+.268,b,.184,.071)
       ball(leaf,a,y+.426,b,.11,.244,.09)
       for(const k of [-1,1])ball(teal,a+k*.131,y+.398,b,.125,.129,.113)
     }
   }
 }
 function windows(a,z,d,s,color){
   const x=a-s*.466
   block(cream,x,.476,z,.093,.872,d-.73)
   block(color,x,.964,z,.121,.128,d-.65)
   block(wood,x,.151,z,.144,.186,d-.69)
   block(cream,x,2.076,z,.09,1.84,1.78)
   block(sky,x-s*.045,2.076,z,.067,1.63,1.57)
   block(cream,x-s*.091,2.076,z,.055,1.64,.081)
   block(cream,x-s*.091,2.076,z,.055,.083,1.64)
   block(wood,x-s*.123,3.073,z,.075,.079,2.48)
   for(const k of [-1,1]){
     block(color,x-s*.119,2.071,z+k*.915,.113,2.01,.377)
     block(cream,x-s*.183,1.781,z+k*.915,.044,.123,.388)
     ball(gold,x-s*.118,3.075,z+k*1.245,.085)
   }
 }
 return {till,shop,floor,ceiling,home,windows}
}
