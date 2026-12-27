// Rotate the first stop and change the route with each completed shift.
// A vehicle step advances from the actual driver seat, never from a passenger.
export function routeFor(id,rank,runs){
 const stop=(x,z,title,action,hits=1,extra={})=>({x,z,title,action,hits,...extra})
 const drive=(x,z,title,vehicle='drive',radius=4)=>({x,z,title,vehicle,radius,y:vehicle==='fly'?13:1})
 function tour(points,make){
   return Array.from({length:rank+1},(_,i)=>{
     const [x,z]=points[(runs+(runs%2?points.length-i:i))%points.length]
     return make(x,z,i)
   })
 }
 switch(id){
 case 'pilot':{
   const arc=runs%2?[[34,-16],[-16,22],[-47,-5],[4,-42]]:[[81,-10],[49,8],[12,-42],[57,-88]]
   return [stop(63,-27,'Preflight at Airport','File flight plan'),...tour(arc,(x,z)=>drive(x,z,'Fly through hoop','fly',7)),
     drive(73,-36,'Land at Airport','land',13)]
 }
 case 'driver':
   return [stop(3,18,'Scan at Promenade','Scan parcel'),
     ...tour([[-21,0],[22,0],[33,-15],[-26,-21]],(x,z)=>drive(x,z,'Stop car in ring')),
     stop(runs%2?-17:17,14,'Deliver on foot','Scan receipt')]
 case 'firefighter':
   return tour([[-19,18],[-16,22],[-6,21],[-16,16]],(x,z)=>stop(x,z,'Douse before flare-up','Spray',3+rank,{leak:1.55}))
 case 'police':
   return [...tour([[-26,-4],[-16,1],[6,-7],[22,-2]],(x,z)=>stop(x,z,'Scan moving evidence','Scan',1,{drift:2.5,rhythm:2.72})),
     stop(5,14,'Recover stolen goods','Secure')]
 case 'paramedic':
   return tour([[14,17],[21,21],[28,22],[6,24]],(x,z)=>stop(x,z,'Shock on green','Shock',2,{rhythm:3.72}))
 case 'builder':
   return tour([[-26,15],[-32,18],[-37,22],[-28,23]],(x,z)=>stop(x,z,'Nail alternate sides','Nail',rank+1,{sides:true}))
 case 'farmer':
   return [...tour([[23,-73],[34,-77],[28,-75],[23,-77]],(x,z)=>stop(x,z,'Water before wilting','Water',3,{leak:2.5})),
     stop(10,-73,'Bring crop to mill','Mill harvest')]
 case 'mechanic':
   return tour([[26,-14],[16,-17],[7,-18],[28,-8]],(x,z)=>stop(x,z,'Tighten both sides','Turn wrench',2,{sides:true,rhythm:2.3}))
 case 'fisher':
   return [...tour([[0,37.4],[5.3,32],[-5.25,32],[0,37.4]],(x,z)=>stop(x,z,'Spear from dock','Spear',1,{water:true,y:.22,drift:Math.abs(x)>1?.76:2,rhythm:3.2})),
     stop(1,24,'Sell catch','Land catch')]
 case 'criminal':
   return [...tour([[-21,15],[-9,15],[18,18],[25,14]],(x,z)=>stop(x,z,'Crack the safe','Pick lock',2,{illegal:true,rhythm:3.03})),
     stop(-3,24,'Stash the haul','Stash')]
 }
}
