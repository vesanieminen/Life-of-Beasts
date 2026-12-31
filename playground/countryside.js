import {cityPlan,edge} from './city-plan.js'
import {CatmullRomCurve3,Vector3} from 'three'

// The same two-metre lattice drives the slopes, suspension, shore, planting
// and map. The original harbor occupies the opening in the middle.
export const bounds={left:-400,right:400,top:-432,bottom:368}
export const cell=2,side=401
export const index=(x,z)=>(x-bounds.left)/cell+side*((z-bounds.top)/cell)
export const inner=(x,z)=>Math.abs(x)<112&&z> -128&&z<64
export const stripeOffset=3.23 // metres from the lane center, including bridge approaches
export const crossings=[136,246],riverX=-68,span=40,bridgeY=3
const {sin,cos,hypot,min,max,abs,round,exp}=Math
const clamp=t=>max(0,min(1,t))
function smooth(t){t=clamp(t);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const regions=[
 ['alpine','Cloudcap','Snowfields & high passes',0x719493],
 ['pine','Fir Hollow','Lakes & evergreen woods',0x4ca677],
 ['orchard','Cider Hill','Orchards & farm lanes',0xa8ce56],
 ['dunes','Sunspit','Sand hills & coves',0xf3c472],
 ['marsh','Reedwater','Tidal river & bridges',0x78b886],
 ['mesa','Ochre Bluff','Red rock & canyons',0xdb8356],
 ['meadow','Buttercup','Pastures & cottages',0x8dd357],
 ['moor','Heather Fell','Heather & ridges',0xa99ac3]
]
const heading=(x,z)=>Math.atan2(x,-32-z)*4/Math.PI+.12*sin(x*.047+z*.029)+.055*cos(z*.107)
const sector=t=>(round(t)+8)%8
function routes(city){
 // Leave straight sections at the bridge decks and harbor causeways.
 const paths=[]
 function road(loop,...pairs){
   const curve=new CatmullRomCurve3(pairs.map(([x,z])=>new Vector3(x,0,z)),loop)
   paths.push(curve.getPoints(Math.ceil(curve.getLength()/2.5)).map(({x,z})=>({x,z})))
 }
 // The inner loop follows city avenues through all four districts.
 road(false,[-172,-72],[-178,-108],[-154,-149],[-116,-162])
 road(false,[124,-162],[143,-171],[169,-132],[172,-104],[172,-72])
 road(false,[172,72],[136,115],[120,124])
 road(false,[40,124],[25,135],[-11,136],[-38,136],[-98,136],[-121,136],[-165,94],[-172,72])
 for(const {xs,zs} of city.districts){
   for(const z of zs)road(false,...xs.map(x=>[x,z]))
   for(const x of xs)road(false,...zs.map(z=>[x,z]))
 }
 road(true,[40,-310],[112,-289],[162,-260],[221,-211],[244,-148],[297,-94],[284,-22],[297,29],[239,113],[220,162],[149,194],[101,237],[31,241],[-16,246],[-39,246],[-97,246],[-116,246],[-174,209],[-188,158],[-260,90],[-251,26],[-281,-28],[-262,-118],[-211,-186],[-196,-239],[-107,-266],[-52,-314])
 road(false,[112,0],[132,0])
 road(false,[212,-36],[230,-35],[255,-30],[284,-22])
 road(false,[-112,0],[-132,0])
 road(false,[-212,0],[-232,-7],[-250,-7],[-281,-28])
 road(false,[4,-128],[4,-162])
 road(false,[4,-198],[4,-215],[-12,-238],[22,-271],[40,-310])
 road(false,[40,64],[40,88])
 road(false,[40,124],[40,132],[15,164],[15,209],[31,241])
 road(false,[143,-171],[161,-213],[207,-196],[221,-211])
 road(false,[-154,-149],[-171,-194],[-211,-186])
 road(false,[-172,72],[-193,95],[-204,100],[-209,134],[-188,158])
 road(false,[120,124],[144,149],[193,139],[220,162])
 return paths
}

// Rasterize just the neighborhoods of the splines. Preserve a vector to
// the line for sub-grid road stripes and the distance along for dashes.
function trace(roads){
 const len=side*side,dist=new Float32Array(len).fill(48)
 const rx=new Float32Array(len),rz=new Float32Array(len),arc=new Float32Array(len)
 for(const road of roads){
   let length=0
   for(let k=1;k<road.length;k++){
     const {x,z}=road[k-1],dx=road[k].x-x,dz=road[k].z-z,l=hypot(dx,dz)
     const col=round(x/cell),row=round(z/cell)
     for(let j=row-17;j<=row+17;j++)for(let i=col-17;i<=col+17;i++){
       const a=2*i-x,b=2*j-z,t=clamp((dx*a+dz*b)/(l*l))
       const u=a-dx*t,v=b-dz*t,d=u*u+v*v,q=index(i*2,j*2)
       if(d>=dist[q]*dist[q])continue
       dist[q]=Math.sqrt(d);rx[q]=u;rz[q]=v;arc[q]=length+l*t
     }
     length+=l
   }
 }
 return {dist,rx,rz,arc}
}

function relief(x,z,d){
 const a=Math.atan2(x,-32-z),r=hypot(x,z+32)
 const rim=353+13*sin(5*a)+12*sin(9*a+1.6)+8*cos(17*a)+5*sin(x*.07+z*.09)
 const outer=rim-r
 const inlet=max(abs(x)-112,abs(z+32)-96)
 const shore=inlet-14+3*sin(.07*x+.081*z)+4*cos(.11*z-.035*x)
 const river=z>63&&abs(x-riverX)<55
 // Offshore, beyond both the surf ramp and any road grade, the
 // seabed is clamped at -6. The river has its own channel profile.
 if(!river&&d>=30&&min(shore,outer)<-23)return -6
 const peak=(cx,cz,w,h)=>exp(-(((x-cx)/w)**2+((z-cz)/h)**2))
 const start=smooth(inlet/38)
 const grade=(3.86+1.12*sin(.045*x+.033*z)+.71*cos(.057*z-.016*x)
   +9.7*peak(0,-293,125,114)+3.6*peak(-227,98,123,136)+2*peak(195,-43,95,101))*start
 if(d<=5&&!river)return grade
 const north=smooth((-z-129)/110),west=smooth((-x-70)/112),east=smooth((x-60)/133)
 const south=smooth((z-41)/120)
 const texture=sin(.22*x+.06*z)*cos(.19*z)+.46*cos(.37*x-.27*z)+.22*sin(.57*z+.17*x)
 // Long swells, smaller cross slopes and a low amplitude ripple persist
 // even on the plains. Each region has its own landforms, not just a tint.
 const rolling=2.35*sin(.046*x+sin(.059*z))*cos(.051*z)+1.4*cos(.079*z+.033*x)+.7*sin(.102*x-.06*z)
 let base=6.7+rolling+.27*texture+1.8*cos(.022*x+.044*z)
 base+=north*(6+4*sin(x*.06+z*.036)+2.4*sin(.101*x)*cos(.089*z))
 base+=42*peak(-43,-265,44,48)+34*peak(65,-250,36,35)+34*peak(10,-340,41,38)
 base+=25*peak(-111,-218,40,33)+17*peak(-200,-125,45,38)+20*peak(174,-167,41,34)
 base+=west*8*peak(-235,-30,105,154)*(1+.53*cos(.075*x+.04*z))
 const plateau=sin(x*.059+z*.023)+cos(z*.07-.036*x)
 base+=west*south*(5+14*smooth((plateau+.34)/1.44)+2*cos(x*.1))
 const sand=east*south
 base+=sand*(3.25*sin(.129*x+.065*z+sin(z*.086))+2.8+1.15*sin(.2*z-.05*x))
 const wetlands=south*(1-smooth((abs(x)-45)/95))
 base=mix(base,1.3+.64*rolling+.19*texture,wetlands)
 // Cut lakes into the hills. Leave a broad low apron before the surf.
 const edge=min(shore,outer,
   hypot((x-196)*.89,(z+119)*1.48)-26+2*sin(.16*x),
   hypot((x+220)*1.25,z+71)-20+2*cos(.18*z),
   hypot((x-74)*1.17,z-202)-24+3*sin(.132*z))
 // Ease toward sea level instead of abruptly clipping high hills at a beach.
 const ramp=edge+max(0,20-d)*1.36
 const inland=smooth((ramp-4)/75)
 let y=mix(-1+.224*ramp,max(-2,base),smooth((ramp+2)/20))
 if(ramp>16)y=mix(min(y,2.4+.22*ramp),y,inland)
 // Grade a corridor through the hills, lowering the high passes and
 // blending out into the surrounding land beyond the shoulders.
 const slope=max(0,d-5)
 y=mix(grade,min(y,grade+slope*.69),smooth((d-5)/25))
 if(river){
   // A tidal channel to the outer ocean passes below two raised bridges.
   const across=min(abs(z-crossings[0]),abs(z-crossings[1]))
   const shift=smooth((across-9)/33)
   const channel=abs(x-riverX-shift*(11*sin(.06*z)+7*cos(.034*z)))
   const width=7.6+shift*(1.9+1.8*sin(z*.1))
   y=mix(max(-6,(channel-width)*.72-1),y,smooth((channel-width-2)/17))
   const approach=max(across-5,abs(x-riverX)-span/2)
   y=mix(y,bridgeY,(1-smooth(approach/17))*smooth((channel-8)/12))
   // Let the riverbanks meet the ocean rather than continuing as spits.
   if(z>284)y=min(y,(outer+1)*.43-1)
 }
 return max(-6,y)
}

// Relax short, sharp grades in both directions. Steeper slopes are kept
// in the mountains, while roads remain suitable for the starter karts.
function fair(values,dist){
 // The road weights and the outside edge are fixed for every pass.
 const weight=new Float64Array(values.length)
 for(let i=0;i<values.length;i++)weight[i]=smooth((dist[i]-6)/9)
 let temp=values,dest=values.slice()
 for(let pass=0;pass<15;pass++){
   for(let row=1;row<side-1;row++)for(let i=row*side+1;i<(row+1)*side-1;i++){
     const low=min(temp[i-1],temp[i+1],temp[i-side],temp[i+side]),high=max(temp[i-1],temp[i+1],temp[i-side],temp[i+side])
     const s=weight[i],step=.29+s*.85
     const blur=(temp[i-1]+temp[i+1]+temp[i-side]+temp[i+side])*.25
     const y=mix(temp[i],blur,pass<3?.56:.49*(1-s))
     dest[i]=y+(max(0,high-step-y)-max(0,y-low-step))*.45
   }
   const swap=dest;dest=temp;temp=swap
 }
 if(temp!==values)values.set(temp)
}

function tint(x,z,y,d){
 const split=heading(x,z),i=sector(split)
 let c=regions[i][3]
 const variation=sin(x*.053+z*.045)+cos(z*.12-x*.021)*.72+sin(.31*z+.214*x)*.28
 const t=split-round(split),f=smooth((abs(t)-.27)/.46),neighbor=regions[(i+(t>0?1:7))%8][3]
 const surf=smooth((1.5-y+.44*variation)/1.85)
 const snow=smooth((y-24+3*variation)/7),stone=smooth((y-14+variation)/8)*smooth((-z-94)/74)
 function channel(shift){
   const tone=mix(c>>shift&255,neighbor>>shift&255,f)
   const sand=mix(tone,0xffdb94>>shift&255,surf)
   const rock=mix(sand,0x8990a7>>shift&255,stone)
   const result=mix(rock,0xeaf9ff>>shift&255,snow)
   return min(255,max(0,round(result+variation*(snow?4:9)-(d<6?9:0))))
 }
 return channel(16)<<16|channel(8)<<8|channel(0)
}

function settlements(values,dist,city){
 const lots=[],plants=[],stops=[]
 let seed=8127
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const high=(x,z)=>values[index(x,z)]
 const arrivals=[[4,-213,.34],[176,-110,-.16],[239,-29,-1.34],[144,152,-1.27],
   [-36,136,1.52],[-180,172,.52],[-243,-10,-1.16],[-200,-206,-.5]]
 // Select generous clearings close to a route. Level the foundation,
 // then blend the apron into the existing hill beyond the walls.
 for(let k=0;k<8;k++){
   const [biome,name,detail]=regions[k]
   let n=0
   for(let t=0;t<26000&&n<18;t++){
     const x=round(random()*350-175)*2,z=round(random()*350-175)*2-32
     const i=index(x,z),d=dist[i],y=values[i]
     if(d<16||d>(t<1400?36:72)||y<.96||sector(heading(x,z))!==k||inner(x,z))continue
     if(city.districts.some(q=>edge(q,x,z)<15)||arrivals.some(([u,v])=>hypot(u-x,v-z)<22))continue
     const spacing=t<3000?38:32
     if(lots.some(q=>(q.x-x)**2+(q.z-z)**2<spacing*spacing))continue
     let valid=true
     for(let a=-12;a<=12;a+=4)for(let b=-12;b<=12;b+=4){
       const h=high(x+a,z+b)
       if(h<-.35||abs(h-y)>(t<3000?5.4:8.6)||dist[index(x+a,z+b)]<3.8)valid=false
     }
     if(!valid)continue
     for(let a=-16;a<=16;a+=2)for(let b=-16;b<=16;b+=2){
       const j=index(x+a,z+b)
       values[j]=mix(y,values[j],smooth((max(abs(a),abs(b))-6)/10))
     }
     const lot={x,y,z,biome,index:lots.length}
     lots.push(lot);n++
   }
   // Face the open road and local skyline, with room for four players.
   const [x,z,yaw]=arrivals[k]
   stops.push({name,detail,x,z,yaw,biome})
 }
 const occupied=new Map()
 for(let n=0;n<16000&&plants.length<1750;n++){
   const x=random()*764-382,z=random()*764-414
   const i=index(round(x/2)*2,round(z/2)*2)
   if(inner(x,z)||city.districts.some(q=>edge(q,x,z)<3)||dist[i]<7||values[i]<.85||stops.some(p=>hypot(x-p.x,z-p.z)<16))continue
   const k=sector(heading(x,z))
   const growth=sin(.058*x-.027*z)*cos(.071*z)+sin(.123*z+.056*x)*.55
   if(growth+random()*1.7<(k===1?-.15:k===3||k===5?1.54:.79))continue
   const a=Math.floor(x/5),b=Math.floor(z/5)
   let clear=true
   for(let s=a-1;s<=a+1;s++)for(let t=b-1;t<=b+1;t++){
     const q=occupied.get(s*1024+t)
     if(q&&hypot(q.x-x,q.z-z)<4.7)clear=false
   }
   if(!clear||lots.some(q=>abs(q.x-x)<9&&z-q.z> -9&&z-q.z<14))continue
   const y=sample(values,x,z)
   if(y<.36)continue
   const q={x,y,z,biome:regions[k][0],index:plants.length}
   plants.push(q);occupied.set(a*1024+b,q)
 }
 return {lots,plants,stops}
}

// Match Cannon's two triangle pillars, including the shared diagonal.
function sample(data,x,z){
 const u=(x-bounds.left)/cell,v=(z-bounds.top)/cell,i=Math.floor(u),j=Math.floor(v)
 if(i<0||j<0||i>=side-1||j>=side-1)return -6
 const k=i+j*side,a=u-i,b=v-j
 if(a>b)return data[k]*(1-a)+data[k+1]*(a-b)+data[k+side+1]*b
 return data[k]*(1-b)+data[k+side]*(b-a)+data[k+side+1]*a
}
export function countryside(){
 const city=cityPlan(),roads=routes(city),paths=trace(roads),{dist}=paths
 const values=new Float32Array(side*side),colors=new Uint32Array(values.length)
 for(let z=bounds.top;z<=bounds.bottom;z+=cell)for(let x=bounds.left;x<=bounds.right;x+=cell){
   const i=index(x,z)
   values[i]=relief(x,z,dist[i])
 }
 fair(values,dist)
 // Blend into level causeways with zero slope at each join.
 for(let z=bounds.top;z<=bounds.bottom;z+=cell)for(let x=bounds.left;x<=bounds.right;x+=cell){
   const i=index(x,z)
   const lip=max(abs(x)-112,abs(z+32)-96)
   if(lip<0)values[i]=-6
   else if(lip<8)values[i]=mix(-5*smooth((dist[i]-4)/9),values[i],smooth(lip/8))
   for(const bridge of crossings){
     const u=abs(x-riverX),v=abs(z-bridge)
     if(u<=42&&v<=20){
       const across=mix(bridgeY,values[i],smooth((20-u)/11))
       values[i]=mix(across,values[i],smooth(max((u-20)/22,(v-4)/16)))
     }
   }
 }
 // Grade whole blocks. Approach roads rise continuously from the original
 // causeways. Preserve the tidal channel and the raised bridge approaches.
 for(const district of city.districts){
   const {x:cx,z:cz,w,d:depth}=district
   const left=max(bounds.left,Math.ceil((cx-w/2-22)/cell)*cell),right=min(bounds.right,cx+w/2+22)
   const top=max(bounds.top,Math.ceil((cz-depth/2-22)/cell)*cell),bottom=min(bounds.bottom,cz+depth/2+22)
   for(let z=top;z<=bottom;z+=cell)for(let x=left;x<=right;x+=cell){
     if(inner(x,z))continue
     const d=edge(district,x,z)
     const i=index(x,z),lip=max(abs(x)-112,abs(z+32)-96)
     let t=smooth((d-1)/21)
     if(lip<26&&d>0)t=max(t,smooth(1-lip/(d+lip-1)))
     // The south and east sidewalks almost meet. Keep the second
     // embankment from pushing the first under its own intersection.
     if(d>0)for(const other of city.districts){
       if(other!==district)t=max(t,1-smooth(edge(other,x,z)/min(16,d+1)))
     }
     if(z>=124&&abs(x+68)<22)t=max(t,smooth((z-124)/7))
     values[i]=mix(district.y,values[i],t)
   }
 }
 // Give every causeway an uninterrupted lane-width ascent, including
 // the cuts through the embankment at the edge of each city grid.
 for(const [a,b,u,v,length,y] of [[112,0,1,0,14,4.4],[-112,0,-1,0,14,3.8],[4,-128,0,-1,28,7.2],[40,64,0,1,14,2.6]]){
   for(let j=0;j<=length;j+=2)for(let k=-10;k<=10;k+=2){
     const t=j/length,i=index(a+j*u+k*v,b+j*v-k*u)
     const grade=y*mix(t,smooth(t),length>16?.55:.18)
     values[i]=mix(grade,values[i],smooth((abs(k)-4)/6))
   }
 }
 // Level a small helicopter apron above the mountain road. It needs to
 // accept landings again after a crash, including the rotated skid corners.
 const pad=values[index(-4,-218)]
 for(let x=-22;x<=14;x+=2)for(let z=-236;z<=-206;z+=2){
   const i=index(x,z)
   values[i]=mix(pad,values[i],smooth((max(abs(x+4),abs(z+218))-4)/14))
 }
 const places=settlements(values,dist,city)
 // A cottage's blended apron can lift the bank through the corner of
 // a bridge. Keep the full eight-metre deck clear after grading lots.
 for(const z of crossings)for(let dx=-span/2;dx<=span/2;dx+=cell){
   const x=riverX+dx,end=abs(dx)===span/2
   for(let dz=-4;dz<=4;dz+=cell){
     const i=index(x,z+dz)
     values[i]=end?bridgeY:min(values[i],bridgeY-.025)
   }
 }
 // Reserve the retail park after the seeded placement pass. This keeps
 // the other cottage addresses, palettes and saved damage keys stable.
 const plaza=city.plaza
 places.lots=places.lots.filter(q=>edge(plaza,q.x,q.z)>10)
 places.plants=places.plants.filter(q=>edge(plaza,q.x,q.z)>13&&!(Math.abs(q.x+56)<7&&q.z< -140&&q.z> -158)&&!(Math.abs(q.x+76)<5.4&&q.z>=-156&&q.z<=-128))
 for(let z=-30;z<=66;z+=cell)for(let x=218;x<=296;x+=cell){
   const q=index(x,z),d=edge(plaza,x,z)
   const blend=max(smooth(d/14),smooth((6-dist[q])/5))
   values[q]=mix(plaza.y,values[q],blend)
 }
 // Only the access lane joins the grid. The pedestrian apron and bays
 // have their own markings, independent of the countryside road splines.
 roads.push([{x:212,z:36},{x:246,z:36}])
 for(let z=bounds.top;z<=bounds.bottom;z+=cell)for(let x=bounds.left;x<=bounds.right;x+=cell){
   const i=index(x,z)
   colors[i]=tint(x,z,values[i],dist[i])
 }
 const surface=(x,z)=>inner(x,z)?-6:sample(values,x,z)
 const height=(x,z)=>{
   const y=surface(x,z)
   return y<-.98?undefined:y
 }
 const color=(x,z)=>height(x,z)===undefined?undefined:colors[index(round(x/2)*2,round(z/2)*2)]
 return {...places,...paths,city,values,colors,roads,height,color,surface,roadDistance:(x,z)=>sample(dist,x,z)}
}
