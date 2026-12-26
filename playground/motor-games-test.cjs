require('./browser-scenarios.cjs')(`
{
 $('playMatch').click();$('localGames').click()
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const a=players[0],advance=n=>{while(n--&&!match.winner)tick()}
 function setup(id,count=0){
   keys.clear()
   $('sport').value=id;$('sport').onchange();$('sportCPU').value=count
   startMatch();tick()
   check(match.mode===id&&match.local?.manual,'starts '+id)
   return match.local.cars
 }
 window.gameScenarios={
   carts(){
     const cars=setup('carts',3),c=cars.get(a)
     check(!match.limit&&cars.size===4&&a.pos.y>25,'downhill lineup')
     keys.add('KeyA');advance(140)
     check(c.speed===0&&c.z===84,'countdown held')
     advance(94);keys.clear()
     check(c.vx<0&&c.speed>1,'steer and auto roll '+c.vx+', '+c.speed)
     const crate=arenas.layout.crates[0]
     const approach=()=>Object.assign(c,{x:crate.x,z:84-crate.s+3,speed:11,vx:0,boost:0,flash:0})
     approach();advance(30)
     check(c.crashes&&c.speed<5,'crate collision slows cart')
     const hits=c.crashes
     approach();a.action('KeyT');advance(30)
     check(c.hop>.9&&c.speed>10&&hits===c.crashes,'jump clears fruit')
     a.action('Space');advance(26)
     check(c.brake&&c.speed<7,'cart brakes')
     advance(28)
     const strip=arenas.layout.strips[0]
     Object.assign(c,{x:strip.x,z:84-strip.s+.12,speed:8,vx:0})
     advance(16)
     check(c.boost&&c.speed>10&&c.trail.visible,'speed strip')
     advance(3000)
     check(match.winner&&match.points.includes(168),'reaches checkers')
     setup('carts');advance(3200)
     check(match.winner?.cpu&&match.points[match.winner.slot]===168,'CPU completes course')
   },
   derby(){
     const cars=setup('derby'),b=match.bots[0],c=cars.get(a),rival=cars.get(b)
     check(match.limit>0&&c.hp===8,'timed derby starts')
     keys.add('KeyW');advance(262);keys.clear()
     check(c.speed>8,'derby throttle')
     a.action('Space');advance(21)
     check(c.brake&&c.speed<3,'derby brakes')
     advance(24);keys.add('KeyS');advance(25);keys.clear()
     check(c.speed<0,'reverse')
     function sideHit(){
       Object.assign(c,{x:0,z:1.28,yaw:0,vz:-11,vx:0,flash:0,wait:0})
       Object.assign(rival,{x:0,z:-1.28,yaw:Math.PI/2,vx:0,vz:0,flash:0,boost:0,wait:3})
       a.action('KeyT');tick()
     }
     c.hp=rival.hp=8;sideHit()
     check(rival.hp===5&&c.hp===8&&rival.vz< -8&&c.wait,'ram damage and impact '+[c.hp,rival.hp,rival.vz,c.wait])
     rival.hp=2;sideHit()
     check(match.winner===a&&b.out&&!rival.g.visible,'last driver standing')
     const restart=setup('derby')
     check([...restart.values()].every(k=>k.hp===8&&k.g.visible&&!k.p.out),'repair and restore')
     restart.get(a).hp=3;match.time=match.limit;tick()
     check(match.winner?.cpu,'armor wins on time')
     setup('derby');advance(6000)
     check(match.winner?.cpu&&a.out,'CPU attacks idle player')
     setup('derby')
     const b2=join(null,true);tick()
     check(!match.bots.length&&match.local.cars.has(b2),'replace CPU with local driver')
     const left=match.local.cars.get(a),right=match.local.cars.get(b2)
     match.time=4
     Object.assign(left,{x:0,z:1.28,yaw:0,vz:-11,vx:0,hp:1})
     Object.assign(right,{x:0,z:-1.28,yaw:Math.PI,vz:11,vx:0,hp:1})
     tick()
     check(a.out&&b2.out&&$('result').textContent.includes('Draw'),'simultaneous wrecks draw')
     setup('carts')
     match.time=4;b2.action('KeyT');advance(5)
     check(match.local.cars.get(b2).hop>0&&!match.local.cars.get(a).hop,'independent controls')
     leave(b2);advance(2)
     check(match.bots.length===1&&!b2.gearHands,'clean passenger replacement')
     freePlay();tick()
     check(!a.out&&!a.gearHands&&!match&&world.constraints.length===4,'teardown')
   }
 }
}
`)
