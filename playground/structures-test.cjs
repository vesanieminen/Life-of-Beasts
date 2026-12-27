require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {site,structures,repair,crews}=bay,a=players[0]
 const {frames,strained}=structures
 const check=(v,m)=>{if(!v)throw Error(m)}
 const hit=(p,n=p.max)=>wreck.hit(p.bodies[0],n,p.g.position)
 const run=n=>{while(n--)tick()}
 const siteFrame=frames[0],walls=siteFrame[0].part.supports
 function weaken(){
   for(const p of walls)if(p.g.position.x<2)hit(p)
   run(20)
 }
 window.gameScenarios={
   loadPaths(){
     reset()
     check(frames.length>18&&frames.every(f=>f.every(a=>Number.isFinite(a.limit))),'all roofs start supported')
     hit(walls[1]);hit(siteFrame[1].part);run(28)
     check(!strained.size,'single wall and roof openings stay local')
     reset();weaken()
     check(strained.size>0&&siteFrame.every(a=>a.part.hp),'strain before failure')
     const target=[...strained][0],first=target.strain
     run(150)
     check(target.strain>first&&target.strain<1,'strain grows')
     for(const p of walls)if(!p.hp&&repair.canRestore(p))site.restore(p)
     run(25)
     check(!strained.size&&siteFrame.every(n=>n.part.hp),'repair walls to prevent failure')
     reset();weaken()
     run(425)
     const failed=siteFrame.filter(n=>!n.part.hp)
     check(failed.length&&failed.length<siteFrame.length,'partial collapse, intact supported side survives')
     check(failed.some(n=>!repair.canRestore(n.part)),'no floating replacements')
     check(frames[1].every(n=>n.part.hp)&&crews.pending>0,'unrelated roofs intact, crew dispatched')
     for(let i=0;i<270&&crews.pending;i++)crews.update(1,players,fxPool)
     run(20)
     check(siteFrame.every(n=>n.part.hp)&&!strained.size,'crew restores wall to roof paths')
   },
   canceledRepair(){
     reset()
     const tile=siteFrame.find(a=>a.anchors.length)
     const survey=()=>structures.update(.17,players,fxPool)
     hit(tile.part);wreck.flush(activeProps,players,bay.broken);survey()
     check(!tile.part.hp&&tile.span===Infinity,'missing panel leaves no load path')
     check(tile.part.canSupport()&&tile.span===0,'preview tests a replacement panel')
     survey()
     check(tile.span===Infinity,'abandoned repair does not leave a phantom support')
     site.restore(tile.part);survey()
     check(tile.span===0,'restoration invalidates cached spans')
   },
   falling(){
     reset()
     const tile=siteFrame.find(n=>!n.anchors.length&&Math.abs(n.x)<1.9)
     check(tile,'interior roof')
     a.spawn({x:tile.x,z:tile.z,h:0});run(30)
     hit(tile.part);run(1)
     const slab=structures.falling.find(s=>s.part===tile.part)
     check(slab?.b.world===world&&slab.b.mass,'active slab has a physical body')
     const y=slab.b.position.y
     run(16)
     check(slab.b.position.y<y,'gravity acts on falling slab')
     run(40)
     check(a.limp&&a.flash,'falling roof knocks player over')
     run(150)
     check(!slab.b.world&&!structures.falling.length,'short-lived debris')
     reset();a.spawn({x:tile.x,z:tile.z,h:0});hit(tile.part);run(1)
     const segment=structures.falling[0].b
     reset()
     check(!segment.world&&!structures.falling.length&&!strained.size,'rebuild clears slabs and strain')
     a.spawn({x:tile.x,z:tile.z,h:0});hit(tile.part);run(1)
     const last=structures.falling[0].b
     freePlay()
     check(!last.world&&!structures.falling.length,'no debris on the pier')
     freePlay(-1)
   }
 }
`)
