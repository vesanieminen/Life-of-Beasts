const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('playwright')

// Run source directly in a functioning browser. The scenarios drive the
// normal fixed tick themselves and share one temporary save origin.
module.exports=async function run(scenarios,plugins=[]){
 const source=fs.readFileSync('game.js','utf8')+scenarios
 const script=(await require('esbuild').build({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,write:false,plugins}))
   .outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
   const p=await b.newPage({viewport:{width:980,height:640}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const url='http://127.0.0.1:3000/'
   await p.route(url,r=>r.fulfill({contentType:'text/html',body:fs.readFileSync('shell.html','utf8').replace('SCRIPT','')}))
   await p.goto(url)
   await p.addScriptTag({content:script})
   assert.deepEqual(errors,[])
   const modes=process.argv.length>2?process.argv.slice(2):await p.evaluate(()=>Object.keys(gameScenarios))
   for(const mode of modes){
     await p.evaluate(k=>gameScenarios[k](),mode)
     assert.deepEqual(errors,[])
     console.log('Passed browser scenario',mode)
   }
 }finally{await b.close()}
}
