import * as T from 'three'
import {Vec3} from 'cannon-es'
import {roles} from './shift-roles.js'
import {shiftProps} from './shift-props.js'
import {derailment} from './derailment.js'
import {sound} from './audio.js'
import {clearReach} from './combat.js'
import {routeFor} from './shift-routes.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const railCall={id:'train',name:'Derailment'}
export function shiftBoard(ctx){
 const {root,group,mesh,jobs,work,law,site,bank,truck}=ctx
 const train=derailment(ctx),props=shiftProps(ctx)
 const point=group(root),hoop=mesh(point,new T.TorusGeometry(1,.048,6,40),0x13ffbf,0,0,0)
 const jewel=mesh(point,new T.OctahedronGeometry(.42),0x13ffbf,0,3.55,0)
 const ready=jewel.material,wait=new T.MeshStandardMaterial({color:0xff6047})
 const pulse=mesh(point,new T.TorusGeometry(1,.033,6,36),0xffffff,0,0,0)
 let active=null,s=null,resume=false
 point.visible=false
 function off(){
   if(active?.id===railCall.id)train.reset()
   if(resume&&!jobs.active)jobs.toggle()
   resume=false;active=s=null;point.visible=false;props.reset()
 }
 function start(id,leader,team,announce){
   const role=id==='train'?railCall:roles.find(r=>r.id===id)
   if(!role||!team.includes(leader)||active||work.active||bank.active||truck.active||law.jailed(leader)){
     announce('Finish your contract, escape or end your current shift first')
     return false
   }
   work.off()
   resume=jobs.active
   if(resume)jobs.toggle()
   active={...role,leader}
   const rank=leader.profile.rank(id)
   s={id,role:id,rank,crew:team,participants:new Map(),time:0,left:id==='train'?260:180-rank*16,stage:0,progress:0,actor:null,flash:0,train:id==='train',work:false}
   if(s.train){train.start();syncTrain()}
   else{
     s.steps=routeFor(id,rank,leader.profile.shifts(id))
     setStep()
   }
   announce(role.name+' · '+objective())
   return true
 }
 function syncTrain(){
   point.rotation.y=0;s.target=train.target;s.role=train.role;s.carrier=train.carrier
   s.aim=train.aim;s.flash=train.sprayFlash||0
 }
 function setStep(){
   const step=s.step=s.steps[s.stage]
   s.target=new Vec3(step.x,step.y??1,step.z)
   const origin=s.steps[s.stage-1]
   point.rotation.y=step.vehicle==='fly'?Math.atan2(step.x-origin.x,step.z-origin.z):0
   s.work=!step.vehicle;s.progress=s.time=s.hits=s.side=0
   s.green=!step.rhythm;s.beat=0
 }
 function objective(){
   if(s.train)return train.task
   const {step}=s
   return step.title+(step.hits>1?' '+s.hits+'/'+step.hits:'')
 }
 function count(p){
   if(!s.participants.has(p))s.participants.set(p,new Set())
   s.participants.get(p).add(s.role)
   s.actor=p;s.flash=.55
 }
 function pay(players,announce){
   const pay=s.train?90:30+10*s.rank
   for(const [p,rolesUsed] of s.participants){
     if(!players.includes(p))continue
     if(s.train)for(const id of rolesUsed)if(id&&id!=='train')p.profile.payShift(id,0)
     p.profile.payShift(active.id,pay)
   }
   announce(active.name+' complete · +'+pay+' per worker')
   sound('bell',.72,1.35);off()
 }
 function advance(p,crew,fx,announce){
   count(p);fx.burst(p.pos,'score',.82)
   if(++s.stage===s.steps.length)return pay(crew,announce)
   setStep();sound('bell',.36,1.14,p.pan);announce(objective())
 }
 function fail(message,announce){
   announce(active.name+' · '+message);sound('clang',.54,.8);off()
 }
 function update(players,dt,fx,announce){
   s.crew=players;s.time+=dt;s.left-=dt;s.flash=Math.max(0,s.flash-dt)
   if(s.left<=0)return fail('Out of time',announce)
   if(s.train){
     train.update(players,dt,fx,announce)
     if(train.failed)return fail(train.failed,announce)
     if(train.done)return pay(players,announce)
     syncTrain()
     return
   }
   const {step,target}=s
   if(step.vehicle){
     for(const p of players){
       const car=p.car
       if(!car||car.driver!==p||distance(p.pos,target)>step.radius)continue
       if(step.vehicle==='fly'&&car.airborne&&Math.hypot(distance(p.pos,target),p.pos.y-target.y)<step.radius)return advance(p,players,fx,announce)
       if(step.vehicle==='land'&&car.air&&!car.airborne&&car.ground)return advance(p,players,fx,announce)
       if(step.vehicle==='drive'&&!car.water&&!car.air&&car.b.velocity.length()<3)return advance(p,players,fx,announce)
     }
     return
   }
   if(!step.water&&!site.at(target.x,target.z)?.hp)return fail('Site lost · Rebuild area',announce)
   if(step.drift)target.x=step.x+step.drift*Math.sin(s.time*(.71+s.rank*.14))
   if(step.rhythm){
     s.beat=(Math.sin(s.time*step.rhythm*(1+.14*(s.rank-1)))+1)/2
     s.green=s.beat<.24+(s.rank-1)*.055
   }
   if(step.leak&&s.hits&&s.time>step.leak){
     s.hits--;s.progress=s.hits/step.hits;s.time=0
   }
 }
 function interaction(p,fx,announce){
   if(!active||law.jailed(p))return
   if(s.train){
     const act=train.interaction(p,fx,announce)
     if(act)return {...act,use(){
       const id=s.role
       if(act.use()!==false){s.role=id;count(p)}
       syncTrain()
     }}
     return
   }
   const {step,target}=s
   if(!s.work||p.disabled||p.citizen||p.holder||p.captive||p.limbs.some(l=>l.item)||
     distance(p.pos,target)>(step.water?3.9:2.55)||Math.abs(p.pos.y-target.y)>2||!clearReach(p,target))return
   const side=Math.sign(p.pos.x-target.x)
   const needsSide=step.sides&&(Math.abs(p.pos.x-target.x)<.35||side===s.side)
   const label=needsSide?s.side>0?'Move west':s.side<0?'Move east':'Stand east or west':
     s.green?step.action+' ✓':'Wait for green'
   return {label,use(){
     if(needsSide||s.hits&&s.flash>.28)return
     if(!s.green){
       s.left-=3;s.flash=.36
       if(step.illegal)law.report(p,1,'Alarm')
       sound('clang',.46,.86,p.pan);announce('Miss · −3s');return
     }
     if(step.illegal)law.report(p,1,'Break-in')
     s.side=side
     if(++s.hits>=step.hits)return advance(p,s.crew,fx,announce)
     count(p);s.progress=s.hits/step.hits
     if(step.leak)s.time=0
     if(step.rhythm){s.time=0;s.green=false}
     fx.burst(target,'wind',.62);sound('pop',.45,1+s.progress,p.pan)
   }}
 }
 function pose(players){
   if(!s?.target){point.visible=false;return}
   const air=s.step?.vehicle==='fly',r=s.step?.radius||1.69
   point.visible=true;point.position.copy(s.target)
   point.position.y=air?13:s.step?.water ? .14:Math.max(.15,(s.target.y||1)-.86)
   hoop.rotation.x=pulse.rotation.x=air?0:-Math.PI/2
   hoop.scale.setScalar(r);pulse.scale.setScalar(r*(s.step?.rhythm ? .82+s.beat*.98:.86))
   pulse.visible=!!s.step?.rhythm
   jewel.rotation.y=s.time*2;jewel.position.y=air?r+.9:3.55+.18*Math.sin(s.time*4)
   hoop.material=jewel.material=s.train||s.green?ready:wait
   props.pose(players,s)
 }
 return {start,off,train,update,pose,interaction,get state(){return s},get active(){return active},
   get target(){return s?.target},get task(){return active?objective()+' · '+Math.ceil(s.left)+'s':''}}
}
