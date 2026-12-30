require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {boxing}=bay,[one,two]=boxing.rings
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 const rounds=(n=1)=>{while(n-->0)boxing.fight(step,fxPool,announce)}
 const placeBoxer=(p,r,d)=>p.spawn({x:r.x,z:r.z+d,h:r.y,yaw:d>0?0:Math.PI})
 const label=p=>interaction(p)?.label||''
 const key=code=>{onkeydown({code,preventDefault(){}});onkeyup({code})}
 window.gameScenarios={
   walkInside(){
    const a=players[0]
    for(const r of boxing.rings)for(const d of [1,-1]){
     const {x,z}=r
     keys.clear()
     a.spawn({x,z:z+7.5*d,yaw:0,h:0});run(30)
     keys.add(d===1?'KeyW':'KeyS');run(96);keys.clear();run(10)
     check(Math.abs(a.pos.z-z)<4.4&&a.pos.y>1.3, 'Walk up stairs into '+r.name+' '+d+' '+a.pos.toString())
     const c=document.createElement('canvas');c.width=c.height=240
     const ctx=c.getContext('2d');bay.radar(ctx,false,{x,z},2.35)
     const [red,green,blue]=ctx.getImageData(112,128,1,1).data
     check(red>210&&blue<120,'Map '+r.name+' '+[red,green,blue])
    }
   },
   practice(){
     const p=players[0]
     placeBoxer(p,one,1.15);run(15)
     check(label(p).includes('Train'),'training prompt '+label(p)+' '+p.pos)
     key('KeyF');check(boxing.has(p)&&label(p).includes('Bag drill'),'ready')
     key('KeyZ');run(10);check(!p.attack,'wait for bell')
     rounds(180);check(label(p).includes('Jab'),'jab '+label(p))
     key('KeyX');run(30)
     check(label(p).includes('Other fist')&&label(p).includes('0/10'),'wrong hand '+label(p))
     for(const hand of 'ZXZZXZXXZX'){
       key('Key'+hand);run(30)
     }
     check(label(p).includes('Drill complete'),'complete '+label(p)+' '+p.pos)
     rounds(271);check(!boxing.has(p),'auto close')
   },
   spar(){
     const a=players[0],b=join(null,true),c=join(0),d=join(1)
     for(const [p,r,z] of [[a,one,.66],[b,one,-.66],[c,two,.66],[d,two,-.66]])placeBoxer(p,r,z)
     run(15)
     key('KeyF')
     check(label(b).includes('Spar with P1'),'join practice '+label(b))
     key('KeyN');check(label(b).includes('First to 7'),'ready '+label(b))
     check(boxing.free(players).length===2,'roaming players')
     check(visit(c)&&visit(d)&&boxing.has(d),'concurrent ring '+label(d)+' '+d.pos)
     rounds(181);key('KeyC');key('KeyY');run(4)
     check(!a.attack&&!b.attack,'no kicks or shoves')
     check(hint(c)==='LB Jab · RB Cross','pad legend')
     key('KeyZ');key('KeyO')
     c.setPad([false,false,false,false,false,true],[0,0,0,0]);run(10)
     check(label(a).includes('1 – 1'),'trade '+label(a)+' '+a.pos+' '+b.pos)
     check(label(c).includes('1 – 0'),'independent score '+label(c))
     key('KeyN')
     check(!boxing.has(a)&&!boxing.has(b)&&boxing.has(c),'one ring exits')
     leave(d);check(!boxing.has(c),'disconnect closes bout')
     leave(b);leave(c)
   },
   scoring(){
     const a=players[0],b=join(null,true),watcher=join(0)
     placeBoxer(a,two,.65);placeBoxer(b,two,-.65);placeBoxer(watcher,two,3)
     visit(a);visit(b)
     rounds(181)
     check(!boxing.has(watcher)&&hint(watcher).includes('0 – 0'),'ringside scores')
     for(let i=0;i<7;i++){
       key('KeyZ');key('KeyO');rounds(30)
     }
     check(label(b).includes('Draw · 7 – 7'),'simultaneous seventh '+label(b))
     rounds(271);check(!boxing.has(a)&&!boxing.has(b),'draw ends')
     visit(b);visit(a);rounds(181)
     key('KeyU');rounds(45*90)
     check(label(a).includes('P2 wins · 1 – 0'),'points decision '+label(a))
     visit(b);leave(b);leave(watcher)
   },
   cleanup(){
     const p=players[0]
     placeBoxer(p,one,1)
     const weapon=weapons.rack[0]
     p.weapon=weapon
     check(visit(p)&&!p.weapon,'stash weapon')
     p.pos.z=one.z+6;rounds()
     check(!boxing.has(p)&&p.weapon===weapon,'walk off and retrieve weapon')
     placeBoxer(p,one,1)
     visit(p);const mat=one.parts[0]
     wreck.hit(mat.bodies[0],mat.max,mat.g.position)
     run(3)
     check(!boxing.has(p)&&!one.intact()&&!label(p).includes('Train'),'damaged ring stops training')
     rebuild(true);placeBoxer(p,one,1)
     check(one.intact()&&visit(p)&&boxing.has(p),'repaired ring')
     freePlay();check(!boxing.has(p),'area change closes bag')
     freePlay(-1);placeBoxer(p,two,1)
     check(visit(p)&&boxing.has(p),'second ring available')
     p.spawn();check(!boxing.has(p),'respawn')
   },
   collapse(){
     for(const r of boxing.rings){
       for(const base of r.parts[0].supports){
         wreck.hit(base.bodies[0],base.max,base.g.position)
         wreck.flush(activeProps,players,bay.broken)
       }
       check(!r.intact()&&!r.parts.some(q=>q.hp),'unsupported '+r.name)
     }
     bay.site.reset()
     for(const r of boxing.rings)check(r.intact(),'restore '+r.name)
   }
 }
`).catch(e=>{console.error(e);process.exitCode=1})
