// Compare the harbor and arena broadphases to Cannon's original order.
// Count calls to the collision filter independently of hardware speed.
require('./browser-scenarios.cjs')(`
import {unmountScenery} from './breakables.js'
import {suspension} from './vehicle-springs.js'
{
 const check=(v,m)=>{if(!v)throw Error(m)}
 window.gameScenarios={
   sweep(){
     const grid=new SceneryBroadphase(),full=new C.NaiveBroadphase()
     const scene=new SceneryWorld({broadphase:grid})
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
     const listen=()=>{}
     scene.addEventListener('beginContact',listen)
     compare('spread')
     check(tests<movers.length*4,'distant bodies should not all be tested against one another')
     movers[0].collisionFilterMask=movers[1].collisionFilterMask=0
     compare('seated')
     check(tests===0,'inactive players should not search the tile grid')
     movers[0].collisionFilterMask=movers[1].collisionFilterMask=-1
     movers[0].position.y=movers[1].position.y=8
     compare('overhead')
     check(tests===0,'distant vertical layer should be rejected before collision filtering')
     movers[0].position.y=movers[1].position.y=0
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
     scene.removeEventListener('beginContact',listen)
     grid.setHarbor([])
     compare('arena with unobserved triggers')
     const removed=[],gone=[movers[17],tile,movers[1]]
     scene.addEventListener('removeBody',({body})=>removed.push(body))
     unmountScenery(scene,gone)
     check(removed.length===gone.length&&removed.every((b,i)=>b===gone[i]&&!b.world&&!scene.getBodyById(b.id)),
       'batch destruction should detach and notify in order')
     compare('batch destroyed')
     const count=scene.bodies.length
     for(const b of gone){scene.addBody(b);scene.addBody(b)}
     check(scene.bodies.length===count+gone.length&&scene.bodies.every((b,i)=>b.index===i&&scene.getBodyById(b.id)===b),
       'restored body indices and duplicate guards')
     compare('batch restored')
     for(const [i,b] of movers.entries())b.position.set(i*6,0,i)
     compare('arena spread')
     check(tests<movers.length*4,'arena should reject distant bodies before collision filtering')
   },
   wheel(){
     // Wheel rays share cells with upper floors and walls. Only shapes
     // touching the finite segment need a full Cannon intersection.
     const grid=new SceneryBroadphase(),scene=new SceneryWorld({broadphase:grid})
     const springs=suspension(scene,{countryside:{height(){}}})
     function block(x,y,angle=0){
       const b=new C.Body({position:V(x,y,1),shape:new C.Box(V(.8,.1,.8))})
       b.quaternion.setFromAxisAngle(C.Vec3.UNIT_Z,angle)
       b.aabbNeedsUpdate=true
       scene.addBody(b);return b
     }
     const deck=block(1,-.1,.12)
     grid.setHarbor([block(1,3),block(1,-2),block(2.8,0),deck])
     const b=new C.Body({mass:30,position:V(1,.56,1)})
     const wheel={axle:{visible:true,position:V(0,0,0)},rest:0}
     const car={b,wheels:[wheel],driver:true,h:1,w:2,d:2,gradeX:0,gradeZ:0,pitch:0,roll:0}
     const cast=C.Ray.prototype.intersectBody,hits=[]
     C.Ray.prototype.intersectBody=function(surface){hits.push(surface);return cast.call(this,surface)}
     try{
       springs.update(car,1/90)
       check(wheel.force>0&&hits.length===1&&hits[0]===deck,'sloped deck contact')
       scene.removeBody(deck)
       springs.update(car,1/90)
       check(!wheel.force&&hits.length===1,'removed deck')
       scene.addBody(deck)
       springs.update(car,1/90)
       check(wheel.force>0&&hits.length===2,'restored deck')
     }finally{C.Ray.prototype.intersectBody=cast}
   },
   clearance(){
     const scene=new SceneryWorld(),site=breakables(scene,new T.Group())
     function block(x,type=C.Body.STATIC){
       const b=new C.Body({type,position:V(x,.75,0),shape:new C.Box(V(.7,.75,.7))})
       scene.addBody(b)
       return b
     }
     const wall=site.add('wall',block(-3.9))
     check(site.occupied(-5,0)&&!site.occupied(-5.3,0),'negative cell edge and exact box test')
     const door=site.add('door',block(10,C.Body.KINEMATIC)).bodies[0]
     check(site.occupied(10,0),'new obstacle after planning')
     door.position.x=-8;door.aabbNeedsUpdate=true
     check(!site.occupied(10,0)&&site.occupied(-8,0),'mobile door')
     wall.hp=0;scene.removeBody(wall.bodies[0])
     check(!site.occupied(-5,0),'broken wall clears placement')
     site.restore(wall)
     check(site.occupied(-5,0),'restored wall blocks placement')
     site.cargo({b:block(5),g:new T.Group()},'crate')
     check(!site.occupied(5,0),'loose cargo is excluded')
   }
 }
}
`)
