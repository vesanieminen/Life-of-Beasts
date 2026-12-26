const fs=require('fs')
let js=require('esbuild').buildSync({entryPoints:['game.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
let font=fs.readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2').toString('base64')
fs.writeFileSync('../TumbleBay.html',fs.readFileSync('shell.html','utf8').replace('</script>',()=>'</script><!--'+fs.readFileSync('Notices.txt','utf8').replaceAll('--','- -')+'-->').replace('FONTDATA',font).replace('SCRIPT',()=>js.replace(/<\/script/gi,'<\\/script')))
