const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1024,height:660}})
 await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
 const code=fs.readFileSync('game.js','utf8')+`
 function spinPad(p,dir){
   const buttons=[]
   if(dir)buttons[dir<0?14:15]=true
   p.setPad(buttons,[])
 }
 window.verify=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const pads=[]
 navigator.getGamepads=()=>pads
 let t=10
 function button(i,key,v,dt=16){
   const pad=pads[i]??={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   pad.buttons[key].pressed=v;poll(t+=dt)
 }
 function add(i){button(i,9,true);button(i,9,false)}
 const run=n=>{while(n--)tick()}
 const base=world.bodies.length
 add(1);add(3);add(4);add(7)
 check(players.length===4&&!paused,'join')
 run(40)
 pads[3].axes[1]=-1;poll(t+=16);run(65);pads[3].axes[1]=0;poll(t+=16);run(20)
 check(players[1].pos.z<3.6&&players[0].pos.z>4.9,'independent controls')
 button(3,7,true);run(20)
 check(players[1].limbs.some(l=>l.item),'grab '+players[1].pos+' '+props[1].b.position+' '+players[1].limbs.map(l=>l.b.position.toString()))
 pads[3]=null;poll(t+=16)
 check(players.length===3&&world.constraints.length===12,'disconnect cleanup')
 add(3);check(players[3].slot===1,'reuse')
 button(1,8,true);button(1,8,true,1000);button(1,8,false)
 check(players.length===3&&players[0].controller===4,'first player left')
 add(1);run(30);frame(t+=20)
 }
 // P04b diagnostic. Keep the two players fixed while varying simulation order
 // or moving the pair from open decking to either side of the right hoop post.
 window.probeCombat=()=>{
   const a=players[0],b=join(2),results=[]
   const run=n=>{while(n--)tick()}
   function faceOff(x,z,gap){
     keys.clear();reset()
     for(const [actor,side] of [[a,1],[b,-1]]){
       const delta=V(x-actor.pos.x,0,z+side*gap/2-actor.pos.z)
       for(const body of [actor.core,...actor.limbs.map(l=>l.b)])body.position.vadd(delta,body.position)
     }
     b.turnWith(b,Math.PI)
     run(20)
   }
   for(const first of [a,b]){
     if(first===b)players.reverse()
     faceOff(0,4.4,1.2)
     a.request=b.request='left';run(9)
     results.push({first:'P'+(first.slot+1),hitP1:!!a.flash,hitP2:!!b.flash})
     if(first===b)players.reverse()
   }
   const reach=[]
   for(const action of ['left','right','kick','shove','grab']){
     const attempt=z=>{
       faceOff(1.27,z,1.36)
       if(action==='grab'){keys.add('KeyQ');run(3);return a.captive===b}
       a.request=action;run(17);return !!b.flash
     }
     reach.push({action,open:attempt(4.4),throughPost:attempt(-6)})
   }
   faceOff(0,4.4,1.2)
   a.request='kick';b.request='right';run(16)
   if(!a.flash||a.attack||b.flash)throw Error('An earlier punch must interrupt a kick')
   leave(b)
   const wall=body(0,0,1,4.33,3,2,.08)
   for(const action of ['kick','grab']){
     keys.clear();reset();run(20)
     const ball=props[0].b
     a.place(ball,0,.47,3.7)
     if(action==='grab')keys.add('KeyQ')
     else a.request=action
     run(18)
     if(a.limbs.some(l=>l.item)||Math.abs(ball.velocity.z)>.1)throw Error(action+' through wall')
   }
   world.removeBody(wall);keys.clear();reset()
   return {trades:results,reach}
 }
 window.spar=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n--)tick()}
 const a=players[0],b=join(2),c=join(3)
 function stagePair(){
   reset();keys.clear()
   for(const [p,x,z] of [[a,0,5],[b,0,3.8],[c,4,6]]){
     const delta=V(x-p.pos.x,0,z-p.pos.z)
     for(const body of [p.core,...p.limbs.map(l=>l.b)])body.position.vadd(delta,body.position)
   }
   run(30)
 }
 for(const kind of ['left','right','kick','shove']){
   stagePair();a.request=kind;run(20)
   check(b.pos.z<3.72&&b.flash>0,'miss '+kind+' '+b.pos)
   if(kind==='kick')check(b.doll.live,'kick fall')
 }
 stagePair();b.request='kick';run(26);check(!a.flash,'backwards hit')
 for(const end of ['left','kick','shove']){
   stagePair();a.request='left';run(8)
   check(a.hits===1&&b.stagger>0,'fast jab')
   a.request='right';run(16)
   check(a.hits===2&&a.attack?.kind==='right','buffered cross '+b.pos)
   a.request=end;run(21)
   check(a.attack?.finisher&&a.chainLabel.startsWith('3 hits'),'finish '+end+' '+b.pos+' '+a.hits)
   check(end==='shove'?b.core.velocity.z< -3:b.limp>0,'finisher impact '+end)
 }
 stagePair();b.request='left';run(15);b.request='right';run(18)
 check(!b.hits&&!b.attack?.linked,'miss cannot chain')
 stagePair();keys.add('KeyQ');run(10)
 check(a.captive===b&&!a.lift&&!b.limp,'drag')
 keys.clear();run(1)
 check(a.grabWait>1.47&&b.protection>1.47,'release cooldown')
 keys.add('KeyQ');run(133)
 check(!a.captive&&b.protection>0,'early regrab')
 run(1);check(!a.captive&&!a.grabWait,'135 fixed ticks')
 run(1);check(a.captive===b,'regrab after cooldown '+a.grabWait+' '+a.pos+' '+b.pos+' '+a.blockGrip)
 run(361);check(!a.captive&&a.grabWait>1.4,'timeout')
 run(145);check(!a.captive,'must let go after timeout')
 stagePair();keys.add('KeyQ');keys.add('KeyE');run(65)
 check(a.captive===b&&b.pos.y>1.55&&b.doll.live,'lift '+b.pos)
 keys.add('KeyD');run(20);keys.delete('KeyD')
 check(b.pos.x-a.pos.x>.7&&Math.abs(b.pos.z-a.pos.z)<.45&&b.holder===a,'rotate carrier')
 const from=b.pos.x
 a.action('KeyT');run(20);check(!b.holder&&b.pos.x>from+.5,'throw '+b.pos)
 run(160);if(b.pos.y<-.55){check(fxPool.count>0,'splash');run(85)}check(!b.doll.live,'recover '+b.pos)
 for(const dir of [-1,1]){
   stagePair();keys.add('KeyQ');keys.add('KeyE');run(60)
   check(b.holder===a&&b.pos.y-a.pos.y>1.8,'two grip overhead carry')
   spinPad(a,dir);run(31)
   const rx=b.pos.x-a.pos.x,rz=b.pos.z-a.pos.z
   keys.clear();a.setPad([],[]);run(1)
   const tangent=(rx*b.core.velocity.z-rz*b.core.velocity.x)*dir
   check(!a.captive&&tangent>2.7,'sling '+dir+' '+tangent)
 }
 stagePair();keys.add('KeyQ');keys.add('KeyE');run(60)
 keys.delete('KeyQ');run(4);check(a.captive===b&&!a.lift,'lower to drag')
 stagePair();const held=[];held[6]=true;held[7]=true;a.setPad([...held],[]);run(20)
 run(45)
 check(b.pos.y-a.pos.y>1.8,'dual trigger lift')
 held[2]=true;a.setPad([...held],[]);run(2);check(!b.holder&&!a.attack,'contextual X throw')
 for(const [index,name] of [[2,'kick'],[1,'shove']]){
   stagePair();let pad=[];pad[index]=true;a.setPad(pad,[]);run(1)
   check(a.attack?.kind===name,'face buttons')
 }
 stagePair();keys.add('KeyE');run(6)
 for(let i=0;i<3;i++){b.action('Space');run(1)}
 check(!b.holder&&b.protection>1.47&&a.grabWait>1.47,'escape')
 for(const body of [a.core,...a.limbs.map(l=>l.b)])body.position.x+=4
 const delta=b.pos.vsub(c.pos);delta.z+=1.2
 for(const body of [c.core,...c.limbs.map(l=>l.b)])body.position.vadd(delta,body.position)
 c.setPad([false,false,false,false,false,false,true],[]);run(5)
 check(!c.captive&&!b.holder,'protected against another player')
 stagePair()
 for(const [actor,x] of [[a,-.62],[c,.62]]){
   const delta=V(x-actor.pos.x,0,5-actor.pos.z)
   for(const part of [actor.core,...actor.limbs.map(l=>l.b)])part.position.vadd(delta,part.position)
 }
 keys.add('KeyQ');keys.add('KeyE');c.setPad([false,false,false,false,false,false,true,true],[])
 run(65);check(b.carriers.size===2&&b.pos.y>1.5,'team lift '+b.pos+' '+b.carriers.size)
 players.forEach(p=>p.pose())
 leave(c);check(b.holder===a,'handoff')
 leave(b);check(!a.captive&&world.constraints.length===4,'release on leave')
 keys.clear();reset()
 }
 window.roundTests=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n--)tick()}
 const a=players[0]
 reset();run(40);a.action('Space');run(45);check(a.pos.y>2.9,'height')
 run(69);check(!a.limp,'normal landing')
 a.fall(.65);run(37);a.pose()
 const head=a.doll.head
 check(head.position.length()>.43&&head.position.length()<.45,'neck')
 run(139);a.pose()
 check(a.limbs.filter(l=>!l.arm).every(l=>Math.abs(l.boot.rotation.y)+Math.abs(l.boot.rotation.z)<.001),'shoe reset')
 $('rules').value='smash';$('goal').value='3';$('level').value=0;startMatch()
 const opening=match.id
 const b=players[1]
 const sink=p=>{for(const body of [p.core,...p.limbs.map(l=>l.b)])body.position.y=-4}
 run(30);sink(b);run(1);check(match.points[0]===1&&b.out,'point');frame(0);check($('points').textContent.includes('P1 1'),'scoreboard')
 check($('slot1').textContent.includes('Spectating P1'),'spectator view')
 run(250);const secondId=match.id;check(secondId!==opening&&!b.out&&b.pos.y>.7,'next arena')
 frame(0);check(!$('slot1').textContent.includes('Spectating'),'clear spectator label')
 sink(a);sink(b);run(1);check(match.points[0]===1&&match.points[1]===0,'draw')
 run(240);check(match.id!==secondId&&match.id!==opening,'rotation')
 sink(b);run(1);run(235);sink(b);run(1)
 check(match.winner===a,'win')
 reset();check(match.points[0]===0,'rematch')
 $('level').value='3';$('limit').value='45';startMatch()
 match.time=44.99;run(1);check(match.delay>0&&match.points[0]===0,'timeout')
 run(240);check(match.id===3,'fixed level')
 freePlay();check(!match&&pier.visible&&pierBodies.every(b=>b.world===world),'practice')
 leave(b)
 }
 window.challengeTests=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n--)tick()}
 const a=players[0]
 function move(p,x,y,z){
   const delta=V(x-p.pos.x,y-p.pos.y,z-p.pos.z)
   for(const body of [p.core,...p.limbs.map(l=>l.b)])body.position.vadd(delta,body.position)
 }
 keys.clear();reset();run(30)
 a.pose();check(a.expression==='relaxed','idle face')
 for(const n of [0,3])for(const kind of ['kick','shove','left','right']){
   reset();run(30);const obj=props[n].b;a.place(obj,0,.51,3.8)
   a.request=kind;run(15);a.pose()
   check(a.expression==='focused'&&obj.velocity.z< -2,'strike '+kind+' '+n+' '+obj.velocity)
 }
 reset();run(30)
 a.action('Space');run(42);keys.add('KeyD');a.action('Space');run(25);a.pose()
 check(a.expression==='happy','jump smile')
 check(a.pos.y>4.5&&a.pos.x>1&&a.tuck>.9,'directional flip')
 const vy=a.core.velocity.y;a.action('Space');run(2)
 check(a.core.velocity.y<vy,'third jump')
 keys.clear();run(124);check(!a.limp&&a.pos.y<1,'flip landing')
 a.action('Space');run(22);check(a.pos.y>2,'recharge')
 for(let i=0;i<8;i++){
   reset()
   const angle=i*Math.PI/4
   move(a,1.47*Math.cos(angle),2.45+1.47*Math.sin(angle),-5.67)
   run(1);check(world.contacts.some(c=>c.bi===rim&&c.bj===a.core||c.bj===rim&&c.bi===a.core),'rim '+i)
 }
 reset();move(a,1.27,.89,-5);keys.add('KeyW');run(48)
 check(a.pos.z>-5.8,'support')
 keys.clear();reset()
 const b=join(null,true)
 move(a,0,3.55,0);move(b,0,.89,0);run(24)
 a.action("Space");run(2);check(a.core.velocity.y<2,"head jump")
 run(75);check(a.pos.y<1.1&&Math.hypot(a.pos.x-b.pos.x,a.pos.z-b.pos.z)>.65,"unstack "+a.pos+" "+b.pos)
 reset()
 move(b,0,.89,-.5)
 const crate=props[3].b
 a.place(crate,0,.51,3.8);run(36)
 keys.add('KeyQ');keys.add('KeyE');run(34)
 check(a.limbs.some(l=>l.item===crate),'crate acquired')
 a.action('KeyT');run(35);keys.clear()
 check(b.limp>0&&b.pos.z<-.65,'crate knockdown '+b.pos)
 for(const id of [4,5,6]){
   $('level').value=id;startMatch();run(150)
   check(match.id===id&&!a.out&&!b.out&&activeProps.length===3&&activeProps.every(o=>o.b.world===world),'arena '+id)
   // This jump exercises the same central-deck route on every XL map.
   // Fixed staging keeps the crate in front of P1 even after a rooftop start.
   a.spawn();b.spawn()
   move(a,-3.8,1.1,2.75);move(b,3.8,1.1,2.75);run(24)
   const box=activeProps[0].b
   a.place(box,a.pos.x,.51,a.pos.z-1.15)
   keys.add('KeyQ');keys.add('KeyE');run(45)
   check(a.limbs.some(l=>l.item===box)&&box.position.y>1.1,'lift XL '+id+' '+box.position)
   a.action("Space")
   let peak=0
   for(let i=0;i<360;i++){
     if(i===90)keys.add('KeyD')
     if(i===135)keys.delete('KeyD')
     tick();peak=Math.max(peak,a.pos.y)
   }
   check(peak>3&&peak<4.6&&a.pos.y<1.15&&!a.out&&a.limbs.some(l=>l.item===box),'flying XL '+id+' '+peak)
   keys.clear();run(2);check(box.collisionFilterMask===-1,'restore cargo')
 }
 freePlay();leave(b);reset()
 }
 window.bayTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const run=n=>{while(n-->0)tick()}
   const a=players[0],pierCount=world.bodies.length
   function move(actor,x,y,z){
     const delta=V(x-actor.pos.x,y-actor.pos.y,z-actor.pos.z)
     for(const b of [actor.core,...actor.limbs.map(l=>l.b)]){
       b.position.vadd(delta,b.position);b.velocity.setZero();b.aabbNeedsUpdate=true
     }
   }
   freePlay(-1);run(30)
   const count=world.bodies.length,parcel=bay.item
   sky.update(bay,'night','rain')
   check(sun.intensity<1&&scene.fog.far===70,'rain at night')
   sky.update(bay,'sunset','clear')
   check(sun.color.b<.3&&scene.fog.far===90,'golden hour')
   sky.update(null)
   check(sun.intensity===2.1&&scene.fog.color.getHex()===0xbdeeff,'restore daylight')
   check(!!bay&&!match&&!pier.visible&&Math.abs(a.pos.z-22)<.01&&parcel.world===world,'spawn '+a.pos)
   keys.add('KeyW')
   for(let i=0;i<200&&a.pos.z>15.55;i++)tick()
   keys.delete('KeyW');keys.add('KeyQ');keys.add('KeyE');run(34)
   check(bay.held&&parcel.position.y>1.2,'pickup '+a.pos+' '+parcel.position)
   keys.add('KeyW')
   for(let i=0;i<650&&a.pos.z> -5.8;i++)tick()
   keys.delete('KeyW');run(18)
   check(bay.held&&bay.score.startsWith('1 /')&&bay.score.endsWith('0 coins'),'carry '+a.pos+' '+parcel.position+' '+bay.score)
   keys.clear();run(90)
   check(!bay.held&&bay.score.endsWith('25 coins'),'delivery '+a.pos+' '+parcel.position+' '+bay.score)
   rebuild(true);run(3)
   check(bay.score.startsWith('1 /')&&bay.score.endsWith('25 coins')&&Math.abs(parcel.position.z+7)<.01,'rebuild keeps delivery and star')
   a.place(parcel,1,-2,32);run(5)
   check(parcel.position.y>0&&Math.abs(parcel.position.z+7)<.01&&bay.score.endsWith('25 coins'),'automatic parcel recovery')
   a.place(parcel,25,1,6);recallParcel();check(Math.abs(parcel.position.z+7)<.01,'manual parcel recovery')
   reset();run(20)
   const b=join(null,true)
   move(b,0,.89,15.2);run(10);keys.add('KeyJ');run(15)
   check(bay.held&&b.limbs.some(l=>l.item===parcel),'co-op grab')
   leave(b);keys.clear();run(5)
   check(!bay.held&&parcel.collisionFilterMask===-1,'world leave')
   reset()
   move(a,16.5,.9,38.85)
   a.place(activeProps[3].b,17.8,.56,38.85)
   run(14*90)
   check(Math.abs(a.pos.x+13.5)<.5&&a.pos.y>.8,'ferry passenger '+a.pos)
   check(Math.abs(activeProps[3].b.position.x+12.2)<.8,'ferry cargo '+activeProps[3].b.position)
   move(a,-12,.94,7);run(28)
   check(a.pos.y>3,'trampoline '+a.pos)
   move(a,50,-1,22);run(92)
   check(a.swim&&a.pos.y<-.55,'bay swimming')
   a.action('Space');run(19)
   check(!a.swim&&a.pos.y>.3,'jump out of water '+a.pos+' '+a.core.velocity+' '+a.hint)
   for(let i=0;i<2;i++){
     freePlay();run(1)
     check(pier.visible&&!bay&&!parcel.world&&world.bodies.length===pierCount,'pier restore')
     freePlay(-1);run(2)
     check(world.bodies.length===count&&world.constraints.length===4,'world restore')
   }
   $('level').value=4;startMatch();run(10)
   check(!bay&&!parcel.world&&activeProps.length===3&&match.id===4,'match after world')
   freePlay();leave(players[1])
 }
 window.versusTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const run=n=>{while(n--)tick()}
   const a=players[0]
   keys.clear();reset();run(28)
   keys.add('KeyS');run(34)
   check(a.core.velocity.z>4.3&&a.core.velocity.z<4.6,'walk '+a.core.velocity)
   a.toggleRun();run(30)
   check(a.core.velocity.z>7.2&&a.core.velocity.z<7.6,'sprint '+a.core.velocity)
   a.toggleRun();keys.clear()
   function start(id){$('level').value=id;startMatch()}
   $('limit').value='0'
   const random=Math.random
   try{
     Math.random=()=>.25
     check(nextArena({level:0},18,7)===5,'shuffle draws a random opening arena')
     check(nextArena({level:0,id:5},18,7)!==5,'reshuffle avoids last arena')
   }finally{Math.random=random}
   for(const [selection,first] of [[0,1],[-2,7]]){
     start(selection)
     for(let cycle=0;cycle<2;cycle++){
       const seen=new Set()
       for(let id=first;id<=18;id++){
         check(match.id>=first&&match.id<=18&&!seen.has(match.id),'rotation '+match.id)
         if(selection===-2)check(match.id===id,'rotate new '+id)
         const [p,q]=players
         check(p.pos.x===-q.pos.x&&p.pos.z===-q.pos.z&&p.pos.y===q.pos.y,'opposite duel '+id)
         const last=match.id;seen.add(last)
         beginRound();check(match.id!==last,'no repeat across shuffle')
       }
       check(seen.size===19-first,'complete cycle')
     }
   }
   const c=join(2)
   for(let id=1;id<=18;id++){
     start(id)
     check(new Set(players.map(p=>p.pos.toString())).size===3,'three starts '+id)
   }
   const d=join(3)
   let patterns=0,sky=0
   for(let id=1;id<=18;id++){
     const config=arenas.maps[id],options=config.starts
     const checkMap=(v,msg)=>check(v,config.name+' '+msg)
     start(id)
     const prev=config.last
     beginRound()
     checkMap(config.last!==prev,'repeated formation')
     // Force each possible draw through the actual round setup and physics.
     for(const row of options){
       config.starts=[row];start(id)
       const initial=players.map(p=>p.pos.clone())
       checkMap(new Set(initial.map(v=>v.toString())).size===4,'overlap')
       for(const [i,{x,y,z}] of initial.entries()){
         const {face}=players[i],r=Math.hypot(x,z)
         checkMap(initial.every(v=>v.y===y&&Math.abs(Math.hypot(v.x,v.z)-r)<.001),'uneven start')
         checkMap(initial.some(v=>v.x===-x&&v.z===-z),'asymmetry')
         checkMap(x*Math.sin(face)+z*Math.cos(face)<-r+.001,'facing')
       }
       run(65)
       for(const [i,p] of players.entries()){
         const {x,y,z}=initial[i]
         checkMap(!p.out&&!p.limp&&Math.hypot(p.pos.x-x,p.pos.z-z)<.15&&Math.abs(p.pos.y-y+.21)<.09,
           'unsafe start '+initial[i]+' -> '+p.pos)
       }
       patterns++
     }
     config.starts=options
     match.time=2.69;run(3)
     if(!config.drops){
       checkMap(!drops.target&&activeProps.length===(config.stock?3:0),'unexpected cargo')
       continue
     }
     const spot=drops.target?.clone()
     checkMap(spot&&activeProps.length===0,'missing warning')
     run(106)
     checkMap(!activeProps.length,'early release')
     run(10)
     const b=activeProps[0]?.b
     checkMap(b?.world===world&&b.position.x===spot.x&&b.position.z===spot.z&&
       b.position.y>spot.y+8&&b.velocity.y<0,'falling crate')
     run(118)
     checkMap(!drops.target,'stale warning')
     sky++
   }
   check(sky===10,'drop arenas')
   leave(d);leave(c)
   function move(x,z,y=.9){
     const delta=V(x-a.pos.x,y-a.pos.y,z-a.pos.z)
     for(const body of [a.core,...a.limbs.map(l=>l.b)])body.position.vadd(delta,body.position)
   }
   start(13);run(25);move(1.48,0);run(1)
   check(a.core.velocity.x>8&&a.stagger>0,'pinball bumper')
   start(14);run(25);move(0,8);run(12)
   check(a.core.velocity.x< -2,'conveyor')
   start(15);run(25);move(9,9);run(19)
   check(a.pos.y>3,'spring')
   // Keep the idle opponent away from every possible landing site.
   const cargo=arenas.maps[7],layouts=cargo.starts
   cargo.starts=[[8.2,6.45]]
   start(7);run(250)
   move(drops.target.x,drops.target.z);run(196)
   check(a.limp>0,'direct crate impact')
   start(7);cargo.starts=layouts;run(375)
   const crate=activeProps[0].b
   a.place(crate,a.pos.x+1.1*Math.sin(a.face),.52,a.pos.z+1.1*Math.cos(a.face))
   keys.add('KeyQ');keys.add('KeyE');run(30)
   check(a.limbs.some(l=>l.item===crate),'grip dropped crate')
   for(let i=0;i<4;i++){
     match.time+=7;run(222)
     check(activeProps.length<=3&&activeProps.some(o=>o.b===crate)&&a.limbs.some(l=>l.item===crate),'held cargo recycled')
   }
   keys.clear();run(2)
   check(activeProps.length===3,'full crate pool')
   const lost=activeProps.find(o=>o.b!==crate).b
   a.place(lost,30,-4,30);run(1)
   check(!lost.world&&!activeProps.some(o=>o.b===lost),'water cleanup')
   start(1);run(250);check(drops.target,'Beacon warning')
   start(3);check(!drops.target&&activeProps.length===0,'round cleanup')
   freePlay();leave(players[1])
   check(pierBodies.every(b=>b.world===world),'pier restored after drops')
   return 'Passed walk, sprint, 18 arenas, both rotations, '+patterns+' four-player formations, duels, trios, bumpers, belts, springs, '+sky+' drop arenas, impact, gripping and cleanup'
 }
 window.partyTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const run=n=>{while(n--)tick()}
   const a=players[0],b=join(null,true)
   const start=(id,mode='smash')=>{
     keys.clear();$('rules').value=mode;$('level').value=id;$('goal').value='1';$('limit').value='0'
     startMatch()
   }
   const shift=(code,repeat=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{code,repeat}))
   const up=code=>window.dispatchEvent(new KeyboardEvent('keyup',{code}))
   for(let id=1;id<=18;id++)arenas.load(id)
   start(1)
   check(arenas.maps.slice(1).filter(m=>m.layout.root.visible).length===1,'inactive arena in scene')
   shift('ShiftLeft');shift('ShiftLeft',true);up('ShiftLeft')
   check(a.running&&!b.running,'run toggle P1')
   shift('ShiftRight');up('ShiftRight');shift('ShiftLeft');up('ShiftLeft')
   check(!a.running&&b.running,'run toggle P2')
   b.toggleRun()
   // Jump from the extended deck and land on a cloud. Kicks cannot break it.
   a.spawn({x:0,z:6.95,h:0});run(30)
   a.toggleRun();keys.add('KeyS');run(10);a.action('Space');run(85);keys.clear();run(37)
   const cloud=arenas.layout.clouds.find(t=>t.g.position.z>12&&Math.abs(t.g.position.x)<.01)
   check(!a.out&&Math.abs(a.pos.y-cloud.g.position.y-.89)<.12,'cloud landing '+a.pos)
   a.toggleRun()
   for(let i=0;i<2;i++){a.request='kick';run(39)}
   check(cloud.b.world&&cloud.g.visible&&cloud.b.piece.hp===cloud.b.piece.max,'cloud resisted kicks')
   beginRound()
   check(cloud.b.world===world&&cloud.g.visible,'cloud restore')
   $('preset').value='mayhem'
   // Actual character contact against a steel shipping container, once per impact.
   start(7);a.spawn({x:5,z:4.2,h:0});run(25)
   const clips=[]
   for(let i=0;i<15;i++){
     a.core.velocity.z=-7
     const impact=contactFeedback(world,[a],[],step,name=>clips.push(name))
     world.step(step);impact()
   }
   check(clips.length===1&&clips[0]==='clang','wall impact audio '+clips)
   start(7);a.spawn({x:0,z:3.3,h:0});run(25)
   for(let i=0;i<2;i++){a.request='kick';run(39)}
   check(arenas.tiles.some(t=>!t.g.visible&&!t.b.world),'floor removal')
   start(7)
   a.spawn({x:5,z:4.2,h:0});run(25)
   for(let i=0;i<3;i++){a.request='kick';run(39)}
   check(arenas.layout.pieces.some(t=>!t.hp&&t.material==='metal'),'container removal')
   // Mayhem removes all arena solids except timed clouds, including multi-body fixtures.
   for(let id=1;id<=18;id++){
     start(id)
     const layout=arenas.layout
     check(layout.bodies.every(b=>b.world===world&&b.piece),'unbound collider '+id)
     for(const part of layout.pieces)wreck.hit(part.bodies[0],10,part.bodies[0].position)
     wreck.flush(activeProps,players)
     check(layout.bodies.every(b=>b.cloud?b.world&&b.piece.g.visible:!b.world&&!b.piece.g.visible),'broken collision '+id)
     beginRound()
     check(layout.bodies.every(b=>b.world&&b.piece.g.visible&&b.piece.hp===b.piece.max),'restoration '+id)
   }
   start(4);run(20)
   const cargo=activeProps[0]
   a.place(cargo.b,0,2,0);cargo.b.velocity.set(0,-23,0)
   run(13)
   check(!cargo.b.world&&!activeProps.includes(cargo)&&arenas.tiles.some(t=>t.b.piece.hp<t.b.piece.max),'projectile damage')
   start(7,'meteor');run(34)
   party.current.next=match.time;run(2)
   check(party.status()==='Meteor incoming!','meteor forecast')
   run(170);check(arenas.tiles.some(t=>!t.b.world),'meteor crater')
   start(7,'bomb');run(100)
   const first=party.current.owner,other=first===a?b:a
   first.spawn({x:0,z:.6,h:0});other.spawn({x:0,z:-.6,h:0});run(2)
   check(party.current.owner===other,'pass bomb')
   party.current.fuse=.01;run(2)
   check(other.out&&match.winner===first,'bomb elimination')
   start(7,'crown')
   a.spawn({x:0,z:0,h:0});run(100)
   check(party.current.owner===a,'crown pickup')
   b.spawn({x:0,z:1.26,h:0});b.request='left';run(15)
   check(party.current.owner===b,'crown steal')
   party.current.times[b.slot]=11.99;run(2)
   check(match.winner===b,'crown win')
   freePlay()
   $('preset').value='standard'
   // Compare an explicit throw from rest with a full powered turn in either direction.
   function launch(prop,spin){
     keys.clear();reset()
     a.spawn({x:0,z:7,h:0});b.spawn({x:0,z:prop?-2:5.75,h:0})
     const item=props[3].b
     if(prop)a.place(item,0,.51,5.87)
     run(27);keys.add('KeyQ');keys.add('KeyE');run(55)
     spinPad(a,spin);run(60)
     check(prop?a.limbs.some(l=>l.item===item):a.captive===b,'retained during spin '+prop)
     check(spin?a.power>.9:a.power===0,'windup '+a.power)
     a.action('KeyT');run(1)
     const v=prop?item.velocity:b.core.velocity
     return Math.hypot(v.x,v.z)
   }
   const speeds=[]
   for(const prop of [false,true]){
     const rest=launch(prop,0),left=launch(prop,-1),right=launch(prop,1)
     speeds.push([rest,left,right].map(n=>n.toFixed(1)))
     check(Math.min(left,right)>rest*1.35,'power gain '+speeds)
   }
   keys.clear();leave(b);freePlay()
   return 'Passed toggles, cloud jump, wall impact sound and cooldown, destruction and restoration on 18 maps, meteor, tag, crown, spin speeds (straight, left, right) '+JSON.stringify(speeds)
 }
 window.harborChecks=(profile=false)=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],grid=world.broadphase,full=new SceneryBroadphase()
   const timings=[]
   function compare(state){
     const u=[],v=[],x=[],y=[]
     full.collisionPairs(world,u,v)
     const watch=()=>{}
     world.addEventListener('beginContact',watch)
     grid.collisionPairs(world,x,y)
     world.removeEventListener('beginContact',watch)
     check(u.length===x.length&&u.every((b,i)=>b===x[i]&&v[i]===y[i]),state+' full overlap order')
     x.length=y.length=0
     grid.collisionPairs(world,x,y)
     let j=0
     for(let i=0;i<u.length;i++)if(u[i].type===C.Body.DYNAMIC||v[i].type===C.Body.DYNAMIC){
       check(u[i]===x[j]&&v[i]===y[j],state+' dynamic collision order')
       j++
     }
     check(j===x.length&&j<u.length,state+' no unused kinematic triggers')
     if(!profile)return
     function average(search){
       // A full pass over 28,000 bodies can take hundreds of milliseconds
       // on software Chromium. Keep the warm grid sample long enough to time.
       const start=performance.now()
       let samples=0
       do{
         x.length=y.length=0
         search.collisionPairs(world,x,y)
         samples++
       }while(samples<240&&(samples<3||performance.now()-start<300))
       return ((performance.now()-start)/samples).toFixed(3)
     }
     timings.push({state,bodies:world.bodies.length,nearby:grid.candidates(world).length,fullPairs:u.length,pairs:j,
       fullMs:average(full),gridMs:average(grid)})
   }
   keys.clear();freePlay(-1)
   const run=n=>{while(n--)tick()}
   run(40);compare('Solo')
   join(null,true);join(1);join(2);run(40);compare('Four players')
   for(const p of players)p.fall(1)
   run(28);compare('Four ragdolls')
   const panel=bay.site.at(a.pos.x,a.pos.z)
   wreck.hit(panel.bodies[0],panel.max,panel.g.position);wreck.flush(activeProps,players,bay.broken)
   compare('Missing ground')
   bay.site.restore(panel);compare('Repair')
   reset()
   const wall=body(0,0,1,22.58,3,2,.1)
   compare('New wall')
   world.removeBody(wall)
   while(players.length>1)leave(players.at(-1))
   freePlay()
   check(grid.candidates(world)===world.bodies,'release harbor grid on exit')
   return profile?timings:'Passed harbor collision order, four-player falls, damage, repair and teardown'
 }
 window.recoveryTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],run=n=>{while(n--)tick()}
   keys.clear();freePlay()
   const count=world.bodies.length
   keys.add('KeyG');run(96);keys.clear()
   const roof=body(0,0,1.52,5,3,.18,4)
   run(91)
   check(a.limp&&a.doll.live&&a.pos.y<.5,'stayed under slab')
   keys.add('KeyD')
   for(let i=0;i<180&&!a.guard;i++)tick()
   keys.clear()
   check(a.pos.x>1.8&&!a.limp&&a.guard>0,'crawl free and stand')
   world.removeBody(roof)
   check(world.bodies.length===count&&world.constraints.length===4,'ragdoll teardown')
   const b=join(null,true)
   const position=()=>{
     b.spawn({x:a.pos.x,z:a.pos.z+1.24,h:0})
     b.turnWith(b,Math.PI-b.face)
   }
   position()
   keys.add('KeyJ');run(2);keys.clear()
   check(!a.holder,'guard prevents grab')
   b.request='left';run(12)
   check(!a.flash&&a.guard,'guard prevents jab')
   run(30);position()
   b.request='left';run(12)
   check(a.flash&&!a.guard,'guard expires')
   leave(b);reset()
   return 'Passed low ceiling, crawling, unblocked get-up, temporary melee guard and expiry'
 }
 window.muzzleTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],b=join(null,true)
   const equip=(p,i)=>{
     const {toy}=weapons.rack[i]
     p.weapon={toy,ammo:toy.ammo}
     p.pose();weapons.pose(players)
     const model=weapons.hands[p.slot][i]
     check(model.visible,'held '+toy.name)
     return model.getObjectByName('muzzle').getWorldPosition(new T.Vector3())
   }
   keys.clear()
   // Sample the rendered tip independently, then force a stale transform
   // just as a turn or flip between displayed frames would do.
   for(let i=0;i<4;i++)for(const p of [a,b]){
     reset()
     const angle=i*1.08+(p===a?.32:1.04)
     p.spawn({x:4*Math.sin(angle),z:4*Math.cos(angle),h:6+i})
     const expected=equip(p,i)
     check(expected.distanceTo(p.pos)>.98,'weapon in front of torso')
     p.scene.position.y+=3
     p.action('KeyT');weapons.tick(0,players)
     const s=weapons.shots.find(s=>s.mesh.visible&&s.owner===p)
     check(s&&expected.distanceTo(s.pos)<1e-6&&expected.distanceTo(s.mesh.position)<1e-6,'tip '+i+' P'+p.slot)
     weapons.tick(step,players)
     check(Math.abs(expected.distanceTo(s.mesh.position)-s.toy.speed*step)<1e-5,'first segment')
   }
   for(const z of [7.73,7.23]){
     reset()
     a.spawn({x:0,z:8,h:0});b.spawn({x:0,z:5,h:0})
     const wall=body(0,0,1,z,2,2,.04)
     equip(a,0);a.action('KeyT');weapons.tick(step,players)
     check(!a.weapon&&!weapons.shots.some(s=>s.mesh.visible)&&!b.flash,'barrel through wall '+z)
     world.removeBody(wall)
   }
   reset()
   a.spawn({x:0,z:8,h:0});b.spawn({x:0,z:7.1,h:0})
   equip(a,0);a.action('KeyT');weapons.tick(step,players)
   check(b.flash,'point-blank contact')
   leave(b);reset()
   return 'Passed all four muzzle transforms from both slots, first travel, thin cover at wrist and barrel, point-blank contact'
 }
 window.battleTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const run=n=>{while(n--)tick()}
   const a=players[0],b=join(null,true)
   const start=id=>{$('level').value=id;startMatch()}
   $('rules').value='smash';$('limit').value='0';$('goal').value='3'
   // Reproduce the lift that used to launch both characters above the pier.
   for(const spin of [-1,1]){
     keys.clear();reset()
     a.spawn({x:0,z:7,h:0});b.spawn({x:0,z:5.7,h:0})
     run(30);b.fall(8);run(75)
     keys.add('KeyQ');keys.add('KeyE')
     for(let i=0;i<320;i++){
       if(i===37)spinPad(a,spin)
       tick()
       check(b.holder===a&&a.pos.y<1.12&&b.pos.y<3.4,'lift stability '+i+' '+a.pos.y+' / '+b.pos.y)
       check(!(b.core.collisionFilterMask&a.core.collisionFilterGroup)&&b.core.collisionFilterMask&1,'carry masks')
     }
     a.action('KeyT');tick()
     check(!b.holder&&b.core.collisionFilterMask===~b.core.collisionFilterGroup,'throw restores collisions')
   }
   keys.clear()
   const c=join(2),d=join(3)
   let spinners=0
   for(let id=1;id<=18;id++){
     start(id)
     check(weapons.rack.length===5&&weapons.rack.every(r=>r.spot&&r.pad.visible),'four-player weapon pads '+id)
     const rotors=arenas.layout.bodies.filter(b=>b.angularVelocity.y)
     const initial=rotors.map(b=>b.angularVelocity.y)
     spinners+=rotors.length
     arenas.step(48)
     rotors.forEach((b,i)=>check(b.angularVelocity.y/initial[i]>1.4,'accelerating rotor '+id))
     arenas.step(65)
     const top=rotors.map(b=>b.angularVelocity.y)
     arenas.step(125)
     rotors.forEach((b,i)=>check(b.angularVelocity.y===top[i],'capped rotor '+id))
     arenas.step(0)
     rotors.forEach((b,i)=>check(b.angularVelocity.y===initial[i],'rotor reset '+id))
   }
   check(spinners===11,'rotor coverage')
   leave(d);leave(c)
   for(const h of [0,5.86]){
     start(6);match.time=5;arenas.step(5)
     a.spawn({x:0,z:0,h});run(265)
     check(h?!a.crushed&&!a.out:a.crushed&&a.out,'lift contact '+h)
   }
   for(const h of [0,1.32]){
     start(11)
     check(arenas.tiles.some(t=>Math.abs(t.g.position.x+t.w/2-22)<.001)&&arenas.tiles.some(t=>Math.abs(t.g.position.z+t.d/2-22)<.001),'road length')
     a.spawn({x:h?0:4,z:0,h})
     let peak=0
     for(let i=0;i<45;i++){tick();peak=Math.max(peak,a.core.velocity.x)}
     check(h?!a.carWait&&!a.limp:a.carWait&&a.limp&&peak>16&&a.pos.y>2,'car contact '+h+' '+peak)
   }
   freePlay()
   const equip=r=>{
     reset()
     const {x,y,z}=r.spot
     a.spawn({x,z,h:y});run(15)
     check(a.weapon?.toy===r.toy&&!r.pad.visible,'pickup '+r.toy.name)
     const weapon=a.weapon
     a.spawn({x:0,z:8,h:0});a.weapon=weapon
     b.spawn({x:0,z:r.toy.name==='Mallet'?6.15:4.7,h:0});run(22)
   }
   for(const r of weapons.rack){
     equip(r)
     const buttons=[false,false,true]
     if(r.toy.name==='Bubble blower')a.setPad(buttons,[0,0,0,0])
     else a.action('KeyT')
     let peak=0
     for(let i=0;i<34;i++){tick();peak=Math.max(peak,-b.core.velocity.z)}
     check(peak>r.toy.push*.88,'hit '+r.toy.name+' '+peak)
     if(r.toy.name==='Bubble blower'){a.setPad(buttons,[0,0,0,0]);tick()}
     check((a.weapon?.ammo||0)===r.toy.ammo-1,'one use per press '+r.toy.name)
   }
   const pistol=weapons.rack[0]
   equip(pistol)
   const wall=body(0,0,1,6.45,3,2,.22)
   a.action('KeyT');run(25)
   check(!a.weapon&&!b.flash&&!b.limp&&Math.abs(b.pos.z-4.7)<.1,'single shot blocked by cover')
   world.removeBody(wall)
   weapons.tick(9,players)
   check(pistol.pad.visible,'pad respawn')
   $('preset').value='mayhem';start(1)
   const pad=weapons.rack[0],part=pad.spot.deck.piece
   wreck.hit(part.bodies[0],100,part.g.position);wreck.flush(activeProps,players);tick()
   check(!pad.pad.visible,'no floating pickups')
   $('preset').value='standard'
   freePlay(-1);tick()
   check(!a.weapon&&weapons.rack.every(r=>r.spot?.support&&r.pad.visible),'fresh harbor weapon pads')
   leave(b);freePlay()
   return 'Passed spinning ragdoll lifts, 90 arena pads, 11 accelerating rotors, lift and car contacts, 5 weapons, cover, ammo, pad refill and teardown'
 }
 window.orbitTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const run=n=>{while(n--)tick()}
   const a=players[0],b=join(null,true),crate=props[3].b
   const pads=[],oldPads=navigator.getGamepads
   const pad=pads[3]={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   navigator.getGamepads=()=>pads
   a.controller=3
   const bearing=p=>{
     p.view()
     const dir=camera.getWorldDirection(new T.Vector3())
     return {yaw:Math.atan2(-dir.x,-dir.z),pitch:Math.asin(-dir.y)}
   }
   const turn=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))
   for(const target of ['empty','drag','lift','ragdoll','crate']){
     keys.clear();reset()
     const cargo=target==='crate',loaded=target!=='empty'
     a.spawn({x:0,z:7,h:0});b.spawn({x:0,z:cargo?-2:5.7,h:0})
     if(cargo)a.place(crate,0,.51,5.87)
     run(27)
     if(target==='ragdoll'){b.fall(8);run(75)}
     pad.axes.fill(0);pad.buttons.forEach(btn=>btn.pressed=false)
     pad.buttons[6].pressed=loaded;pad.buttons[7].pressed=loaded&&target!=='drag'
     poll(100);run(55)
     const stillHeld=()=>cargo?a.limbs.some(l=>l.item===crate):a.captive===b
     check(!loaded||stillHeld(),'grab before orbit '+target)
     const from=bearing(a),other=bearing(b),face=a.face
     pad.axes[2]=1;poll(200);run(60)
     const right=bearing(a)
     check(Math.abs(turn(from.yaw,right.yaw)+1.8*menu.speed)<.001,'horizontal orbit '+target)
     check(Math.abs(turn(other.yaw,bearing(b).yaw))<.001,'other camera moved '+target)
     pad.axes[2]=0;pad.axes[3]=1;poll(300);run(18)
     check(Math.abs(bearing(a).pitch-right.pitch-.32*menu.speed)<.001,'vertical orbit '+target)
     check(a.face===face&&!a.spin&&!a.power,'looking spun the carrier '+target)
     check(!loaded||stillHeld(),'lost grip while looking '+target)
     if(target==='ragdoll'||cargo){
       pad.axes[2]=-1;pad.axes[3]=0;pad.buttons[15].pressed=true;poll(400);run(60)
       check(a.power>.9&&stillHeld(),'deliberate D-pad spin '+target)
       check(Math.abs(turn(from.yaw,bearing(a).yaw))<.001,'orbit while spinning '+target)
       pad.buttons[2].pressed=true;poll(500);tick()
       check(!stillHeld(),'throw after orbit '+target)
     }else{
       pad.axes.fill(0);pad.buttons[6].pressed=pad.buttons[7].pressed=false;poll(600);tick()
       check(!a.captive&&Math.hypot(b.core.velocity.x,b.core.velocity.z)<1,'orbit caused sling '+target)
     }
   }
   a.controller=null;navigator.getGamepads=oldPads;poll(700)
   keys.clear();reset()
   b.spawn({x:0,z:7,h:0});a.spawn({x:0,z:5.7,h:0})
   run(30);keys.add('KeyJ');keys.add('KeyL');run(55)
   const start=bearing(b).yaw
   keys.add('Comma');run(20);keys.delete('Comma')
   check(b.captive===a&&Math.abs(turn(start,bearing(b).yaw)-.6*menu.speed)<.001&&!b.power,'arrow player orbit')
   keys.add('KeyU');run(60)
   check(b.power>.9&&b.captive===a,'arrow player spin')
   keys.clear();leave(b);reset()
   return 'Passed independent right-stick orbit during drag, lift, ragdoll and crate carries, D-pad spins, releases and P2 orbit'
 }
 window.demolitionTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],run=n=>{while(n--)tick()}
   const smash=part=>wreck.hit(part.bodies[0],part.max,part.bodies[0].position)
   const kick=()=>{a.request='kick';run(43)}
   const stand=(p,x,z)=>{
     p.spawn({x,z,h:0});p.look(Math.atan2(x,z)/(.006*menu.speed),0);p.turnWith(p,Math.PI-p.face);run(25)
   }
   keys.clear();freePlay()
   const panel=dock.at(0,7.5)
   stand(a,0,8.35);kick()
   check(panel.hp===2&&panel.mark.visible,'pier floor cracks')
   kick()
   check(!panel.hp&&!panel.g.visible&&!panel.bodies[0].world,'pier kick opens a hole')
   keys.add('KeyW');run(34);keys.clear();run(95)
   check(a.pos.y>.8&&dock.at(a.pos.x,a.pos.z)?.hp,'safe deck respawn')
   reset()
   smash(dock.pieces.find(p=>p.kind==='upright'))
   smash(ledges[2].part);run(2)
   check(!rim.world&&!hoop.visible&&!weapons.rack[3].pad.visible,'hoop and weapon supports')
   const ball=props[0].b
   a.place(ball,0,2.55,-5.875);ball.velocity.z=-10;run(3)
   check(!score,'no invisible hoop score')
   score=3;rebuild(true)
   check(score===3&&rim.world&&hoop.visible&&!panel.mark.visible,'rebuild keeps hoops')
   freePlay(-1)
   const {site,item,hull,recycle}=bay
   check(site.land.every(p=>p.floor.w<=2&&p.floor.d<=2),'small street and dock panels')
   const pavement=site.at(7,1)
   stand(a,7,1.81);kick();kick();kick()
   check(!pavement.hp&&site.land.filter(p=>!p.hp).length===1,'kick opens just one street panel')
   reset()
   const panels=site.pieces.filter(p=>['roof','wall','lintel','shelves','sign','awning'].includes(p.kind))
   check(panels.every(p=>p.bodies[0].shapes.every(s=>Math.max(...s.halfExtents.toArray())<=1.201)),
     'building panels at most 2.4m across')
   const door=site.pieces.find(p=>p.kind==='door')
   const {x,z}=door.g.position
   stand(a,-4,18)
   const rocket=a.weapon
   check(rocket?.toy.name==='Sky rocket','promenade rocket')
   stand(a,x,z+4);a.weapon=rocket
   const hidden=bay.cargo.find(o=>o.b.mass===2).b
   a.place(hidden,x,.5,z-1.25)
   const outside=site.at(x,z+.3)
   a.action('KeyT');run(34)
   check(!door.hp&&!outside.hp,'rocket breaks door and pavement')
   check(hidden.piece.hp===hidden.piece.max,'door protects cargo from blast')
   reset()
   stand(a,x,z+1.25);kick();kick()
   check(!door.hp&&!door.bodies[0].world,'kick cottage door')
   keys.add('KeyW');run(60);keys.clear()
   check(a.pos.z<z-.65,'walk inside cottage')
   const roof=site.pieces.find(p=>p.kind==='roof')
   const sections=panels.filter(p=>p.kind==='roof'&&p.supports===roof.supports)
   const fixtures=sections.flatMap(p=>p.fixtures||[])
   check(sections.length>1&&fixtures.some(b=>b.piece.kind==='sign'),'roof panels support shop sign')
   smash(roof.supports[1]);smash(sections[1]);run(1)
   check(panels.filter(p=>!p.hp).length===2&&roof.hp&&roof.supports[0].hp,'local wall and roof holes')
   reset()
   for(const wall of roof.supports.slice(1))smash(wall)
   run(1);check(sections.every(p=>p.hp),'roof with one support')
   // A blast can graze a roof before taking out its last support on the same tick.
   wreck.hit(roof.bodies[0],1,roof.g.position)
   smash(roof.supports[0]);run(1)
   check(sections.every(p=>!p.hp)&&fixtures.every(b=>!b.world),'roof and attached signs collapse')
   reset()
   const b=join(null,true)
   const lamps=site.pieces.filter(p=>p.kind==='lamp')
   for(let i=0;i<3;i++){
     smash(lamps[i]);run(2)
     const nut=recycle.pool.find(g=>g.visible)
     check(nut,'visible salvage')
     stand(i===1?b:a,nut.position.x,nut.position.z)
     check(recycle.stock===i+1,'shared scrap '+i)
   }
   check(bay.job.includes('Garage'),'recycling objective')
   rebuild(true);run(4)
   check(recycle.stock===3&&bay.job.includes('Garage'),'rebuild keeps collected scrap')
   stand(a,0,15.4);keys.add('KeyQ');keys.add('KeyE');run(34)
   check(bay.held&&bay.job.includes('Rescue'),'parcel takes priority')
   keys.clear();run(20)
   const {x:gx,z:gz}=recycle.zone.position
   smash(site.at(gx,gz));run(4)
   const next=recycle.zone.position
   check(recycle.zone.visible&&site.at(next.x,next.z)?.hp&&Math.hypot(next.x-gx,next.z-gz)>1,'recycle ring relocates')
   // The broken panel also drops a nut on the surviving tile. Preserve
   // leftover scrap for the next run when the full batch is cashed in.
   const extra=recycle.pool.filter(g=>g.visible).length
   stand(b,next.x,next.z)
   check(recycle.coins===30&&bay.score.includes('30 coins'),'recycling payout')
   check(extra>0&&recycle.stock+recycle.pool.filter(g=>g.visible).length===extra,'spare scrap after recycling')
   leave(b)
   smash(item.piece);smash(hull.piece);smash(site.at(0,14));run(4)
   check(!item.world&&!hull.world&&!activeProps.some(o=>o.b===item),'ferry and parcel removed')
   run(550)
   check(item.world&&item.position.y>0&&site.at(item.position.x,item.position.z)?.hp,'parcel recovery over broken ground')
   smash(item.piece);run(1);recallParcel();run(2)
   check(item.world&&activeProps.filter(o=>o.b===item).length===1,'manual parcel replacement')
   rebuild(true);run(2)
   check(recycle.coins===30&&hull.world&&site.at(0,14).hp,'harbor repair')
   check(bay.cargo.length===24&&activeProps.length===bay.cargo.length&&bay.cargo.every(o=>o.b.world),
     'missing cargo after rebuild '+bay.cargo.filter(o=>!o.b.world).map(o=>[o.x,o.z]))
   reset();check(recycle.coins===0,'new session clears earnings')
   const counts=[],team=[join(1),join(2),join(3)]
   for(const id of [0,-1]){
     freePlay(id);run(20)
     const area=bay?.site||dock,count=world.bodies.length,cargoCount=activeProps.length
     const absent=new Set(area.pieces.filter(p=>!p.hp))
     // Purchasable furniture stays out of the physical world until bought.
     check(absent.size===(bay?bay.homes.rooms.filter(r=>!r.active).length:0),'only unpurchased furniture hidden '+id)
     counts.push(area.pieces.length-absent.size)
     check(world.bodies.every(b=>b.collisionFilterGroup!==1||b.piece),'every solid destructible '+id)
     for(const part of area.pieces)smash(part)
     wreck.flush(activeProps,players,bay?.broken)
     check(area.pieces.every(p=>!p.hp&&!p.g.visible&&p.bodies.every(b=>!b.world)),'complete demolition '+id)
     check(world.bodies.length===20&&activeProps.length===0,'only the four players left '+id)
     const stable=()=>players.every(({pos})=>pos.y>.8&&pos.y<1.1&&area.at(pos.x,pos.z)?.hp)
     run(180)
     check(stable(),'emergency landing '+id)
     run(620)
     check(stable()&&activeProps.length===cargoCount&&activeProps.every(({b})=>b.position.y>.3&&b.position.y<1),
       'separate landings after all cargo returns '+id)
     rebuild(true);run(3)
     check(area.pieces.every(p=>absent.has(p)?!p.hp&&!p.g.visible&&p.bodies.every(b=>!b.world):p.hp===p.max&&p.g.visible&&p.bodies.every(b=>b.world&&b.piece===p)),'complete rebuild '+id)
     check(world.bodies.length===count,'no extra bodies '+id)
   }
   team.forEach(leave);freePlay()
   return 'Passed four-player demolition and rebuild of '+counts[0]+' pier and '+counts[1]+' harbor pieces, kicks, rocket cover, cottage access, roof collapse, safe respawns, ferry, parcel, hoop, weapon pads and shared recycling'
 }
 window.jobTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],run=n=>{while(n-->0)tick()}
   keys.clear();freePlay(-1)
   const {jobs,recycle,site,cargo,item}=bay
   const b=join(null,true)
   const stand=(p,v)=>p.spawn({x:v.x,z:v.z,h:0})
   const move=(p,v)=>{stand(p,v);run(3)}
   const starting=profiles.map(profile=>profile.coins)
   // Session score tracks base pay and timed bonuses. Individual wallets
   // additionally receive the promotion bonus earned before each job.
   const history=profiles.map(profile=>profile.snapshot().career.runs)
   const bonuses=profiles.map(()=>0)
   function checkPay(amount,id){
     for(const [i,p] of profiles.entries()){
       const active=players.some(player=>player.slot===i)
       if(active&&id){
         const count=history[i][id]||0
         bonuses[i]+=5*[3,7,12,20].filter(threshold=>count>=threshold).length
         history[i][id]=count+1
         check(p.snapshot().career.runs[id]===count+1,'career counter '+id+' P'+(i+1))
       }
       check(p.coins===starting[i]+(active?amount:0)+bonuses[i],'wallet payout '+amount+' P'+(i+1))
     }
   }
   const types=new Set(),routes=new Set()
   const count=world.bodies.length
   let last,paid=0
   for(let round=0;round<20;round++){
     const {offer,pins,district}=jobs
     const {id}=offer
     const info=round+' '+id+' / '+district
     if(round%5===0)types.clear()
     check(id!==last&&!types.has(id)&&!routes.has(district),'repeated '+info)
     types.add(id);routes.add(district);last=id
     check(pins.every(p=>site.at(p.pos.x,p.pos.z)?.hp),'unsupported route '+info)
     if(id==='ducks'){
       move(a,pins[0].pos)
       check(pins[0].leader===a,'duck follows '+info)
       a.place(a.core,0,-1.8,25);run(3)
       check(!pins[0].leader,'duck recovery '+info)
       move(a,pins[0].pos);move(b,pins[1].pos);move(a,pins[2].pos)
       move(a,pins[3].pos);check(jobs.count===2,'first rescuer '+info)
       move(a,{x:0,z:16});move(b,pins[3].pos)
     }else if(id==='hoops'){
       for(const pin of pins.slice().reverse()){
         const before=jobs.count
         move(a,pin.pos);run(14)
         check(jobs.count===before,'walking below hoop '+info)
         a.action('Space');run(30)
         if(pin.model.children[1].position.y>4)a.action('Space')
         run(70)
       }
     }else if(id==='fire'){
       move(a,pins[0].pos);run(65)
       check(!jobs.count,'dry bucket '+info)
       move(a,pins[3].pos)
       check(jobs.resource.get(a)===2,'hydrant '+info)
       move(a,pins[0].pos);run(65)
       move(a,pins[1].pos);run(65)
       check(jobs.count===2&&!jobs.resource.get(a),'metered spray '+info)
       move(b,pins[3].pos);move(b,pins[2].pos);run(65)
     }else if(id==='dash'){
       move(a,pins[1].pos);check(jobs.count===0,'out of order '+info)
       for(let i=0;i<5;i++){
         move(i%2?a:b,pins[i].pos)
         if(i===1){
           jobs.toggle()
           const at=jobs.task
           move(a,pins[2].pos);run(100)
           check(jobs.count===2&&jobs.task===at,'paused '+info)
           jobs.toggle()
         }
       }
       paid+=15
     }else{
       const ball=cargo[0].b
       for(const pin of pins.slice()){
         const before=jobs.count
         a.place(ball,pin.pos.x,.46,pin.pos.z);run(3)
         check(jobs.count===before,'stationary ball '+info)
         a.place(ball,pin.pos.x,.46,pin.pos.z-.7);ball.velocity.z=6;run(3)
       }
     }
     paid+=offer.pay
     checkPay(paid,id)
     check(jobs.done===round+1&&jobs.coins===paid,'payout '+info+' '+jobs.task+' '+jobs.coins+' / '+paid)
     rebuild(true);run(1)
     check(jobs.done===round+1&&world.bodies.length===count,'rebuild '+info)
   }
   const next=jobs.target,part=site.at(next.x,next.z)
   wreck.hit(part.bodies[0],part.max,next);run(2)
   check(!part.hp&&jobs.target&&site.at(jobs.target.x,jobs.target.z)?.hp,'relocate job after demolition')
   jobs.next()
   check(jobs.coins===paid&&!jobs.count,'skip pays nothing')
   reset();jobs.toggle();run(2)
   check(!jobs.coins&&!jobs.done,'full reset')
   checkPay(paid)
   const stops=new Set()
   for(let i=0;i<4;i++){
     for(const lamp of site.pieces.filter(p=>p.kind==='lamp').slice(0,3)){
       wreck.hit(lamp.bodies[0],lamp.max,lamp.g.position);run(2)
       const nut=recycle.pool.find(g=>g.visible)
       check(nut,'loose scrap')
       move(a,nut.position)
     }
     move(a,recycle.zone.position)
     check(recycle.coins===(i+1)*30&&!stops.has(recycle.stop),'rotating recycling '+i)
     stops.add(recycle.stop);rebuild(true);run(2)
     checkPay(paid+30*(i+1),'recycle')
   }
   reset();jobs.toggle();run(12)
   const destinations=new Set()
   let earnings=0
   for(let i=0;i<10;i++){
     const [from,to]=bay.map($('townMap'),players).split('  →  ')
     check(from!==to&&(!i||!destinations.has(to)),'repeated parcel destination '+from+' '+to)
     if(i)destinations.add(to)
     const pickup=item.position
     stand(a,{x:pickup.x,z:pickup.z+1.16})
     a.turnWith(a,Math.PI-a.face)
     keys.add('KeyQ');keys.add('KeyE');run(22)
     check(bay.held,'lift parcel at '+from)
     const express=bay.express
     check(!!express===!!(i%2),'express '+i)
     if(i===1){run(1810);check(!bay.express&&bay.held,'bonus expires without failing delivery')}
     const target=bay.destination
     keys.clear();run(2)
     a.place(item,target.x,.51,target.z);run(8)
     earnings+=25+(i%2&&i!==1?10:0)
     checkPay(paid+120+earnings,'delivery')
     check(bay.score.endsWith(earnings+' coins'),'delivery to '+to+' '+bay.score+' expected '+earnings)
     run(18)
   }
   check(destinations.size===9&&stops.size===4,'job variety')
   leave(b);freePlay()
   return 'Passed all 20 job layouts, shared rescue and fire crews, jumps, relays, bowling, pause, skip, rebuild, relocation, 9 delivery stops, express bonuses and 4 recycling locations'
 }
 window.lookTests=()=>{
   const check=(v,m)=>{if(!v)throw Error(m)}
   const a=players[0],run=n=>{while(n--)tick()}
   const rig=a.scene,find=(g,key)=>g.getObjectByName(key)
   const eyes=rig.getObjectsByProperty('name','dot')
   check(eyes.length===2&&eyes.every(m=>m.scale.x===m.scale.y&&m.material.color.getHex()===0),'black dots')
   const plain=()=>find(rig,'hat').userData.item==='hat0'&&find(rig,'torso').material===find(rig,'skin').material
   const face=name=>{
     a.pose()
     const lines=['relaxed','focused','happy','hurt','startled'].map(k=>find(rig,k))
     check(a.expression===name&&lines.every(m=>m.visible===(m.name===name)),'single mouth stroke '+name)
   }
   reset();run(30);face('relaxed');check(plain(),'plain by default')
   const mass=a.core.mass,count=world.bodies.length
   const b=join(null,true),bodies=world.bodies.length
   const next=i=>$('dressSeats').children[i].querySelector('[data-category=costume]').click()
   menu.show('Wardrobe')
   check($('dressSeats').children.length===2,'joined wardrobes only')
   next(0)
   check(find(mascot,'hat').userData.item==='hat1'&&!plain(),'title outfit')
   next(1);next(1);next(1)
   check(world.bodies.length===bodies&&a.core.mass===mass,'visual changes leave physics alone')
   menu.show('')
   const equipped=()=>find(b.scene,'hat').userData.item==='hat3'&&find(b.scene,'back').userData.item==='back1'
   check(equipped()&&find(rig,'hat').userData.item==='hat1','dress the second seat')
   a.fall(.6);b.fall(.6);run(20);face('hurt');b.pose()
   check(a.doll.live&&b.doll.live&&equipped()&&b.limbs.every(l=>l.arm?l.cuff.visible:l.boot.visible),'ragdoll outfit')
   freePlay(-1);run(10);check(equipped(),'city outfit')
   startMatch();run(10);check(equipped(),'battle outfit')
   freePlay();leave(b);check(equipped()&&join(null,true)===b&&equipped(),'seat reuse')
   menu.show('Wardrobe')
   $('clearLook1').click();$('clearLook').click();menu.show('');leave(b)
   reset();check(plain()&&world.bodies.length===count,'restore plain')
   return 'Passed dot eyes, mouth strokes, plain defaults, title, simultaneous outfits, ragdolls, mode changes and rejoining'
 }
 window.cleanup=()=>{
 navigator.getGamepads=()=>[]
 poll(6000)
 if(players.length!==1||world.constraints.length!==4)throw Error('cleanup')
 toggleArrows();keys.add('ArrowUp');for(let i=0;i<42;i++)tick()
 if(players[1].pos.z>4)throw Error('arrows')
 toggleArrows()
 }
 `
 await p.addScriptTag({content:require('esbuild').buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')})
await p.evaluate(()=>document.getElementById('playPier').click())
 async function checkCombat(verbose){
   const {trades,reach}=await p.evaluate(()=>probeCombat())
   if(verbose){console.table(trades);console.table(reach)}
   if(!trades.every(r=>r.hitP1&&r.hitP2)||!reach.every(r=>r.open&&!r.throughPost))
     throw Error(JSON.stringify({trades,reach}))
   console.log('Passed simultaneous punches, interrupted kick and obstacle checks for players and cargo')
 }
 if(process.argv.includes('--looks'))return console.log(await p.evaluate(()=>lookTests()))
 if(process.argv.includes('--bay')){await p.evaluate(()=>bayTests());return console.log('Passed bay checks')}
 if(process.argv.includes('--jobs'))return console.log(await p.evaluate(()=>jobTests()))
 if(process.argv.includes('--demolition'))return console.log(await p.evaluate(()=>demolitionTests()))
 if(process.argv.includes('--orbit'))return console.log(await p.evaluate(()=>orbitTests()))
 if(process.argv.includes('--profile'))return console.table(await p.evaluate(()=>harborChecks(true)))
 if(process.argv.includes('--recovery'))return console.log(await p.evaluate(()=>recoveryTests()))
 if(process.argv.includes('--muzzle'))return console.log(await p.evaluate(()=>muzzleTests()))
 if(process.argv.includes('--battle'))return console.log(await p.evaluate(()=>battleTests()))
 if(process.argv.includes('--party'))return console.log(await p.evaluate(()=>partyTests()))
 if(process.argv.includes('--probe-combat'))return await checkCombat(true)
 await p.evaluate(()=>verify())
 await p.screenshot({path:'../four.png'})
 await p.evaluate(()=>cleanup())
 await p.evaluate(()=>spar())
 await p.evaluate(()=>roundTests())
 await p.evaluate(()=>challengeTests())
 await checkCombat()
 await p.evaluate(()=>bayTests())
 console.log(await p.evaluate(()=>versusTests()))
 console.log(await p.evaluate(()=>partyTests()))
 console.log(await p.evaluate(()=>battleTests()))
 console.log(await p.evaluate(()=>muzzleTests()))
 console.log(await p.evaluate(()=>recoveryTests()))
 console.log(await p.evaluate(()=>harborChecks()))
 console.log(await p.evaluate(()=>orbitTests()))
 console.log(await p.evaluate(()=>demolitionTests()))
 console.log(await p.evaluate(()=>jobTests()))
 console.log(await p.evaluate(()=>lookTests()))
 console.log('Passed bay delivery, star, parcel recovery, shared play, ferry, trampoline, water, mode switching')
 console.log('Passed four controllers, movement, grip disconnect, leave, rejoin, keyboard, model, jump, rotating carry, combo finishers, grab cooldown, hold timeout, arena scoring, draws, double jump, hoop, crate knockdown, player slide-off and XL crate jumps')
 }finally{await browser.close()}
})()
