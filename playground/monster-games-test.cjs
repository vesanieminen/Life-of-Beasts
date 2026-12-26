require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n--&&!match.winner)tick()}
 const begin=(mode,role=0)=>{
   $('sport').value=mode;$('sport').onchange()
   $('seeker').value=role;$('sportTime').value='45'
   startMatch();tick();return match.local
 }
 const a=players[0],wins=p=>p.profile.stats.win
 window.gameScenarios={
   coliseum(){
     const normal=a.core.shapes[2].radius
     let g=begin('giant')
     check(g.giant===a&&match.bots.length===3&&a.team===1,'giant role and bots')
     a.pose();g.pose()
     check(a.scene.scale.x>1.6&&a.core.shapes[2].radius>normal,'visual and physical size')
     stepN(82)
     check(match.bots[1].pos.z> -2,'hunter pursuit')
     const b=join(null,true);tick()
     const c=join(1),d=join(2);tick()
     g=match.local
     check(!match.bots.length&&b.team===2&&d.team===2,'four human seats')
     b.spawn({x:2,z:3,h:0});c.spawn({x:-2,z:3,h:0})
     stepN(30);a.action('KeyT');stepN(29)
     check(arenas.layout.shock.visible&&g.hp.get(b)===5,'stomp warning')
     c.action('Space');stepN(33)
     check(g.hp.get(b)===3&&g.hp.get(c)===5&&b.limp,'stomp damage and jump dodge')
     const before=wins(b);a.pos.y=-2;tick()
     check(match.winner===b&&wins(b)===before+1,'hunter victory')
     g=begin('giant',1)
     check(g.giant===d&&a.scene.scale.x===1&&a.core.shapes[2].radius===normal,'rotate giant and restore old scale')
     const w=wins(d);match.time=45;tick()
     check(match.winner===d&&wins(d)===w+1,'giant wins timeout')
     leave(d);leave(c);leave(b);freePlay()
     check(d.core.shapes[2].radius===normal,'normal collision after exit')
   },
   outbreak(){
     const b=join(null,true),g=begin('zombies')
     check(match.bots.length===4&&fighters().filter(p=>!p.out).length===5,'outbreak layout')
     const q=match.bots[0],skin=q.scene.getObjectByName('skin')
     check(skin.material.color.getHex()===0x8dd149,'infected palette')
     stepN(80)
     check(q.pos.z> -7,'zombie pursuit')
     q.spawn({x:0,z:-1,h:0});a.action('KeyT');tick()
     check(g.hp.get(q)===1&&q.limp&&g.hp.get(b)===7,'flash repels zombie only')
     q.pos.y=-2;b.pos.y=-2;tick()
     check(b.out&&q.out,'fallen fighters')
     match.time=6.2;a.spawn({x:0,z:0,h:0});tick()
     check(!q.out&&g.hp.get(q)===2&&q.team===2,'zombie returns')
     check(!b.out&&g.hp.get(b)===5&&b.guard>0,'aid revives teammate')
     const before=wins(a)
     match.time=45;tick()
     check(match.winner===a&&wins(a)===before+1,'co-op victory')
     begin('zombies')
     for(const p of players)p.pos.y=-2
     tick()
     check(match.winner&&$('result').textContent.includes('overran'),'crew defeat')
     freePlay()
     check(skin.material.color.getHex()!==0x8dd149,'restore CPU palette')
     leave(b)
   },
   pursuit(){
     begin('giant',1);stepN(530)
     check(match.local.hp.get(a)<5||a.out,'hostile giant attacks')
     begin('zombies');stepN(1200)
     check(a.out,'unattended player eventually overrun')
     freePlay()
   }
 }
`)
