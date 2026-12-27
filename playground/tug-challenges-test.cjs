require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n-- >0&&!match.winner)tick()}
 const a=players[0],button=['KeyT','Space','KeyV']
 function setup(kind,cpu=0){
   keys.clear()
   a.setPad([],[])
   $('sport').value='tug';$('sport').onchange()
   check(!$('tugChallenge').parentNode.hidden,'challenge selector')
   $('tugChallenge').value=kind;$('tugChallenge').onchange()
   $('sportCPU').value=cpu
   if($('setup').open)$('begin').click()
   else startMatch()
   tick()
   const game=match.local
   check(game.state.kind===(kind==='mixed'?'timing':kind),'starting challenge '+kind)
   return game
 }
 function pad(p,x,z,rx=0,rz=0,index=-1){
   const b=[false,false,false];if(index>=0)b[index]=true
   p.setPad(b,[x,z,rx,rz]);tick()
 }
 function tap(key){
   dispatchEvent(new KeyboardEvent('keydown',{code:key,cancelable:true}))
   tick();dispatchEvent(new KeyboardEvent('keyup',{code:key,cancelable:true}))
 }
 window.gameScenarios={
   mash(){
     const game=setup('mash'),u=game.pulls.get(a)
     for(let i=0;i<45;i++)pad(a,0,0,0,0,2)
     check(u.progress===1,'held gamepad button counts once')
     pad(a,0,0)
     for(let i=0;i<12;i++){tap('KeyT');stepN(8)}
     check(u.progress===13&&game.state.shift>0,'fresh presses pull rope')
     stepN(4400)
     check(match.winner?.cpu&&match.teamPoints[2]===2,'CPU can win a full match')
   },
   sequence(){
     const game=setup('order'),u=game.pulls.get(a),seq=game.state.sequence
     tap(button[seq[0]]);tap(button[seq[0]])
     check(!u.progress&&u.miss>match.time,'wrong button restarts the phrase')
     stepN(20);a.action(button[seq[0]]);a.action(button[seq[1]]);tick()
     check(!u.progress,'all buttons at once rejected')
     stepN(21)
     for(const k of seq){tap(button[k]);stepN(4)}
     check(u.progress===12&&u.force===1,'three correct phrases')
     frame(last)
     check(document.querySelectorAll('.tugPrompt .tugKeys i').length===4,'four button cues')
   },
   spins(){
     const game=setup('spin'),u=game.pulls.get(a)
     for(let i=0;i<30;i++)pad(a,i%2?1:-1,0)
     check(!u.force,'opposite stick flicks do not count')
     for(let i=0;i<36;i++)pad(a,Math.cos(i*.2),Math.sin(i*.2))
     check(u.progress>1&&u.progress<1.2,'wrapped analog spin')
     const g=setup('twin'),v=g.pulls.get(a)
     for(let i=0;i<33;i++)pad(a,Math.cos(i*.2),Math.sin(i*.2))
     check(!v.force,'one stick alone cannot score')
     const view=a.sight()
     for(let i=0;i<33;i++)pad(a,0,0,Math.cos(i*.2),-Math.sin(i*.2))
     check(v.progress>=1&&v.progress<1.1,'both sticks in opposite directions')
     check(Math.abs(a.sight().yaw-view.yaw)<.001,'right stick does not turn the camera')
   },
   keyboards(){
     const b=join(null,true),g=setup('twin')
     for(let i=0;i<=8;i++){
       const j=i%4
       keys.add(['KeyW','KeyD','KeyS','KeyA'][j]);keys.add(['KeyZ','KeyX','KeyC','KeyV'][j])
       keys.add(['ArrowUp','ArrowLeft','ArrowDown','ArrowRight'][j]);keys.add(['KeyU','KeyO','KeyP','KeyY'][j])
       tick();keys.clear();tick()
     }
     check(g.pulls.get(a).progress===2&&g.pulls.get(b).progress===2,'both keyboards turn independently')
     frame(last)
     const cards=[...document.querySelectorAll('.tugPrompt')]
     check(cards.length===2&&cards[0].textContent.includes('Z X C V')&&cards[1].textContent.includes('U O P Y'),'local controls for each seat')
     leave(b)
   },
   team(){
     const b=join(null,true),c=join(1),d=join(2),g=setup('mash')
     const pull=p=>p.action('KeyT')
     for(let i=0;i<10;i++){pull(a);pull(c);pull(b);pull(d);stepN(10)}
     check(Math.abs(g.state.shift)<.01,'balanced four-player pulls')
     for(let i=0;i<2200&&!match.winner;i++){
       if(i%13===0){pull(a);pull(c)}
       tick()
     }
     check(match.teamPoints[1]===2&&match.winner===a&&match.points[c.slot]===2,'first team reaches two heaves')
     leave(d);leave(c);leave(b)
   },
   precision(){
     const game=setup('aim'),u=game.pulls.get(a)
     const {x,z,button:k}=u.target
     a.action(button[k]);tick()
     check(!u.progress,'right button, stick centred')
     stepN(24);pad(a,x,z,0,0,[2,0,1][(k+1)%3])
     check(!u.progress&&u.aligned,'right stick position, wrong button')
     pad(a,0,0);stepN(24)
     for(let i=0;i<5;i++){
       const target=u.target
       pad(a,target.x,target.z,0,0,[2,0,1][target.button])
       check(u.progress===i+1&&u.target!==target,'move and confirm '+i)
       pad(a,0,0);stepN(20)
     }
     check(u.force===1,'five targets')
   },
   mixed(){
     const b=join(null,true),g=setup('mixed')
     const seen=new Set()
     for(let i=0;i<2400&&seen.size<6;i++){
       seen.add(g.state.kind);tick()
     }
     check(seen.size===6&&!match.teamPoints[1]&&!match.teamPoints[2],'all six without input or forced points')
     frame(last);freePlay()
     check(!document.querySelector('.tugPrompt')&&!document.body.dataset.tug,'clean up prompts and sticks')
     leave(b)
     $('sport').value='bowling';$('sport').onchange()
     check($('tugChallenge').parentNode.hidden,'selector only for tug')
   }
 }
`)
