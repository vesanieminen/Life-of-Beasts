const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let p=await browser.newPage()
p.on('pageerror',console.error)
await p.setContent(fs.readFileSync("shell.html","utf8").replace("SCRIPT",""))
let script=fs.readFileSync('game.js','utf8')+`
window.run=()=>{
const {core,limbs,gait}=players[0],pos=core.position,vel=core.velocity,hero=players[0].scene.children[0]
let run=n=>{while(n--)tick()},out=[]
function log(k){out.push([k,pos.toString(),props[0].b.position.toString(),limbs.filter(l=>l.item).length,score,!!players[0].hang,players[0].limp])}
run(120);log('idle')
keys.add('KeyW');run(45);log('moving');keys.clear();run(15);log('walk')
keys.add('KeyQ');run(45);log('grab')
keys.add('KeyE');run(100);log('lift')
players[0].action("KeyT");run(90);log('throw')
keys.clear();keys.add('KeyG');run(40);log('fall');keys.clear();run(160);log('recover')
reset();run(60);players[0].action("Space");run(40);log('jump')
reset();pos.set(-5,.9,.57);keys.add('KeyE');run(50);log('hang');players[0].action("Space");run(60);log('mantle')
keys.clear();reset();run(60);keys.add("KeyG");run(125);log("settled");keys.clear();run(170);log("standing")
reset();run(45);pos.y+=3.5;vel.y=-1;run(66);log("impact");run(220);log("recovered")
reset();run(60);keys.add("KeyD");let min=1,max=0,highest=0,slide=0,lastFoot=new Map();for(let i=0;i<130;i++){tick();gait.pose(pos,core.quaternion,false,players[0].hang,vel.y);if(i<40)continue;min=Math.min(min,hero.position.y);max=Math.max(max,hero.position.y);for(let l of limbs.filter(l=>!l.arm)){const boot=l.boot.position;highest=Math.max(highest,boot.y+.739);if(boot.y<-.738){const x=pos.x+boot.z;if(lastFoot.has(l))slide=Math.max(slide,Math.abs(x-lastFoot.get(l)));lastFoot.set(l,x)}else lastFoot.delete(l)}} if(max-min<.05||highest<.16||slide>.012)throw Error(JSON.stringify({min,max,highest,slide}));log("stride")
keys.clear();reset()
const count=world.bodies.length
for(let i=0;i<100;i++){
 reset();run(15)
 const key=['KeyW','KeyS','KeyA','KeyD'][i%4]
 keys.add(key);run(2+i%20);keys.clear()
 players[0].fall(.34);run(138)
 if(!Number.isFinite(pos.y)||pos.y<.8||world.bodies.length!==count||world.constraints.length!==4)throw Error('Recovery '+i+' '+pos)
}
log('100 directional recoveries')
return out}
`
await p.addScriptTag({content:require('esbuild').buildSync({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')}).catch(console.error)
await p.evaluate(()=>document.getElementById('playPier').click())
const results=await p.evaluate(()=>run()); const byName=Object.fromEntries(results.map(r=>[r[0],r])); const check=require("node:assert/strict"); const xyz=k=>byName[k][1].split(",").map(Number); check(xyz("walk")[2]<3.3);check.equal(byName.grab[3],1);check.equal(byName.lift[3],2);check(Number(byName.lift[2].split(",")[1])>1.1);check(Math.abs(xyz("lift")[2]-xyz("walk")[2])<.2);check.equal(byName.throw[3],0);check.equal(byName.throw[4],1);check(byName.fall[6]>0);check(xyz("recover")[1]>.8);check(xyz("jump")[1]>1.65);check(byName.hang[5]);check(xyz("mantle")[1]>2.3);check(xyz("settled")[1]<.55);check(Math.hypot(xyz("settled")[0],xyz("settled")[2]-5)<.2);check(xyz("standing")[1]>.8);check(byName.impact[6]>0);check.equal(byName.recovered[6],0);check(xyz("recovered")[1]>.8);console.log("Passed",Object.keys(byName).join(", "))
}finally{await browser.close()}
})()
