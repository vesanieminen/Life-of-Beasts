require('./browser-scenarios.cjs')(`
{
 $('playPier').click()
 const p=players[0],q=join(null,true),run=n=>{while(n-->0)tick()}
 const key=code=>{for(const type of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(type,{code}))}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const start=mode=>{
   $('level').value='3';$('goal').value='1';$('cpu').value='0';$('rules').value=mode
   startMatch();run(3)
 }
 function range(height=0,x=0){
   p.spawn({x:0,z:4,h:5,yaw:0});q.spawn({x,z:-4,h:5+height,yaw:Math.PI})
   weapons.tick(step,players)
   const {pitch}=p.sight()
   p.look(0,(-Math.atan2(height,8)-pitch)/(.005*.71))
 }
 function fire(){
   p.action('KeyT')
   for(let i=0;i<60;i++)weapons.tick(step,players)
 }
 window.gameScenarios={
   cameras(){
     run(5)
     key('KeyB');check(p.firstPerson&&!q.firstPerson,'P1 toggle')
     p.look(0,-95);p.view()
     const dir=camera.getWorldDirection(new T.Vector3())
     check(dir.y>.22&&dir.distanceTo(p.sight().direction)<.0001,'look up')
     const before=p.scene.visible
     frame(last)
     const [a,b]=document.querySelectorAll('.reticle')
     check(before&&p.scene.visible&&!a.hidden&&b.hidden&&parseFloat(a.style.left)===innerWidth/4,'local reticle and body visibility')
     key('Slash');check(q.firstPerson,'P2 toggle')
     const buttons=Array(17).fill(false);buttons[11]=true
     q.setPad(buttons,[]);q.setPad(buttons,[])
     check(!q.firstPerson&&p.firstPerson,'one RS click')
     q.setPad([],[])
     key('KeyB');check(!p.firstPerson,'back to chase camera')
     start('smash')
     key('KeyB');check(p.firstPerson&&!q.firstPerson,'existing battle rules')
     key('KeyB')
   },
   cover(){
     start('quickdraw');range()
     check(p.firstPerson&&q.firstPerson&&p.weapon.toy.name==='Pop pistol'&&!weapons.rack.length,'standard issue')
     const wall=body(0,0,p.pos.y+.47,3.54,2,2,.07)
     fire()
     check(!party.current.winner&&!q.limp&&!p.hitMark,'cover at muzzle')
     world.removeBody(wall)
     range(0,.99);fire()
     check(!party.current.winner,'no magnetism')
   },
   vertical(){
     start('quickdraw');range(3)
     const s=p.sight()
     check(s.direction.y>.3,'upward reticle')
     p.action('KeyT');weapons.tick(step,players)
     const shot=weapons.shots.find(s=>s.mesh.visible)
     check(shot&&shot.dir.y>.3&&shot.pos.distanceTo(p.pos)>.9,'raised barrel')
     for(let i=0;i<25;i++)weapons.tick(step,players)
     check(party.current.winner===p&&p.hitMark,'hit marker')
     run(1);check(match.winner===p&&match.points[0]===1,'first hit wins')
   },
   ladder(){
     start('ladder')
     const names=['Bubble blower','Skip disc','Sky rocket','Pop pistol']
     for(const [i,name] of names.entries()){
       range()
       check(p.weapon?.toy.name===name,'weapon '+i+' '+p.weapon?.toy.name)
       fire()
       check(party.level(p)===i+1,'one point per tag '+i+' '+party.level(p))
     }
     run(1);check(match.winner===p,'ladder complete')
     freePlay()
     check(!q.firstPerson&&!p.firstPerson&&!party.current&&!p.weapon,'restore previous view and pads')
   },
   gamepad(){
     start('quickdraw');range()
     const buttons=Array(17).fill(false)
     buttons[6]=buttons[7]=true
     p.setPad(buttons,[0,0,0,0])
     check(p.aiming&&p.fire,'aim and fire triggers')
     weapons.tick(step,players)
     p.setPad(buttons,[0,0,0,0])
     check(!p.fire&&p.cooldown>0,'one shot per press')
     p.setPad([],[])
     check(!p.aiming,'release sights')
   },
   kart(){
     $('sportOptions').hidden=false
     $('sport').value='kart';$('sport').onchange();$('sportCPU').value=0
     startMatch();tick();key('KeyB')
     const c=match.local.cars.get(p)
     check(p.firstPerson&&c,'seated view')
     c.yaw=1.27;tick()
     const dir=p.sight().direction
     check(Math.abs(dir.x-Math.sin(c.yaw))<.02&&Math.abs(dir.z+Math.cos(c.yaw))<.02,'look down the track')
     key('KeyB');$('sportOptions').hidden=true
   },
   city(){
     freePlay(-1);run(2);$('pov').click()
     check(p.firstPerson&&!q.firstPerson,'city view')
     p.view();check(Math.abs(camera.position.y-p.pos.y-.73)<.01,'eye height')
     $('pov').click();check(!p.firstPerson,'city restore')
   }
 }
}
`)
