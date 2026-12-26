import * as T from 'three'

const ink=new T.MeshBasicMaterial({color:0})
const strokes=new Map()
// Size, curve, thickness and tilt of a single stroke on the round face.
const moods={
 relaxed:[.099,.033,.014,0],happy:[.135,.084,.021,0],focused:[.083,0,.019,.016],
 hurt:[.108,-.058,.019,0],startled:[.045,.007,.026,0]
}
export function makeFace(head,egg){
 for(const s of [-1,1]){
   const eye=egg(head,0,s*.183,.023,.451,.055,.055,.024)
   eye.material=ink;eye.rotation.y=s*.36;eye.name='dot'
 }
 const lines={}
 for(const [name,[width,curve,r,tilt]] of Object.entries(moods)){
   const points=[]
   for(let i=-6;i<=6;i++){
     const t=i/6,x=t*width,y=-.136+curve*(t*t-.45)+tilt*t
     points.push(new T.Vector3(x,y,.483*Math.sqrt(1-(x/.503)**2-(y/.48)**2)+.005))
   }
   if(!strokes.has(name))strokes.set(name,new T.TubeGeometry(new T.CatmullRomCurve3(points),16,r,8))
   const line=new T.Mesh(strokes.get(name),ink)
   for(const p of [points[0],points.at(-1)])egg(line,0,p.x,p.y,p.z,r).material=ink
   line.name=name;head.add(line);lines[name]=line
   line.visible=name==='relaxed'
 }
 let current=lines.relaxed
 return name=>{current.visible=false;current=lines[name];current.visible=true}
}

const sun=0xffbd18,navy=0x193559,cream=0xfff8e6,red=0xf63835,leaf=0x57c53e,blue=0x1767bb
const bodies=[sun,0x32cedd,0xc58bff,0x88d547]
export const categories={
 hat:['None','Beanie','Skipper cap','Hard hat','Frog hood','Ball cap','Crown','Tricorn','Space helmet','Antennae'],
 shirt:['None','Hoodie','Sailor','Safety vest','Frog suit','Varsity','Hero suit','Sea coat','Space suit','Bee stripes'],
 pants:['None','Cargos','Whites','Jeans','Frog shorts','Track pants','Hero tights','Breeches','Orbit pants','Honey shorts'],
 shoes:['None','Sneakers','Deck shoes','Work boots','Wellies','High tops','Sea boots','Moon boots','Honey shoes'],
 back:['None','Daypack','Life ring','Cape','Wings','Parrot','Jetpack','Bee wings']
}
// Hat, shirt, pants, shoes and back. Keep saved items independent of presets.
export const costumes={
 Plain:[0,0,0,0,0],Classic:[1,1,1,1,0],Skipper:[2,2,2,2,2],Builder:[3,3,3,3,1],
 Froggy:[4,4,4,4,0],Allstar:[5,5,5,5,1],Superstar:[6,6,6,1,3],Cherub:[6,0,2,0,4],
 Buccaneer:[7,7,7,6,5],Moonwalker:[8,8,8,7,6],Bumblebee:[9,9,9,8,7]
}
export const slots=Object.keys(categories)
const coal=0x262039,pearl=0xf3faff,plum=0x642965,ice=0x51e9ff
const trousers=[0,0x64623c,cream,0x3664a3,0x198c5e,navy,blue,plum,0xb7cfe9,coal]

export function makeCostumes({group,egg,cyl,box}){
 const fabric=new Map(),templates=new Map()
 function material(color){
   if(!fabric.has(color))fabric.set(color,new T.MeshStandardMaterial({color}))
   return fabric.get(color)
 }
 // Sockets are part of the rig. The title and fitting room can clone the rig
 // and share geometry, while each player keeps their own material choices.
 function attach({head,chest,limbs}){
   egg(head,sun,0,0,0,.503,.48,.483).name='skin'
   egg(chest,sun,0,0,0,.38,.43,.29).name='torso'
   group(head).name='hat'
   for(const key of ['shirt','pants','back'])group(chest).name=key
   for(const l of limbs){
     if(l.arm){
       l.upper.name='sleeve';l.lower.name='forearm';l.hand.name='skin'
       group(l.cuff).name='wrist'
     }else{
       l.thigh.name='thigh';l.calf.name='shin'
       group(l.boot).name='shoes'
     }
   }
 }
 function dress(root,slot,[hat,shirt,pants,shoes,back]){
   const skin=bodies[slot],top=[skin,[0xff6816,0x00b8bc,0xc164e4,0x78b835][slot],navy,0xff721d,leaf,red,blue,0xbc2033,pearl,sun][shirt]
   const bottom=trousers[pants]||skin
   const palette={skin,torso:top,sleeve:top,forearm:shirt===5?cream:top,
     thigh:bottom,shin:pants===4||pants===9?skin:bottom}
   const items={hat,shirt,pants,shoes,back,wrist:shirt}
   root.traverse(m=>{
     if(Object.hasOwn(palette,m.name))m.material=material(palette[m.name])
     if(!Object.hasOwn(items,m.name))return
     const n=items[m.name],key=m.name+n+(m.name==='shoes'&&!n?'-'+slot:'')
     if(m.userData.item===key)return
     if(!templates.has(key)){
       const g=new T.Group()
       create[m.name](g,n,skin)
       templates.set(key,g)
     }
     m.clear();m.add(templates.get(key).clone());m.userData.item=key
   })
 }
 const create={
   hat(g,n){
     if(n===1){
       egg(g,0x623029,0,.065,-.105,.529,.48,.458)
       for(let s of [-1,1])egg(g,0x623029,s*.45,.09,.13,.09,.22,.18)
       for(let i=-2;i<=2;i++)egg(g,0x623029,i*.147,.267,.39-i*i*.021,.105,.165,.075).rotation.z=.62
       egg(g,red,0,.365,0,.552,.413,.531)
       cyl(g,red,0,.322,0,.558,.168)
       for(let i=0;i<36;i++)egg(g,red,.545*Math.sin(i*Math.PI/18),.322,.545*Math.cos(i*Math.PI/18),.048,.101,.048)
       box(g,sun,-.32,.32,.474,.177,.123,.046,.018).rotation.y=-.54
     }else if(n===2){
       egg(g,navy,0,.225,.365,.47,.055,.338)
       cyl(g,navy,0,.304,0,.506,.14)
       cyl(g,sun,0,.285,0,.513,.036)
       egg(g,cream,0,.433,0,.602,.223,.585)
       egg(g,navy,0,.437,.57,.113,.11,.022)
       box(g,sun,0,.435,.597,.028,.147,.024)
       box(g,sun,0,.413,.597,.121,.027,.024)
     }else if(n===3){
       egg(g,sun,0,.263,0,.525,.39,.518)
       egg(g,0xffa014,0,.244,.09,.595,.064,.67)
       for(const s of [-1,0,1])egg(g,sun,s*.222,.319,0,.06,s?.326:.38,s?.44:.528)
       box(g,navy,0,.373,.512,.265,.136,.049,.022)
       for(const s of [-1,0,1])box(g,cream,s*.069,.373,.54,.037,.103,.015).rotation.z=-.42
     }else if(n===4){
       egg(g,leaf,0,.059,-.119,.557,.546,.487)
       egg(g,leaf,0,.26,.02,.536,.305,.509)
       for(const s of [-1,1]){
         egg(g,leaf,s*.288,.48,.14,.196)
         egg(g,cream,s*.288,.49,.259,.143)
         egg(g,navy,s*.288,.498,.378,.068)
       }
     }else if(n===5){
       egg(g,blue,0,.271,0,.526,.357,.511)
       egg(g,red,0,.211,.375,.511,.054,.389)
       egg(g,red,0,.628,0,.064,.036,.064)
       egg(g,cream,0,.393,.481,.106,.102,.018).rotation.x=.45
       box(g,red,0,.394,.508,.077,.077,.022).rotation.set(.4,0,.785)
     }else if(n===6){
       cyl(g,sun,0,.389,0,.377,.179,.409)
       for(let i=0;i<8;i++){
         const a=i*Math.PI/4,x=Math.sin(a)*.387,z=Math.cos(a)*.387
         cyl(g,sun,x,.55,z,.132,.231,.019)
         egg(g,i%2?red:0x00c5e2,x,.668,z,.047)
       }
       egg(g,red,0,.392,.404,.075)
     }else if(n===7){
       // A turned-up gold brim and a miniature skull and crossbones.
       egg(g,coal,0,.358,0,.55,.323,.5)
       cyl(g,red,0,.21,0,.495,.096)
       for(const s of [-1,1]){
         egg(g,sun,s*.342,.388,.202,.456,.178,.299).rotation.z=s*.235
         egg(g,coal,s*.342,.366,.221,.46,.17,.302).rotation.z=s*.235
         box(g,cream,0,.373,.545,.331,.033,.031,.013).rotation.z=s*.454
       }
       egg(g,coal,0,.442,.344,.351,.241,.193)
       egg(g,cream,0,.498,.53,.129,.114,.042)
       box(g,cream,0,.417,.542,.142,.094,.048,.012)
       for(const s of [-1,1])egg(g,coal,s*.047,.486,.571,.029)
       egg(g,red,-.536,.583,-.04,.105,.25,.076).rotation.z=.76
     }else if(n===8){
       egg(g,pearl,0,.052,-.123,.573,.57,.53)
       const ring=new T.Mesh(new T.TorusGeometry(.426,.061,10,40),material(navy))
       ring.position.set(0,.01,.231);ring.scale.set(1.13,1.04,1);g.add(ring)
       for(const s of [-1,1]){
         egg(g,0x95b5d5,s*.51,.01,-.005,.111,.227,.221)
         egg(g,ice,s*.59,.01,-.005,.048,.152,.151)
       }
       box(g,navy,0,.477,.244,.234,.109,.13,.033)
       box(g,ice,0,.484,.307,.157,.045,.02)
       cyl(g,navy,.404,.455,-.108,.019,.456)
       egg(g,red,.404,.692,-.108,.072)
     }else if(n===9){
       egg(g,coal,0,.082,-.116,.538,.527,.489)
       egg(g,sun,0,.271,-.013,.522,.29,.502)
       for(const s of [-1,1]){
         cyl(g,coal,s*.214,.548,0,.024,.354).rotation.z=-s*.387
         egg(g,coal,s*.28,.707,0,.09)
         egg(g,sun,s*.28,.732,.067,.041)
       }
     }
   },
   shirt(g,n){
     if(n===1){
       egg(g,cream,0,.07,.155,.21,.279,.155)
       egg(g,cream,0,.3,-.08,.43,.16,.38)
       for(const s of [-1,1])cyl(g,cream,s*.116,.11,.31,.022,.28)
     }else if(n===2){
       for(const s of [-1,1]){
         box(g,cream,s*.115,.117,.245,.315,.095,.07,.021).rotation.z=s*.62
         egg(g,red,s*.054,.008,.29,.061,.123,.039).rotation.z=s*.46
       }
       for(const s of [-1,1])for(const y of [-.082,-.174])egg(g,sun,s*.16,y,.254,.032)
     }else if(n===3){
       egg(g,navy,0,.084,.208,.122,.28,.096)
       for(const s of [-1,1])box(g,0xf5ff59,s*.167,.043,.249,.077,.431,.046,.022).rotation.z=-s*.12
       cyl(g,0xf5ff59,0,-.091,0,.379,.078,.387).scale.z=.79
       box(g,cream,.165,.042,.293,.149,.086,.029,.012)
     }else if(n===4)egg(g,0xffef99,0,.05,.15,.273,.25,.164)
     else if(n===5){
       for(const y of [-.069,.055])box(g,cream,0,y,.291,.158,.044,.032).rotation.z=.06
       for(const s of [-1,1])box(g,cream,s*.06,.116,.281,.038,.128,.03).rotation.z=.03
       box(g,cream,.06,-.01,.3,.038,.121,.028)
     }else if(n===6){
       box(g,red,0,.035,.28,.274,.274,.061,.034).rotation.z=.785
       box(g,sun,0,.035,.319,.159,.159,.035,.023).rotation.z=.785
     }else if(n===7){
       egg(g,cream,0,.124,.248,.082,.168,.053)
       for(const s of [-1,1]){
         box(g,navy,s*.156,.089,.242,.081,.32,.053,.025).rotation.z=-s*.44
         for(let j=0;j<3;j++)egg(g,sun,s*.118,.113-j*.094,.279,.032)
         egg(g,sun,s*.317,.226,0,.167,.08,.19)
       }
     }else if(n===8){
       box(g,navy,0,.042,.267,.344,.246,.108,.038)
       box(g,ice,0,.089,.323,.253,.061,.013)
       for(let i=0;i<3;i++)egg(g,[red,sun,ice][i],(i-1)*.088,-.014,.325,.029)
       for(const s of [-1,1])egg(g,0x95b5d5,s*.324,.19,0,.138,.136,.167)
     }else if(n===9){
       for(const y of [-.062,.121]){
         const r=.39*Math.sqrt(1-(y/.43)**2)
         cyl(g,coal,0,y,0,r+y*.103,.095,r-y*.103).scale.z=.77
       }
       egg(g,cream,0,.248,0,.366,.087,.308)
     }
   },
   wrist(g,n){if(n)cyl(g,[0,0x873727,cream,navy,0x198c5e,red,sun,sun,navy,coal][n],0,0,0,.142,.065)},
   pants(g,n){
     if(!n)return
     const color=trousers[n]
     egg(g,color,0,-.252,0,.353,.229,.269)
     cyl(g,[0,0x56372e,navy,0x824529,cream,red,sun,coal,navy,sun][n],0,-.173,0,.364,.077,.373).scale.z=.78
     if(n!==4)box(g,n===6?red:sun,0,-.171,.287,.113,.079,.023,.012)
   },
   shoes(g,n,skin){
     if(!n){egg(g,skin,0,0,.048,.155,.132,.209);return}
     const color=[0,red,navy,0x904725,sun,cream,0x582e36,pearl,sun][n],sole=n>=6?coal:n===3||n===4?navy:cream
     cyl(g,n===1?0xb29b73:color,0,.112,0,.151,n===4?.211:.098)
     box(g,color,0,0,.045,.29,.221,.436,.098)
     box(g,sole,0,-.085,.045,.296,.092,.45,.045)
     egg(g,n===5?red:n===1?cream:color,0,-.006,.176,.144,.084,.109)
     if(n>=6){
       cyl(g,n===6?0x9c5634:n===7?ice:coal,0,.143,0,.164,n===6?.106:.059)
       box(g,n===6?sun:n===7?navy:coal,0,.057,.164,.158,.058,.043,.012)
     }
     if(n===5||n===3)for(const y of [.05,.105])box(g,n===5?red:sun,0,y,.157,.15,.022,.036)
   },
   back(g,n){
     if(n===1){
       box(g,navy,0,.017,-.29,.56,.597,.266,.104)
       box(g,0x18b6af,0,-.075,-.407,.424,.274,.145,.059)
       box(g,sun,0,.187,-.427,.118,.116,.023,.015).rotation.z=.785
       for(const s of [-1,1])box(g,navy,s*.264,.084,.182,.065,.388,.055,.026).rotation.z=-s*.126
     }else if(n===2){
       for(let i=0;i<8;i++){
         const tube=new T.Mesh(new T.TorusGeometry(.341,.101,10,8,Math.PI/4),material(i%2?cream:red))
         tube.rotation.z=i*Math.PI/4;tube.position.z=-.305;g.add(tube)
       }
     }else if(n===3){
       const cape=group(g,0,.226,-.202)
       cape.rotation.x=.385
       for(let i=-2;i<=2;i++)box(cape,i%2?0xe32338:red,i*.153,-.456,0,.215,.93,.079,.035).rotation.z=i*.097
       for(const s of [-1,1])egg(g,sun,s*.235,.184,.198,.064)
     }else if(n===4){
       for(const s of [-1,1])for(let i=0;i<3;i++)
         egg(g,cream,s*(.42-i*.044),.129-i*.136,-.311-i*.025,.42-i*.061,.121,.087).rotation.z=s*(.76-.31*i)
     }else if(n===5){
       const bird=group(g,-.36,.097,-.267)
       egg(bird,red,0,0,0,.159,.21,.157)
       egg(bird,red,0,.182,0,.158)
       for(const s of [-1,1]){
         egg(bird,cream,s*.11,.209,-.076,.052)
         egg(bird,coal,s*.126,.209,-.109,.025)
         egg(bird,0x219bdd,s*.14,-.024,0,.057,.132,.102)
       }
       egg(bird,sun,0,.148,-.14,.087,.094,.076)
       egg(bird,0x15b18a,0,-.209,.027,.093,.173,.06)
     }else if(n===6){
       box(g,navy,0,.01,-.302,.479,.496,.241,.062)
       for(const s of [-1,1]){
         cyl(g,pearl,s*.215,0,-.343,.138,.52)
         egg(g,0xb7cfe9,s*.215,.242,-.343,.138)
         cyl(g,0xff621c,s*.215,-.285,-.343,.118,.089,.135)
         cyl(g,ice,s*.215,-.009,-.343,.143,.078)
       }
     }else if(n===7){
       for(const s of [-1,1]){
         egg(g,0xc0fbff,s*.363,.142,-.328,.185,.4,.072).rotation.z=-s*.826
         egg(g,0x85e2ff,s*.319,-.13,-.34,.272,.138,.063).rotation.z=-s*.44
         egg(g,pearl,s*.398,.205,-.395,.026,.184,.023).rotation.z=-s*.826
       }
       egg(g,coal,0,.027,-.35,.105,.213,.125)
     }
   }
 }
 return {attach,dress}
}
