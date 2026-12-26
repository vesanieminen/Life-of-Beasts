const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
let browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
let p=await browser.newPage()
p.on('pageerror',console.error)
await p.setContent(fs.readFileSync("shell.html","utf8").replace("SCRIPT",""))
let script=fs.readFileSync('game.js','utf8')+`
window.run=()=>{
let run=n=>{while(n--)tick()},out=[]
function log(k){out.push([k,pos.toString(),props[0].b.position.toString(),limbs.filter(l=>l.item).length,score,!!hang,limp])}
run(120);log('idle')
keys.add('KeyW');run(45);log('moving');keys.clear();run(15);log('walk')
keys.add('KeyQ');run(45);log('grab')
keys.add('KeyE');keys.add('KeyF');run(100);log('lift')
toss=true;run(90);log('throw')
keys.clear();keys.add('KeyG');run(40);log('fall');keys.clear();run(160);log('recover')
reset();run(60);jump=true;run(40);log('jump')
reset();pos.set(-5,.9,.57);keys.add('KeyE');run(50);log('hang');jump=true;run(60);log('mantle')
keys.clear();reset();run(60);keys.add("KeyG");run(125);log("settled");keys.clear();run(170);log("standing")
reset();run(45);pos.y+=3.5;vel.y=-1;run(66);log("impact");run(220);log("recovered")
return out}
`
await p.addScriptTag({content:require('esbuild').buildSync({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')}).catch(console.error)
const results=await p.evaluate(()=>run()); const byName=Object.fromEntries(results.map(r=>[r[0],r])); const check=require("node:assert/strict"); const xyz=k=>byName[k][1].split(",").map(Number); check(xyz("walk")[2]<3.3);check.equal(byName.grab[3],1);check.equal(byName.lift[3],2);check(Number(byName.lift[2].split(",")[1])>1.1);check(Math.abs(xyz("lift")[2]-xyz("walk")[2])<.2);check.equal(byName.throw[3],0);check.equal(byName.throw[4],1);check(byName.fall[6]>0);check(xyz("recover")[1]>.8);check(xyz("jump")[1]>1.65);check(byName.hang[5]);check(xyz("mantle")[1]>2.3);check(xyz("settled")[1]<.55);check(Math.hypot(xyz("settled")[0],xyz("settled")[2]-5)<.2);check(xyz("standing")[1]>.8);check(byName.impact[6]>0);check.equal(byName.recovered[6],0);check(xyz("recovered")[1]>.8);console.log("Passed",Object.keys(byName).join(", "))
}finally{await browser.close()}
})()
