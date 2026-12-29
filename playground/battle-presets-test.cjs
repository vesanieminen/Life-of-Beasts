// Exercise the picker, actual round setup and shared damage queue together.
require('./browser-scenarios.cjs')(`
{
 $('playPier').click()
 const p=players[0],q=join(null,true)
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 function battle(preset,id,mode='smash',gear='classic'){
   $(preset+'Preset').click()
   $('level').value=id;$('rules').value=mode;$('gear').value=gear
   startMatch()
   check(match.preset===preset,'wrong preset')
 }
 const toys=()=>weapons.rack.map(r=>r.toy.name)
 const destroy=part=>wreck.hit(part.bodies[0],99,part.bodies[0].position)
 window.gameScenarios={
   picker(){
     check($('preset').value==='standard'&&$('decks').disabled,'Standard default')
     $('mayhemPreset').click()
     $('decks').value='0'
     $('standardPreset').click()
     check($('decks').disabled&&$('decks').value==='1','lock Standard decks')
     $('mayhemPreset').click()
     check(!$('decks').disabled&&$('decks').value==='0','restore Mayhem deck choice')
     $('modReset').click()
     $('localGames').click()
     check($('battlePresets').hidden&&!localChoice().preset,'no preset in local games')
     $('localGames').click()
     check(!$('battlePresets').hidden&&$('decks').value==='1','back to battle')
   },
   scenery(){
     for(let id=1;id<=18;id++)for(const preset of ['standard','mayhem']){
       battle(preset,id)
       const layout=arenas.layout
       check(layout.pieces.every(t=>t.hp===t.max&&t.g.visible),'fresh arena '+id)
       if([2,12,13,16].includes(id))check(layout.pieces.some(t=>t.small),'missing small props '+id)
       const crates=activeProps.slice()
       for(const item of crates)destroy(item.b.piece)
       for(const t of layout.pieces)destroy(t)
       wreck.flush(activeProps,players)
       check(crates.every(o=>!o.b.world&&!o.g.visible),'crate survives '+id)
       for(const t of layout.pieces){
         const intact=t.material==='cloud'||preset==='standard'&&!t.small
         check(t.g.visible===intact&&t.bodies.every(b=>!!b.world===intact)&&
           t.hp===(intact?t.max:0),preset+' scenery '+id+' '+t.material)
       }
     }
   },
   pads(){
     for(const gear of ['classic','mix','shuffle','off']){
       for(let i=0;i<(gear==='shuffle'?20:1);i++){
         battle('standard',7,'smash',gear)
         check(!toys().includes('Mallet')&&toys().length===(gear==='off'?0:5),'Standard '+gear)
         check(weapons.rack.every(r=>r.spot&&r.pad.visible),'pad availability')
       }
     }
     for(const mode of ['quickdraw','ladder'])for(const preset of ['standard','mayhem']){
       battle(preset,7,mode)
       run(2)
       check(!toys().length&&p.weapon.toy.name===(mode==='quickdraw'?'Pop pistol':'Bubble blower'),'shooting loadout')
     }
     battle('mayhem',7)
     check(toys().includes('Mallet'),'Mayhem classic mallet')
     const cloud=arenas.layout.clouds[0],v=cloud.g.position
     p.spawn({x:v.x,z:v.z,h:v.y});run(30)
     const mallet=weapons.rack.find(r=>r.toy.name==='Mallet').toy
     p.weapon={toy:mallet,ammo:3};p.action('KeyT');run(10)
     check(p.weapon.ammo===2&&cloud.b.world&&cloud.g.piece.hp===cloud.g.piece.max,'mallet cannot disperse a cloud')
     battle('standard',7)
     check(!p.weapon&&!toys().includes('Mallet'),'mallet carried across presets')
     freePlay()
     check(toys().includes('Mallet'),'pier presets leaked')
   },
   attacks(){
     battle('standard',7)
     p.spawn({x:0,z:3.3,h:0});run(25)
     for(let i=0;i<3;i++){p.request='kick';run(39)}
     check(arenas.tiles.every(t=>t.b.piece.hp===t.b.piece.max),'floor kick')
     battle('standard',7,'meteor')
     p.spawn({x:0,z:3.3,h:0});q.spawn({x:0,z:-3.3,h:0});run(30)
     party.current.next=match.time;run(2)
     check(party.status()==='Meteor incoming!','meteor warning')
     run(170)
     check((p.flash||q.flash)&&arenas.layout.pieces.every(t=>t.hp===t.max),'Standard meteor should only launch players')
   }
 }
}
`)
