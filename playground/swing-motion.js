// Holding a direction applies torque all the way through the top. Air drag
// limits the speed without reversing the swing at a preset angle.
export function swingStep(s,length,dt){
 const drag=(s.player ? .25 : 1.55)+.15*Math.abs(s.speed)
 const drive=s.player?3.65*s.push:0
 s.speed+=(drive-9.81/length*Math.sin(s.angle)-drag*s.speed)*dt
 s.angle=(s.angle+s.speed*dt)%(2*Math.PI)
 s.push=0
}
export function swingLaunch(s,radius){
 const speed=s.speed*radius
 return {x:0,y:6+speed*Math.sin(s.angle),z:speed*Math.cos(s.angle)}
}
