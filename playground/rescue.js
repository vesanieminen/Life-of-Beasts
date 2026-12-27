import * as T from 'three'
import {Body,Vec3,Sphere} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

const clinic=new Vec3(0,.84,-7.3)
const dot=(p,q)=>(q.x-p.pos.x)*Math.sin(p.face)+(q.z-p.pos.z)*Math.cos(p.face)
export function rescue({root,world,site,town,cars,law,group,box}){
 const people=town.citizens||town.people
 const patients=new Map(),rest=new Map(),beacon=group(root,clinic.x,.105,clinic.z)
 let time=0,next=48
 const red=0xff3756,white=0xfff9df
 const ring=new T.Mesh(new T.RingGeometry(2.07,2.24,56),new T.MeshBasicMaterial({color:white}))
 ring.rotation.x=-Math.PI/2;beacon.add(ring)
 box(beacon,red,0,0,0,.53,.04,2.04)
 box(beacon,red,0,0,0,2.04,.04,.53)
 const centers=[{point:clinic,beacon,name:'Rescue'}]
 for(const door of town.streets?.clinics||[]){
   const point=new Vec3(door.x,door.y+.84,door.z+2.35)
   const marker=beacon.clone()
   marker.position.set(point.x,door.y+.105,point.z);root.add(marker)
   centers.push({point,beacon:marker,name:door.name,door})
 }
 function open({door,point}){
   const h=site.height(point.x,point.z)
   return (!door||door.entry.hp)&&Number.isFinite(h)&&Math.abs(point.y-.84-h)<.28
 }
 function nearest(v){
   let best=centers[0],distance=Infinity
   for(const center of centers){
     const d=v.distanceTo(center.point)
     if(d<distance&&open(center)){best=center;distance=d}
   }
   return best
 }
 const marks=people.map(()=>{
   const g=group(root)
   box(g,white,0,0,0,.88,.88,.12,.06)
   box(g,red,0,0,0,.19,.64,.17)
   box(g,red,0,0,0,.64,.19,.17)
   g.visible=false
   return g
 })
 function state(w){
   if(patients.has(w))return patients.get(w)
   const {x,y,z}=w.g.position
   const s={pos:new Vec3(x,y+.79,z),origin:w.g.position.clone(),angle:w.g.rotation.y,t:0,mark:marks[w.i]}
   patients.set(w,s);w.custody=true
   w.sign.visible=w.bag.visible=w.tool.visible=false
   return s
 }
 function detach(w){
   const p=w.carriedBy
   if(p){p.citizen=null;p.gearHands=null;p.blockGrip=true}
   w.carriedBy=null
 }
 function stand(w,s){
   detach(w)
   if(s.b?.world)world.removeBody(s.b)
   s.mark.visible=false;w.injured=w.custody=false
   w.g.rotation.set(0,s.angle,0);w.g.position.set(s.pos.x,(site.height(s.pos.x,s.pos.z)??0)+.05,s.pos.z)
   w.activity='Walking';w.wait=.55;w.fright=0
   patients.delete(w);rest.set(w,time+5)
 }
 function reset(){
   for(const [w,s] of patients)stand(w,s)
   rest.clear();time=0;next=48
   for(const q of centers)q.beacon.visible=false
 }
 // A thrown resident has a temporary rounded body for terrain, moving
 // objects and walls. It does not enter the destructible scenery layer.
 function release(p,toss=false){
   const w=p.citizen,s=patients.get(w)
   if(!s)return
   detach(w)
   if(toss&&!w.injured){
     w.injured=true;s.offender=p;w.remember?.(p,'drop')
     law.report(p,1,'Rough handling')
   }
   const b=s.b=new Body({mass:1,shape:new Sphere(.41),fixedRotation:true,collisionFilterGroup:1<<15,collisionFilterMask:1})
   b.position.copy(s.pos)
   if(toss){
     const speed=(s.lift?7.2:5)+7*(p.power||0)
     b.velocity.set(Math.sin(p.face)*speed,s.lift?4.7:2.5,Math.cos(p.face)*speed)
     b.velocity.addScaledVector(.53,p.core.velocity,b.velocity)
     sound('swish',.45,1.08,p.pan)
   }
   world.addBody(b);s.t=0;s.thrown=toss
 }
 function hurt(w,p){
   if(!w.g.visible||patients.has(w)||rest.get(w)>time)return false
   const s=state(w)
   s.offender=p;w.injured=true;w.activity='Needs help'
   if(p){
     w.remember?.(p,'hit');law.report(p,1,'Hurt a neighbor')
   }
   return true
 }
 function start(players,announce){
   if([...patients.keys()].some(w=>w.injured))return
   const distance=w=>Math.min(...players.map(p=>w.g.position.distanceTo(p.pos)))
   const w=people.filter(w=>w.g.visible&&!w.custody&&!(rest.get(w)>time)&&
     w.g.position.distanceTo(nearest(w.g.position).point)>5&&site.at(w.g.position.x,w.g.position.z)?.hp)
     .sort((a,b)=>distance(a)-distance(b))[0]
   if(!w||!hurt(w))return
   announce?.(w.name+' needs help · Bring them to '+nearest(w.g.position).name)
   next=time+120
   return w
 }
 function available(p){
   return !p.disabled&&!p.captive&&!p.holder&&!p.haul&&!p.moving&&!p.fishing&&!p.weapon&&!p.attack&&!p.stagger&&!p.grabWait&&!p.limbs.some(l=>l.item)
 }
 function find(p,aid){
   if(!available(p)||p.citizen)return
   let near,range=aid?2.16:1.67
   for(const w of people){
     if(!w.g.visible||w.carriedBy||aid&&!w.injured||patients.get(w)?.b)continue
     const {x,y,z}=w.g.position
     const goal=patients.get(w)?.pos||new Vec3(x,y+.79,z)
     const distance=p.pos.distanceTo(goal)
     if(distance>=range||!aid&&dot(p,goal)<distance*.19||!clearReach(p,goal))continue
     near=w;range=distance
   }
   return near
 }
 function take(p,w,assist){
   if(w.carriedBy||!available(p)||p.citizen)return false
   const s=state(w)
   if(!w.injured)w.remember?.(p,'grab')
   p.citizen=w;w.carriedBy=p;s.assist=s.lift=assist;s.t=0
   p.strikeWindow=0;p.request=null
   sound('pop',.32,1.22,p.pan);return true
 }
 function grip(p,left,right,toss){
   if(!p.citizen){
     if(!(left||right)||toss||p.blockGrip)return false
     const w=find(p,false)
     if(!w||!take(p,w,false))return false
   }
   const s=patients.get(p.citizen)
   if(toss||!s.assist&&!left&&!right)release(p,toss)
   else s.lift=s.assist||left&&right
   return true
 }
 function interaction(p){
   const w=p.citizen
   if(w)return {label:'Set down '+w.name,use:()=>release(p)}
   const q=find(p,true)
   if(q)return {label:'Carry '+q.name+' to '+nearest(p.pos).name,use:()=>take(p,q,true)}
 }
 function carry(w,s,p,dt,fx,announce){
   if(!p.core.world||!available(p)||p.pos.distanceTo(s.pos)>3)return release(p)
   const x=Math.sin(p.face),z=Math.cos(p.face),d=s.lift?.83:1.01
   const target=new Vec3(p.pos.x+d*x,p.pos.y+(s.lift?.43:-.28),p.pos.z+d*z)
   for(const k of [-.61,0,.61]){
     if(!clearReach(p,new Vec3(target.x+z*k,target.y,target.z-x*k)))return release(p)
   }
   s.pos.lerp(target,Math.min(1,dt*22),s.pos);s.angle=p.face
   w.activity=s.lift?'Carried':'Held'
   const grip=s.grip??={1:new T.Vector3(),[-1]:new T.Vector3()}
   p.gearHands=grip
   for(const k of [-1,1])grip[k].set(.29*k,s.lift?.26:-.34,d-.19)
   const center=nearest(p.pos),{point,name}=center,range=p.pos.distanceTo(point)
   const key=p.controller!==null?'X':p.arrows?'K':'T'
   p.hint=w.injured?name+' · '+Math.ceil(range)+' m':s.lift?key+' · Throw or release grips':'Both grips to lift'
   if(!w.injured||range>2.24||!open(center)||!clearReach(p,point))return
   if(s.offender!==p)w.remember?.(p,'rescue')
   // Cross-district patients resume their old pavement route. Otherwise
   // they would try to walk home straight through the sea or hillside.
   s.pos.copy(Math.abs(point.y-.84-(w.y||0))>.35?s.origin:point)
   stand(w,s)
   announce(w.name+' is safe at '+name+'!');fx.burst(point,'score');sound('bell',.46,1.3,p.pan)
 }
 function update(players,dt,fx,announce,automatic=true){
   time+=dt
   if(automatic&&time>=next){next=time+20;start(players,announce)}
   for(const p of players){
     const a=p.attack
     if(!a||a.spent||a.time<a.contact||p.citizen)continue
     for(const w of people){
       const goal=new Vec3(w.g.position.x,w.g.position.y+.79,w.g.position.z)
       if(p.pos.distanceTo(goal)>=a.range||dot(p,goal)<.45||!clearReach(p,goal)||!hurt(w,p))continue
       a.spent=true;fx.burst(goal,'hit',.68);sound('thump',.35,.96,p.pan);break
     }
   }
   for(const c of cars.fleet){
     if(!c.driver||Math.abs(c.speed)<5.2)continue
     for(const w of people)if(c.b.position.distanceTo(w.g.position)<c.w*.54+.77)hurt(w,c.driver)
   }
   let help=false
   for(const [w,s] of patients){
     s.t+=dt
     if(w.carriedBy)carry(w,s,w.carriedBy,dt,fx,announce)
     else if(s.b){
       s.pos.copy(s.b.position)
       if(s.pos.y< -1.25){
         const dry=site.safe(s.pos.x,s.pos.z)
         if(dry){s.pos.set(dry.x,.44,dry.z);stand(w,s);continue}
       }
       const landed=world.contacts.some(c=>c.bi===s.b&&c.ni.y<-.6||c.bj===s.b&&c.ni.y>.6)
       if(s.t>4||s.t>.21&&(landed||s.b.velocity.lengthSquared()<.012)){
         world.removeBody(s.b);s.b=null;s.t=0
         if(!w.injured){stand(w,s);continue}
       }
     }else{
       if(s.t>60){stand(w,s);continue}
       s.pos.y+=Math.min(1,dt*14)*((site.height(s.pos.x,s.pos.z)??0)+.43-s.pos.y)
     }
     if(!w.custody)continue
     if(!w.carriedBy)w.activity=w.injured?'Needs help':'Landing'
     w.g.rotation.set(-Math.PI/2,s.angle,Math.PI/2+(s.b&&s.thrown?s.t*5:0),'YXZ')
     w.g.position.set(0,-.8,0).applyQuaternion(w.g.quaternion).add(s.pos)
     for(const [i,k] of [[0,-1],[1,1]]){
       w.legs[i].rotation.x=k*.28*Math.sin(time*5)
       w.arms[i].rotation.set(-.35,0,k*.46)
     }
     s.mark.visible=!!w.injured
     s.mark.position.copy(s.pos);s.mark.position.y+=1.02+.125*Math.sin(time*4)
     s.mark.rotation.y=time*2
     help||=!!w.injured
   }
   for(const center of centers)center.beacon.visible=help&&open(center)
 }
 function radar(c){
   if(!patients.size)return
   function cross(v,color){
     c.fillStyle=color;c.fillRect(v.x-2,v.z-.74,4,1.48);c.fillRect(v.x-.74,v.z-2,1.48,4)
   }
   for(const [w,s] of patients)if(w.injured&&!w.carriedBy)cross(s.pos,'#ff3344')
   for(const q of centers)if(q.beacon.visible)cross(q.point,'#ffffff')
 }
 reset()
 return {reset,start,update,interaction,hurt,grip,leave:release,radar,patients,beacon,centers}
}
