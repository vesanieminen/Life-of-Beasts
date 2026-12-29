// Real 90 Hz rounds. Two players stay on the central tile so the clock
// keeps running while the other pair fall and wait for the cloud to return.
require('./browser-scenarios.cjs')(`
{
 $('playMatch').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 const a=players[0],b=join(null,true),c=join(0),d=join(1)
 const stand=(p,t,x=0)=>p.spawn({x:t.b.position.x+x,z:t.b.position.z,h:t.g.position.y})
 function start(preset){
   for(const [id,value] of Object.entries({rules:'smash',level:3,preset,limit:0,gear:'off',danger:'off',teams:0}))$(id).value=value
   startMatch()
   c.spawn({x:-.74,z:0});d.spawn({x:.74,z:0})
   const [cloud]=arenas.layout.clouds
   stand(a,cloud,-1);stand(b,cloud,1)
   for(let i=0;i<60;i++){
     tick()
     if(world.contacts.some(k=>k.bi===cloud.b||k.bj===cloud.b))return cloud
   }
   throw Error('no supporting contact')
 }
 window.gameScenarios={
   countdown(){
     const t=start('standard'),{g,b:floor}=t,other=arenas.layout.clouds[1]
     run(178)
     check(g.visible&&g.material.opacity===1&&g.position.x===floor.position.x,'solid for two seconds')
     run(46)
     check(a.hint.includes('Cloud fading')&&b.hint.includes('Cloud fading'),'both riders see the warning')
     const opacity=g.material.opacity
     check(floor.world&&opacity>0&&opacity<1&&Math.abs(g.position.x-floor.position.x)>.05,'shake and fade')
     const at=g.position.clone(),focus={pos:at.clone().add(new T.Vector3(0,0,6))}
     const view=z=>fadeClouds([t,other],{position:at.clone().add(new T.Vector3(0,0,z))},focus)
     view(-6)
     check(g.material.opacity<opacity&&other.g.material.opacity===1,'occlusion stays local')
     view(12)
     check(g.material.opacity===opacity,'second camera sees full warning')
     run(44)
     check(floor.world&&a.pos.y>g.position.y&&b.pos.y>g.position.y,'both players still supported')
     run(1)
     check(!floor.world&&!g.visible&&other.b.world,'drop at three seconds')
     run(719)
     check(a.out&&b.out&&!match.delay&&!floor.world&&!g.visible,'both fell and cloud still absent')
     const v=floor.position,crate=body(2,v.x,v.y,v.z,1,1,1)
     run(1)
     check(!floor.world,'blocked respawn')
     world.removeBody(crate);run(1)
     check(floor.world===world&&g.visible&&g.material.opacity>0&&g.material.opacity<1,'gradual return')
     run(55)
     check(g.material.opacity===1&&g.position.x===floor.position.x,'solid again')
     stand(c,t);run(50)
     check(Math.abs(c.pos.y-g.position.y-.87)<.1,'usable again')
   },
   mayhem(){
     const t=start('mayhem'),{g,b:floor}=t
     wreck.hit(floor,99,floor.position);wreck.flush(activeProps,players)
     check(g.piece.hp===g.piece.max&&floor.world,'immune even in Mayhem')
     a.request='kick';run(39);a.request='kick';run(39)
     check(g.piece.hp===g.piece.max&&floor.world,'kick immunity')
     a.spawn({x:-2,z:0});b.spawn({x:2,z:0})
     run(100);stand(a,t);run(90)
     check(floor.world,'stepping away did not accelerate timer')
     run(1)
     check(!floor.world&&!g.visible,'landing again did not restart timer')
     beginRound()
     check(floor.world===world&&g.visible&&g.material.opacity===1,'round reset while absent')
     stand(a,t);run(225)
     check(g.material.opacity<1,'new warning phase')
     beginRound();run(2)
     check(g.position.x===floor.position.x&&g.material.opacity===1,'round reset during warning')
   },
   cargo(){
     const t=start('standard'),other=arenas.layout.clouds[1],v=other.g.position
     const crate=body(2,v.x,v.y+.6,v.z,1,1,1)
     run(285)
     check(!t.b.world&&other.b.world&&crate.position.y>v.y,'only fighters trigger collapse')
     world.removeBody(crate)
     freePlay()
     const pierCloud=pierSky[0]
     stand(a,pierCloud);run(350)
     check(pierCloud.b.world&&a.pos.y>pierCloud.g.position.y,'Practice Pier unchanged')
   },
   openWorld(){
     const t=start('mayhem')
     run(225)
     freePlay(-1)
     check(!t.b.world&&t.g.material.opacity===1,'battle state cleared on exit')
     const cloud=bay.clouds[10]
     stand(a,cloud);run(320)
     check(cloud.b.world&&Math.abs(a.pos.y-cloud.g.position.y-.87)<.1,'Open World has no countdown')
     wreck.hit(cloud.b,99,cloud.b.position);wreck.flush(activeProps,players)
     check(!cloud.g.visible&&!cloud.b.world,'Open World cloud damage unchanged')
   }
 }
}
`)
