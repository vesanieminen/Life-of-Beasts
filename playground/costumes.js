import * as T from 'three'
import {colors,shapes} from './catalog.js'

const ink=new T.MeshBasicMaterial({color:0})
const strokes=new Map()
// Size, curve, thickness and tilt of a single stroke on the round face.
const moods={
 relaxed:[.099,.033,.014,0],happy:[.135,.084,.021,0],focused:[.083,0,.019,.016],
 hurt:[.108,-.058,.019,0],startled:[.045,.007,.026,0],
 strained:[.134,-.026,.023,-.019],uneasy:[.079,-.027,.014,.033]
}
export function makeFace(head,egg){
 const eyes=[]
 for(const s of [-1,1]){
   const eye=egg(head,0,s*.183,.023,.451,.055,.055,.024)
   eye.material=ink;eye.rotation.y=s*.36;eye.name='dot';eyes.push({s,eye})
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
 // A blink briefly shrinks both black dots. Small glances follow
 // the action across the curved face, using simulation time only.
 return (name,time=0,side=0,up=0)=>{
   current.visible=false;current=lines[name];current.visible=true
   const blink=name==='startled'?1:Math.min(1,Math.abs((time%4.17)-3.36)*15)
   const size=(name==='startled'?.065:name==='strained'?.047:.055)*(.075+.925*blink)
   for(const {s,eye} of eyes){
     const x=s*.183+side*.029,y=.023+up*.036
     eye.position.set(x,y,.483*Math.sqrt(1-(x/.503)**2-(y/.48)**2)+.002)
     eye.scale.x=eye.scale.y=size
   }
 }
}

const sun=0xffbd18,navy=0x193559,cream=0xfff8e6,red=0xf63835,leaf=0x57c53e,blue=0x1767bb
const bodies=[sun,0x32cedd,0xc58bff,0x88d547]
export const categories={
 hat:['None','Beanie','Skipper cap','Hard hat','Frog hood','Ball cap','Crown','Tricorn','Space helmet','Antennae','Trail hat','Nova visor','Star hat','Dragon hood','Victory cap','Jelly hood'],
 shirt:['None','Hoodie','Sailor','Safety vest','Frog suit','Varsity','Hero suit','Sea coat','Space suit','Bee stripes','Field shirt','Nova armor','Star tunic','Scale armor'],
 pants:['None','Cargos','Whites','Jeans','Frog shorts','Track pants','Hero tights','Breeches','Orbit pants','Honey shorts','Hiking pants','Flex suit','Star pants','Scale pants'],
 shoes:['None','Sneakers','Deck shoes','Work boots','Wellies','High tops','Sea boots','Moon boots','Honey shoes','Hiking boots','Nova boots','Comet boots','Claw boots'],
 back:['None','Daypack','Life ring','Cape','Wings','Parrot','Jetpack','Bee wings','Camp pack','Star glider','Star wand','Dragon wings','Golden wrench','Festival kite']
}
// Hat, shirt, pants, shoes and back. Keep saved items independent of presets.
export const costumes={
 Plain:[0,0,0,0,0],Classic:[1,1,1,1,0],Skipper:[2,2,2,2,2],Builder:[3,3,3,3,1],
 Froggy:[4,4,4,4,0],Allstar:[5,5,5,5,1],Superstar:[6,6,6,1,3],Cherub:[6,0,2,0,4],
 Buccaneer:[7,7,7,6,5],Moonwalker:[8,8,8,7,6],Bumblebee:[9,9,9,8,7],
 Adventurer:[10,10,10,9,8],Explorer:[11,11,11,10,9],
 Starbound:[12,12,12,11,10],Dragon:[13,13,13,12,11]
}
export const slots=Object.keys(categories)
const coal=0x262039,pearl=0xf3faff,plum=0x642965,ice=0x51e9ff
const sand=0xe6a24d,hide=0x72392a,pine=0x246956,orange=0xed4e26,iris=0x6044e4,flare=0xff4a95
const midnight=0x323089,amethyst=0xa278ff,ruby=0xbc2349,copper=0xff7227
const trousers=[0,0x64623c,cream,0x3664a3,0x198c5e,navy,blue,plum,0xb7cfe9,coal,0x3f6141,0x302a67,midnight,ruby]

export function makeCostumes({group,egg,cyl,box,profiles}){
 const fabric=new Map(),templates=new Map()
 function material(color){
   if(!fabric.has(color))fabric.set(color,new T.MeshStandardMaterial({color}))
   return fabric.get(color)
 }
 let starGeometry
 function star(g,x,y,z,r){
   if(!starGeometry){
     const outline=new T.Shape()
     for(let i=0;i<10;i++){
       const a=i*Math.PI/5,k=i%2?.47:1
       outline[i?'lineTo':'moveTo'](Math.sin(a)*k,Math.cos(a)*k)
     }
     outline.closePath()
     starGeometry=new T.ExtrudeGeometry(outline,{depth:.23,bevelSegments:2,bevelSize:.046,bevelThickness:.046})
   }
   const m=new T.Mesh(starGeometry,material(sun));m.scale.setScalar(r);m.position.set(x,y,z);g.add(m)
   return m
 }
 // Sockets are part of the rig. The title and fitting room can clone the rig
 // and share geometry, while each player keeps their own material choices.
 function attach({head,chest,limbs}){
   head.name='bodyHead'
   const jacket=group(chest);jacket.name='bodyChest'
   egg(head,sun,0,0,0,.503,.48,.483).name='skin'
   egg(jacket,sun,0,0,0,.38,.43,.29).name='torso'
   group(head).name='hat'
   for(const key of ['shirt','pants','back'])group(jacket).name=key
   for(const l of limbs){
     if(l.arm){
       l.upper.name='sleeve';l.lower.name='forearm';l.hand.name='skin'
       group(l.cuff).name='wrist'
     }else{
       l.thigh.name='thigh';l.calf.name='shin'
       group(l.boot).name='shoes'
     }
     for(const m of l.arm?[l.upper,l.lower,l.cuff,l.hand]:[l.thigh,l.calf])
       m.userData.originalWidth=[m.scale.x,m.scale.z]
   }
 }
 function dress(root,slot,[hat,shirt,pants,shoes,back]){
   // Body choices change the rig and fitted gear together. Collision,
   // locomotion and hand reach use the same physical skeleton for everyone.
   const profile=profiles?.[slot],skin=colors[profile?.color||0][1]??bodies[slot]
   const [,faceW,faceH,chestW,chestH,girth]=shapes[profile?.shape||0]
   const top=[skin,[0xff6816,0x00b8bc,0xc164e4,0x78b835][slot],navy,0xff721d,leaf,red,blue,0xbc2033,pearl,sun,0xffcf82,iris,midnight,ruby][shirt]
   const bottom=trousers[pants]||skin
   const palette={skin,torso:top,sleeve:top,forearm:shirt===5?cream:top,
     thigh:bottom,shin:pants===4||pants===9?skin:bottom}
   const items={hat,shirt,pants,shoes,back,wrist:shirt}
   root.traverse(m=>{
     if(m.name==='bodyHead')m.scale.set(faceW,faceH,Math.sqrt(faceW))
     if(m.name==='bodyChest')m.scale.set(chestW,chestH,Math.sqrt(chestW))
     const width=m.userData.originalWidth
     if(width){m.scale.x=width[0]*girth;m.scale.z=width[1]*girth}
     if(Object.hasOwn(palette,m.name))m.material=material(palette[m.name])
     if(!Object.hasOwn(items,m.name))return
     const n=items[m.name],key=m.name+n+(m.name==='shoes'&&!n?'-'+skin:'')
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
     }else if(n===10){
       // A broad turned brim, a stitched leather band and two feathers.
       egg(g,sand,0,.225,.025,.707,.063,.647)
       cyl(g,sand,0,.386,0,.463,.265,.379)
       egg(g,sand,0,.515,0,.38,.077,.38)
       cyl(g,hide,0,.317,0,.478,.119,.445)
       box(g,sun,0,.319,.464,.154,.122,.034,.014)
       box(g,hide,0,.32,.483,.088,.062,.015)
       egg(g,pine,.421,.489,.137,.098,.255,.048).rotation.z=-.57
       egg(g,orange,.498,.421,.161,.064,.148,.037).rotation.z=-.96
       egg(g,cream,.414,.472,.186,.014,.15,.012).rotation.z=-.57
     }else if(n===11){
       // The raised visor leaves both expression dots visible.
       egg(g,iris,0,.151,-.165,.531,.424,.415)
       for(const s of [-1,1]){
         egg(g,coal,s*.478,.055,-.02,.094,.188,.169)
         egg(g,pearl,s*.536,.055,-.02,.081,.167,.147)
         egg(g,ice,s*.603,.055,-.02,.03,.095,.083)
         box(g,iris,s*.519,.228,-.159,.088,.341,.116,.039).rotation.x=-.57
         egg(g,flare,s*.519,.387,-.26,.051,.056,.055)
       }
       egg(g,pearl,0,.278,.047,.55,.278,.491)
       egg(g,coal,0,.27,.198,.552,.172,.39)
       egg(g,ice,0,.261,.233,.537,.123,.377)
       for(const x of [-.207,-.124])box(g,pearl,x,.27,.598+x*.121,.041,.161,.024,.009).rotation.z=-.46
     }else if(n===12){
       egg(g,midnight,0,.224,0,.708,.07,.622)
       cyl(g,midnight,0,.436,0,.503,.375,.235)
       cyl(g,amethyst,0,.33,0,.517,.102,.456)
       egg(g,midnight,0,.565,0,.273,.137,.258)
       cyl(g,midnight,-.112,.663,0,.166,.27,.055).rotation.z=.88
       star(g,-.258,.726,.043,.115)
       star(g,0,.354,.48,.12)
       for(const s of [-1,1])egg(g,ice,s*.235,.467,.274,.035)
     }else if(n===13){
       egg(g,ruby,0,.065,-.142,.57,.534,.498)
       egg(g,ruby,0,.264,.05,.548,.316,.48)
       egg(g,copper,0,.298,.42,.336,.119,.148)
       for(const s of [-1,1]){
         cyl(g,cream,s*.366,.549,-.054,.129,.406,.008).rotation.z=-s*.417
         egg(g,copper,s*.497,.294,-.069,.207,.077,.119).rotation.z=s*.62
         egg(g,ruby,s*.196,.409,.354,.136,.14,.121)
         egg(g,cream,s*.196,.427,.416,.106,.102,.087)
         egg(g,coal,s*.194,.434,.489,.048,.066,.029)
         egg(g,ruby,s*.088,.343,.553,.027,.02,.014)
         cyl(g,cream,s*.261,.177,.451,.002,.138,.049)
       }
     }else if(n===14){
       egg(g,0x143050,0,.26,0,.531,.356,.512)
       egg(g,sun,0,.216,.375,.517,.059,.391)
       cyl(g,0xf6af21,0,.259,0,.533,.076)
       star(g,0,.412,.482,.122)
       for(const s of [-1,1])for(let i=0;i<4;i++){
         const a=.31+i*.304
         egg(g,sun,s*.491*Math.sin(a),.31+.054*i,.472*Math.cos(a),.042,.103,.038).rotation.z=s*.48
       }
       egg(g,sun,0,.621,0,.072,.054,.072)
     }else if(n===15){
       egg(g,0x9933cb,0,.145,-.169,.538,.481,.452)
       egg(g,0xff70ba,0,.341,-.024,.615,.351,.581)
       for(let i=0;i<12;i++){
         const a=Math.PI*i/6
         egg(g,i%2?0x77edff:0xffe6f4,Math.sin(a)*.491,.266,Math.cos(a)*.469,.128,.097,.125)
       }
       for(const s of [-1,1]){
         egg(g,cream,.184*s,.501,.432,.085)
         egg(g,coal,.184*s,.497,.498,.044)
         for(let j=0;j<3;j++)
           egg(g,j%2?0x77edff:0xff70ba,.471*s,-.067,.151-j*.161,.066,.329,.073).rotation.z=-s*.18
       }
       egg(g,cream,-.293,.529,.239,.094,.069,.081)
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
     }else if(n===10){
       box(g,sand,0,.02,.28,.05,.334,.026)
       for(const s of [-1,1]){
         const pocket=group(g,s*.157,-.018,.264)
         pocket.rotation.y=s*.34
         box(pocket,sand,0,0,0,.162,.148,.052,.018)
         box(pocket,hide,0,.04,.031,.169,.045,.02,.009)
         egg(pocket,sun,0,.036,.048,.019)
         egg(g,orange,s*.116,.192,.213,.217,.078,.099).rotation.z=s*.32
       }
       egg(g,orange,-.018,.065,.315,.048,.121,.034).rotation.z=.34
       egg(g,orange,.045,.09,.316,.044,.094,.029).rotation.z=-.56
       egg(g,hide,0,.135,.333,.053,.041,.038)
     }else if(n===11){
       for(const s of [-1,1]){
         egg(g,pearl,s*.305,.199,0,.165,.119,.178)
         box(g,ice,s*.316,.215,.157,.183,.043,.045,.018).rotation.z=-s*.18
         box(g,pearl,s*.164,.114,.241,.287,.132,.071,.032).rotation.z=s*.48
       }
       for(const [color,z,r] of [[coal,.292,.132],[ice,.316,.104],[iris,.337,.072]])
         cyl(g,color,0,.049,z,r,.038).rotation.x=Math.PI/2
       box(g,pearl,0,.05,.36,.065,.065,.026,.008).rotation.z=Math.PI/4
     }else if(n===12){
       for(const s of [-1,1]){
         egg(g,amethyst,s*.159,.14,.211,.242,.067,.098).rotation.z=s*.557
         star(g,s*.178,-.065,.271,.049)
       }
       star(g,0,.033,.301,.116)
     }else if(n===13){
       egg(g,copper,0,.058,.191,.239,.282,.112)
       for(const y of [.128,.044,-.045])egg(g,0xffce73,0,y,.287,.176,.045,.036)
       for(const s of [-1,1])cyl(g,copper,s*.345,.246,0,.105,.23,.015).rotation.z=-s*.66
     }
   },
   wrist(g,n){if(n)cyl(g,[0,0x873727,cream,navy,0x198c5e,red,sun,sun,navy,coal,hide,ice,sun,copper][n],0,0,0,.142,.065)},
   pants(g,n){
     if(!n)return
     const color=trousers[n]
     egg(g,color,0,-.252,0,.353,.229,.269)
     cyl(g,[0,0x56372e,navy,0x824529,cream,red,sun,coal,navy,sun,hide,coal,amethyst,copper][n],0,-.173,0,.364,.077,.373).scale.z=.78
     if(n!==4)box(g,n===6?red:n===11?ice:sun,0,-.171,.287,.113,.079,.023,.012)
     if(n===10||n===11)for(const s of [-1,1]){
       const hip=group(g,s*.227,-.251,.201)
       hip.rotation.y=s*.57
       box(hip,n===10?hide:iris,0,0,0,.148,.17,.091,.022)
       box(hip,n===10?sand:flare,0,.027,.049,.119,.038,.015)
     }
   },
   shoes(g,n,skin){
     if(!n){egg(g,skin,0,0,.048,.155,.132,.209);return}
     const color=[0,red,navy,0x904725,sun,cream,0x582e36,pearl,sun,hide,pearl,amethyst,ruby][n],sole=n===10?iris:n===11?midnight:n>=6?coal:n===3||n===4?navy:cream
     cyl(g,n===1?0xb29b73:color,0,.112,0,.151,n===4?.211:.098)
     box(g,color,0,0,.045,.29,.221,.436,.098)
     box(g,sole,0,-.085,.045,.296,.092,.45,.045)
     egg(g,n===5?red:n===1?cream:color,0,-.006,.176,.144,.084,.109)
     if(n===11){
       cyl(g,midnight,0,.137,0,.165,.075)
       star(g,0,.092,.166,.074)
       for(const s of [-1,1])egg(g,ice,s*.137,.067,-.072,.036,.059,.191).rotation.x=.64
     }else if(n===12){
       cyl(g,copper,0,.137,0,.163,.067)
       for(const x of [-.089,0,.089])cyl(g,cream,x,-.036,.257,.052,.129,.011).rotation.x=1.44
     }else if(n===9||n===10){
       cyl(g,n===9?sand:ice,0,.146,0,.16,.069)
       for(const y of [.054,.099])box(g,n===9?cream:iris,0,y,.153,.175,.023,.043,.008)
       if(n===10)box(g,ice,0,-.068,.261,.201,.039,.037,.014)
     }else if(n>=6){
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
     }else if(n===8){
       box(g,pine,0,.017,-.296,.557,.537,.277,.08)
       box(g,sand,0,-.067,-.437,.431,.265,.119,.046)
       box(g,hide,0,.022,-.476,.449,.113,.077,.024)
       box(g,sun,0,-.017,-.514,.089,.092,.03,.011)
       cyl(g,orange,0,.252,-.385,.106,.723).rotation.z=Math.PI/2
       for(const s of [-1,1]){
         cyl(g,hide,s*.191,.252,-.385,.114,.05).rotation.z=Math.PI/2
         cyl(g,sand,s*.362,.252,-.385,.063,.023).rotation.z=Math.PI/2
         box(g,hide,s*.26,.08,.173,.066,.379,.078,.027).rotation.z=-s*.161
       }
     }else if(n===9){
       for(const s of [-1,1]){
         const wing=group(g,s*.41,.105,-.346)
         wing.rotation.z=s*.539
         box(wing,iris,0,0,0,.699,.217,.104,.049)
         box(wing,pearl,0,.089,-.015,.708,.128,.124,.05)
         box(wing,ice,0,.001,-.059,.658,.036,.02,.009)
         box(wing,flare,s*.265,.175,-.006,.115,.259,.095,.038).rotation.z=-s*.28
         box(wing,pearl,-s*.058,-.121,-.005,.418,.066,.083,.029)
       }
       box(g,coal,0,.023,-.318,.312,.448,.195,.065)
       for(const y of [-.093,0,.093])box(g,ice,0,.028+y,-.413,.18,.04,.024,.009)
     }else if(n===10){
       const wand=group(g,0,.018,-.376)
       wand.rotation.z=-.839
       cyl(wand,amethyst,0,0,0,.037,1.32)
       cyl(wand,midnight,0,-.392,0,.052,.363)
       for(const y of [-.628,-.219,.52])cyl(wand,sun,0,y,0,.063,.071)
       star(wand,0,.69,-.036,.218)
       egg(wand,ice,0,.69,-.048,.065,.065,.036)
     }else if(n===11){
       const shape=new T.Shape()
       shape.moveTo(.072,.103);shape.lineTo(.439,.43);shape.lineTo(.824,.209)
       shape.quadraticCurveTo(.578,.149,.702,-.136)
       shape.quadraticCurveTo(.455,.023,.404,-.212)
       shape.quadraticCurveTo(.297,-.04,.086,-.136);shape.closePath()
       const membrane=new T.ExtrudeGeometry(shape,{depth:.045,bevelSize:.011,bevelThickness:.011,bevelSegments:2})
       for(const s of [-1,1]){
         const wing=new T.Mesh(membrane,material(copper))
         wing.scale.x=s;wing.position.z=-.361;g.add(wing)
         for(const [x,y,length,angle] of [[.257,.271,.515,-.844],[.631,.315,.467,1.043],[.424,.119,.611,.07]]){
           cyl(g,ruby,x*s,y,-.352,.038,length).rotation.z=angle*s
         }
         egg(g,cream,s*.437,.435,-.353,.062)
       }
       egg(g,ruby,0,-.091,-.318,.121,.265,.103)
       for(const y of [-.215,-.04,.135])cyl(g,copper,0,y,-.422,.071,.213,.011).rotation.x=-1.047
     }else if(n===12){
       const wrench=group(g,0,0,-.377)
       wrench.rotation.z=.748
       box(wrench,sun,0,0,0,.146,.847,.085,.037)
       box(wrench,coal,0,-.098,-.041,.079,.498,.042,.019)
       for(const [y,r,arc] of [[-.428,.12,2*Math.PI],[.446,.19,Math.PI*1.41]]){
         const ring=new T.Mesh(new T.TorusGeometry(r,.062,8,24,arc),material(sun))
         ring.rotation.z=Math.PI/2-arc/2+Math.PI;ring.position.y=y;wrench.add(ring)
       }
     }else if(n===13){
       const kite=group(g,0,.007,-.411)
       kite.rotation.z=-.173
       for(let i=0;i<4;i++){
         const wedge=group(kite);wedge.rotation.z=Math.PI*i/2
         const face=new T.Shape()
         face.moveTo(0,0);face.lineTo(.538,0);face.lineTo(0,.538);face.closePath()
         wedge.add(new T.Mesh(new T.ExtrudeGeometry(face,{depth:.052,bevelEnabled:false}),material([red,ice,sun,leaf][i])))
         cyl(wedge,cream,0,.267,0,.019,.535)
       }
       egg(kite,cream,0,0,0,.093)
       for(let i=0;i<4;i++)box(kite,i%2?ice:red,Math.sin(i)*.068,-.54-i*.09,0,.09,.09,.041,.018).rotation.z=.76
     }
   }
 }
 return {attach,dress}
}
