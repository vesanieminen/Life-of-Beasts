// The same distance and game clock drive the release and the CPU.
// Read distance again as the carrier runs so stepping inside the arc helps.
export const hoopZ=9.5,range=8.5,bounds={x:7.01,z:10.62}
const rim=3.13,opening=.46
function timing(distance){
 const d=Math.min(distance,range)
 return {target:.4+.04*d,margin:.142-.009*d}
}

// Keep power invisible. A raised ball shows possession while aiming and
// only the shooter gets a brief result after letting go.
export function shotTiming(m){
 let started=null,shooter,cpuOffset=0,result
 function clear(){
   started=null
   shooter=result=undefined
 }
 function cancelShot(p){
   if(shooter===p)clear()
 }
 function feedback(p){
   if(p!==shooter||m.winner)return
   if(started!==null)return ''
   if(result&&m.time<=result.until)return result.label
 }
 function aim(player,input,distance){
   const {target,margin}=timing(distance)
   if(started===null){
     if(!input.use)return
     shooter=player
     started=m.time
     if(player.cpu)cpuOffset=(Math.random()*2-1)*[.21,.145,.105][m.skill]
   }
   const held=m.time-started
   if(player.cpu?held<target+cpuOffset:input.useHeld)return
   const error=(held-target)/margin
   started=null
   if(!player.cpu){
     const label=distance>range?'Out of range':
       error< -1?'Too early':error>1?'Too late':Math.abs(error)<.3?'Perfect!':'Good release'
     result={label,until:m.time+.8}
   }else result=undefined
   return error
 }
 return {aim,feedback,cancelShot,clear,get charging(){return started!==null}}
}

// One timing window either side of center spans the playable rim opening.
// Early releases fall short. Late releases carry the ball toward the board.
// Integrate gravity exactly and test the actual descending path at rim height.
export function launch(pos,v,targetZ,error,inRange){
 // A dribble can stick out past the baseline. Keep the release and the
 // intended rim crossing in bounds so the wall can't reverse the shot.
 for(const axis of ['x','z'])pos[axis]=Math.min(bounds[axis],Math.max(-bounds[axis],pos[axis]))
 const dx=-pos.x,dz=targetZ-pos.z,d=Math.hypot(dx,dz)
 const short=dz*targetZ<0?1.05:Math.min(2.3,Math.max(.8,.82*d))
 const miss=Math.max(-short,Math.min(1.05,error*opening))
 const reach=inRange?d+miss:Math.min(d*.67,range)
 const flight=.94+.034*d+.08*miss
 const speed=reach/flight
 v.set(d?dx/d*speed:0,(rim-pos.y)/flight+8*flight,d?dz/d*speed:Math.sign(targetZ)*speed)
}

export function crossRim(pos,v,before,dt){
 if(before<=rim||pos.y>rim)return
 const after=dt*(rim-pos.y)/(before-pos.y)
 const x=pos.x-v.x*after,z=pos.z-v.z*after-Math.sign(pos.z)*hoopZ
 const r=Math.hypot(x,z)
 if(r<=opening)return 'score'
 if(r>1.3)return
 // A glancing hit kicks the ball back into play for a rebound.
 v.set(x/r*5,Math.abs(v.y)*.48,z/r*5)
 return 'rim'
}
