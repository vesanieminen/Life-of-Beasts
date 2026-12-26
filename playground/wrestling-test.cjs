require('./browser-scenarios.cjs')(`
 const check=(v,m)=>{if(!v)throw Error(m)}
 const advance=n=>{while(n--)tick()}
 $('playPier').click()
 const a=players[0],b=join(null,true)
 function faceOff(d=1.22){
   keys.clear()
   reset()
   a.running=false
   a.spawn({x:0,z:4,h:0,yaw:0})
   b.spawn({x:0,z:4-d,h:0,yaw:Math.PI})
   advance(24)
 }
 window.gameScenarios={
   grips(){
     for(const key of ['KeyQ','KeyE']){
       faceOff()
       b.fall(3);advance(58)
       keys.add(key);advance(6)
       check(a.captive===b&&a.gripPart,'part grab '+key+' '+a.pos+' '+b.pos)
       const foot=b.limbs.some(l=>!l.arm&&l.end===a.gripPart)
       check(foot===(key==='KeyE'),'grip zone '+key)
       keys.add('KeyS');advance(23);keys.delete('KeyS')
       check(b.pos.y<1.6&&b.holder===a,'stable limb drag')
       a.action('KeyV');advance(2)
       check(!b.holder&&b.limp&&a.chainLabel==='Hip toss'&&Math.hypot(b.core.velocity.x,b.core.velocity.z)>2&&!a.gripPart,'wrestling toss '+[key,b.limp,b.core.velocity,a.face,!!a.gripPart,!!b.holder])
     }
   },
   slam(){
     faceOff()
     keys.add('KeyQ');keys.add('KeyE');advance(54)
     check(b.pos.y>2&&a.captive===b,'lift')
     keys.add('KeyG');advance(1);keys.clear()
     check(b.limp&&!b.holder&&b.core.velocity.y< -10,'body slam')
     advance(24);check(b.pos.y<1.4,'floor impact')
   },
   tackle(){
     faceOff(4)
     a.running=true
     keys.add('KeyW')
     for(let i=0;i<50&&a.pos.z-b.pos.z>1.82;i++)tick()
     a.action('KeyV');advance(9)
     check(a.limp&&b.limp&&b.core.velocity.z< -4,'running shove '+a.pos+' '+b.pos)
   },
   collision(){
     faceOff(2.4)
     a.fall(2);advance(2)
     a.doll.launch(0,0,-13,0);advance(18)
     check(b.limp&&b.pos.z<1.4,'moving ragdoll knocks rival over '+b.pos)
   }
 }
`)
