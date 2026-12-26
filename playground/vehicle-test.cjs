const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// Stage obstacles and players, then exercise the actual controls, solver,
// damage queue and map teardown. No vehicle physics are stubbed.
const source=fs.readFileSync('game.js','utf8')+`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const press=code=>{
   for(const action of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(action,{code}))
 }
 const {cars}=bay,[car,blueKart]=cars.fleet
 const a=players[0]
 const near=(p,k)=>p.spawn({x:k.x,z:k.z+2.01,h:0})
 const masks=(p,seated)=>[p.core,...p.limbs.map(l=>l.b)].every(b=>b.collisionFilterMask===(seated?0:~b.collisionFilterGroup))
 function ready(){
   keys.clear();reset();near(a,car);advance(31)
   check(cars.prompt(a)==='Drive kart','missing drive interaction')
 }
 function board(){
   ready();press('KeyF');advance(1)
   check(a.car===car&&car.driver===a&&masks(a,true)&&a.disabled,'driver setup')
 }
 window.testCars={
   drive(){
     ready()
     const wall=body(0,car.x,1,car.z+1.39,3,2,.1)
     check(!cars.prompt(a)&&!cars.use(a),'entry through a wall')
     world.removeBody(wall)
     a.limbs[0].item=bay.item
     check(!cars.use(a),'boarding with cargo')
     a.limbs[0].item=null
     board()
     const walls=[[1.8,0],[-1.8,0],[0,2.1],[0,-2.1]].map(([x,z])=>body(0,car.x+x,1,car.z+z,.54,2,.54))
     press('KeyF');advance(2)
     check(a.car===car&&car.blocked&&masks(a,true),'exit through blocked sides')
     world.removeBody(walls.shift())
     press('KeyF');advance(2)
     check(!a.car&&a.pos.x>car.x+1.5&&masks(a,false),'exit via clear side')
     walls.forEach(w=>world.removeBody(w))
     board()
     const arm=a.limbs.find(l=>l.arm),leg=a.limbs.find(l=>!l.arm)
     a.pose();a.view()
     const start=camera.position.clone()
     check(Math.abs(arm.hand.position.y-a.pos.y)<.12&&leg.boot.position.z>.4,'seated wrists and knees')
     a.setPad([],[0,0,1,0]);advance(18);a.view()
     check(start.distanceTo(camera.position)>1&&Math.abs(car.yaw-Math.PI)<.001,'camera orbit steered the kart')
     a.setPad([],[]);keys.add('KeyW');advance(70)
     check(car.speed>9&&car.b.position.z<car.z-3&&Math.abs(a.pos.z-car.b.position.z)<.25,'forward motion '+car.speed)
     keys.add('KeyD');advance(22);keys.clear()
     check(car.yaw<Math.PI-.15&&car.b.velocity.x>1,'steer right')
     press('Space');advance(42)
     check(Math.abs(car.speed)<.5,'stop '+car.speed)
     advance(12);keys.add('KeyS');advance(45);keys.clear()
     check(car.speed< -4,'reverse '+car.speed)
     press('KeyF');advance(34)
     check(!a.car&&!car.driver&&masks(a,false)&&a.pos.y>.7,'safe exit '+a.pos+' '+a.hint+' '+masks(a,false))
     advance(27);a.pose()
     check(leg.boot.position.y< -.6&&arm.hand.position.y<a.pos.y-.14,'restored gait')
   },
   slots(){
     board()
     const b=join(null,true),c=join(0),d=join(1)
     b.spawn({x:car.x+1.6,z:car.z,h:0});advance(25)
     check(!cars.use(b)&&!b.car&&car.driver===a,'double booking')
     near(b,blueKart);near(c,cars.fleet[2]);near(d,cars.fleet[3]);advance(26)
     press('KeyN');cars.use(c);cars.use(d)
     check(players.every((p,i)=>p.car===cars.fleet[i]&&p.car.driver===p),'four seats')
     keys.add('ArrowUp');c.setPad([],[0,-1]);advance(40);keys.clear()
     check(blueKart.speed>4&&c.car.speed>4&&Math.abs(car.speed)<.2,'independent controls')
     leave(d);leave(c)
     check(!cars.fleet[3].driver&&!cars.fleet[2].driver&&masks(d,false)&&masks(c,false),'disconnect')
     rebuild(true);advance(25)
     check(!a.car&&!b.car&&masks(a,false)&&masks(b,false),'rebuild')
     board();b.spawn({x:car.x,z:car.z-6,h:0});advance(25)
     keys.add('KeyW')
     for(let i=0;i<115&&!b.limp;i++)tick()
     keys.clear()
     check(b.limp&&b.core.velocity.z< -5&&b.core.velocity.y>2,'impact knockback '+b.core.velocity)
     leave(b)
   },
   taxi(){
     board()
     const {cab}=cars
     const b=join(null,true)
     near(b,blueKart);advance(25);press('KeyN')
     function arrive(k,stop=cab.stop){
       k.b.position.set(stop.x,.49,stop.z);k.b.velocity.setZero();k.b.aabbNeedsUpdate=true
       advance(17)
     }
     const initial=a.profile.coins,other=b.profile.coins
     const from=cab.stop
     car.b.position.set(from.x,.47,from.z);car.b.velocity.set(0,0,-8);car.b.aabbNeedsUpdate=true
     advance(6);check(!cab.ride,'unsafe moving pickup')
     arrive(car)
     check(cab.ride===car&&cab.stop!==from,'taxi pickup')
     const first=cab.stop
     arrive(blueKart)
     check(cab.ride===car&&b.profile.coins===other,'other driver claimed fare')
     press('KeyF');advance(3)
     check(!a.car&&!cab.ride&&cab.stop===from&&a.profile.coins===initial,'ride canceled on exit')
     press('KeyF');advance(3)
     check(cab.ride===car,'reboard')
     const tile=bay.site.at(first.x,first.z)
     wreck.hit(tile.bodies[0],tile.max,tile.g.position);advance(2)
     check(cab.ride===car&&cab.stop!==first,'reroute when road lost')
     const stops=new Set()
     for(let i=1;i<=5;i++){
       const dest=cab.stop
       stops.add(dest)
       arrive(car);advance(20)
       check(!cab.ride&&cab.stop!==dest&&a.profile.coins===initial+i*20&&b.profile.coins===other,'driver payout once')
       arrive(car)
       check(cab.ride===car,'next passenger')
     }
     check(stops.size>1,'new taxi routes')
     rebuild(true);check(!cab.ride&&a.profile.coins===initial+100,'rebuild cancels ride')
     leave(b)
   },
   damage(){
     board()
     const wall=body(0,car.x,1,car.z-7.5,4,2,.25)
     wall.piece={bodies:[wall],hp:6,max:6,material:'metal',g:new T.Group()}
     keys.add('KeyW');advance(108);keys.clear()
     check(car.part.hp<car.part.max&&wall.piece.hp<6&&car.b.position.z>wall.position.z,'chassis collision')
     world.removeBody(wall)
     wreck.hit(car.b,car.part.max,car.b.position);advance(1)
     check(!a.car&&a.limp&&masks(a,false)&&!car.b.world&&!car.g.visible,'eject and break')
     a.spawn({x:car.x,z:car.z,h:0});advance(560)
     check(!car.b.world,'respawned on a player')
     a.spawn();advance(100)
     check(car.b.world===world&&car.part.hp===car.part.max&&car.g.visible,'repair')
     board();car.b.position.set(48,-2,10);car.b.aabbNeedsUpdate=true;advance(15)
     check(!a.car&&!car.b.world&&a.pos.z>21&&masks(a,false),'swimming recovery')
     advance(550);check(car.b.world===world&&car.g.visible,'sunk kart returned')
     board();freePlay()
     check(!a.car&&masks(a,false)&&cars.fleet.every(k=>!k.b.world),'pier teardown')
     freePlay(-1);advance(20)
     check(cars.fleet.every(k=>k.b.world===world&&!k.driver&&k.g.visible),'remount')
   }
 }
`
const script=require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false})
 .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:980,height:640}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   await p.goto(url)
   await p.addScriptTag({content:script})
   assert.deepEqual(errors,[])
   for(const mode of ['drive','slots','taxi','damage'])await p.evaluate(k=>testCars[k](),mode)
   assert.deepEqual(errors,[])
   console.log('Passed kart controls, safe entry/exit, four drivers, taxi routes and individual fares, knockback, collision damage, ejection, water, respawn and teardown')
 }finally{await b.close()}
})()
