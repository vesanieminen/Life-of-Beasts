require('./browser-scenarios.cjs')(`
 $('playPier').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-- >0)tick()}
 const a=players[0]
 function press(code){
   for(const type of ['keydown','keyup'])dispatchEvent(new KeyboardEvent(type,{code,cancelable:true}))
 }
 function stand(){
   keys.clear()
   a.spawn({x:0,z:5,h:0,yaw:0});stepN(35)
 }
 window.gameScenarios={
   burst(){
     stand();const z=a.pos.z
     press('Digit1');stepN(18)
     check(z-a.pos.z>2.3&&z-a.pos.z<3.4&&a.dashCooldown>0&&!a.running,'short forward dash '+(z-a.pos.z))
     const x=a.pos.x
     keys.add('KeyD');press('Digit1');stepN(5)
     check(a.pos.x-x<.35,'cannot spam')
     keys.clear();stepN(90)
     keys.add('KeyD');press('Digit1');stepN(13)
     check(a.pos.x-x>2&&a.dashCooldown>.9,'dash follows movement '+[x,a.pos,a.dashTime,a.dashCooldown,a.disabled])
     stand();check(!a.dashCooldown&&!a.dashTime,'respawn resets')
     const wall=body(0,0,2,3.8,5,4,.16)
     press('Digit1');stepN(10)
     check(a.pos.z>4.22&&!a.dashTime,'wall stops dash '+a.pos)
     world.removeBody(wall)
     stand();a.action('Space');stepN(7);press('Digit1');tick()
     check(!a.dashCooldown,'no air dashing')
     stand();a.fall(.8);press('Digit1');tick()
     check(!a.dashCooldown,'cannot cancel knockdown')
   },
   devices(){
     stand()
     const b=join(null,true)
     b.spawn({x:2,z:5,h:0,yaw:0});stepN(36)
     press('Backslash');tick()
     check(b.dashTime&&!a.dashTime,'independent P2')
     const buttons=[false,false,false,true]
     for(let i=0;i<115;i++){a.setPad(buttons,[0,0,0,0]);tick()}
     check(a.pos.z<2.8&&!a.dashCooldown,'gamepad only triggers once')
     leave(b);stand()
     const el=$('dashButton')
     el.setPointerCapture=()=>{}
     el.dispatchEvent(new PointerEvent('pointerdown',{pointerId:6,pointerType:'touch',bubbles:true}))
     tick()
     check(a.dashTime&&primary.x===0&&primary.z===0,'touch button is separate from movement')
     stand();a.action('Dash');a.clear();tick();check(!a.dashTime,'no buffered dash')
   },
   arena(){
     const b=join(null,true)
     $('level').value='3';$('cpu').value='0';$('rules').value='smash'
     startMatch()
     a.spawn({x:0,z:0,h:0,yaw:0});b.spawn({x:0,z:-5.7,h:0});stepN(35)
     a.toggleView();a.toggleRun()
     const face=a.sight().yaw
     keys.add('KeyD');press('Digit1');stepN(14);keys.clear()
     check(a.firstPerson&&a.running&&a.pos.x>2&&Math.abs(a.sight().yaw-face)<.001,'first-person battle strafe leaves run and aim intact')
     a.toggleView();a.toggleRun()
     freePlay();leave(b)
   },
   games(){
     $('playMatch').click();$('localGames').click()
     $('sport').value='bowling';$('sport').onchange();$('begin').click()
     stepN(30);a.action('Dash');tick()
     check(match.local.manual&&!a.dashTime&&!match.local.lanes.get(a).rolling,'no dash or unwanted bowl in a fixed seat')
     freePlay(-1);stepN(50)
     a.action('Dash');tick();check(bay&&a.dashTime,'open world dash')
   }
 }
`)
