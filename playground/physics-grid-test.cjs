// Exercise the harbor sweep against Cannon's unfiltered pair order. Use
// counts instead of machine-dependent frame times to catch quadratic work.
require('./browser-scenarios.cjs')(`
{
 const check=(v,m)=>{if(!v)throw Error(m)}
 window.gameScenarios={
   sweep(){
     const grid=new SceneryBroadphase(),full=new C.NaiveBroadphase()
     const scene=new C.World({broadphase:grid})
     function add(x,z,r,type=C.Body.DYNAMIC){
       const b=new C.Body({mass:type===C.Body.DYNAMIC?1:0,type,shape:new C.Sphere(r),position:V(x,0,z)})
       scene.addBody(b);return b
     }
     const tile=add(3,0,3,C.Body.STATIC)
     grid.setHarbor([tile])
     const movers=Array.from({length:180},(_,i)=>add(i*6,0,1))
     const need=grid.needBroadphaseCollision.bind(grid)
     let tests=0
     grid.needBroadphaseCollision=(a,b)=>{tests++;return need(a,b)}
     function compare(label){
       const a=[],b=[],u=[],v=[]
       tests=0
       full.collisionPairs(scene,a,b)
       grid.collisionPairs(scene,u,v)
       check(a.length===u.length&&u.every((p,i)=>p===a[i]&&v[i]===b[i]),label+' collision order')
     }
     scene.addEventListener('beginContact',()=>{})
     compare('spread')
     check(tests<movers.length*4,'distant bodies should not all be tested against one another')
     const door=add(-4,0,2,C.Body.KINEMATIC)
     add(-4,0,2,C.Body.KINEMATIC)
     movers[3].sleep();movers[6].collisionFilterMask=0
     for(let i=0;i<30;i++){
       for(const [j,b] of movers.entries())b.position.set(Math.sin(i+j)*12,0,Math.cos(i-j)*15)
       compare('crossing at '+i)
     }
     scene.removeBody(door);add(4,0,6,C.Body.STATIC)
     compare('same count after replacement')
     scene.removeBody(tile);compare('destroyed tile')
     scene.addBody(tile);compare('restored tile')
   }
 }
}
`)
