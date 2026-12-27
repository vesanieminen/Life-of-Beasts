require('./browser-scenarios.cjs')(`
import {loadPlayers as loadGarage} from './progress.js'
{
 $('explore').click()
 const advance=n=>{while(n--)tick()},check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const {cars}=bay,a=players[0],partner=join(null,true)
 const choose=id=>$('careerBody').querySelector('[data-choice="'+id+'"]')
 const open=()=>{
   $('pause').click();$('showCareer').click();$('careerTabs').children[1].click()
 }
 const parts=['motor','brakes','grip','armor']
 window.gameScenarios={
   shop(){
     const p=partner.profile
     p.earn(150)
     check(!p.tune('bike','motor'),'unlicensed installation')
     open();$('careerSeats').children[1].click()
     choose('buy').click();choose('parts').click()
     choose('fit-armor').click()
     check(p.coins===110&&choose('install').textContent.includes('90'),'charged before confirm')
     choose('install').click()
     check(p.tuned('bike','armor')&&p.coins===20&&!p.tune('bike','armor'),'installation or duplicate')
     choose('fit-motor').click()
     check(choose('install').disabled&&!p.tune('bike','motor')&&p.coins===20,'overdraft')
     choose('parts').click();choose('call').click()
     const bike=cars.fleet.find(k=>k.kind==='bike')
     check(bike.artist===1&&bike.part.max===bike.stock.durability+4,'called bike has stock armor')
     choose('paint').click();choose('hue4').click();choose('finish2').click()
     check(bike.finish?.style==='rally'&&bike.part.max===bike.stock.durability+4,'lost tuning after repaint')
     const loaded=loadGarage()
     check(loaded[1].tuned('bike','armor')&&!loaded[0].tuned('bike','armor')&&loaded[1].coins===20,'save isolation')
     $('panelBack').click();$('resume').click()
   },
   handling(){
     keys.clear();reset()
     const p=a.profile,k=cars.fleet.find(k=>k.kind==='pickup')
     p.earn(800)
     a.spawn({x:k.x+2.01,z:k.z,h:0});advance(25)
     check(visit(a)&&k.driver===a,'driver')
     advance(2);open();$('careerSeats').children[0].click();choose('pickup').click();choose('buy').click();choose('parts').click()
     for(const id of parts){choose('fit-'+id).click();choose('install').click()}
     check(p.coins===450&&parts.every(id=>p.tuned('pickup',id)),'upgrade bill '+p.coins)
     check(k.part.max===14&&k.part.hp===14&&k.maxSpeed>14,'live installation')
     $('panelBack').click();$('resume').click()
     partner.spawn({x:k.x+2.02,z:k.z,h:0});advance(22)
     check(visit(partner)&&k.passenger===partner&&k.part.max===14,'passenger overrides driver')
     k.b.position.set(71.45,.548,18);k.b.aabbNeedsUpdate=true;k.yaw=0
     advance(2);keys.add('KeyW');advance(26)
     check(k.b.velocity.z>6.25,'acceleration '+k.b.velocity.z)
     advance(50);keys.clear()
     check(k.speed>14&&k.speed<14.5,'max speed '+k.speed)
     a.action('Space');advance(20)
     check(k.b.velocity.z<3.2,'braking '+k.b.velocity.z)
     advance(22)
     k.b.velocity.set(2,0,8)
     cars.drive(a,1,0,false,1/90,false)
     check(k.b.velocity.x<1.7&&Math.abs(k.yaw)>.0038,'turn and traction '+[k.b.velocity.x,k.yaw,k.brake,k.grip])
     k.b.velocity.setZero()
     wreck.hit(k.b,2,k.b.position);advance(5)
     check(visit(a)&&k.driver===partner,'handoff')
     check(k.part.max===10&&k.maxSpeed===12&&k.braking===37&&k.turnRatio===1,'bonus leaked to other driver')
     check(Math.abs(k.part.hp/k.part.max-12/14)<.001,'armor change restored damage')
   }
 }
}
`)
