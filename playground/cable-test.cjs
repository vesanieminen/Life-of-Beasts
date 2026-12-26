require('./browser-scenarios.cjs')(`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const p=players[0],crate=bay.cargo.find(o=>o.b.mass===2).b
 function press(){p.action('KeyT');tick()}
 function start(){
   reset()
   p.spawn({x:0,z:22,h:0,yaw:0});advance(8)
   menu.show('Harbor map');$('gearOpen').click()
   const pick=$('toolList').querySelector('select')
   pick.value='winch';pick.onchange()
   $('useGear').click()
   check(p.tool==='winch'&&!paused,'gear selection')
 }
 window.gameScenarios={
   cable(){
     start()
     p.place(crate,0,.7,16);press()
     check(winch.active(p)?.b===crate,'target cargo '+winch.active(p)?.b.position)
     winch.pose()
     press();advance(80)
     check(crate.position.z>17.5&&winch.active(p)?.reel,'reeling '+crate.position)
     press();check(!winch.active(p),'cut')
     p.place(crate,0,.7,17)
     const wall=body(0,0,1,19,5,3,.2)
     press();check(!winch.active(p),'line of sight')
     world.removeBody(wall)
     press();check(winch.active(p),'reattach')
     p.spawn();check(!winch.active(p),'release on reset')
   },
   car(){
     start()
     const car=bay.cars.fleet[0]
     p.place(car.b,0,.49,15);press()
     check(winch.active(p)?.b===car.b,'target car '+winch.active(p)?.b.position)
     press();advance(110)
     check(car.b.position.z>15.9,'tow car '+[car.b.position,p.pos,winch.active(p)?.length,car.b.velocity,p.hint,p.weapon])
     freePlay();check(!winch.active(p),'release on map switch')
   },
   fragments(){
     freePlay()
     const walls=[]
     for(let i=0;i<4;i++){
       const b=body(0,i===0?4:i===1?-4:0,32,i===2?4:i===3?-4:0,i<2?.1:9,7,i<2?9:.1)
       b.piece={hp:40,max:40,bodies:[b],material:'metal',g:new T.Group()}
       walls.push(b)
     }
     wreck.scatter(new C.Vec3(0,32,0))
     for(let i=0;i<80;i++){wreck.update(step);wreck.flush([],players)}
     check(walls.reduce((n,b)=>n+40-b.piece.hp,0)===10,'one target per fragment')
     walls.forEach(b=>world.removeBody(b))
   }
 }
`)
