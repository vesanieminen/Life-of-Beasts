require('./browser-scenarios.cjs')(`
 import {cameraClearance} from './follow-camera.js'
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-->0)tick()}
 const a=players[0]
 window.gameScenarios={
   bounds(){
     const p={hp:1}
     const add=(x,z)=>({part:p,box:new T.Box3(new T.Vector3(x-2,0,z-2),new T.Vector3(x+2,6,z+2))})
     const list=Array.from({length:100},(_,i)=>add(i%10*7-35,Math.floor(i/10)*7-35))
     const distance=cameraClearance(list)
     list.push(add(5,2))
     for(let i=0;i<600;i++){
       const aim=new T.Vector3(27*Math.sin(i),1,22*Math.sin(i*4))
       const dir=new T.Vector3(Math.cos(i*3),.25,Math.sin(i*3)).normalize()
       const ray=new T.Ray(aim,dir),hit=new T.Vector3()
       let d=18
       for(const entry of list)if(ray.intersectBox(entry.box,hit))d=Math.min(d,Math.max(.66,hit.distanceTo(aim)-.22))
       check(distance(aim,dir,18)===d,'obstruction at '+i)
     }
     p.hp=0
     check(distance(new T.Vector3(),new T.Vector3(1,0,0),18)===18,'removed wall')
   },
   orbit(){
     const k=bay.cars.fleet[0]
     a.spawn({x:k.x,z:k.z+2.01,h:0});stepN(22)
     check(visit(a)&&a.car===k,'kart')
     a.setPad([],[0,0,1,0]);stepN(18)
     function yaw(){
       a.view()
       const u=camera.getWorldDirection(new T.Vector3())
       return Math.atan2(u.x,u.z)
     }
     const start=yaw()
     a.setPad([],[0,-1,0,0]);stepN(35)
     check(Math.abs(start-yaw())<.05,'manual orbit held while accelerating')
     a.setPad([],[0,0,0,0]);a.spawn({x:1,z:21,h:0,yaw:0});stepN(2)
     check(Math.cos(yaw())<-.99,'spawn resets camera')
   },
   queries(){
     reset()
     const full=new C.NaiveBroadphase()
     function compare(){
       for(let i=0;i<112;i++){
         const low=V(85*Math.sin(i),-.7,67*Math.sin(i*3)-34)
         const box=new C.AABB({lowerBound:low,upperBound:low.vadd(V(i%17,6,i%7))})
         const expected=full.aabbQuery(world,box)
         const actual=world.broadphase.aabbQuery(world,box)
         check(actual.length===expected.length&&actual.every((b,j)=>b===expected[j]),'nearby bodies at '+i)
       }
     }
     stepN(4);compare()
     const b=join(null,true);stepN(3);compare()
     const tile=bay.site.at(0,0)
     wreck.hit(tile.bodies[0],tile.max,tile.g.position);stepN(3);compare()
     leave(b);rebuild(true);compare()
     freePlay();stepN(3);compare()
   }
 }
`)
