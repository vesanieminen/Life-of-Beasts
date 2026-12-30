import {Body,Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const ivory=0xfff6da,oak=0xab572b,ink=0x143451,gold=0xffba2b,red=0xe74944,green=0x13ba97
export function sundries({root,site,body,group,box,cyl,egg,cargo}){
 const props=[],drawers=[]
 // Join the normal grip, throw and replenishment path. Beach games and
 // freight identify their own balls and boxes by mass, so reserve those.
 function loose(kind,x,z,w,h,d,m){
   const b=body(m,x,.56,z,w,h,d),g=group(root,x,.56,z),o={b,g,x,z}
   cargo.push(o);props.push(o);site.cargo(o,kind)
   return g
 }
 for(const s of [-1,1]){
   const tint=s<0?red:green
   for(const chair of [true,false]){
     const g=chair?loose('chair',-20+s*14,-50,.88,1.08,.86,1.65):
       loose('stool',s<0?-13:30,19,.78,.76,.78,1.16)
     const y=chair?-.04:.28
     for(const i of [-1,1])for(const j of [-1,1])
       box(g,oak,i*.29,y-.28,j*.29,.12,.55,.12,.033)
     box(g,oak,0,y,0,.8,.17,.81,.053)
     box(g,tint,0,y+.105,.03,.77,.1,.71,.043)
     if(chair){
       for(const i of [-1,1])box(g,oak,i*.31,.26,-.33,.1,.59,.12,.03)
       box(g,tint,0,.42,-.33,.85,.25,.13,.06)
       box(g,ivory,0,.41,-.26,.55,.05,.025)
     }
   }
   const cooler=loose('cooler',s<0?-15:36.8,24,1.11,.75,.75,1.75)
   box(cooler,tint,0,-.045,0,1.06,.65,.71,.1)
   box(cooler,ivory,0,.28,0,1.1,.19,.75,.068)
   for(const i of [-1,1]){
     box(cooler,ink,i*.526,.05,0,.095,.15,.4,.037)
     box(cooler,ivory,0,.08,i*.35,.46,.15,.041)
   }
   const basket=loose('basket',-20+s*14,-46,.94,.87,.73,1.22)
   box(basket,oak,0,-.18,0,.94,.52,.73,.11)
   for(let j=0;j<3;j++)box(basket,0xf5ae4d,0,j*.15-.36,0,.95,.073,.74,.03)
   for(const i of [-1,1]){
     box(basket,red,i*.39,.22,0,.075,.39,.09,.03)
     egg(basket,i>0?green:gold,i*.21,.122,.11,.176)
   }
   box(basket,red,0,.41,0,.82,.078,.09,.03)
   const drum=loose('cask',s<0?-38:21,s<0?39:31,.9,1.04,.9,1.92)
   cyl(drum,oak,0,0,0,.44,1.03)
   for(const y of [-.39,0,.39])cyl(drum,ink,0,y,0,.455,.079)
   cyl(drum,gold,0,.505,0,.402,.036)
 }
 // Each runner is a real kinematic collision body. Keep it on the case's
 // breakable so repairs restore both pieces in a single transaction.
 for(const [x,z,c] of [[-33,-55,green],[-7,-55,red],[22.56,-7.3,0x297fc5]]){
   const g=group(root,x,.56,z)
   const base=body(0,x,.56,z,1.64,1.12,.91)
   const part=site.support(site.add('dresser',base,g,'wood',4))
   box(g,oak,0,0,0,1.64,1.12,.91,.057)
   box(g,ivory,0,.54,0,1.76,.14,1.01,.035)
   for(const i of [-1,1]){
     box(g,c,i*.39,-.224,.47,.74,.51,.084,.026)
     egg(g,gold,i*.39,-.16,.54,.07)
   }
   const tray=group(g,0,.23,.09),b=body(0,x,.79,z+.09,1.5,.4,.88)
   b.type=Body.KINEMATIC;b.updateMassProperties();b.piece=part;part.bodies.push(b)
   box(tray,c,0,0,.42,1.55,.405,.092,.032)
   box(tray,oak,0,-.146,0,1.348,.07,.8)
   for(const i of [-1,1]){
     box(tray,ivory,i*.714,0,0,.08,.366,.8)
     egg(tray,gold,i*.32,0,.536,.083)
     for(let j=0;j<3;j++)
       box(tray,[gold,c,ivory][j],.34*i,-.063+j*.072,.03,.47,.065,.51,.023).rotation.y=i*j*.056
   }
   drawers.push({x,z,b,tray,part,base,open:false})
 }
 function reset(){
   for(const q of drawers){
     q.open=false;q.tray.position.z=.09;q.b.position.z=q.z+.09
     q.b.velocity.setZero();q.b.aabbNeedsUpdate=true
   }
 }
 function update(players,dt){
   for(const q of drawers){
     if(!q.part.hp){q.open=false;q.b.velocity.setZero();continue}
     const remaining=q.z+(q.open?.84:.09)-q.b.position.z
     q.b.velocity.z=Math.max(-2.2,Math.min(2.2,remaining/dt))
   }
 }
 function pose(){
   for(const q of drawers)q.tray.position.z=q.b.position.z-q.z
 }
 function interaction(p){
   if(p.car||p.disabled||p.holder||!p.core.world)return
   for(const q of drawers){
     if(!q.part.hp||p.pos.z<q.z+.5)continue
     const grip=new Vec3(q.x,.79,q.b.position.z+.51)
     if(grip.distanceTo(p.pos)>2.02||!clearReach(p,grip,q.b))continue
     return {label:q.open?'Close drawer':'Open drawer',use(){
       if(!q.part.hp)return false
       q.open=!q.open;sound('click',.38,q.open?1.12:.9,p.pan)
       return true
     }}
   }
 }
 return {props,drawers,update,pose,reset,interaction}
}
