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
     ['apartment','Flats, clinic & bookshop'],['supermarket','Beach court & groceries']
   ][stops.length]
   const q=district.blocks.find(p=>p.kind===kind)
   stops.push({name:district.name,detail,x:q.x,z:q.z+11.7,yaw:0,biome:'city'})
 }
 return {districts,parks,plots,stops}
}

export function edge(district,x,z){
 return Math.max(Math.abs(x-district.x)-district.w/2,Math.abs(z-district.z)-district.d/2)
}
