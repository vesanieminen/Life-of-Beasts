require('./browser-scenarios.cjs')(`
 import {cameraClearance} from './follow-camera.js'
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-->0)tick()}
 const a=players[0]
 window.gameScenarios={
   framing(){
     function distance(){
       a.view()
       const {x,y,z}=a.pos
       return camera.position.distanceTo(new T.Vector3(x,y+(match ? .09 : .41),z))
     }
     function expect(d,label){
       const actual=distance()
       check(Math.abs(actual-d)<.0001,label+' camera distance '+actual)
     }
     a.spawn({x:0,z:22,h:0,yaw:0});expect(9,'Promenade')
     a.toggleView();a.view()
     check(camera.position.distanceTo(a.sight().eye)<.0001,'first person at eye height')
     a.toggleView();expect(9,'back to chase')
     a.wheel(-200);expect(8,'wheel zoom')
     a.spawn({x:145,z:0,h:50,yaw:0});expect(11.6,'countryside')
     freePlay()
     a.spawn({x:0,z:5,h:0,yaw:0});expect(8,'pier')
     a.spawn({x:-5,z:-10,h:0,yaw:0})
     check(distance()<2.1&&camera.position.z< -8,'pier ledge blocks camera')
     const b=join(null,true)
     for(const [id,d] of [[3,12],[arenas.maps.findIndex(m=>m.xl),16]]){
       $('rules').value='smash';$('level').value=id;$('cpu').value=0
       startMatch()
       a.spawn({x:0,z:0,h:0,yaw:0});expect(d,'battle '+id)
     }
     freePlay(-1);leave(b)
   },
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
