const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1024,height:660}})
 await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
 const code=fs.readFileSync('game.js','utf8')+`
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
   a.setPad([], [0,0,dir,0]);run(31)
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
 $('goal').value='3';startMatch()
 const b=players[1]
 const sink=p=>{for(const body of [p.core,...p.limbs.map(l=>l.b)])body.position.y=-4}
 run(30);sink(b);run(1);check(match.points[0]===1&&b.out,'point');frame(0);check($('points').textContent.includes('P1 1'),'scoreboard')
 run(250);check(match.id===2&&!b.out&&b.pos.y>.7,'reef')
 sink(a);sink(b);run(1);check(match.points[0]===1&&match.points[1]===0,'draw')
 run(240);check(match.id===3,'rotation')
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
 if(process.argv.includes('--probe-combat')){
   const {trades,reach}=await p.evaluate(()=>probeCombat())
   console.table(trades)
   console.table(reach)
   return
 }
 await p.evaluate(()=>verify())
 await p.screenshot({path:'../four.png'})
 await p.evaluate(()=>cleanup())
 await p.evaluate(()=>spar())
 await p.evaluate(()=>roundTests())
 await p.evaluate(()=>challengeTests())
 console.log('Passed four controllers, movement, grip disconnect, leave, rejoin, keyboard, model, jump, rotating carry, combo finishers, grab cooldown, hold timeout, arena scoring, draws, double jump, hoop, crate knockdown, player slide-off and XL crate jumps')
 }finally{await browser.close()}
})()
