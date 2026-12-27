require('./browser-scenarios.cjs')(`
 $('explore').click()
 const town=bay.town,people=town.people
 function check(ok,msg){if(!ok)throw Error(msg)}
 // Advance the city clock and door slides without simulating eight minutes
 // of unrelated physics. Normal fixed-tick checks exercise interaction.
 const advance=seconds=>{
   for(let i=0;i<Math.round(seconds*10);i++){
     town.before(.1)
     for(const door of town.doors)door.b.position.x=door.x-door.offset
     town.update([],.1,fxPool)
   }
 }
 const describe=()=>people.map(w=>[w.i,w.activity,w.next,w.g.position.x.toFixed(1),w.g.position.z.toFixed(1)].join('/')).join(' ')
 window.gameScenarios={
   routine(){
     reset()
     check(people.length===11&&people.every(w=>w.door),'homes linked')
     advance(15)
     check(people.filter(w=>w.tool.visible).length>=8,'work '+describe())
     check(people.filter(w=>w.activity==='Shopping'&&w.bag.visible).length===2,'lunch '+describe())
     const wrench=people[3].tool,angle=wrench.rotation.x
     advance(.4);check(angle!==wrench.rotation.x,'animated repairs')
     advance(108)
     check(people.filter(w=>w.activity==='Shopping'&&w.bag.visible).length>=9,'shopping '+describe())
     const spots=people.map(w=>w.points[w.shop].join('/'))
     check(new Set(spots).size===people.length,'distinct counters')
     advance(52)
     check(people.some(w=>w.activity==='Going home'&&w.bag.visible),'commuting '+describe())
     advance(90)
     check(people.every(w=>w.activity==='At home'&&w.g.visible&&w.book.visible&&w.g.position.z<w.door.z-2&&!w.door.open),'at home '+describe())
     advance(138)
     check(people.some(w=>w.activity==='To work'&&w.g.visible),'morning '+describe())
     advance(69)
     check(people.every(w=>w.tool.visible&&w.g.visible),'next shift '+describe())
   },
   greeting(){
     reset()
     const w=people[0],pos=w.g.position,a=players[0]
     a.spawn({x:pos.x+.84,z:pos.z+.9,h:0})
     tick()
     check(w.sign.visible&&w.arms[1].rotation.z>2,'wave with activity cue')
     a.spawn({x:0,z:16,h:0})
     tick()
     check(!w.sign.visible,'hide distant cues')
     const x=pos.x
     for(let i=0;i<90;i++)tick()
     check(pos.x<x-.8,'resume after greeting')
   }
 }
`)
