// Fixed ticks in real Battle Mode. Check both kinds of water crossing:
// a rival with a landing on the other side, and a rival falling into a hole.
require('./browser-scenarios.cjs')(`
{
 $('playMatch').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const a=players[0]
 function setup(level,count=1,preset='standard'){
   for(const [id,value] of Object.entries({rules:'smash',level,preset,cpu:count,cpuSkill:0,gear:'off',danger:'off',teams:0}))$(id).value=value
   startMatch();match.time=1
   const bot=match.bots[0]
   bot.spawn({x:0,z:0,h:0,yaw:0});bot.cpu.yaw=0
   bot.pos.y=.89
   return bot
 }
 const think=()=>battles.prepare(match,fighters().filter(p=>!p.out),step)
 window.gameScenarios={
   lostDeck(){
     const bot=setup(3,1,'mayhem')
     const tile=arenas.tiles.find(t=>t.g.position.x>0&&t.g.position.z===0)
     const edge=tile.w/2-.21
     bot.pos.x=edge
     a.spawn({x:tile.g.position.x+.4,z:0,h:0})
     think()
     check(bot.cpu.foe===a&&bot.cpu.next>match.time,'acquire before damage')
     wreck.hit(tile.b,tile.g.piece.max,tile.g.position);wreck.flush([],fighters())
     check(!tile.g.visible,'open a hole')
     a.core.velocity.y=-3;bot.core.velocity.x=4
     think()
     check(!bot.cpu.foe&&!bot.cpu.waypoint,'drop stale pursuit during reaction delay')
     let high=0
     for(let i=0;i<80;i++){tick();high=Math.max(high,bot.pos.y)}
     check(a.out&&!bot.out&&high<1.15&&bot.pos.x<edge,'stay ashore '+high+' '+bot.pos)
   },
   retarget(){
     const bot=setup(3,2),other=match.bots[1]
     a.spawn({x:2,z:0,h:0})
     other.spawn({x:-5,z:0,h:0})
     think();check(bot.cpu.foe===a,'nearest rival')
     a.crushed=true;think()
     check(bot.cpu.foe===other,'choose a surviving rival')
     knockOut(other);think()
     check(!bot.cpu.foe,'do not pursue a spectator')
   },
   crossGap(){
     const bot=setup(2)
     bot.spawn({x:-4.6,z:0,h:0,yaw:0});bot.cpu.yaw=0
     a.spawn({x:1.55,z:0,h:.67})
     let high=0
     for(let i=0;i<112;i++){tick();high=Math.max(high,bot.pos.y)}
     check(!bot.out&&high>1.75&&bot.pos.x>-2.25,'jump to a reachable island '+high+' '+bot.pos)
   }
 }
}
`)
