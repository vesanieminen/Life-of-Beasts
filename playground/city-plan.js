// Road centerlines. Each block has a pedestrian perimeter and a 26 by
// 22 metre building site. Plots face the street on their south edge.
export function cityPlan(){
 const districts=[],plots=[],parks=[],stops=[]
 function grid(name,xs,zs,y,rows){
   const district={name,xs,zs,y,doors:[],blocks:[]}
   district.x=(xs[0]+xs.at(-1))/2;district.z=(zs[0]+zs.at(-1))/2
   district.w=xs.at(-1)-xs[0]+14;district.d=zs.at(-1)-zs[0]+14
   for(const [j,row] of rows.entries())for(const [i,kind] of row.entries()){
     const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2
     const plot={x,y,z,kind,district:name}
     district.blocks.push(plot)
     if(['garden','square','playground','court'].includes(kind))parks.push(plot)
     else plots.push(plot)
   }
   districts.push(district)
 }
 const avenues=[-72,-36,0,36,72]
 grid('Market Heights',[132,172,212],avenues,4.4,[
   ['apartment','bookstore'],['supermarket','diner'],
   ['square','bakery'],['clinic','apartment']
 ])
 grid('West End',[-212,-172,-132],avenues,3.8,[
   ['hardware','apartment'],['bakery','school'],
   ['diner','playground'],['apartment','bookstore']
 ])
 grid('College Green',[-116,-76,-36,4,44,84,124],[-198,-162],7.2,[
   ['clinic','apartment','school','garden','bookstore','bakery']
 ])
 grid('South Beach',[-40,0,40,80,120],[88,124],2.6,[
   ['court','supermarket','hardware','apartment']
 ])
 for(const district of districts){
   const [kind,detail]=[
     ['supermarket','Supermarket & town square'],['school','School & playground'],
     ['apartment','Flats, clinic & bookshop'],['supermarket','Playground & groceries']
   ][stops.length]
   const q=district.blocks.find(p=>p.kind===kind)
   stops.push({name:district.name,detail,x:q.x,z:q.z+11.7,yaw:0,biome:'city'})
 }
 // Orchard Plaza extends the Market Heights street at z=36. Reserve a
 // separate, deep lot between the regular grid and the eastern ring road.
 const plaza={name:'Orchard Plaza',x:250,z:18,w:64,d:68,y:4.4}
 const hall={x:plaza.x,z:6,y:plaza.y,kind:'supermarket',district:plaza.name,
   name:'Harvest Hall',regional:true,w:54,d:38}
 plots.push(hall)
 stops.push({name:hall.name,detail:'Superstore & playground',x:hall.x,z:30,yaw:0,biome:'city'})
 // Extend the West Dock and Funfair south. Leave the entire ferry run
 // (X -16.5 to 19.5, Z 36.4 to 41.3) unobstructed, including its cargo.
 const boxing=[
   {name:'Pier Boxing',x:-35,z:52,width:12.5,canvas:0x2383c3,trim:0x00b8a7},
   {name:'Comet Boxing',x:-59,z:42,width:14,canvas:0x7446b4,trim:0xff6a64}
 ]
 return {districts,parks,plots,stops,boxing,plaza,hall,areas:[...districts,plaza]}
}

export function edge(district,x,z){
 return Math.max(Math.abs(x-district.x)-district.w/2,Math.abs(z-district.z)-district.d/2)
}
