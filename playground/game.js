import {cameraView,sight,viewHUD} from './first-person.js'
import {makeGear} from './gear.js'
import {makeWinch} from './winch.js'
import {payRange} from './harbor-jobs.js'
import {makeCareer} from './career.js'
import {daylight} from './daylight.js'
import {makeSaves} from './saves.js'
import {makeKeyboard} from './keys.js'
import {makeTrophies} from './trophies.js'
import {setupPicker} from './arena-picker.js'
import {skinColor,inkOn} from './catalog.js'
import {loadPlayers} from './progress.js'
import {makeCostumes,makeFace} from './costumes.js'
import {makeWardrobe} from './wardrobe.js'
import {makeMenu} from './menu.js'
import {makeTitle} from './title.js'
import {createBay} from './bay.js'
import {createWeapons} from './weapons.js'
import {partyGames} from './party.js'
import {breakables,SceneryBroadphase,ScenerySolver,SceneryWorld} from './breakables.js'
import {demolition} from './demolition.js'
import {skyRoute,fadeClouds,resetBattleClouds,standOnCloud,stepBattleClouds} from './clouds.js'
import {stepWithProps,contactFeedback,arenaContacts} from './impact.js'
import {effects} from './effects.js'
import {stickPair} from './input.js'
import {createArenas,nextArena} from './arenas.js'
import {batchArena} from './arena-render.js'
import {crateDrops} from './drops.js'
import {sound,enable,quiet,initSound,mixMotors} from './audio.js'
import {makeDoll} from './doll.js'
import {registerCourts,games} from './courts.js'
import {followCamera} from './follow-camera.js'
import {splitHud,setHidden,setText} from './split-hud.js'
import {makeCup} from './cup.js'
import {localChoice} from './local-picker.js'
import {localGames,botCount} from './local-games.js'
import {battleKit} from './battle-kit.js'
import {mobility} from './mobility.js'
import {bindings,second,resolve,grapple,windUp,unlink,clearReach} from './combat.js'
import {battleLedge,holdLedge} from './battle-ledge.js'
import {controls} from './input.js'
import {createGait} from './gait.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import * as C from 'cannon-es'
const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,.05,160), renderer=new T.WebGLRenderer({antialias:true})
const canvas=renderer.domElement
canvas.id='game'
document.body.append(canvas)
renderer.shadowMap.enabled=true
// Bound shadow and fill costs on software WebGL. Keep device quality on GPUs.
const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
const software=info&&/SwiftShader|llvmpipe|Software Renderer/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
renderer.shadowMap.type=T.PCFSoftShadowMap
let renderScale=1,frameSamples=0,sampleTime=0
function nativeRatio(){
 return software?Math.min(1,960/innerWidth):Math.min(matchMedia("(pointer:coarse)").matches?1.15:1.6,devicePixelRatio)
}
function tuneResolution(adaptive,elapsed){
 let next=renderScale
 if(!adaptive){next=1;frameSamples=sampleTime=0}
 else if(elapsed>0){
   frameSamples++;sampleTime+=elapsed
   if(frameSamples<8||sampleTime<1000)return
   const mean=sampleTime/frameSamples
   if(mean>28)next=Math.max(.7,renderScale-.1)
   else if(mean<18)next=Math.min(1,renderScale+.05)
   frameSamples=sampleTime=0
 }
 if(Math.abs(next-renderScale)>.001){
   renderScale=next
   renderer.setPixelRatio(nativeRatio()*renderScale)
 }
}
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(nativeRatio()*renderScale);renderer.setSize(innerWidth,innerHeight)}
onresize=resize;resize()
scene.background=new T.Color(0x82d6ff);scene.fog=new T.Fog(0xbdeeff,24,90)
const ambient=new T.HemisphereLight(0xfffaff,0xffddb4,1.8)
scene.add(ambient)
const sun=new T.DirectionalLight(0xfff4dd,2.1)
sun.position.set(-9,17,7);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-17,right:17,top:17,bottom:-17,far:60})
const shadowSize=software?640:matchMedia("(pointer:coarse)").matches?1024:2048;sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.normalBias=.018;scene.add(sun)
const sky=daylight(scene,sun,ambient)
const white=0xfff6df,red=0xec3933,blue=0x157da5,teal=0x08b5ae,gold=0xffb514,brown=0x623029
const sphere=new T.SphereGeometry(1,24,16),cube=new T.BoxGeometry(),mats=new Map()
function put(parent,obj,x,y,z){parent.add(obj);obj.position.set(x,y,z);return obj}
function group(p,x=0,y=0,z=0){return put(p,new T.Group(),x,y,z)}
function mesh(p,g,c,x,y,z){if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c}));let m=put(p,new T.Mesh(g,mats.get(c)),x,y,z);m.castShadow=m.receiveShadow=true;return m}
// Reuse immutable primitives across karts, residents, costumes and props.
// Merged shells copy their vertex buffers before baking in a transform.
const bevels=new Map(),cylinders=new Map()
function box(p,c,x,y,z,w,h,d,r=0){
 if(r){
   const key=w+','+h+','+d+','+r
   if(!bevels.has(key))bevels.set(key,new RoundedBoxGeometry(w,h,d,2,r))
   return mesh(p,bevels.get(key),c,x,y,z)
 }
 const m=mesh(p,cube,c,x,y,z)
 m.scale.set(w,h,d)
 return m
}
function egg(p,c,x,y,z,a,b=a,d=a){let m=mesh(p,sphere,c,x,y,z);m.scale.set(a,b,d);return m}
function cyl(p,c,x,y,z,r,h,t=r){
 const key=t+','+r+','+h
 if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(t,r,h,32))
 return mesh(p,cylinders.get(key),c,x,y,z)
}
const world=new SceneryWorld({gravity:new C.Vec3(0,-16,0),broadphase:new SceneryBroadphase(),solver:new ScenerySolver()})
// Only a few bodies touch each tick. Avoid clearing the dense array of all
// possible panel pairs at 90 Hz, and keep contacts stable across removals.
world.collisionMatrix=new C.ObjectCollisionMatrix()
world.collisionMatrixPrevious=new C.ObjectCollisionMatrix()
world.solver.iterations=16
world.defaultContactMaterial.friction=.35
const slick=new C.Material(),normal=new C.Material();world.addContactMaterial(new C.ContactMaterial(slick,normal,{friction:0}))
const V=(...a)=>new C.Vec3(...a)
function body(m,x,y,z,w,h,d,layer=1){let b=new C.Body({mass:m,material:layer===2?slick:normal,position:V(x,y,z),shape:h?new C.Box(V(w/2,h/2,d/2)):new C.Sphere(w),collisionFilterGroup:layer,collisionFilterMask:layer===2?1:-1});world.addBody(b);return b}
const surface=group(scene)
box(surface,0x21bfd5,0,-1.08,0,300,.2,300).castShadow=false
for(let i=0;i<230;i++)box(surface,0x8febee,Math.sin(i*37)*39,-.967,Math.cos(i*13)*36,.6+i%4,.02,.1).castShadow=false
const pier=group(scene),pierStart=world.bodies.length
const dock=breakables(world,pier,body)
const horizon=group(scene)
for(let i=0;i<17;i++){
 const x=43*Math.cos(i*2.4),z=43*Math.sin(i*2.4)
 const hill=group(horizon,x,0,z)
 let height=0
 for(let j=-1;j<=1;j++){
   const h=3+(i*7+j*3+12)%9
   height=Math.max(height,h-2)
   egg(hill,i%2?0x49b595:0x70c87a,j*4,-2,0,7,h,6)
 }
 dock.add('islet',body(0,x,(height-1)/2,z,12,height+1,8),hill,'stone',6)
}
const island=group(horizon,-14,0,-28)
egg(island,0xffcf81,0,-2,0,7,2.7,6);egg(island,0x8cd052,0,-1,0,6,2.2,5)
const rock=dock.add('island',body(0,-14,.1,-28,9,2.2,7),island,'stone',6)
const tower=group(island)
for(let i=0;i<5;i++)cyl(tower,i%2?red:white,0,1.8+i*1.6,0,1.75-i*.14,1.6,1.61-i*.14)
cyl(tower,blue,0,9,0,1.6,.27);cyl(tower,gold,0,9.85,0,1,1.5);cyl(tower,red,0,11,0,1.6,.93,.1)
dock.support(dock.add('lighthouse',body(0,-14,6,-28,3,9.6,3),tower,'stone',6),rock)
for(let i=0;i<5;i++){
 const boat=group(horizon,15-i*7,-.85,i%2?-34:-25)
 cyl(boat,i%2?red:blue,0,0,0,1,.68,1.6).scale.z=.54
 cyl(boat,brown,0,2,0,.056,4)
 const sail=cyl(boat,white,.42,2,0,1,3,.01);sail.scale.z=.1;sail.rotation.z=.24
 const {x,z}=boat.position
 dock.add('boat',body(0,x,.9,z,2.25,3.8,1.1),boat)
}
// Keep the planks flush, but remove a four-meter section at a time.
for(let col=-2;col<=2;col++)for(let row=0;row<6;row++){
 const x=col*4,z=row*4-10,g=group(pier,x,0,z)
 dock.floor('deck',body(0,x,-.35,z,4,.7,4),g,4,4,0xe9a869)
 for(let i=0;i<8;i++)box(g,[0xe9a869,0xf5bd7c,0xeeb173][(i+row*8)%3],0,-.17,i*.5-1.75,3.982,.34,.492,.022)
 if(Math.abs(col)===2)box(g,white,Math.sign(col)*1.85,.013,0,.27,.03,4)
}
const bunting=group(pier),poles=[]
for(const s of [-1,1]){
 for(let i=-11;i<12;i+=2.75){
   const post=group(pier,9.75*s,0,i)
   cyl(post,0x935438,0,0,0,.21,2.2);cyl(post,white,0,1.1,0,.23,.17)
   cyl(post,teal,0,.86,0,.22,.21)
   dock.support(dock.add('bollard',body(0,9.75*s,.1,i,.42,2.2,.42),post))
 }
 const post=group(pier,8*s,0,-10)
 cyl(post,blue,0,2.35,0,.085,4.7);egg(post,gold,0,4.7,0,.16)
 poles.push(dock.support(dock.add('flagpole',body(0,8*s,2.35,-10,.18,4.7,.18),post,'metal')))
}
const pennant=new T.ConeGeometry(.26,.57,3)
for(let i=0;i<30;i++){
 const x=(i-14.5)*.53,y=3.25+x*x*.021
 box(bunting,brown,x,y,-10,.55,.033,.035).rotation.z=x*.042
 mesh(bunting,pennant,[red,white,gold,teal][i%4],x,y-.26,-10).rotation.z=Math.PI
}
const flags=dock.add('bunting',body(0,0,3.45,-10,15.6,.62,.11),bunting,'wood',2)
for(const post of poles)dock.support(flags,post)
const ledges=[]
for(const [x,z,w,h,d] of [[-5,-2,4,1.55,4],[-5,-6,4,3,4],[5,-4,4,2,5]]){
 const g=group(pier,x,0,z)
 const part=dock.support(dock.add('ledge',body(0,x,h/2,z,w,h,d),g,'metal',6))
 ledges.push({x,z,w,h,d,part})
 box(g,blue,0,h/2,0,w,h,d,.08)
 box(g,teal,0,h-.14,0,w+.04,.29,d+.04,.05)
 for(let i=-1.8;i<2;i+=.5)box(g,white,i,h-.15,d/2+.03,.25,.27,.025).rotation.z=-.42
 for(let i=-1;i<=1;i++)box(g,0x18567c,i,h/2,d/2,.095,h-.65,.12,.04)
}
const hoop=mesh(pier,new T.TorusGeometry(1.47,.115,16,64),gold,0,2.55,-6)
const rim=new C.Body({mass:0,material:normal,position:V(0,2.55,-6)})
for(let i=0;i<80;i++){
 const a=i*Math.PI/40
 rim.addShape(new C.Sphere(.128),V(1.47*Math.cos(a),1.47*Math.sin(a),0))
}
world.addBody(rim)
const ring=dock.add('hoop',rim,hoop,'metal',5)
for(const s of [-1,1]){
 const g=group(pier,s*1.27,0,-6)
 const pole=dock.support(dock.add('upright',body(0,s*1.27,.96,-6,.21,1.92,.21),g,'metal',4))
 const foot=body(0,s*1.27,.12,-6,.56,.24,.56)
 foot.piece=pole;pole.bodies.push(foot)
 dock.support(ring,pole)
 cyl(g,red,0,.96,0,.097,1.92)
 for(let i=0;i<4;i++)cyl(g,white,0,.25+i*.42,0,.1,.2)
 cyl(g,blue,0,.12,0,.32,.24)
}
const props=[]
for(let [x,z,r] of [[-1,2,.46],[2.5,1,.46],[-3,4,.46],[4,3,0],[-5,2,0],[6,1,0]]){
 let g=group(scene),b=body(r?.8:2,x,.55,z,...(r?[r]:[1,1,1]))
 if(r){
 for(let i=0;i<8;i++)mesh(g,new T.SphereGeometry(r,10,20,i*Math.PI/4,Math.PI/4),i%2?white:[red,gold,blue,teal][i/2],0,0,0)
 egg(g,gold,0,.445,0,.11,.025,.11);b.angularDamping=.55
 }else{
 box(g,0xb96331,0,0,0,.96,.96,.96,.06)
 for(let s of [-1,1]){
 for(let t of [-1,1])box(g,0xffcb80,s*.42,t*.42,0,.16,.16,1,.02)
 box(g,0xffcb80,0,0,s*.47,1.2,.12,.065,.02).rotation.z=.785
 for(let t of [-1,1])box(g,0xffcb80,0,t*.43,s*.45,1,.14,.12,.02)
 }}
 props.push({g,b,x,z})
}

for(const o of props)dock.cargo(o,o.b.mass<1?'ball':'crate')
const freeCloud=dock.cloud
const pierSky=[...skyRoute(pier,freeCloud,19,2.4,8,.21),...skyRoute(pier,freeCloud,27,4.7,8,.34),
 ...skyRoute(pier,freeCloud,35,6.8,8,.46),...skyRoute(pier,freeCloud,43,9,32,.07)]
const pierBodies=world.bodies.slice(pierStart)
const $=id=>document.getElementById(id),keys=new Set(),step=1/90
let paused=false,score=0,notice='',timer=0
const players=[],pool=[]
const profiles=loadPlayers(),costumes=makeCostumes({group,egg,cyl,box,profiles})
const neutral={x:0,z:0,held:new Set(),mode:'pad'}
const arrows={KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight',KeyQ:'KeyJ',KeyE:'KeyL',KeyG:'KeyM',KeyT:'KeyK',KeyZ:'KeyU',KeyX:'KeyO',KeyC:'KeyP',KeyV:'KeyY',ShiftLeft:'ShiftRight'}
function createPlayer(slot,bot=false,collisionSlot=slot){
 const scene=group(stage)
 rigs.push(scene)
 const bit=2<<collisionSlot
 const down=k=>bot?false:player.arrows?keys.has(arrows[k]):slot===0&&(keys.has(k)||input.held.has(k))
 const input=slot===0&&!bot?primary:neutral
 const joints=[]
// Local forward is +Z. The physical core stays upright during locomotion.
const hero=group(scene),spine=group(hero,0,-.17,0),chest=group(spine,0,.17,0),neck=group(chest,0,.31,0),head=group(neck,0,.44,0)
const setMouth=makeFace(head,egg)
let faceTime=0
function emote(){
 const mood=player.holder||waterEntry?'startled':player.flash||limp||rising?'hurt':
   player.attack?'focused':player.climbing||player.lift&&player.canSpin||player.haul?'strained':
   player.captive||player.ride||player.citizen||hang||player.canSpin?'focused':
   extraJump||player.doubleLanding?'happy':!grounded&&vel.y< -4?'startled':
   player.stumble||grounded&&player.balance.edge>.62?'uneasy':'relaxed'
 player.expression=mood
 const lookUp=player.wall?player.wall.forward:hang||player.ride?.overhead?1:
   player.gripPart||player.balance.edge>.62?-1:player.lift&&player.captive?.pos.y>pos.y?1:0
 setMouth(mood,faceTime+slot*.864,player.wall?.side||player.balance.side,lookUp)
}
const core=body(6,0,.89,5,.34,null,null,2)
core.shapeOffsets[0].y=-.53;core.addShape(new C.Sphere(.335),V(0,.1,0));core.addShape(new C.Sphere(.48),V(0,.81,0))
core.fixedRotation=true;core.updateMassProperties()
const limbs=[]
for(let side of [-1,1])for(let arm of [true,false]){
 let pivot=V(side*(arm?.333:.173),arm?.201:-.209,0),g=group(scene),b=body(.34,-side*.4,arm?.8:.4,5,.08,null,null,2)
 b.quaternion.setFromAxisAngle(V(0,1,0),Math.PI)
 b.shapeOffsets[0].y=-.216;b.updateBoundingRadius()
 let joint=new C.PointToPointConstraint(core,pivot,b,V(0,.277,0),400)
 joints.push(joint)
 limbs.push({side,arm,b,g,pivot})
}

 for(const b of [core,...limbs.map(l=>l.b)]){
   b.collisionFilterGroup=bit;b.collisionFilterMask=~bit
   world.removeBody(b)
 }
 const player={profile:profiles[slot],spawnX:[0,1.8,-1.8,3.6][slot],get color(){return skinColor(slot,this.profile)},pan:0,slot,pos:core.position,limbs,core,scene,gait:null,controller:null,arrows:false,
   running:false,personalView:false,dashCooldown:0,dashTime:0,
   get firstPerson(){return !bot&&(match?.views?.get(player)??player.personalView)},
   get aiming(){return player.firstPerson&&!!player.weapon&&(input.sights||pad[6]||down('KeyQ'))},
   toggleView(){
     const on=!player.firstPerson
     if(match?.views)match.views.set(player,on)
     else player.personalView=on
     if(on){outsidePitch=pitch;pitch=.04}
     else {pitch=outsidePitch;if(slot===0)primary.releaseLook()}
     follow.reset()
   },
   sight(){return sight(player,match?.local?.cockpit?.(player,yaw)??yaw,pitch)},
   get canSpin(){return !!player.citizen||player.captive?.carriers.size===1||limbs.some(l=>l.item)},
   toggleRun(){player.running=!player.running},
   launchFx(power){
     fxPool.burst(pos,'wind',1+power)
     sound('whip',.32+power*.4,1.3-power*.42,player.pan)
   },
   get face(){return face},turnWith(holder,angle){face+=angle;doll.turn(holder.pos,angle)},get disabled(){return !!player.climbing||!!player.motion||!!player.ride||!!player.swim||!!player.attraction||!!player.car||limp>0||rising>0||!!hang},
   releaseProps(){limbs.forEach(drop);hang=null;lock=true},
   stepOff(){
     // A seated rider may still have the last pre-boarding ground contact.
     grounded=aboard=false;grace=jumpBuffer=0
     player.carWait=.28
   },
   fall(seconds){rising=0;limp=Math.max(limp,seconds);hang=null},
   syncPad(buttons){pad=buttons},
   setPad(buttons,sticks){
     if(!paused)for(const [i,name] of [[4,'left'],[5,'right'],[1,'shove']])
       if(buttons[i]&&!pad[i])player.request=name
     if(!paused&&buttons[3]&&!pad[3])player.action('Dash')
     if(!paused&&buttons[11]&&!pad[11])player.toggleView()
     if(!paused&&!player.car&&player.firstPerson&&player.weapon&&buttons[7]&&!pad[7])player.action('KeyT')
     if(!paused){if(buttons[0]&&!pad[0])jump=true;if(buttons[2]&&!pad[2]){
       if((bay&&player.tool)||match?.local?.action||player.car||player.haul||player.weapon||player.citizen||player.captive||limbs.some(l=>l.item))player.action('KeyT')
       else player.request='kick'
     }}
     pad=buttons;axes=sticks
   },
   cancelUse(){toss=false;match?.local?.cancelShot?.(player)},
   clear(){player.cancelUse();player.dashTime=0;dashQueued=player.fire=jump=false;windUp(player,0,step,false);jumpBuffer=0;pad=[];axes=[]},
   action(k){
     // Near a ship Interact transfers directly to its deck. Keep a
     // separate way to jump into the water without starting a ship game.
     if(k==='Dash'&&player.car?.water)return bay.cars.use(player)
     if(k==='Dash')dashQueued=true
     else if(bindings[k])player.request=bindings[k]
     else if(k==='Space')jump=true
     else if(!player.haul&&player.weapon&&!player.captive&&!limbs.some(l=>l.item))player.fire=true
     else toss=true
   },
   look(x,y){
     follow.steer()
     const scale=menu.speed*(player.aiming?.43:player.firstPerson?.71:1)
     yaw-=x*.006*scale;pitch+=y*.005*scale
     if(player.firstPerson)pitch=T.MathUtils.clamp(pitch,-1.43,1.43)
   },
   wheel(d){zoom=Math.max(3,Math.min(18,zoom+d*.005))},
   attach(){
     scene.visible=true
     for(const b of [core,...limbs.map(l=>l.b)])world.addBody(b)
     joints.forEach(j=>world.addConstraint(j))
     spawn()
   },
   detach(){
     bay?.boxing.leave(player)
     bay?.maritime.leave(player)
     bay?.rescue.leave(player)
     clearTools(player)
     doll.set(false)
     scene.visible=false
     limbs.forEach(drop)
     joints.forEach(j=>world.removeConstraint(j))
     for(const b of [core,...limbs.map(l=>l.b)])world.removeBody(b)
     player.clear();player.controller=null;player.arrows=false
   },
   spawn,prepare,finish,pose,view,place,
   // Capture one greeting pose before the game starts. The title owns its copy.
   greeting(){
     core.quaternion.set(0,0,0,1);pos.set(0,.89,0);player.doubleLanding=true
     pose()
     head.rotation.z=.12
     const l=limbs.find(l=>l.arm&&l.side===1)
     const shoulder=new T.Vector3(.32,1.08,0),elbow=new T.Vector3(.57,1.11,.12),hand=new T.Vector3(.7,1.42,.19)
     const limb=(m,a,b)=>{
       m.position.lerpVectors(a,b,.5)
       m.scale.y=a.distanceTo(b)*.5+.068
       m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize())
     }
     limb(l.upper,shoulder,elbow);limb(l.lower,elbow,hand)
     l.hand.position.copy(hand);l.cuff.position.lerpVectors(elbow,hand,.62);l.cuff.quaternion.copy(l.lower.quaternion)
     const copy=scene.clone()
     spawn()
     return copy
   },
   get hang(){return hang},get limp(){return limp}
 }
const follow=followCamera()
let yaw=0,outsidePitch=.34,pitch=.34,zoom=8,face=Math.PI,phase=0,limp=0,hang=null,lock=false
let jump=false,toss=false,pad=[],axes=[],hookView=0
const gait=createGait({scene,hero,spine,chest,neck,head,limbs,group,egg})
costumes.attach({head,chest,limbs})
costumes.dress(scene,slot,profiles[slot].look)

 const doll=makeDoll(world,core,limbs,head,hero,slick)
 player.doll=doll;player.gait=gait
 let px,pz,fall,edge
const pos=core.position,vel=core.velocity
function drop(l){
 const item=l.item
 l.item=null
 if(item&&!limbs.some(hand=>hand.item===item))item.collisionFilterMask|=bit
}
function place(b,x,y,z){b.position.set(x,y,z);b.velocity.setZero();b.angularVelocity.setZero();b.quaternion.set(0,0,0,1);b.aabbNeedsUpdate=true}

 function spawn(start){
 follow.reset()
 bay?.boxing.leave(player)
 bay?.maritime.leave(player)
 bay?.rescue.leave(player)
 gait.reset()
 faceTime=hookView=0
 clearTools(player)
 moves.reset()
 bay?.transit.leave(player);bay?.west.leave(player);bay?.haul.release(player);player.swim=null
 bay?.work.leave(player)
 bay?.cars.release(player)
 doll.set(false)
 unlink(player);player.blockGrip=false;player.guard=player.grabWait=player.protection=player.liftGrace=player.labelTime=0
 const {x,z}=start||(bay?.site||dock).safe(player.spawnX,bay?22:5,core)
 const height=start?(start.h??bay?.site.height(x,z)??0)+.21:0
 player.clear();player.dashCooldown=0;player.hitMark=0;player.weapon=player.spent=null;player.cooldown=0;player.bumpWait=player.carWait=0;player.crushed=false;grounded=false;extraJump=false;flip=0;player.doubleLanding=false;jumpBuffer=carryView=ringLift=splashTime=0;waterEntry=null
 // Every player starts looking inward, including outer roofs and islands.
 yaw=start?.yaw??(start?Math.atan2(x,z):0);face=yaw+Math.PI
 for(const l of limbs){
   drop(l)
   place(l.b,x-l.side*.4*Math.cos(yaw),height+(l.arm?.8:.4),z+l.side*.4*Math.sin(yaw))
   l.b.quaternion.setFromAxisAngle(V(0,1,0),face)
 }
 place(core,x,.89+height,z);core.quaternion.setFromAxisAngle(V(0,1,0),face)
 pinned=false;limp=rising=0;core.fixedRotation=true;core.updateMassProperties();grace=0
 const country=bay&&(Math.abs(x)>112||Math.abs(z+32)>96)
 outsidePitch=match?.65:country?.205:bay?.39:.34
 pitch=player.firstPerson?.04:outsidePitch
 // Start a metre farther back. Vehicle pullback and obstruction checks
 // still use the player's chosen distance, including manual wheel zoom.
 zoom=match?(arenas.current.xl?16:match.mode==='hill'||match.mode==='lava'?15:12):country?11.6:bay?9:8
 hang=null;lock=false;usedLedge=false
 aboard=false
}
let rising=0,pinned=false
const ceiling=new C.RaycastResult()
function noHeadroom(){
 // Sample the rising head and its rim. Include overhead slabs, doors,
 // moving platforms and cargo, excluding the player's own ragdoll.
 for(const [x,z] of [[0,0],[.31,0],[-.31,0],[0,.31],[0,-.31]]){
   const start=V(pos.x+x,pos.y+.05,pos.z+z),end=start.clone()
   end.y+=1.79
   if(world.raycastClosest(start,end,{collisionFilterMask:1},ceiling))return true
 }
 return fighters().some(p=>p!==player&&!p.out&&p.pos.y-pos.y>.48&&p.pos.y-pos.y<1.85&&
   Math.hypot(p.pos.x-pos.x,p.pos.z-pos.z)<.71)
}
const moves=mobility(player,world,step,noHeadroom)
const restPose=new C.Quaternion()
function upright(active){
 if(core.fixedRotation===active)return
 gait.pose(pos,core.quaternion,doll.live,hang,vel.y,player,rising/.44,prone)
 gait.transfer(pos,core.quaternion,doll.live)
 core.fixedRotation=active;core.updateMassProperties()
 if(active){
   prone=core.quaternion.vmult(V(0,0,1)).y<0
   doll.set(false)
   rising=.44
   restPose.copy(core.quaternion)
   core.angularVelocity.setZero()
 }else{
   rising=0
   // Tip in the travel direction. A stationary collapse starts with a small forward lean.
   const speed=Math.hypot(vel.x,vel.z)
   const tip=Math.min(2.4,.85+speed*.22)
   const x=speed>.3?vel.x/speed:Math.sin(face),z=speed>.3?vel.z/speed:Math.cos(face)
   core.angularVelocity.set(z*tip,0,-x*tip)
   gait.pose(pos,core.quaternion,false,hang,vel.y,player,0,false,true)
   doll.set(true)
 }
}
function nearEdge(){
 for(let {x,z,w,h,d,part} of match||bay?[]:ledges){
 if(!part.hp)continue
 let dx=pos.x-x,dz=pos.z-z
 if(h-pos.y<.24||h-pos.y>1.36)continue
 if(Math.abs(dx)<w/2&&Math.abs(Math.abs(dz)-d/2)<.74)return {x:pos.x,z:z+Math.sign(dz)*(d/2-.65),h,part}
 if(Math.abs(dz)<d/2&&Math.abs(Math.abs(dx)-w/2)<.74)return {z:pos.z,x:x+Math.sign(dx)*(w/2-.65),h,part}
 }
}
let previousGrip=false,previousLift=false,previousFinisher=false,previousSwing=null,previousFlash=0,prone=false
const dashDuration=.16
let dashQueued=false,dashX=0,dashZ=0
let extraJump=false,flip=0,flipYaw=0,flipTwist=1
let grounded=false,aboard=false,grace=0,jumpBuffer=0,carryView=0,ringLift=0,splashTime=0,waterEntry=null,usedLedge=false

// Gait and grab anchors are solved at player scale. Giant vs Three applies
// its display transform only after posing, including on extra render frames.
function resetPoseTransform(){
 scene.position.set(0,0,0);scene.quaternion.identity();scene.scale.setScalar(1)
}
function prepare(){
 faceTime+=step
 const dashPressed=dashQueued
 dashQueued=false
 player.dashCooldown=Math.max(0,player.dashCooldown-step)
 player.dashTime=Math.max(0,player.dashTime-step)
 const boxing=bay?.boxing.has(player)
 if(boxing||ringLift)ringLift=boxing?ringLift+(.58-ringLift)*.12:Math.max(0,ringLift-.025)
 const target=bay&&!boxing&&player.tool==='grapple'&&!player.disabled&&gear.target(player)
 hookView+=((target?Math.min(2.45,Math.max(0,target.point.y-pos.y)*.48):0)-hookView)*.115
 resetPoseTransform()
 flip=Math.max(0,flip-step)
 if(limp||player.holder||hang||waterEntry){flip=0;extraJump=false}
 if(jump&&!player.holder)jumpBuffer=.145
 else jumpBuffer=Math.max(0,jumpBuffer-step)
 // Camera controls keep their normal speed throughout a grab or lift.
 const orbitKeys=player.arrows?keys.has('Comma')-keys.has('Period'):0
 if(bay){
   if(orbitKeys||axes[2]||axes[3])follow.steer()
   follow.step(player,step,!player.disabled&&!player.holder&&!player.captive&&bay.hosts.visiting(player))
 }
 const twin=match?.local?.state?.kind==='twin'
 const sensitivity=step*menu.speed*(player.aiming?.47:1)
 if(!twin)yaw+=(orbitKeys-(axes[2]||0))*2.7*sensitivity
 const pitchKeys=player.arrows?keys.has('Quote')-keys.has('Semicolon'):0
 if(!twin)pitch+=((axes[3]||0)+pitchKeys)*1.6*sensitivity
 if(player.firstPerson)pitch=T.MathUtils.clamp(pitch,-1.43,1.43)
 let x=down('KeyD')-down('KeyA')+input.x+(axes[0]||0),z=down('KeyS')-down('KeyW')+input.z+(axes[1]||0)
 const handbrake=!!(down('KeyQ')||down('KeyE')||pad[6]||pad[7]||slot===0&&input.held.has('Drift'))
 if(match?.local){
   const use=toss?!player.captive&&!limbs.some(l=>l.item):!match.local.action&&player.request==='kick'
   const useHeld=down('KeyT')||!!pad[2]
   // In two-stick tug, four attack keys act as a second directional pad
   // (up, right, down, left). Each keyboard seat has its own bindings.
   const rx=twin?(axes[2]||0)+(input.rx||0)+down('KeyX')-down('KeyV'):0
   const rz=twin?(axes[3]||0)+(input.rz||0)+down('KeyC')-down('KeyZ'):0
   if(match.local.input(player,x,z,jump,use,useHeld,handbrake,rx,rz)){
     jump=toss=player.fire=false;player.request=null;jumpBuffer=0
     return
   }
   if(match.local.blind?.(player)){x=z=0;jump=false;jumpBuffer=0}
   if(match.local.noCombat){player.request=null;toss=false}
 }
 if(player.car||player.attraction||player.swim)clearTools(player)
 if(player.attraction||player.swim){
   const dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw)
   if(player.attraction){
     const seat=player.attraction
     if(seat.mode==='bus'){if(jump)bay.transit.alight(player,announce,true)}
     else bay.west.drive(player,seat.localInput?x:dx,seat.localInput?z:dz,jump,step)
     face=seat.yaw
     if(player.firstPerson&&!follow.manual){
       const delta=face+Math.PI-yaw
       yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*.14
     }
   }else{
     if(dx||dz)face=Math.atan2(dx,dz)
     core.quaternion.setFromAxisAngle(V(0,1,0),face)
     bay.seaLife.paddle(player,dx,dz,down('KeyG')||pad[13],jump,step)
   }
   jump=toss=player.fire=extraJump=false;player.request=null;jumpBuffer=flip=0
   px=pos.x;pz=pos.z;fall=vel.y
   return
 }
 if(player.car){
   // The aircraft action operates the parcel or harness on these jobs.
   // Dash is free while seated, so pilots still have assisted landing.
   if(dashPressed&&jobPilot(player))bay.cars.toggleLanding(player.car)
   bay.cars.drive(player,x,z,jump,step,input.mode==='touch',toss||player.fire,yaw+Math.PI,handbrake,
     +(!!(down('KeyE')||pad[7]||input.held.has('PowerUp')))-+(!!(down('KeyQ')||pad[6]||input.held.has('PowerDown'))))
   jump=toss=player.fire=extraJump=false;player.request=null
   jumpBuffer=flip=carryView=0
   face=player.car.yaw
   if((x||z||player.car.airborne||player.car.rolling||player.firstPerson)&&!follow.manual&&!player.car.spray&&(player.firstPerson||player.car.driver===player)){
     const delta=face+Math.PI-yaw
     yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*.07
   }
   return
 }
 let dx=x*Math.cos(yaw)+z*Math.sin(yaw),dz=z*Math.cos(yaw)-x*Math.sin(yaw),speed=Math.hypot(dx,dz)
 let left=down('KeyQ')||pad[6],right=down('KeyE')||pad[7]
 if(boxing)left=right=false
 const gripping=left||right
 if(match?.local?.noCombat||player.firstPerson&&player.weapon)left=right=false
 const lift=left&&right
 if(player.haul){player.haul.throw=toss;toss=false}
 if(player.haul||player.moving||player.fishing){left=right=false;player.request=null;player.fire=false}
 if(!lift&&!left&&!right)lock=false
 if(toss&&(player.captive||limbs.some(l=>l.item)))sound('swish',.57,.82,player.pan)
 if(left||right)player.guard=0
 const holding=!player.citizen&&moves.hold(left,right,jump,dx,dz,grounded)
 if(holding){left=right=false;jumpBuffer=0}
 const slam=player.captive&&lift&&(down('KeyG')||pad[13])
 const preset=match&&!match.local?match.preset:null
 const rivals=bay&&(left||right)?bay.boxing.free(players):fighters()
 if(!player.citizen&&grapple(player,rivals,left,right,toss,jump,slam,preset)){
   left=right=false
   if(player.holder){jump=false;jumpBuffer=0}
 }else if(bay&&(player.citizen||((left||right)&&!lock&&!activeProps.some(o=>o.b.position.distanceTo(pos)<1.76)))&&
   bay.rescue.grip(player,left,right,toss)){
   left=right=toss=false;player.request=null
 }
 const tumble=!slam&&(down('KeyG')||pad[13])
 if(moves.tumble(tumble,grounded,dx,dz))limp=.63
 if(player.motion){jumpBuffer=0;left=right=false;face=player.motion.angle}
 if(player.guard>0){
   player.guard=left||right||limp||player.fire||player.request?0:Math.max(0,player.guard-step)
 }
 pinned=limp>0&&grounded&&limp<=step&&noHeadroom()
 if(limp&&grounded&&!pinned)limp=Math.max(0,limp-step)
 upright(!limp)
 doll.limit()
 if(limp){
   core.angularVelocity.scale(.985,core.angularVelocity)
   if(grounded){
     vel.x*=.946;vel.z*=.946
     if((tumble||pinned)&&speed&&!player.holder&&!player.stagger){
       const scale=2.85/Math.max(1,speed)
       doll.crawl(dx*scale,dz*scale)
     }
   }
   for(let {b} of limbs)b.angularVelocity.scale(.96,b.angularVelocity)
 }
 if(rising>0){
   rising=Math.max(0,rising-step)
   if(!rising){
     player.guard=.4
     fxPool.burst({x:pos.x,y:pos.y-.78,z:pos.z},'wind',1.08)
   }
   let t=1-rising/.44
   restPose.slerp(new C.Quaternion().setFromAxisAngle(V(0,1,0),face),t*t*(3-2*t),core.quaternion)
   vel.x*=.86;vel.z*=.86
   vel.y=Math.min(vel.y,1.9)
   left=right=false
 }
 if(preset){
   // A released ragdoll can still catch a deck. One attempt per fall
   // prevents repeated regrabs from turning into a permanent refuge.
   if(!gripping&&!hang?.pull)hang=null
   edge=!usedLedge&&!grounded&&!waterEntry&&vel.y<0&&!player.holder&&!player.captive&&!player.canSpin&&
     !player.motion&&!player.ride&&!player.climbing&&!player.stagger&&!player.attack&&battleLedge(player,arenas.tiles)
   if(gripping&&edge){
     hang=edge;usedLedge=true
     upright(true);rising=limp=grace=flip=0;extraJump=false
   }
   if(hang){dx=-hang.nx;dz=-hang.nz}
 }else{
   edge=nearEdge()
   if(limp||!(left||right)||hang?.part?.hp===0)hang=null
   else if(!lock&&edge&&!limbs.some(l=>l.item))hang=edge
   if(hang){dx=hang.x-pos.x;dz=hang.z-pos.z}
 }
 const oldFace=face
 if(player.ride?.facing!==undefined)face=player.ride.facing
 if(player.wall)face=Math.atan2(player.wall.x,player.wall.z)
 const loaded=player.canSpin
 const keyboardSpin=loaded&&slot===0&&down('ShiftLeft')?keys.has('KeyA')-keys.has('KeyD'):0
 if(keyboardSpin&&pendingShift===player)pendingShift=null
 // D-pad left/right and the two punch keys turn a solo carry in place.
 // Neither camera axis contributes to spin or the release impulse.
 const spinLeft=pad[14]||down('KeyZ'),spinRight=pad[15]||down('KeyX')
 const spinInput=loaded&&(keyboardSpin||spinLeft-spinRight)
 if(spinInput){
   face+=spinInput*step*8
 }else if(player.firstPerson&&!player.holder&&!player.ride&&!player.wall&&!player.motion&&!hang){
   face=yaw+Math.PI
 }else if((speed||hang)&&!player.wall&&!player.motion&&!player.ride&&!player.holder&&!player.attack){let delta=Math.atan2(dx,dz)-face;face+=Math.atan2(Math.sin(delta),Math.cos(delta))*(player.captive?.19:.29)}
 const wasReady=player.power>=.95
 windUp(player,face-oldFace,step,loaded&&!player.disabled)
 if(player.power>=.95&&!wasReady){
   fxPool.burst(pos,'wind',1.25)
   sound('swish',.32,1.5,player.pan)
 }
 if(player.captive?.carriers.size===1&&face!==oldFace)player.captive.turnWith(player,face-oldFace)
 let fx=Math.sin(face),fz=Math.cos(face)
 if(!limp&&!rising){
 core.quaternion.setFromAxisAngle(V(0,1,0),face)
 let rate=(player.running?(bay&&player.profile.equipped('boots')?7.7:7):4.2)*1.08/Math.max(1,speed)
 if(bay?.venues.data[slot].food>0)rate*=1.15
 if(keyboardSpin)rate=0
 else if(player.citizen)rate*=.77
 else if(player.haul)rate*=.49
 else if(player.captive)rate*=lift?.59:.77
 const massHeld=limbs.reduce((m,l)=>Math.max(m,l.item?.mass||0),0)
 if(massHeld)rate*=1/(1+massHeld*(bay&&player.profile.equipped('harness')?.0385:.077))
 if(player.stumble)rate*=1-.56*player.stumble
 if(player.attack)rate*=.42
 const reverse=dx*vel.x+dz*vel.z<-.1
 let blend=player.stagger||player.holder?0:flip>.2?.022:grounded?(reverse?.36:speed?.225:.34):speed?.105:.043
 // Plant the feet when the stick is released near a drop. Never
 // cancel a hit or reduce movement authority while steering.
 if(!speed&&grounded&&!player.holder&&!player.stagger)blend+=.21*player.balance.edge
 if(massHeld||player.haul)blend*=player.haul?.62:.87
 if(match&&arenas.current.ice&&grounded&&pos.y<1.05)blend*=.16
 const deckSpeed=aboard&&bay?bay.hull.velocity.x:0
 // Drive the existing collider for a short, committed burst. A blocked
 // dash ends on contact instead of applying another impulse into the wall.
 if(player.dashTime||dashPressed){
   const free=!player.disabled&&!player.holder&&!player.citizen&&!massHeld&&!player.captive&&!player.haul&&
     !player.moving&&!player.fishing&&!player.stagger&&!player.attack&&!jumpBuffer&&
     !player.wall&&!match?.local?.blind?.(player)
   if(!free)player.dashTime=0
   else if(dashPressed&&grounded&&!player.dashCooldown){
     dashX=speed>.12?dx/speed:fx;dashZ=speed>.12?dz/speed:fz
     player.dashTime=dashDuration;player.dashCooldown=1.1
     fxPool.burst({x:pos.x,y:pos.y-.57,z:pos.z},'wind',1.25)
     sound('swish',.44,1.42,player.pan)
   }
 }
 if(player.dashTime){
   const burst=11+10*player.dashTime/dashDuration
   vel.x=dashX*burst+deckSpeed;vel.z=dashZ*burst
 }else{
   vel.x+=(dx*rate+deckSpeed-vel.x)*blend;vel.z+=(dz*rate-vel.z)*blend
 }
 if(hang?.b){
   if(!holdLedge(player,hang,jumpBuffer>0,step)){hang=null;lock=true}
   jumpBuffer=0
 }else if(hang){
 vel.set(0,Math.max(-5,Math.min(5,(hang.h-.28-pos.y)*15)),0)
 if(jumpBuffer>0){jumpBuffer=0;pos.set(hang.x,hang.h+.96,hang.z);vel.y=1.6;hang=null;lock=true}
 }else if(jumpBuffer>0&&grace>0&&grounded&&speed>.4&&moves.vault(dx/speed,dz/speed)){
   jumpBuffer=grace=0;extraJump=true
 }else if(jumpBuffer>0&&grace>0){jumpBuffer=0;sound("swish",.23,1.35,player.pan);vel.y=bay&&player.profile.equipped('springs')?10.9:10.4;grace=0;extraJump=true}
 else if(jumpBuffer>0&&extraJump&&!player.holder&&!player.captive&&!player.stagger){
   jumpBuffer=0;extraJump=false;flip=.56;player.doubleLanding=true
   flipYaw=speed>.12?Math.atan2(dx,dz):face
   flipTwist=x<0?-1:1
   face=flipYaw
   core.quaternion.setFromAxisAngle(V(0,1,0),face)
   vel.y=10.7
   if(speed>.12){vel.x=Math.sin(face)*8.4;vel.z=Math.cos(face)*8.4}
   sound('swish',.56,.86,player.pan);sound('pop',.082,1.65,player.pan)
   fxPool.burst({x:pos.x,y:pos.y-.62,z:pos.z},'wind',1.45)
 }
 
 }
 if(!limp&&!rising)moves.drive()
 const useTool=toss&&toolReady(player)
 let thrown=new Set()
 for(let l of limbs){
 let {b,side,arm}=l,reach=arm&&(!!hang?.b||(side>0?left:right)&&!limp&&!lock)
 l.reach=reach
 if(!reach||toss){
 if(l.item&&toss)thrown.add(l.item)
 drop(l)
 }else if(!l.item&&!hang){
 // Close the second hand on the same load, even if a different
 // prop is closer to that wrist in a crowded stack.
 const partner=lift&&limbs.find(o=>o.item)?.item
 let closest,reachLimit=partner?1.86:1.55
 for(const {b:item} of activeProps){
   if(item.teamLoad||item.loadedBy||partner&&item!==partner)continue
   const distance=item.position.distanceTo(b.position)
   if(distance>=reachLimit||item.position.vsub(pos).dot(V(fx,0,fz))<=-.22)continue
   if(!clearReach(player,item.position,item))continue
   closest=item;reachLimit=distance
 }
 if(closest){
 l.item=closest
 // The velocity servo moves cargo. A second drive through hand joints
 // would feed its lift back into the carrier and defeat gravity.
 closest.collisionFilterMask&=~bit
 }}
 if(limp)continue
 let swing=rising?0:grounded?Math.sin(phase)*Math.min(1,speed)*.54:.24
 let target=new C.Quaternion().setFromEuler(reach?(hang?-2.54:lift?-2.15:-1.22):(arm?1:-1)*side*swing,0,arm?side*(reach?.04:.24):0)
 let diff=core.quaternion.mult(target).mult(b.quaternion.inverse())
 let k=(diff.w<0?-1:1)*(reach?33:22)
 for(let a of ['x','y','z'])b.angularVelocity[a]+=(diff[a]*k-b.angularVelocity[a])*.36
 }
 for(let o of new Set(limbs.map(l=>l.item).filter(Boolean))){
 let double=limbs.filter(l=>l.item===o).length===2
 const reach=o.mass>=1?1.13:.94
 let target=V(pos.x+fx*reach,pos.y+(lift?.66:-.14),pos.z+fz*reach)
 if(o.position.distanceTo(pos)>2.7||!clearReach(player,o.position,o)){limbs.filter(l=>l.item===o).forEach(drop);continue}
 let pull=target.vsub(o.position);pull.scale(double?16:11,pull)
 if(pull.length()>12)pull.scale(12/pull.length(),pull)
 pull.vadd(vel,pull);pull.y+=.85
 for(let a of ["x","z"])vel[a]-=(pull[a]-o.velocity[a])*.19*o.mass/core.mass
 o.velocity.lerp(pull,.19,o.velocity)
 }
 for(let o of thrown){lock=true;if(fighters().some(p=>p!==player&&p.limbs.some(l=>l.item===o)))continue;const heavy=o.mass>=1
 const boost=player.power||0,power=((heavy?13:11.6)+boost*10)*(bay&&player.profile.equipped('gloves')?1.15:1)
 o.velocity.set(fx*power+vel.x,(heavy?3.7:7.3)+boost*2.7,fz*power+vel.z)
 if(boost>.18)player.launchFx(boost)
 if(heavy||boost)o.angularVelocity.set(fz*3,1+player.spin*boost,-fx*3)}
 if(toolReady(player)){
   if(player.tool==='builder'&&useTool)bay.build.use(player)
   gear.step(player,player.tool,!!useTool,grounded,dx,dz,yaw,pitch,step)
   if(player.tool==='winch')winch.step(player,useTool,yaw,bay.cars,activeProps,step)
   else winch.clear(player)
 }else clearTools(player)
 jump=toss=false

 // Start deflecting before the lower head can support the upper feet.
 if(!player.holder&&!player.captive&&!limp&&!rising&&!hang){
   for(const q of fighters()){
     if(q===player||q.out||q.holder||q.disabled)continue
     const dy=pos.y-q.pos.y
     if(dy<.56||dy>2.58)continue
     const dx=pos.x-q.pos.x,dz=pos.z-q.pos.z,d=Math.hypot(dx,dz)
     if(d>=.96)continue
     const nx=d>.06?dx/d:slot<q.slot?-1:1,nz=d>.06?dz/d:0
     const outward=Math.max(0,Math.min(5,(.96-d)*18)-(vel.x-q.core.velocity.x)*nx-(vel.z-q.core.velocity.z)*nz)
     vel.x+=nx*outward;vel.z+=nz*outward
   }
 }
 px=pos.x;pz=pos.z;fall=vel.y
}
function finish(){
 if(player.car||player.attraction||player.swim)return
 // Layer 1 is the environment and loose cargo. Each actor has its own bit.
 grounded=aboard=false
 let support,climbSpeed=0,cloudWarning=false
 for(const c of world.contacts){
   if(player.dashTime&&Math.abs(c.ni.y)<.6){
     const dir=c.bi===core?1:c.bj===core?-1:0
     if(dir*(c.ni.x*dashX+c.ni.z*dashZ)>.48)player.dashTime=0
   }
   const below=c.ni.y<-.6&&(c.bi===core||doll.touches(c.bi))?c.bj:
     c.ni.y>.6&&(c.bj===core||doll.touches(c.bj))?c.bi:null
   if(!below)continue
   if(below.collisionFilterGroup===1){
     grounded=true;support=below
     if(below.cloud&&match?.preset&&standOnCloud(below.piece.floor))cloudWarning=true
     if(below===bay?.hull)aboard=true
     // Running up a grade gives an upright body vertical speed even
     // with both feet planted. Measure lift relative to that grade.
     climbSpeed=below.terrain?-(vel.x*c.ni.x+vel.z*c.ni.z)/c.ni.y:0
     continue
   }
   if(player.holder||player.captive||limp||rising)continue
   const other=fighters().find(q=>q.core.collisionFilterGroup===below.collisionFilterGroup)
   if(!other||pos.y-other.pos.y<.45)continue
   // Slide off even on a perfectly centered landing, without giving a bounce.
   const dx=pos.x-other.pos.x,dz=pos.z-other.pos.z,d=Math.hypot(dx,dz)
   const nx=d>.06?dx/d:slot<other.slot?-1:1,nz=d>.06?dz/d:0
   const slide=Math.max(0,4.8-vel.x*nx-vel.z*nz)
   vel.x+=nx*slide;vel.z+=nz*slide
   if(fall<=0)vel.y=Math.min(0,vel.y)
   grace=0
 }
 moves.footing(support)
 const settled=grounded&&vel.y-climbSpeed<1
 if(settled&&!hang&&!limp&&!rising)usedLedge=false
 if(climbSpeed)fall-=climbSpeed
 moves.land(grounded,fall,extraJump||player.doubleLanding)
 if(settled){flip=0;extraJump=false}
 const old=phase
 const deckTravel=aboard?bay.hull.velocity.x*step:0
 phase=gait.advance(Math.hypot(pos.x-px-deckTravel,pos.z-pz),step,grounded&&!limp&&!rising,fall,face,rising)
 const pan=player.pan
 if(grounded&&fall< -3.2){
   fxPool.burst({x:pos.x,y:pos.y-.83,z:pos.z},'land',Math.min(1.2,-fall*.12))
   sound('hit',Math.min(.8,-fall*.062),.82,pan)
   sound('step',.37,.78,pan)
 }else if(grounded&&!limp&&!rising&&Math.floor(old/Math.PI)!==Math.floor(phase/Math.PI)){
   const speed=Math.hypot(vel.x,vel.z)
   if(speed>.4)sound(phase<Math.PI?'step':'step2',.13+.023*speed,.92+speed*.034,pan)
 }
 if(player.attack?.finisher&&!previousFinisher)sound('hit',.61,.62,pan)
 if(player.attack&&player.attack!==previousSwing)sound('swish',.46,player.attack.kind==='kick'?.78:1.26,pan)
 if(player.flash>previousFlash){
   sound('hit',.83,limp?.76:1.04,pan)
   fxPool.burst({x:pos.x,y:pos.y+.25,z:pos.z},'hit')
 }
 previousFinisher=!!player.attack?.finisher;previousFlash=player.flash;previousSwing=player.attack
 const grip=!!(player.captive||limbs.some(l=>l.item)||hang)
 if(grip!==previousGrip)sound('pop',.085,grip?1:.64,pan)
 if(grip&&player.lift&&!previousLift)sound('swish',.3,.67,pan)
 previousGrip=grip;previousLift=grip&&player.lift
 grace=settled?.128:grace-step
 if(grounded&&!limp&&!rising&&fall< -9.2&&!player.doubleLanding)limp=Math.min(1.2,.36+(-fall-9.2)*.14)

 if(settled)player.doubleLanding=false
 carryView+=((player.captive&&player.lift?1:player.holder?.lift?-1:0)-carryView)*.115
 if(pos.y<-.55&&!waterEntry&&!bay?.downtown.underground(pos.x,pos.z,pos.y)&&(!bay||vel.y<=0)){
   fxPool.burst(pos,'splash');sound('water',.84,.9,pan)
   if(bay?.seaLife.enter(player)){
     unlink(player);player.releaseProps();bay.haul.release(player);bay.work.leave(player);moves.reset()
     upright(true);rising=limp=flip=jumpBuffer=grace=0;player.attack=null
     return
   }
   waterEntry=pos.clone();splashTime=.76
 }
 if(waterEntry&&!match){
   splashTime-=step
   if(splashTime<=0)spawn()
 }
 let held=limbs.some(l=>l.item)
 let msg=timer>0?notice:pinned?'Low ceiling · Move to crawl':limp?'Down':rising?'Getting up…':hang?'Space  ·  Pull up':held?'Both grips lift · T  Throw':edge?'Hold Q or E to hang':activeProps.some(o=>o.b.position.distanceTo(pos)<1.7)?'Hold Q or E to grab':''
 if(input.mode==='touch'&&slot===0)msg=msg.replace('Space','Jump').replace('Both grips lift · T  Throw','Both grips lift · Throw').replace('Hold Q or E','Tap a grip')
 if(player.controller!==null)msg=msg.replace('Space','A').replace('T  Throw','X  Throw').replace('Q or E','LT or RT')

 if(player.arrows)msg=msg.replace('Space','Enter').replace('T  Throw','K  Throw').replace('Q or E','J or L')
 if(player.flash)msg='Hit!'
 else if(player.holder)msg='Tap jump to escape · '+player.escape+'/3'
 else if(player.ride)msg='Hanging on · Jump to release'
 else if(player.climbing)msg='Climb or sidestep · Jump to kick off'
 else if(player.motion)msg=({slide:'Slide',roll:'Roll',vault:'Vault'})[player.motion.type]
 else if(player.moving)msg='Team carry · Stay together'
 else if(player.captive&&fighters().filter(p=>p.captive===player.captive).length>1)msg='Team carry · Lift together'
 else if(player.captive&&player.lift)msg=player.controller!==null?'X · Throw':player.arrows?'K · Throw':input.mode==='touch'?'Tap Throw':'T · Throw'
 else if(player.gripPart)msg=(player.left?'Upper grip':'Foot grip')+' · Shove to toss'
 else if(player.captive)msg='Both grips to lift · Shove to toss'
 else if(player.labelTime)msg=player.chainLabel
 else if(!held&&player.grabWait>0)msg='Grab in '+player.grabWait.toFixed(1)+'s'
 else if(!held&&player.protection>0)msg='Grip safe · '+player.protection.toFixed(1)+'s'
 if(player.controller!==null&&player.canSpin&&!player.disabled&&!player.flash&&(held||player.lift))
   msg='D-pad ←/→ Spin · X Throw'
 if(player.power>.2&&(held||player.captive))msg=player.power>.9?'Power throw ready!':'Spin  '+Math.round(player.power*100)+'%'
 if(timer<=0&&player.weapon&&!player.fishing&&!player.moving&&!player.disabled&&!held&&!player.captive&&!player.holder&&!player.flash){
   const key=player.controller!==null?'X':player.arrows?'K':input.mode==='touch'?'Tap':'T'
   msg=player.weapon.toy.name+' ×'+player.weapon.ammo+' · '+(key==='Tap'?'Tap Use':'Press '+key)
 }
 if(hang?.b||edge?.b){
   const pad=player.controller!==null,touch=input.mode==='touch'&&slot===0
   const grip=pad?'LT or RT':touch?'a grip':player.arrows?'J or L':'Q or E'
   const jump=pad?'A':touch?'Jump':player.arrows?'Enter':'Space'
   msg=hang?hang.pull?'Pulling up':jump+' · Pull up':'Hold '+grip+' to hang'
 }
 if(toolReady(player)&&timer<=0&&!player.flash&&(!msg||winch.active(player)||gear.active(player))){
   const key=player.controller!==null?'X':player.arrows?'K':input.mode==='touch'?'Tap':'T'
   msg=key+' · '+toolLabel(player)
 }
 if(player.guard>0)msg='Melee guard · '+player.guard.toFixed(1)+'s'
 if(cloudWarning)msg='Cloud fading · Jump!'
 player.hint=player.haul?.hint||msg
}
function pose(){
 emote()
 resetPoseTransform()
 const roll=player.motion?.type==='roll'?player.motion:null
 const t=roll?roll.t:1-flip/.56
 player.tuck=(roll||flip)&&!doll.live?Math.sin(t*Math.PI):0
 gait.pose(pos,core.quaternion,doll.live,hang,vel.y,player,rising/.44,prone)
 if(player.car)bay.cars.seat(player)
 if(player.tuck){
   const eased=t*t*(3-2*t)
   const angle=roll?roll.angle:flipYaw
   scene.quaternion.setFromEuler(new T.Euler(Math.PI*2*eased,angle,(roll?.14:.48*flipTwist)*player.tuck,'YXZ'))
   scene.rotateY(-angle)
   const pivot=new T.Vector3(pos.x,pos.y+.13,pos.z)
   scene.position.copy(pivot).sub(pivot.clone().applyQuaternion(scene.quaternion))
   if(roll)scene.position.y-=.11*player.tuck
 }

}
function view(){
 if(player.firstPerson)return cameraView(camera,player)
 if(match?.local?.view)return match.local.view(player,camera,yaw,pitch,zoom)
 pitch=Math.min(1.18,Math.max(.02,pitch))
 const below=bay?.downtown.underground(pos.x,pos.z,pos.y)
 let aim=new T.Vector3(pos.x,below?pos.y+.41:Math.max(.6,pos.y+.41),pos.z)
 if(player.swim&&pos.y< -1.6){
   aim.y=pos.y+.13
   const d=Math.min(5.2,zoom)
   camera.position.set(pos.x+Math.sin(yaw)*d,Math.min(-1.3,pos.y+Math.sin(pitch)*d),pos.z+Math.cos(yaw)*d)
   camera.lookAt(aim)
   return
 }
 if(match){aim.x-=T.MathUtils.clamp(aim.x*.38,-1.7,1.7);aim.z-=T.MathUtils.clamp(aim.z*.38,-1.7,1.7);aim.y-=.32}
 aim.y+=carryView*.8+hookView+(match?.local?.lift||0)
 if(waterEntry)aim.set(waterEntry.x,.34,waterEntry.z)
 else if(bay&&!below)follow.offset(aim,bay,yaw)
 // At punching range the player's head can hide the entire target.
 // Lift the boom for boxing without changing the saved look direction.
 const tilt=pitch+ringLift*Math.min(1,pitch/.34,(1.4-pitch)/.66)
 let dir=new T.Vector3(Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt))
 let dist=(zoom+Math.abs(carryView)*1.3+follow.extra)*Math.min(1.48,Math.max(1,.79/camera.aspect))
 for(let {x,z,w,h,d,part} of match||bay?[]:ledges){
 if(!part.hp)continue
 let hit=new T.Ray(aim,dir).intersectBox(new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2)),new T.Vector3())
 if(hit)dist=Math.min(dist,Math.max(1.1,hit.distanceTo(aim)-.2))
 }
 if(bay){
   // Lift the camera if a facade is too close behind the player. Aim ahead
   // slightly from above so the player can still see where they are going.
   const available=bay.cameraDistance(aim,dir,dist)
   if(below)dist=Math.min(available,dist,2.4)
   else if(available<4.3){
     const wanted=Math.min(dist,4.3+Math.min(2.6,4.3-available))
     let best=available
     const above=new T.Vector3()
     for(let angle=tilt+.13;angle<1.57;angle+=.13){
       above.set(Math.sin(yaw)*Math.cos(angle),Math.sin(angle),Math.cos(yaw)*Math.cos(angle))
       const room=bay.cameraDistance(aim,above,wanted)
       if(room>best){best=room;dir.copy(above)}
       if(best>=wanted)break
     }
     dist=best
   }else dist=available
   dist=follow.limit(dist)
 }
 camera.position.copy(aim).addScaledVector(dir,dist)
 if(bay){
   const ahead=Math.max(0,dir.y-Math.sin(tilt))*dist*.36
   aim.x-=Math.sin(yaw)*ahead;aim.z-=Math.cos(yaw)*ahead
 }
 camera.lookAt(aim)

}
return player
}
let match=null,activeProps=props.slice(),bay=null,neighborhood
const arenas=createArenas({world,scene,group,body,box,cyl,egg})
const rigs=[]
batchArena(scene,surface,horizon,pier,arenas,rigs)
const fxPool=effects(scene)
const wreck=demolition(scene,world,fxPool)
const gear=makeGear({scene,world,fx:fxPool,announce})
const winch=makeWinch({scene,world,announce})
function clearTools(p){gear.clear(p);winch.clear(p)}
function toolReady(p){
 return bay&&p.tool&&!bay.boxing.has(p)&&!p.citizen&&!p.disabled&&!p.holder&&!p.haul&&!p.moving&&!p.fishing&&!p.weapon&&!p.captive&&!p.limbs.some(l=>l.item)
}
function toolLabel(p){return p.tool==='builder'?bay.build.label(p):p.tool==='winch'?winch.label(p):gear.label(p,p.tool)}
const drops=crateDrops(scene,world,props,wreck.prepareCrate)
const party=partyGames({scene,world,group,egg,cyl,arenas,wreck,fx:fxPool,knockOut})
const weapons=createWeapons({scene,world,group,box,cyl,egg,fx:fxPool,wreck,party})
const powerButtons=[document.querySelector('[data-action="PowerDown"]'),document.querySelector('[data-action="PowerUp"]')]
const gripButton=document.querySelector('[data-action="KeyQ"]')
const driftButton=document.querySelector('[data-action="Drift"]')
const jumpButton=document.querySelector('[data-action="Space"]')
const useButton=document.querySelector('[data-action="KeyT"]')
registerCourts(arenas,{box,group,egg,cyl})
const titles=arenas.maps.map(m=>m.name)
const previewArena=setupPicker(arenas,renderer,msg=>keyboard.hint(msg))
// Shared jobs pay once at the completion event, never from a displayed
// score, so restarting an area or joining later can't replay a payout.
function award(team,amount,job){
 return team.map(p=>p.profile.earn(amount,job))
}
function setMap(id){
 clearTools()
 if(pier.visible)dock.reset()
 if(bay){bay.history.write();bay.mount(false)}
 bay=null
 const practice=id===0
 horizon.visible=id!==-1&&!['carts','trucks','robbery'].includes(id)
 surface.visible=id!=='robbery'
 pier.visible=practice
 for(const b of pierBodies){
   if(practice&&!b.world)world.addBody(b)
   if(!practice&&b.world)world.removeBody(b)
 }
 resetBattleClouds(arenas.layout?.clouds)
 party.clear();wreck.reset(match?.preset);drops.reset()
 arenas.use(id)
 activeProps=practice?props.slice():arenas.current?.stock?props.filter(o=>o.b.mass>=1):[]
 for(const o of props){
   o.g.visible=activeProps.includes(o);o.b.cooldown=0;o.bumpWait=0
   if(!practice)delete o.b.piece
   if(arenas.current?.stock&&o.g.visible){
     wreck.prepareCrate(o);world.addBody(o.b)
     const [x,z]=[[-3,0],[3,0],[0,3]][activeProps.indexOf(o)]
     players[0].place(o.b,x,1,z)
   }
 }
 if(id===-1){
   bay=neighborhood??=createBay({scene,surface,world,normal,body,group,box,egg,cyl,mesh,props,award,profiles,wreck,getProps:()=>activeProps})
   bay.mount(true)
 }
 document.body.classList.toggle('bay',!!bay)
 document.querySelector('header small').textContent=bay?'Open World':games[id]?.name||titles[id]
 document.body.classList.toggle('competition',!!games[id]||id>0)
}
function restore(p){
 if(p.out){p.out=false;p.attach()}
}
const battles=battleKit({scene,world,arenas,party,weapons,fx:fxPool})
const cpuPool=[]
function fighters(){
 return match?.bots.length?players.concat(match.bots):players
}
function fighterName(p){return p.cpu?'CPU '+(p.slot+1):p.profile.label}
function battleScores(){
 const order=fighters().slice().sort((a,b)=>a.slot-b.slot)
 const chip=(text,color,score)=>'<strong style="background:'+color+';color:'+inkOn(color)+'">'+text.replaceAll('&','&amp;').replaceAll('<','&lt;')+' <b>'+score+'</b></strong>'
 if(match.local)return match.local.scores(chip)
 const sides=match.teams?[1,2].map(team=>{
   const slots=order.filter(p=>p.team===team).map(p=>fighterName(p)).join(' + ')
   return chip(slots,team===1?'#ca3942':'#166cb3',match.teamPoints[team])
 }):order.map(p=>chip(fighterName(p),p.color,match.points[p.slot]))
 return '<span>First to '+match.goal+'</span>'+sides.join('')
}
function releaseBot(index){
 const p=match.bots.find(p=>p.slot===index)
 if(!p)return
 unlink(p)
 if(!p.out)p.detach()
 p.team=0;p.out=false;p.cpu=null
 match.bots.splice(match.bots.indexOf(p),1)
 match.points[index]=0
}
function closeBattle(){
 $('cupResult').hidden=true
 if(!match)return
 match.local?.close?.()
 for(const p of match.roster)p.team=0
 for(const p of match.bots.slice())releaseBot(p.slot)
 battles.clear()
}
function beginRound(){
 // Keep the human roster separate from the fighters sharing the arena.
 // Plugging in a controller can reclaim a CPU slot between any two ticks.
 match.local?.close?.()
 for(const p of match.roster||[])p.team=0
 battles.clear()
 match.roster=players.slice()
 const local=games[match.mode]
 match.id=local?match.mode:nextArena(match,titles.length-1,arenas.firstNew)
 match.time=0;match.delay=0;match.round++
 setMap(match.id)
 const count=local?botCount(match,players.length):Math.min(4-players.length,match.teams?4:match.cpu)
 while(match.bots.length>count)releaseBot(match.bots.at(-1).slot)
 while(match.bots.length<count){
   const slot=['survival','zombies'].includes(match.mode)?4+match.bots.length:profiles.findIndex((_,i)=>!fighters().some(p=>p.slot===i))
   const p=cpuPool[slot]??=createPlayer(slot%4,true,slot)
   p.slot=slot
   p.attach();match.bots.push(p)
 }
 party.start(match.mode)
 if(party.current.shooting){
   match.views??=new Map()
   for(const p of players)if(!match.views.has(p))match.views.set(p,true)
 }
 primary.clear()
 const roster=fighters()
 if(local){
   weapons.reset([],roster,null,'off')
   match.local=localGames({m:match,arena:arenas,world,roster,knockOut,restore,fx:fxPool,dt:step,
     name:fighterName,wreck,physics:localPhysics,party,keyboard,
     actionKey:p=>p.controller!==null?'X':p.arrows?'K':primary.mode==='touch'?'Tap':'T'})
   if(local.team||['survival','giant','zombies'].includes(match.mode))battles.reset(match,roster)
   return
 }
 const starts=arenas.starts(roster.length)
 roster.forEach((p,i)=>{
   restore(p);p.spawn(starts[i])
   if(match.bots.includes(p))p.cpu={yaw:Math.atan2(starts[i].x,starts[i].z)}
   p.team=match.teams?(p.slot===0||p.slot===match.teams?1:2):0
   p.request=null;p.hint=''
 })
 weapons.reset(arenas.tiles,roster,null,party.current.shooting?'off':match.gear,match.preset)
 battles.reset(match,roster)
 $('result').textContent=titles[match.id]+' · '+(match.preset==='mayhem'?'Mayhem':'Standard')+' · Round '+match.round
}
function startMatch(cup=null){
 closeBattle()
 const choice=cup?cup.rules():localChoice(),options=choice||battles.settings()
 if(!cup&&choice)cup=makeCup(choice)
 if(!choice&&players.length===1&&!options.cpu&&!options.teams)join(null,true)
 match={...options,cup,bots:[],teamPoints:[0,0,0],mode:choice?.mode||$('rules').value,level:+$('level').value,
   goal:+$('goal').value,limit:choice?choice.limit:+$('limit').value,round:0,points:[0,0,0,0]}
 score=timer=0
 beginRound()
}
function freePlay(id=0){
 closeBattle()
 match=null;setMap(id);$('result').textContent=''
 players.forEach(restore);score=0;rebuild(false,true)
}
function knockOut(p){
 const {controller,arrows}=p
 unlink(p);p.detach()
 Object.assign(p,{controller,arrows,out:true,hint:'Out'})
}
function propHit(b,p){
 wreck.hit(b,p.attack.kind==='kick'?2:1,b.position,p.pan)
 fxPool.burst(b.position,'hit',.75)
 sound(b.mass>=1?'crate':'bounce',.55,1,p.pan)
}
function localPhysics(active,strike,hit,broken,noCombat){
 if(!noCombat)resolve(active,step,[],null,strike,hit)
 const feedback=contactFeedback(world,active,[],step,sound)
 world.step(step);feedback()
 for(const p of active)p.finish()
 wreck.flush([],active,broken)
}
function matchTick(){
 const m=match
 if(!m.local&&players.length<2&&!m.cpu&&!m.teams){freePlay();return}
 if(m.cup&&m.winner)return
 if(players.length!==m.roster.length||players.some((p,i)=>m.roster[i]!==p)){
   if(m.winner)startMatch()
   else beginRound()
   return
 }
 if(m.winner)return
 if(m.delay>0){m.delay-=step;if(m.delay<=0)beginRound();return}
 m.time+=step
 if(m.local){
   m.local.tick()
   if(games[m.mode].team||['survival','giant','zombies'].includes(m.mode))battles.after(m,fighters().filter(p=>!p.out))
   return
 }
 if(m.time>1.3)$('result').textContent=''
 arenas.step(m.time)
 const active=fighters().filter(p=>!p.out)
 const zones=arenas.current.drops
 if(zones)drops.update(m.time,zones,activeProps,active)
 battles.prepare(m,active,step)
 active.forEach(p=>p.prepare())
 weapons.tick(step,active)
 resolve(active,step,activeProps,propHit,wreck.strike,party.steal)
 const impacts=contactFeedback(world,active,activeProps,step,sound,wreck)
 stepWithProps(world,step,activeProps,active)
 impacts()
 if(zones)drops.finish(activeProps,active,fxPool)
 else for(const [index,{b}] of activeProps.entries())if(b.position.y<-1.2){
   fxPool.burst(b.position,'splash',.67);sound('water',.44,1.12)
   players[0].place(b,(index-1)*3,2,index===1?3:0)
 }
 active.forEach(p=>{p.finish();arenas.interact(p,fxPool,sound,m.time)})
 arenaContacts(world,active,step,fxPool,sound)
 stepBattleClouds(arenas.layout.clouds,world,step)
 for(const p of active)if(p.crushed||p.pos.y< -1.45)knockOut(p)
 const champion=party.step(active.filter(p=>!p.out),activeProps,m.time,step)
 wreck.flush(activeProps,active)
 const roster=fighters(),survivors=roster.filter(p=>!p.out)
 battles.after(m,survivors)
 const remaining=m.teams?new Set(survivors.map(p=>p.team)).size:survivors.length
 if(!champion&&remaining>1&&(!m.limit||m.time<m.limit))return
 const win=champion||(remaining===1?survivors[0]:null)
 m.delay=2.35
 let result='Draw · No point'
 if(win){
   const winners=m.teams?roster.filter(p=>p.team===win.team):[win]
   const number=m.teams?++m.teamPoints[win.team]:m.points[win.slot]+1
   for(const p of winners)m.points[p.slot]=number
   const name=m.teams?(win.team===1?'Red team':'Blue team'):fighterName(win)
   sound('bell',.24)
   result=name+' takes the round!'
   if(number>=m.goal){
     m.winner=win
     for(const p of winners)if(!p.cpu)p.profile.record('win')
     result=name+' wins the match!\nStart or R for a rematch'
   }
 }
 $('result').textContent=result
}
initSound()
const stage=scene
const viewMarks=viewHUD(()=>{if(!paused)players[0]?.toggleView()})
const primary=controls({canvas,firstPerson:()=>!paused&&players[0]?.firstPerson&&!players[0].out,armed:()=>!!players[0]?.weapon||!!party.current?.shooting,look:(x,y)=>{if(!paused)players[0].look(x,y)},action:k=>players[0].action(k),cancelUse:()=>players[0].cancelUse()})
function join(id=null,arrows=false){
 const index=profiles.findIndex((_,i)=>(!arrows||i!==0)&&!players.some(p=>p.slot===i))
 if(index<0)return
 if(match)releaseBot(index)
 const p=pool[index]??=createPlayer(index)
 p.running=false;p.attach();p.controller=id;p.arrows=arrows
 players.push(p)
 return p
}
join()
function leave(p){
 bay?.boxing.leave(p)
 bay?.maritime.leave(p)
 bay?.law.leave(p)
 bay?.transit.leave(p);bay?.west.leave(p);bay?.haul.release(p);p.swim=null
 bay?.work.leave(p)
 if(p.car&&players.length===1)p.spawn()
 else bay?.cars.release(p)
 if(menu.shopper===p)menu.show('')
 p.running=false
 restore(p);if(match)match.points[p.slot]=0
 unlink(p)
 if(players.length===1){
   p.controller=null;p.arrows=false;p.clear();keyboardActive=false
   if(p.slot){p.detach();players.pop();join()}
   else p.releaseProps()
   return
 }
 p.detach();players.splice(players.indexOf(p),1)
}
function reset(){
 if(match){
   const {cup,winner}=match
   if(cup&&(!winner||cup.advance()))startMatch(cup)
   else startMatch()
   return
 }
 score=0
 rebuild(false)
}
function rebuild(keep,resume=false){
 if(match)return
 primary.clear();timer=0;wreck.reset()
 const site=bay?.site||dock
 site.reset()
 activeProps=(bay?.cargo||props).slice()
 for(const p of players)p.spawn()
 for(const o of activeProps)o.bumpWait=o.b.cooldown=0
 if(bay){
   bay.reset(players[0].place,keep)
   if(resume)bay.resume(players)
   else bay.history.write()
 }
 else for(const {b,x,z} of props)players[0].place(b,x,.56,z)
 const pads=bay?[[4,18],[-16,4],[-4,18],[19,-5],[11,4]]:
   [[-3,1],[7.6,4.5],[-7.6,4.5],[5,-4,2],[-5,-6,3]]
 weapons.reset([],players,pads.map(([x,z,y=0])=>({
   x,y,z,support:y?ledges.find(l=>l.x===x&&l.z===z).part:site.at(x,z)
 })))
 if(keep)announce('Area rebuilt · Score kept')
}
function pauseGame(value){
 if(value)primary.releaseLook()
 primary.clear();quiet(value);paused=value;keys.clear()
 players.forEach(p=>{p.clear();p.request=null})
}
const mascot=players[0].greeting()
let drawTitle
function applyLook(slot){
 bay?.homes.sync()
 if(bay&&pool[slot]?.car)bay.cars.paint(pool[slot],pool[slot].car.kind)
 for(const p of [pool[slot],cpuPool[slot]])if(p)costumes.dress(p.scene,slot,profiles[slot].look)
 if(slot===0){costumes.dress(mascot,slot,profiles[slot].look);menu.redraw()}
}
const keyboard=makeKeyboard()
const wardrobe=makeWardrobe(renderer,mascot,costumes,profiles,applyLook,keyboard)
const trophies=makeTrophies(profiles)
const saves=makeSaves(profiles,applyLook)
const career=makeCareer({profiles,getBay:()=>bay,getPlayers:()=>players,applyLook})
const menu=makeMenu({announce,getBay:()=>bay,getPlayers:()=>players,career,renderer,wardrobe,trophies,keyboard,saves,previewArena,pause:pauseGame,rebuild:()=>rebuild(true),recall:recallParcel,toggleArrows,map:(canvas,action)=>{
 const {jobs,recycle,work}=bay
 if(action)bay.selectJob(action)
 $('storeRoute').textContent=bay.shop.open?'Bay Threads · East of the parcel start':'Shop closed · Rebuild area'
 $('route').textContent=bay.map(canvas,players)
 $('radioStatus').textContent=bay.events.status(bay.time)
 const busy=!!(bay.bank.active||bay.truck.active)
 $('showHeists').disabled=!!bay.shifts.active
 $('openCareers').textContent=bay.shifts.active?'On duty •':'Careers'
 $('pickWork').disabled=$('skipJob').disabled=$('toggleJob').disabled=busy||!!bay.shifts.active
 $('showHeists').textContent=busy?'Heist •':'Heists'
 const base=(id,amount)=>payRange(players.map(p=>amount+p.profile.bonus(id)))+' coins'
 $('parcelPay').textContent='Parcel delivery · '+base('delivery',25)
 $('recyclePay').textContent='Recycling · '+base('recycle',30)
 $('express').textContent=bay.express?'Express · +10 coins within '+bay.express+'s':'Release in the turquoise ring.'
 $('scrapCount').textContent=recycle.stock+' / 3'
 $('scrapTip').textContent='Take three green nuts to '+recycle.stop+'.'
 $('pickWork').textContent=work.active?'Contracts · '+work.active.name+' →':work.offer?'New call · '+work.offer.name+' →':'Contracts · 14 jobs →'
 $('jobArea').textContent=jobs.district
 $('jobIcon').dataset.id=jobs.offer.id
 $('jobTitle').textContent=jobs.offer.name
 $('pay').textContent=jobs.pay(players)+' coins'
 $('brief').textContent=jobs.offer.tip
 $('jobStats').textContent=(work.active?'On hold for '+work.active.name:jobs.active?jobs.task:'On hold')+'  ·  '+jobs.done+(jobs.done===1?' job done':' jobs done')
 $('toggleJob').textContent=jobs.active?'Pause jobs':'Resume jobs'
},enter(mode){
 if(mode==='match')startMatch()
 else{
   freePlay(mode==='world'?-1:0)
   if(bay)announce('Map → Travel · City districts & Bluewater Pier')
 }
}})
window.addEventListener('resize',menu.redraw)
window.addEventListener('pagehide',()=>bay?.history.write())
document.addEventListener('visibilitychange',()=>{if(document.hidden)bay?.history.write()})
$('cupNext').onclick=$('reset').onclick=reset

function jobPilot(p){
 return !!(p.car?.airborne&&p.car.driver===p&&p.car.job)
}
// Only the player who pressed the button may use their nearest action.
function interaction(p){
 if(!p||!bay||menu.open())return
 const bout=bay.boxing.interaction(p,players)
 if(bout)return {...bout,kind:'work'}
 const sea=bay.maritime.interaction(p,fxPool,announce)
 if(sea)return {...sea,kind:'work'}
 // A transfer onto a ship also leaves the boat. Everywhere else the
 // occupied seat takes priority over shops, work and roadside prompts.
 if(p.car)return {label:bay.cars.prompt(p),kind:'kart'}
 // At Market the bus queue overlaps the fish stall. Allow the worker
 // to deliver a catch or finish a contract before offering a ride.
 const duty=bay.shifts.interaction(p,fxPool,announce)||
   (bay.work.active&&bay.work.prompt(p,fxPool,announce))
 if(duty)return {...duty,kind:'work'}
 const ride=bay.rail.interaction(p)||bay.transit.interaction(p,fxPool,announce)
 if(ride)return {...ride,kind:'work'}
 const aid=bay.rescue.interaction(p,fxPool,announce)
 if(aid)return {...aid,kind:'work'}
 if(!p.car&&!p.disabled){
   const lid=bay.cars.luggage(p,players,announce)
   if(lid)return {...lid,kind:'work'}
 }
 for(const service of [bay.law,bay.bank,bay.truck]){
   const label=service.prompt(p)
   if(label)return {label,kind:'crime',service}
 }
 if(!p.disabled&&!p.car&&!p.holder&&!p.swim)for(const district of bay.north){
   const action=district.interaction?.(p,fxPool,announce)
   if(action?.requiresPower&&!bay.power.powered())
     return {label:'No power · Check breakers',kind:'work',use:()=>announce('Check the Lifts switch downtown and Mains by Garage')}
   if(action)return {...action,kind:'work'}
 }
 const attraction=bay.haul.prompt(p)||bay.west.prompt(p,fxPool,announce)
 if(attraction)return {...attraction,kind:'work'}
 const work=(!bay.work.active&&bay.work.prompt(p,fxPool,announce))||bay.east.prompt?.(p,fxPool,announce)
 if(work)return {...work,kind:'work'}
 const near=bay.shop.near(p)
 if(near&&bay.shop.open)return {label:'Shop',kind:'shop'}
 const kart=bay.cars.prompt(p)
 if(kart)return {label:kart,kind:'kart'}
 if(!p.disabled&&!p.car&&!p.holder&&!p.swim){
   const host=bay.hosts.interaction(p,fxPool,announce)
   if(host){
     const repair=bay.recycle.stock&&bay.repair.prompt(p)
     return repair?{label:repair,kind:'repair'}:{...host,kind:'work'}
   }
 }
 const door=bay.town.door(p)
 if(door&&(!door.open||p.pos.z<door.z||!bay.homes.near(p)))return {label:door.open?'Close door':'Open door',kind:'door',door}
 if(!p.disabled&&bay.homes.near(p))return {label:'My Bay',kind:'home'}
 if(toolReady(p)&&p.tool==='builder'){
   const edit=bay.build.interaction(p)
   if(edit)return {...edit,kind:'work'}
 }
 const repair=bay.repair.prompt(p)
 if(repair&&(!near||bay.recycle.stock))return {label:repair,kind:'repair'}
 if(near)return {label:'Rebuild to shop',kind:'rebuild'}
 const social=bay.neighbors.interaction(p,fxPool,announce)
 if(social)return {...social,kind:'work'}
}
function visit(p){
 const action=interaction(p)
 if(!action)return false
 if(action.kind==='crime')return action.service.use(p,fxPool,announce)
 if(action.kind==='work')action.use()
 if(action.kind==='door')bay.town.use(action.door)
 if(action.kind==='home')menu.show('My Bay','',null,p.slot)
 if(action.kind==='shop')menu.shop(p)
 if(action.kind==='rebuild')menu.show('Paused')
 if(action.kind==='kart'){
   const boarding=!p.car
   if(bay.cars.use(p)&&boarding&&p.car?.driver===p)p.profile.record('drive')
 }
 if(action.kind==='repair'&&bay.repair.use(p,fxPool,announce))p.profile.record('repair')
 return true
}
const cards=profiles.map((_,i)=>splitHud('slot'+i))
const wanted=profiles.map(()=>{
 const el=document.createElement('div')
 el.className='wanted';el.hidden=true;document.body.append(el)
 return el
})
const shopPrompts=profiles.map((_,slot)=>{
 const button=document.createElement('button')
 button.className='visitShop';button.hidden=true
 button.onclick=()=>visit(players.find(p=>p.slot===slot))
 document.body.append(button)
 return button
})
let keyboardActive=false
function toggleArrows(){
 const second=players.find(p=>p.arrows)
 if(second)leave(second);else join(null,true)
 $('local').blur()
}
$('local').onclick=toggleArrows
let pendingShift=null
onkeydown=e=>{
 if(keyboard.capture(e))return
 if(menu.dressing&&['KeyW','KeyS','KeyA','KeyD','Space'].includes(keyboard.code(e.code)))keyboardActive=true
 if(menu.key(e))return
 let k=keyboard.code(e.code)
 if(k!==e.code)e.preventDefault()
 if(k==='Tab'&&bay){e.preventDefault();if(!e.repeat)menu.show('Harbor map');return}
 if(e.repeat)return
 if(k==='Escape'||k==='KeyH')menu.show(k==='Escape'?'Paused':'Controls')
 else if(!paused){
   if(bay&&(k==='KeyF'||k==='KeyN'))return visit(players.find(p=>k==='KeyN'?p.arrows:p.slot===0))
   if(k==='Digit2')return toggleArrows()
   if(k==='Digit1'||k==='Backslash'){
     e.preventDefault()
     if(k==='Digit1')keyboardActive=true
     return players.find(p=>k==='Backslash'?p.arrows:p.slot===0)?.action('Dash')
   }
   if(k==='KeyB'||k==='Slash'){
     e.preventDefault()
     return (k==='KeyB'?players[0]:players.find(p=>p.arrows))?.toggleView()
   }
   if(['KeyW','KeyS','KeyA','KeyD','Space'].includes(k)&&!players.includes(pool[0])){
     if(players.length===4)return
     join();players.sort((a,b)=>a.slot-b.slot)
   }
   if(k==='ShiftLeft'||k==='ShiftRight'){
     const p=(k==='ShiftRight'&&players.find(p=>p.arrows))||players.find(p=>p.slot===0)
     // While carrying, left Shift is a spin modifier. A tap still toggles.
     if(p&&k==='ShiftLeft'&&(p.captive||p.limbs.some(l=>l.item)))pendingShift=p
     else p?.toggleRun()
   }
   if(k==='KeyA'||k==='KeyD')pendingShift=null
   keys.add(k)
   const attacker=second[k]?players.find(p=>p.arrows):players[0]
   const strike=bindings[k]||second[k]
   if(strike&&attacker&&!(attacker.canSpin&&(strike==='left'||strike==='right')))attacker.request=strike
   if(['Space','KeyT','Enter','KeyK'].includes(k)){
     e.preventDefault()
     if(k==='Enter'||k==='KeyK')players.find(p=>p.arrows)?.action(k==='Enter'?'Space':'KeyT')
     else players[0].action(k)
   }
   if(['KeyW','KeyS','KeyA','KeyD','Space'].includes(k))keyboardActive=true
   if(k==='KeyR')reset()
 }
}
onkeyup=e=>{
 const k=keyboard.code(e.code)
 if(k==='ShiftLeft'){
   if(pendingShift&&keys.has(k)&&!paused)pendingShift.toggleRun()
   pendingShift=null
 }
 keys.delete(k)
}
onblur=()=>{pendingShift=null;keys.clear();for(const p of players)p.cancelUse()}
canvas.onwheel=e=>players[0].wheel(e.deltaY)
$('run').onclick=()=>{if(!paused)players[0].toggleRun();$('run').blur()}
const lastButtons=new Map(),leaving=new Map(),usingAction=new Set()
function poll(now){
 const pads=primary.pads()
 for(const p of [...players])if(p.controller!==null&&!pads[p.controller]?.connected)leave(p)
 for(const i of lastButtons.keys())if(!pads[i]?.connected){lastButtons.delete(i);leaving.delete(i);usingAction.delete(i)}
 pads.forEach((pad,i)=>{
   if(!pad?.connected)return
   if(pad.buttons.some(b=>b.pressed))enable()
   const buttons=pad.buttons.map(b=>b.pressed),sticks=[...stickPair(pad.axes[0],pad.axes[1]),...stickPair(pad.axes[2],pad.axes[3],.16)]
   const prev=lastButtons.get(i)||[]
   lastButtons.set(i,buttons)
   if(!buttons[13])usingAction.delete(i)
   const start=buttons[9]&&!prev[9]
   let p=players.find(p=>p.controller===i)
   if(!buttons[8])leaving.delete(i)
   if(menu.open()&&!(start&&menu.canJoin()&&!p)){
     if(!p&&menu.atHome()&&!paused&&buttons[0]&&!prev[0]&&players[0].controller===null&&!keyboardActive){
       p=players[0];p.controller=i
     }
     if(menu.dressing&&p&&buttons[8]){
       if(!leaving.has(i))leaving.set(i,now)
       if(now-leaving.get(i)>900){leave(p);return}
     }
     if(!menu.shopper||menu.shopper===p)menu.pad(i,buttons,prev,sticks,now)
     if(p)p.syncPad(buttons)
     return
   }
   if(!p){
     if(leaving.has(i))return
     if(!players[0].slot&&players[0].controller===null&&!keyboardActive&&(start||buttons.some(Boolean)||sticks.some(Boolean))){
       p=players[0];p.controller=i
     }else if(start)p=join(i)
     if(!p)return
     if(menu.dressing){p.syncPad(buttons);return}
   }else if(start){if(match?.winner&&!paused)reset();else menu.show('Paused');return}
   if(bay&&buttons[13]&&!prev[13]&&visit(p)){
     usingAction.add(i)
     if(menu.open())return
   }
   if(bay&&buttons[12]&&!prev[12]){menu.show('Harbor map');return}
   if(buttons[8]){
     if(!leaving.has(i))leaving.set(i,now)
     if(now-leaving.get(i)>900){leave(p);return}
   }
   if(buttons[10]&&!prev[10])p.toggleRun()
   // D-pad down is also the ragdoll button away from an interaction.
   p.setPad(usingAction.has(i)?buttons.with(13,false):buttons,sticks)
 })
 if(menu.dressing)wardrobe.sync(players)
 primary.updateMode(players[0].controller!==null)
}
function announce(message){notice=message;timer=2.2}
function recallParcel(){
 if(!bay)return
 if(bay.held)return announce('Let go of the parcel first')
 if(!bay.item.world)activeProps.push(bay.cargo.find(o=>o.b===bay.item))
 bay.recall(players[0].place);announce('Parcel returned to pickup')
}
function tick(){
 fxPool.update(step);wreck.update(step)
 if(match)return matchTick()
 const site=bay?.site||dock
 site.replenish(step,activeProps,players[0].place,bay)
 bay?.seaLife.step(step)
 bay?.rest.before(players)
 bay?.sail(step)
 const before=activeProps.map(o=>o.b.position.z)
 players.forEach(p=>p.prepare())
 bay?.haul.drive()
 const roaming=bay?.boxing.free(players)??players
 weapons.tick(step,roaming)
 if(roaming.length)resolve(roaming,step,activeProps,propHit,wreck.strike)
 bay?.boxing.fight(step,fxPool,announce)
 const impacts=contactFeedback(world,players,activeProps,step,sound,wreck)
 stepWithProps(world,step,activeProps,players)
 bay?.maritime.wrap(players,activeProps)
 impacts()
 players.forEach(p=>p.finish())
 const place=players[0].place
 timer-=step
 activeProps.forEach(({b,x,z},i)=>{
 let p=b.position
 if(!bay&&rim.world&&(before[i]+6)*(p.z+6)<0&&Math.hypot(p.x,p.y-2.55)<1.03&&!players.some(actor=>actor.limbs.some(l=>l.item===b))){
 sound("bell",.18);sound("pop",.1,1.5);score++;timer=2;notice='Through the hoop!  +1'
 }
 if(bay&&b!==bay.item&&bay.seaLife.float(b,fxPool))return
 if(p.y< -1.05&&b!==bay?.item){fxPool.burst(p,'splash',.68);sound('water',.53,1.18,Math.max(-.65,Math.min(.65,p.x/12)));const v=site.safe(x,z,b);place(b,v.x,.66,v.z)}
 })
 wreck.flush(activeProps,players,bay?.broken)
 if(bay){
   bay.cars.update(players,step,fxPool,announce,wreck)
   bay.update(players,step,fxPool,announce,menu.weather)
   bay.rest.after(players)
 }
}
let acc=0,last=performance.now(),lastRoster=''
// The harbor is north-up. XL arena tiles rotate with each camera.
const radars=Array.from({length:4},()=>{
 const el=document.createElement('canvas')
 el.className='radar'
 el.width=el.height=240
 el.style.cssText='position:fixed;pointer-events:none;border-radius:50%;background:#092641ce;border:2px solid #fff9'
 el.hidden=true;document.body.append(el)
 return el
})
function overview(el,p,x,y,w,h){
 const size=Math.round(Math.min(bay?166:124,w*.23,h*.28))
 Object.assign(el.style,{left:(x?x+w-size-10:10)+'px',bottom:y+10+'px',width:size+'px',height:size+'px'})
 const c=el.getContext('2d')
 c.resetTransform();c.clearRect(0,0,240,240)
 if(bay)bay.radar(c,false,p.pos)
 else{
   c.translate(120,120)
   c.rotate(Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10]))
   c.scale(2.75,2.75)
   c.fillStyle='#92cade88'
   for(const {g,w,d} of arenas.tiles)if(g.visible&&g.position.y>-.6)c.fillRect(g.position.x-w/2,g.position.z-d/2,w,d)
   c.fillStyle='#ffffffb0'
   for(const {g} of arenas.layout.clouds)if(g.visible){
     c.beginPath();c.ellipse(g.position.x,g.position.z,2.8,2,0,0,Math.PI*2);c.fill()
   }
   for(const {pad,toy} of weapons.rack)if(pad.visible){
     const {x,z}=pad.position
     c.beginPath();c.moveTo(x,z-2);c.lineTo(x+2,z);c.lineTo(x,z+2);c.lineTo(x-2,z);c.closePath()
     c.fillStyle='#'+toy.color.toString(16).padStart(6,'0');c.fill()
     c.lineWidth=.6;c.strokeStyle='#152847';c.stroke()
   }
   if(party.marker){
     const {x,z}=party.marker
     c.strokeStyle=party.current.mode==='crown'?'#ffde29':'#ff6237'
     c.lineWidth=.85;c.beginPath();c.arc(x,z,3.55,0,Math.PI*2);c.stroke()
   }
   if(drops.target){
     c.fillStyle='#ff473f';c.beginPath();c.arc(drops.target.x,drops.target.z,1.8,0,Math.PI*2);c.fill()
   }
 }
 for(const q of fighters())if(!q.out){
   c.beginPath();c.arc(q.pos.x,q.pos.z,bay?2.8:1.9,0,Math.PI*2)
   c.fillStyle=q.color;c.fill()
   c.lineWidth=q===p?1:.5;c.strokeStyle=q===p?'white':'#152847';c.stroke()
   if(bay&&q===p){
     const dir=new T.Vector3();camera.getWorldDirection(dir)
     c.save();c.translate(q.pos.x,q.pos.z);c.rotate(Math.atan2(dir.x,-dir.z))
     c.beginPath();c.moveTo(0,-8);c.lineTo(-2.6,-4);c.lineTo(2.6,-4);c.fillStyle='white';c.fill();c.restore()
   }
 }
}
function hint(p){
 if(bay?.boxing.has(p)){
   if(p.controller!==null)return 'LB Jab · RB Cross'
   if(!p.arrows&&primary.mode==='touch')return 'Tap Jab or Cross'
   return keyboard.label(p.arrows?'KeyU':'KeyZ')+' Jab · '+keyboard.label(p.arrows?'KeyO':'KeyX')+' Cross'
 }
 const watching=bay?.boxing.watching(p)
 if(watching)return watching
 const msg=p.car&&timer>0?notice:p.hint||(p.dashCooldown>0?'Dash · '+p.dashCooldown.toFixed(1)+'s':'')
 return p.controller===null&&(p.arrows||primary.mode!=='touch')?keyboard.hint(msg):msg
}
let shadowWorld=null,shadowTime=-Infinity
const radarUpdates=new WeakMap()
function frame(now){
 requestAnimationFrame(frame);poll(now)
 if(menu.atHome()){
   tuneResolution(false,0)
   mixMotors([])
   const roster=players.map(p=>[p.slot,p.controller,p.arrows,p.profile.name,p.color].join('/')).join(',')
   if(lastRoster!==roster){menu.roster(players);lastRoster=roster}
   drawTitle??=makeTitle({mascot,props,group,box,egg,cyl,mesh})
   menu.draw(drawTitle);last=now;return
 }
 const elapsed=now-last
 let dt=Math.min(.09,elapsed/1000);last=now
 if(paused)return
 acc+=dt*(match?.local?match.speed||1:1)
 while(acc>=step){tick();acc-=step}
 mixMotors(players,match?.mode==='kart'?match.local.cars:null)
 bay?.pose(players)
 sky.update(bay,menu.daylight,menu.weather,players)
 for(let {g,b} of activeProps){g.position.copy(b.position);g.quaternion.copy(b.quaternion)}

 const actors=fighters()
 actors.forEach(p=>{if(!p.out)p.pose()})
 match?.local?.pose?.()
 gear.pose();winch.pose()
 weapons.pose(actors)
 const first=players[0],label=match?.mode==='dodgeball'?(match.local.hands.get(first)?.ball?'Throw':'Catch'):match?.local?.action||first.car?.actionName|| (toolReady(first)?toolLabel(first):first.weapon&&!first.haul&&!first.captive&&!first.limbs.some(l=>l.item)?'Use':'Throw')
 setHidden(useButton,!!first.car&&(first.car.driver!==first||!first.car.actionName))
 const grip=first.firstPerson&&first.weapon?'Aim':'L grip'
 setText(gripButton,grip)
 const driving=!!first.car,brake=match?.mode==='pirates'?'Anchor':driving||['kart','carts','derby','trucks'].includes(match?.mode)?'Brake':'Jump'
 const driftable=driving&&!first.car.air&&!first.car.water&&first.car.driver===first
 for(const b of powerButtons)setHidden(b,!driving||!first.car.air||first.car.driver!==first)
 setHidden(driftButton,!driftable&&match?.mode!=='kart')
 const dashButton=$('dashButton')
 const extra=jobPilot(first)?first.car.landing?'Go around':'Land':
   first.car?.water&&bay.maritime.interaction(first,fxPool,announce)?'Exit boat':''
 setHidden(dashButton,driving&&!extra||!!first.swim||!!first.attraction||!!match?.local?.manual)
 dashButton.disabled=!extra&&first.dashCooldown>0
 const dashText=extra||(dashButton.disabled?first.dashCooldown.toFixed(1)+'s':'Dash')
 setText(dashButton,dashText)
 document.body.classList.toggle('driving',driving)
 setText(jumpButton,brake)
 setText(useButton,label)
 primary.carry(!first.out&&first.canSpin)
 const n=players.length,wide=innerWidth>=innerHeight
 // All local views render the same pose. Traverse the world once per
 // frame instead of recomputing every district transform for every player.
 const shared=!!bay&&n>1
 tuneResolution(!!bay,elapsed)
 scene.userData.sceneryDetailScale=shared?(n===2?.8:.62):1
 // Inactive modes remain loaded for quick rematches. Three's default
 // transform walk also visits the entire hidden world on the pier.
 scene.updateWorldMatrix(false,false)
 // The district renderer updates visible descendants while collecting
 // their bounds on the first view of this pose.
 scene.userData.pose=(scene.userData.pose||0)+1
 for(const child of scene.children)if(child.visible&&child!==bay?.root)child.updateMatrixWorld(true)
 scene.matrixWorldAutoUpdate=false
 renderer.setScissorTest(true)
 renderer.shadowMap.autoUpdate=false
 renderer.shadowMap.needsUpdate=!bay||shadowWorld!==bay||now-shadowTime>=(shared?66:33)
 if(renderer.shadowMap.needsUpdate){shadowTime=now;shadowWorld=bay}
 let promptSlots=0
 for(let i=0;i<4;i++){
   const badge=$('slot'+i),p=players[i]
   setHidden(badge,!p||n===1)
   setHidden(radars[i],!p||(!bay&&!arenas.current?.xl))
   if(!p){setHidden(wanted[i],true);viewMarks(i);continue}
   const halfX=n>1&&(wide||n>2)&&!(n===3&&i===2)
   const halfY=n>2||(n===2&&!wide)
   const w=halfX?Math.ceil(innerWidth/2):innerWidth,h=halfY?Math.ceil(innerHeight/2):innerHeight
   const x=halfX?i%2*w:0,y=halfY&&i<(n===2?1:2)?h:0
   p.pan=halfX?(x?.53:-.53):0
   scene.userData.viewport=i
   renderer.setScissor(x,y,w,h);renderer.setViewport(x,y,w,h)
   const watching=p.out?actors.find(q=>!q.out):null
   const focus=watching||p
   const eyes=focus.firstPerson,visible=focus.scene.visible,blind=match?.local?.blind?.(p)
   viewMarks(i,p,x,y,w,h,blind)
   match?.local?.hud?.(p,x,innerHeight-y-h,w,h)
   camera.aspect=w/h;camera.fov=eyes?(focus.aiming?46:75):49
   camera.updateProjectionMatrix();focus.view();sky.center(camera)
   if(eyes)focus.scene.visible=false
   fadeClouds(arenas.layout?.clouds||bay?.clouds||pierSky,camera,focus)
   if(blind)renderer.clear()
   else if(focus.swim&&focus.pos.y< -1.6)bay.seaLife.draw(scene,camera,renderer,surface)
   else renderer.render(scene,camera)
   if(eyes)focus.scene.visible=visible
   const radar=radars[i],previous=radarUpdates.get(radar)
   if(!radar.hidden&&(!bay||previous?.bay!==bay||previous.focus!==focus||previous.w!==w||previous.h!==h||now>=previous.next)){
     overview(radar,focus,x,y,w,h)
     radarUpdates.set(radar,{bay,focus,w,h,next:now+(shared?80:50)})
   }else if(radar.hidden)radarUpdates.delete(radar)
   const heat=bay?.law.label(p)
   setHidden(wanted[i],!heat)
   if(heat){
     const el=wanted[i]
     el.style.left=x+w*(w>=440?.78:.5)+'px';el.style.maxWidth=Math.max(112,w*(w>=440?.39:.86))+'px'
     el.style.top=innerHeight-y-h+Math.round(n===1?Math.max(98,h*.19):Math.min(h*.58,108))+'px'
     setText(el,heat)
   }
   const action=interaction(p)
   if(action){
     const button=shopPrompts[p.slot],key=p.controller!==null?'D-pad ↓':p.arrows?keyboard.label('KeyN'):primary.mode==='touch'?'Tap':keyboard.label('KeyF')
     promptSlots|=1<<p.slot
     if(button.dataset.kind!==action.kind)button.dataset.kind=action.kind
     const offset=p.car&&n===1&&w>630?.82:.5
     button.style.left=x+w*offset+'px'
     button.style.maxWidth=Math.max(112,w-16)+'px'
     const top=n>1?h*.72:p.car&&primary.mode==='touch'?h-155:h>450?Math.min(h*.745,h-164):h*.64
     button.style.top=innerHeight-y-h+top+'px'
     const text=(n>1&&!bay.boxing.has(p)?'P'+(p.slot+1)+' · ':'')+action.label+' · '+key
     setText(button,text)
   }
   if(n>1){
     const device=p.arrows?keyboard.device(true):p.controller!==null?'Pad '+(p.controller+1):primary.mode==='touch'?'Touch':keyboard.device(false)
     const watchingNow=watching?'Spectating '+fighterName(watching):'Eliminated'
     const note=p.out?watchingNow:leaving.has(p.controller)?'Leaving…':
       [p.running&&!p.car?'Run':'',hint(p)].filter(Boolean).join(' · ')
     cards[i](p,{x,y,w,h},device,bay?p.profile.coins:null,note)

   }
 }
 // Prompt buttons belong to persistent slots, even if a player left
 // and the remaining viewports have moved.
 for(let i=0;i<shopPrompts.length;i++)setHidden(shopPrompts[i],!(promptSlots&(1<<i)))
 scene.userData.viewport=0
 scene.matrixWorldAutoUpdate=true
 renderer.setScissorTest(false)
 document.body.classList.toggle('multi',n>1)
 document.body.classList.toggle('rows',n>2||n===2&&!wide);document.body.classList.toggle('three',n===3);document.body.classList.toggle('vertical',n===2&&!wide)
 const viewer=n===1&&match&&first.out&&actors.find(p=>!p.out)
 setText($('hint'),viewer?'Spectating '+fighterName(viewer):n===1?hint(first)||'':'')
 const input=primary
 let hud='<i>W A S D</i> Move <i>Space</i> Jump <i>Q</i><i>E</i> Grab <i>G</i> Tumble <em></em> Hoops '+score
 if(input.mode==='touch')hud='Hoops '+score
 if(input.mode==='pad')hud='<i>LS</i> Move <i>A</i> Jump <i>LT / RT</i> Grab <i>B</i> Push <em></em> Hoops '+score

 if(n>1)hud='Team hoops '+score+'   ·   '+(players.some(p=>p.arrows)?'Z X C V / U O P Y · H help':'LB / RB punch · X kick · B push')
 else if(input.mode!=='touch')hud+=' <em></em> Start to join'
 setHidden($('local'),n===4&&!players.some(p=>p.arrows))
 setText($('local'),players.some(p=>p.arrows)?'− P2':'+ P2')
 if(match){
   const clock=match.limit?' · '+Math.max(0,Math.ceil(match.limit-match.time))+'s':''
   const event=party.status()
   hud=match.local?(match.cup?match.cup.progress()+' · ':'')+match.local.status()+clock:titles[match.id]+(event?' · '+event:' · Round '+match.round)+clock+(drops.target?' · Crate incoming!':'')
 }
 const board=$('points')
 const wallet=profiles[players[0].slot]
 const scores=bay?bay.summary(n===1?wallet.coins:null)+(!bay.history.ok||players.some(p=>!profiles[p.slot].saved)?' · Unsaved':''):match?battleScores():'<span>Hoops</span><strong style="background:#067f85"><b>'+score+'</b></strong>'
 if(board.dataset.score!==scores){board.dataset.score=scores;board.innerHTML=scores}
 hud=hud.replace(/Team hoops [0-9]+   ·   /,'').replace(/<em><\/em> Hoops [0-9]+/,'')
 if(!match&&input.mode==='touch')hud='Practice Pier'
 if(bay){
   const distance=bay.distance(players[0])
   $('job').classList.toggle('contract',!!(bay.work.active||bay.shifts.active))
   $('job').classList.toggle('recycling',bay.recyclingTrip)
   $('job').classList.toggle('featured',bay.onJob)
   $('job').classList.toggle('crime',!!bay.caper)
   const label=(bay.shifts.active?'◆ ':bay.caper?'Heist · ':bay.work.active?'◆ ':bay.work.offer?'Call! · ':'Jobs · ')+bay.job+(n===1?' · '+distance+' m':'')
   setText($('job'),label)
   hud=input.mode==='pad'?'<i>LS</i> Move <i>A</i> Jump <i>LT / RT</i> Grab <i>↑</i> Map &amp; jobs':
     input.mode==='touch'?'Tap the objective for jobs':
     '<i>W A S D</i> Move <i>Shift</i> Toggle run <i>Space</i> Jump <i>Q</i><i>E</i> Grab <i>Tab</i> Map &amp; jobs'
   if(driving){
     const drift=driftable?'<i>'+(input.mode==='pad'?'LT':keyboard.label('KeyQ'))+'</i> Drift ':''
     hud=input.mode==='pad'?'<i>LS</i> Drive '+drift+'<i>A</i> Brake <i>↓</i> Exit':
       input.mode==='touch'?'Stick to drive · Tap Brake to stop':
       '<i>W A S D</i> Drive '+drift+'<i>Space</i> Brake <i>'+keyboard.label('KeyF')+'</i> Exit'
   }
   if(first.car?.air&&first.car.driver===first){
     const heli=first.car.rotor,stick=input.mode==='pad'?'LS':input.mode==='touch'?'Stick':
       ['KeyW','KeyS','KeyA','KeyD'].map(k=>keyboard.label(k)).join(' ')
     const power=input.mode==='pad'?'LT / RT':input.mode==='touch'?'− / +':keyboard.label('KeyQ')+' / '+keyboard.label('KeyE')
     hud='<i>'+stick+'</i> '+(heli?'Forward · Turn':'Climb / dive · Bank')+' <i>'+power+'</i> '+(heli?first.car.airborne?'Altitude':'Lower / Take off':'Throttle')
   }
   if(extra&&input.mode!=='touch')hud+=' <i>'+(input.mode==='pad'?'Y':keyboard.label('Digit1'))+'</i> '+extra
   if(n>1)hud='Shared jobs  ·  Tab / D-pad ↑ for map'
   else if(bay.boxing.has(first))hud='Face the bag · Match the punch · Another player can join to spar'
 }
 const running=players[0].running
 if($('run').getAttribute('aria-pressed')!==String(running)){
   $('run').setAttribute('aria-pressed',String(running))
   $('run').textContent=running?'Run on':'Run'
 }
 if(first.firstPerson&&!driving&&first.weapon&&!match?.local&&n===1){
   const controls=input.mode==='pad'?'LT aim · RT fire · RS view':input.mode==='touch'?'Aim · Drag · Use':'RMB aim · Click fire · '+keyboard.label('KeyB')+' view'
   hud=(match?party.status()+' · ':'')+controls
 }
 if(running&&!driving&&n===1)hud='<i>RUN</i> '+hud
 hud=keyboard.hud(hud)
 if(n===1&&!match&&!driving&&!first.swim&&!first.attraction&&input.mode!=='touch'&&innerWidth>=860){
   hud+=' <i>'+(input.mode==='pad'?'Y':keyboard.label('Digit1'))+'</i> Dash'
 }
 if($('bar').innerHTML!==hud)$('bar').innerHTML=hud
}
requestAnimationFrame(frame)
