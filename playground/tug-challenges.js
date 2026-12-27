// Challenge rules are shared by every seat. Only the prompts depend on
// the input device. A pull can be made with Pull, Jump or Push (0, 1, 2).
export const tugChoices={
 mixed:'Mixed challenges',timing:'Pull on green',mash:'Button mash',order:'Button sequence',
 spin:'Spin one stick',twin:'Spin both sticks',aim:'Aim and press'
}
export const tugTips={
 timing:'Tap Pull once as the ring turns green. A perfect pull beats a rushed one.',
 mash:'Tap Pull as fast as you can. Release between taps.',
 order:'Press the highlighted buttons in order. A mistake restarts that sequence.',
 spin:'Trace circles with the left stick or cycle through the movement keys.',
 twin:'Turn both sticks. On a keyboard, circle the movement keys and cycle the four attacks.',
 aim:'Point at the gold target, then press the button shown. Each hit moves the target.'
}
const goals={mash:20,order:12,spin:4,twin:3,aim:5}
const tau=2*Math.PI
export function challengeDeck(choice){
 if(choice in tugTips)return ()=>choice
 let bag=[]
 return ()=>{
   if(!bag.length){
     bag=Object.keys(goals)
     for(let i=bag.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1))
       ;[bag[i],bag[j]]=[bag[j],bag[i]]
     }
     return 'timing'
   }
   return bag.pop()
 }
}
export function startChallenge(state,pulls,m){
 const {kind}=state
 state.duration=kind==='aim'||kind==='twin'?4.8:4
 state.ends=m.time+state.duration
 state.goal=goals[kind]
 // Everyone sees the same sequence of tasks even when they work at
 // different speeds. Vary the starting direction and button each bout.
 const offset=Math.floor(Math.random()*8)
 const button=offset%3
 state.sequence=[0,1,2,0,2,1,0,1,2,0,1,2].map(n=>(n+button)%3)
 state.targets=Array.from({length:8},(_,i)=>{
   const angle=(offset+i*3)*tau/8
   return {x:Math.cos(angle),z:Math.sin(angle),button:(button+i)%3}
 })
 for(const [p,u] of pulls){
   Object.assign(u,{force:0,progress:0,miss:0,last:-1,left:{turn:0},right:{turn:0}})
   if(kind==='aim'){u.target=state.targets[0];u.aligned=false}
   if(p.cpu)u.pace=[.29,.56,.84][m.skill]+Math.random()*.11
 }
}
function rotate(dial,x,z){
 // Ignore the dead zone, reject flips across the centre and sum signed
 // travel, so wiggling along an arc can't accumulate extra revolutions.
 if(Math.hypot(x,z)<.52)return
 const angle=Math.atan2(z,x)
 if(dial.angle!==undefined){
   const diff=angle-dial.angle,arc=Math.atan2(Math.sin(diff),Math.cos(diff))
   if(Math.abs(arc)<1.86)dial.turn+=arc/tau
 }
 dial.angle=angle
}
function inTarget({x,z},target){
 const r=Math.hypot(x,z)
 return r>=.77&&(x*target.x+z*target.z)/r>Math.cos(.25)
}
export function attempt(state,u,input,t,cpu){
 const {kind,goal,ends,duration}=state
 const before=u.progress
 if(cpu){
   const amount=goal*u.pace*(1-(ends-t)/duration)
   u.progress=kind==='spin'||kind==='twin'?amount:Math.floor(amount)
 }else if(kind==='spin'||kind==='twin'){
   rotate(u.left,input.x,input.z)
   let turns=Math.abs(u.left.turn)
   if(kind==='twin'){
     rotate(u.right,input.rx,input.rz)
     turns=Math.min(turns,Math.abs(u.right.turn))
   }
   u.progress=Math.max(before,turns)
 }else{
   if(kind==='aim'){
     u.target=state.targets[before%state.targets.length]
     u.aligned=inTarget(input,u.target)
   }
   if(t<u.miss||!(input.use||input.jump||input.shove))return
   const presses=[input.use,input.jump,input.shove]
   const wanted=kind==='mash'?0:kind==='aim'?u.target.button:state.sequence[before%state.sequence.length]
   if(presses[wanted]&&presses.filter(Boolean).length===1&&(kind!=='aim'||u.aligned)){
     u.progress++
     if(kind==='aim'){u.target=state.targets[u.progress%state.targets.length];u.aligned=false}
   }else{
     if(kind==='order')u.progress-=u.progress%4
     u.miss=t+.21
   }
 }
 u.force=Math.min(1.5,u.progress/goal)
 // Trigger the animation and sound once per tap or half revolution.
 const steps=kind==='spin'||kind==='twin'?2:1
 return Math.floor(u.progress*steps)>Math.floor(before*steps)
}
