require('./browser-scenarios.cjs')(`
 $('playPier').click()
 const p=players[0],head=p.doll.head
 const run=n=>{while(n-->0)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const limbs=p.limbs.map(l=>l.hand||l.boot)
 const sample=()=>{
   p.pose()
   const inverse=new T.Quaternion().copy(p.core.quaternion).invert()
   return [...limbs,head].map(m=>m.getWorldPosition(new T.Vector3()).sub(p.pos).applyQuaternion(inverse))
 }
 const shift=(a,b)=>Math.max(...a.map((v,i)=>v.distanceTo(b[i])))
 const clean=()=>{keys.clear();reset();run(54)}
 window.gameScenarios={
   idleAndJump(){
     clean()
     const idle=sample()
     check(p.expression==='relaxed','idle face')
     run(141)
     const now=sample()
     check(shift(idle,now)>.035&&shift(idle,now)<.25,'breathing and weight shift '+shift(idle,now))
     const feet=[1,3]
     check(feet.every(i=>now[i].distanceTo(idle[i])<.003),'planted feet at rest')
     p.action('Space');run(13)
     const up=sample();run(60)
     const down=sample()
     check(up[3].y>down[3].y+.2&&up[3].z>down[3].z+.14,'lead knee lifts then extends before landing')
   },
   handoff(){
     for(const key of ['KeyW','KeyD','KeyS','KeyA']){
       clean()
       keys.add(key);run(14);keys.clear()
       const standing=sample(),bodies=world.bodies.length
       p.fall(.58);tick()
       const falling=sample()
       check(p.doll.live&&shift(standing,falling)<.12,'enter without a snap '+key+' '+shift(standing,falling))
       let last=falling,n=150
       while(p.doll.live&&n-->0){
         last=sample()
         check(shift(last,sample())<1e-6,'drawing twice advanced the transition')
         tick()
       }
       const rising=sample()
       check(n>0&&shift(last,rising)<.09,'get-up continuity '+key+' '+shift(last,rising))
       check(!p.doll.live&&world.bodies.length===bodies&&world.constraints.length===4,'no lingering physical bodies')
       for(let i=0;i<42;i++){
         tick();const pose=sample()
         check(Math.abs(head.position.length()-.44)<1e-6,'neck length')
         check(shift(pose,sample())<1e-6,'render rate independent get-up')
       }
       check(p.guard>0&&!p.disabled&&head.position.y===.44,'standing with guard')
     }
   },
   interrupt(){
     clean();p.fall(.4);run(5);sample()
     p.spawn({x:3,z:4,h:0});sample()
     check(!p.doll.live&&p.limbs.every(l=>l.arm?l.hand.position.distanceTo(p.pos)<1:l.boot.position.y<-.65),'spawn clears pose blend')
   }
 }
`)
