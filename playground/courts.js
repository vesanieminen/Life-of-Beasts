import * as T from 'three'
import {stuntGames,buildStunts,playStunts} from './stunt-games.js'
import {chaseGames,buildChase,playChase} from './chase-games.js'
import {chaosGames,buildChaos,playChaos} from './chaos-games.js'
import {teamExtras,buildTeams,playTeams} from './tug-dodge.js'
import {motorGames,buildMotors,playMotors} from './motor-games.js'
import {monsterGames,buildMonsters,playMonsters} from './monster-games.js'
import {islandGames,buildIsland,playIsland} from './island-games.js'
import {buildTrack} from './kart.js'
import {buildLanes} from './bowling.js'

export const games={
 soccer:{name:'Football',venue:'Seagrass Stadium',team:true,action:'Shoot',
   blurb:'Steal the ball and break for the opposite goal. Red defends red, blue defends blue.',
   tip:'Run into the ball to dribble. Shoot near it to kick at the opposite goal. First to 3.'},
 basketball:{name:'Basketball',venue:'Sunset Court',team:true,action:'Shoot',
   blurb:'Play to 6. A basket is worth 2 inside the arc, 3 from downtown.',
   tip:'Pick up the ball. Hold Shoot and release in green. Get closer for an easier shot. Hit to steal.'},
 bowling:{name:'Bowling',venue:'Bubble Lanes',action:'Bowl',
   blurb:'Play three frames side by side. Each rolled ball can send pins into their neighbors.',
   tip:'Move left or right and watch the arrow. Bowl twice per frame. Strike +5, spare +2.'},
 kart:{name:'Kart racing',venue:'Rainbow Speedway',action:'Boost',
   blurb:'Race three laps through numbered gates. Keep off the striped edges and bump rivals wide.',
   tip:'Auto throttle. Steer left or right, tap Jump to brake. Drive through bolts to refill Boost.'},
 flags:{name:'Capture the flag',venue:'Twin Forts',team:true,
   blurb:'Two flags, two routes. Grab the enemy flag, then race back to your own ring. First to 3.',
   tip:'Touch a flag to take it or return it. Knock it loose with a hit. You can score while yours is away.'},
 hide:{name:'Hide & seek',venue:'Candy Gardens',
   blurb:'The seeker counts for 8 seconds. Hide behind the hedges or climb over them to get away.',
   tip:'The seeker tags by touch. Find everyone before the whistle. No combat or team markers.'},
 survival:{name:'Co-op survival',venue:'Last Light',
   blurb:'One crew against three waves of beasts. Survivors bring everyone back for the next wave.',
   tip:'Push or throw every rival into the water. Three hits also knock a rival out. Clear all 3 waves.'},
 demolition:{name:'Demolition',venue:'Wrecking Yard',
   blurb:'The yard is packed with targets. Break crates for 1, blue safes for 2, gold vaults for 4.',
   tip:'Punch and kick through the targets. The last hit scores. Most points when time or targets run out.'}
}
// Keep rules and venues together. The picker, simulation and replay use
// the same game IDs even when the arena is first created for a preview.
for(const [list,build,play] of [
 [motorGames,({id,a,...tools})=>buildMotors(a,tools,id),playMotors],
 [islandGames,buildIsland,playIsland],
 [teamExtras,buildTeams,playTeams],
 [monsterGames,buildMonsters,playMonsters],
 [stuntGames,buildStunts,playStunts],
 [chaseGames,buildChase,playChase],
 [chaosGames,buildChaos,playChaos]
]){
 for(const [id,g] of Object.entries(list))games[id]={...g,build,play}
}
export const red=0xed4145,blue=0x1374d7,ink=0x183458,gold=0xffcf2e,ivory=0xfffae6
export const side=t=>t===1?1:-1
export const color=t=>t===1?red:blue
export const end=t=>t===1?'Red':'Blue'

// String keys stay outside the numeric arena rotation. The preview and
// live match use the same lazy layout and the same body teardown path.
export function registerCourts(arenas,helpers){
 const {box,group,cyl,egg}=helpers
 for(const [id,game] of Object.entries(games)){
   arenas.maps[id]={name:game.venue,build(a){
     const {root,solid,tile}=a
     const line=(x,z,w,d,c=ivory)=>box(root,c,x,.026,z,w,.018,d)
     function circle(x,y,z,r,c=ivory,thickness=.064){
       const g=new T.Mesh(new T.TorusGeometry(r,thickness,6,56),new T.MeshStandardMaterial({color:c}))
       g.rotation.x=Math.PI/2;g.position.set(x,y,z);root.add(g);return g
     }
     function panel(x,z,w,d,c){
       const t=tile(x,z,w,d,c,0,true)
       // The competition surfaces are regulation boundaries. Only
       // the marked targets in Demolition count as damageable scenery.
       t.g.piece.hp=t.g.piece.max=Infinity
       return t.g
     }
     function stands(width,depth){
       for(const side of [-1,1]){
         for(let j=0;j<2;j++){
           const x=side*(width/2+1.15+j*1.1)
           box(root,j?blue:ink,x,j*.5-.18,0,1.08,1.65,depth)
           for(let i=0;i<depth;i++){
             const z=i-depth/2+.5
             egg(root,[red,ivory,gold,blue,0x24d4bc][(i+j*3)%5],x,.67+j*.5,z,.29,.48,.29)
           }
         }
       }
     }
     const tools={...helpers,line,circle,panel}
     if(game.build)return game.build({id,a,...tools,stands})
     if(id==='kart')return buildTrack(a,tools)
     if(id==='bowling')return buildLanes(a,tools)
     const soccer=id==='soccer',basket=id==='basketball'
     if(soccer||basket){
       const w=soccer?17:15,d=soccer?26:22
       panel(0,0,w,d,soccer?0x47c27b:0xf9b369)
       for(let i=0;i<12;i++){
         const z=-d/2+(i+.5)*d/12
         if(i%2===0)box(root,soccer?0x36b673:0xf1a360,0,.009,z,w-.55,.012,d/12)
       }
       stands(w,d)
       circle(0,.045,0,2.4);line(0,0,w,.13)
       for(const t of [1,2]){
         const s=side(t),c=color(t),z=s*d/2
         line(s*(w/2-.3),0,.14,d);line(0,z-s*.3,w,.14)
         for(const x of [-4,4])line(x,z-s*1.86,.13,3.54)
         line(0,z-s*3.59,8,.13)
         if(soccer){
           for(const x of [-3,3]){
             box(root,c,x,1.5,z,.23,3,.23)
             for(let i=1;i<=5;i++)box(root,ivory,x,i*.5,z+s*.63,.036,.03,1.26)
           }
           box(root,c,0,3,z,6.23,.23,.23)
           for(let x=-3;x<=3;x+=.5)box(root,ivory,x,1.45,z+s*1.27,.032,2.9,.032)
           for(let y=.5;y<=3;y+=.5)box(root,ivory,0,y,z+s*1.27,6,.034,.034)
         }else{
           box(root,ink,0,1.82,z,.22,3.64,.22)
           box(root,ivory,0,3.8,z-s*.4,3.25,1.64,.21)
           box(root,c,0,3.59,z-s*.53,1.37,1,.08)
           box(root,ivory,0,3.59,z-s*.6,1.13,.77,.08)
           const rim=z-s*1.5
           circle(0,3.13,rim,.87,c,.09)
           for(let i=0;i<14;i++){
             const angle=Math.PI*i/7
             const net=box(root,ivory,.74*Math.sin(angle),2.82,rim+.74*Math.cos(angle),.035,.74,.035)
             net.rotation.set(.37,angle,0,'YXZ')
           }
           const arc=new T.Mesh(new T.TorusGeometry(6,.062,5,50,Math.PI),new T.MeshStandardMaterial({color:ivory}))
           arc.rotation.x=-s*Math.PI/2;arc.position.set(0,.045,rim);root.add(arc)
         }
       }
       const ball=a.ball=group(root,0,.64,0)
       egg(ball,basket?0xff7315:ivory,0,0,0,.48)
       if(soccer){
         for(let i=0;i<12;i++){
           const v=new T.Vector3().setFromSphericalCoords(.456,Math.acos(1-(i+.5)/6),i*2.4)
           egg(ball,ink,v.x,v.y,v.z,.115)
         }
       }else for(const angle of [0,Math.PI/2,Math.PI]){
         const seam=new T.Mesh(new T.TorusGeometry(.476,.021,5,26),new T.MeshStandardMaterial({color:ink}))
         seam.rotation.set(angle===Math.PI?Math.PI/2:0,angle,0);ball.add(seam)
       }
       a.ring=circle(0,.1,0,.84,gold,.086)
       return
     }
     if(id==='survival'){
       panel(0,0,14,14,0x7143aa)
       circle(0,.056,0,4.7,0x27f6f7);circle(0,.05,0,2.55,0xf84a9c)
       for(let i=0;i<16;i++){
         const g=group(root);g.rotation.y=i*Math.PI/8
         box(g,gold,0,.05,4.7,.18,.04,.68)
       }
       for(const x of [-7,7])for(const z of [-7,7]){
         cyl(root,ink,x,.3,z,.29,1.25)
         egg(root,gold,x,1.11,z,.34)
       }
       return
     }
     if(id==='flags'){
       panel(0,0,21,26,0x36a691)
       line(0,0,21,.14)
       a.flags=[]
       for(const t of [1,2]){
         const z=side(t)*10,c=color(t)
         circle(0,.05,z,2,c,.17)
         const flag=group(root,0,0,z)
         cyl(flag,ivory,0,1.48,0,.07,2.96);egg(flag,gold,0,3,0,.14)
         box(flag,c,.68,2.48,0,1.36,.91,.095)
         box(flag,ivory,.68,2.48,.01,.37,.37,.096).rotation.z=Math.PI/4
         a.flags.push(flag)
         for(const x of [-4.25,4.25]){
           const g=group(root,x,0,z*.43)
           box(g,c,0,1.08,0,3.8,2.16,1.34,.12)
           for(let i=-1;i<=1;i++)box(g,ivory,i*1.35,2.3,0,1,.33,1.3)
           solid(x,1.18,z*.43,3.8,2.36,1.34,g)
         }
       }
       return
     }
     if(id==='hide'){
       panel(0,0,24,24,0xc0e875)
       a.hiding=[]
       for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
         if((i+j)%2===0&&!i||!j&&Math.abs(i)===1)continue
         const x=i*4.55,z=j*4.55,wide=(i+j)%2===0
         const w=wide?3.9:1.55,d=wide?1.55:3.9
         const g=group(root,x,0,z)
         box(g,0x098d70,0,1.62,0,w,3.24,d,.36)
         box(g,0x39c785,0,2.96,0,w+.09,.81,d+.09,.27)
         egg(g,(i+j)%3?0xff7c9f:gold,0,3.41,0,.4)
         solid(x,1.65,z,w,3.3,d,g)
         a.hiding.push({x:x+(wide?0:1.4),z:z+(wide?1.4:0)})
       }
       return
     }
     panel(0,0,21,21,0x637b9c)
     a.targets=[]
     for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){
       if(Math.abs(i)===3&&Math.abs(j)===3||!i&&Math.abs(j)===3||!j&&Math.abs(i)===3)continue
       const x=i*2.87,z=j*2.87,g=group(root,x,0,z)
       const n=(Math.abs(i)*3+Math.abs(j)*2)%7,value=n===0?4:n<3?2:1
       const c=value===4?gold:value===2?0x20b2ec:0xff8544
       box(g,c,0,.71,0,1.42,1.42,1.42,.09)
       for(const s of [-1,1])box(g,value===1?0x964520:ink,.49*s,.71,0,.14,1.46,1.46)
       for(let k=0;k<value;k++)box(g,ivory,(k-(value-1)/2)*.24,1.44,0,.17,.054,.4)
       const b=solid(x,.71,z,1.42,1.42,1.42,g,value===1?'wood':'metal',value===4?4:value===2?3:2)
       g.piece.value=value
       a.targets.push(b)
     }
   }}
 }
}
