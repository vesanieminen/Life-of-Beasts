// Compare walkable footprints rather than adding up platforms. Overlapping
// tiers (e.g. Sundial Peak) otherwise count the same ground several times.
require('./browser-scenarios.cjs')(`
{
 $('playMatch').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 // Projected square metres in ce748a5 at the start of a round, without clouds.
 const original={
   'Beacon Spin':169,'Reef Crossing':130.76,'Breakaway Bay':196,
   'Cargo Clash':304,'Twin Turbines':240.72,'Sundial Peak':361,
   'Driftwood Docks':277.29,'Rush Hour':522,'High Tide':405.6196,
   'Pinball Plaza':282.24,'Slipstream':323.24,'Bounce Brigade':317.4,
   'Frostbite Floes':277.4,'Galleon Gap':291.999
 }
 function footprint(tiles){
   const rects=tiles.map(({g:{position:{x,z}},w,d})=>[x-w/2,x+w/2,z-d/2,z+d/2])
   const edges=[...new Set(rects.flatMap(([l,r])=>[l,r]))].sort((a,b)=>a-b)
   rects.sort((a,b)=>a[2]-b[2])
   let area=0
   for(let i=1;i<edges.length;i++){
     const x=edges[i],prev=edges[i-1]
     let end=-Infinity
     for(const [l,r,lo,hi] of rects)if(l<=prev&&r>=x&&hi>end){
       area+=(x-prev)*(hi-Math.max(lo,end))
       end=hi
     }
   }
   return area
 }
 window.gameScenarios={
   footprints(){
     let count=0
     for(const [id,m] of arenas.maps.entries()){
       if(!id||m.xl)continue
       const {tiles}=arenas.load(id)
       const ratio=footprint(tiles)/original[m.name]
       check(ratio>=1.4&&ratio<=1.6,m.name+' area ratio '+ratio)
       count++
       for(const {g,b,w,d} of tiles){
         const size=b.shapes[0].halfExtents
         check(size.x*2===w&&size.z*2===d&&g.position.x===b.position.x&&g.position.z===b.position.z,
           m.name+' preview and collider disagree')
       }
       for(const [x,z,h=0] of [...m.starts,...(m.drops||[])])for(const sx of [-1,1])for(const sz of [-1,1]){
         check(tiles.some(({g,w,d})=>Math.abs(g.position.x-x*sx)<=w/2+.001&&
           Math.abs(g.position.z-z*sz)<=d/2+.001&&Math.abs(g.position.y-h)<.001),
           m.name+' unsupported spawn or drop '+[x*sx,z*sz,h])
       }
     }
     check(count===14,'regular arena count')
   },
   traffic(){
     $('level').value=11;startMatch()
     const cars=arenas.layout.bodies.filter(b=>b.piece.vehicle)
     check(cars.length===2,'two crossing roads')
     for(const t of [0,.5,1.5,2.1,3.2]){
       arenas.step(t)
       for(const b of cars){
         const axis=b.shapes[0].halfExtents.x>1?'x':'z'
         check(b.position[axis]===b.piece.g.position[axis],'car visual and collision alignment')
         const start=b.position[axis],speed=b.velocity[axis]
         arenas.step(t+.0001)
         check(Math.abs((b.position[axis]-start)/.0001-speed)<.001,'car speed at contact')
         arenas.step(t)
       }
     }
   }
 }
}
`)
