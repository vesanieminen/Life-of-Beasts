require('./browser-scenarios.cjs')(`
 $('explore').click()
 const a=players[0],{site,highlands}=bay
 const run=n=>{while(n-->0)tick()}
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 function stand(x,z,h=0){
   a.spawn({x,z,h,yaw:0});run(19)
 }
 function walk(code,axis,goal){
   let n=1000
   const positive=goal>a.pos[axis]?1:-1
   keys.add(code)
   while(n-->0&&(goal-a.pos[axis])*positive>.12)tick()
   keys.clear();run(12)
   check(Math.abs(a.pos[axis]-goal)<.69,'walk to '+axis+goal+' from '+a.pos)
 }
 window.gameScenarios={
   strata(){
     const panels=site.pieces.filter(q=>['cliff','mountain road'].includes(q.kind))
     check(panels.length>100,'rock courses')
     for(const q of panels)check((q.base||q.supports?.length)&&Math.max(...q.bodies[0].shapes[0].halfExtents.toArray())<1.2,'small supported '+q.kind+' '+q.g.position.toArray()+' '+q.supports?.length)
   },
   walkPass(){
     stand(-72,-65)
     check(!site.occupied(-72,-65),'travel access')
     walk('KeyW','z',-70);walk('KeyA','x',-88);walk('KeyW','z',-84)
     walk('KeyD','x',-56)
     check(a.pos.y>6&&a.pos.y<6.2,'midway '+a.pos)
     walk('KeyW','z',-98);walk('KeyA','x',-88)
     check(a.pos.y>11.1&&a.pos.y<11.5,'reach summit '+a.pos)
   },
   bridge(){
     stand(-88,-98,10.4)
     check(interaction(a)?.label.includes('Beacon'),'explain the summit')
     walk('KeyA','x',-98);walk('KeyW','z',-120);walk('KeyD','x',-76)
     walk('KeyW','z',-162)
     check(Math.abs(a.pos.y-8.07)<.16,'College Green '+a.pos)
     const k=bay.cars.fleet[0]
     stand(k.x,k.z+2.01);visit(a);run(3)
     check(k.driver===a,'board for bridge')
     k.b.position.set(-76,10.96,-120);k.yaw=Math.PI;k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
     run(15);keys.add('KeyW');run(326);keys.clear()
     check(k.b.position.z< -158&&k.b.position.y>7.5&&k.ground,'drivable connection '+k.b.position)
     bay.cars.release(a);bay.cars.reset()
   },
   cave(){
     stand(-63,-74);walk('KeyW','z',-91)
     const ring=()=>{
       check(interaction(a)?.label.startsWith('Ring stone')&&visit(a),'ring cave crystal '+a.pos)
       check(!highlands.interaction(a),'no duplicate')
       run(2)
     }
     walk('KeyD','x',-62);ring()
     walk('KeyA','x',-76);ring()
     walk('KeyD','x',-63);walk('KeyW','z',-96.7);ring()
     highlands.pose()
     check(highlands.beacon.visible,'summit beacon')
     walk('KeyD','x',-61.85);walk('KeyW','z',-104)
     highlands.reset();check(!highlands.beacon.visible,'reset beacon')
     stand(-49,-91);walk('KeyA','x',-59)
   },
   drive(){
     const car=bay.cars.fleet[0]
     stand(car.x,car.z+2.01);visit(a);run(3)
     check(car.driver===a,'board kart')
     for(const [x,z,height,sign] of [[-88,-84,0,1],[-56,-98,5.2,-1]]){
       car.yaw=sign*Math.PI/2
       car.b.position.set(x,height+.5,z);car.b.quaternion.setFromAxisAngle({x:0,y:1,z:0},car.yaw)
       car.b.velocity.setZero();car.b.aabbNeedsUpdate=true
       run(9)
       keys.add('KeyW');let n=740
       while(n-->0&&(car.b.position.x-x)*sign<30)tick()
       keys.clear()
       check(car.b.position.y>height+5.4&&car.b.position.y<height+6.6&&n>0,'drive up pass '+car.b.position+' velocity '+car.b.velocity+' hp '+car.part.hp)
     }
   }
 }
`)
