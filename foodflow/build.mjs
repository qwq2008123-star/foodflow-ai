import {build} from 'esbuild'
import fs from 'node:fs'
const js=(await build({entryPoints:['app.js'],loader:{'.hdr':'binary','.jpg':'dataurl'},bundle:true,minify:true,write:false})).outputFiles[0].text
fs.writeFileSync('食忆智配.html',fs.readFileSync('ui.html','utf8').replace('/* INTAKE */',()=>fs.readFileSync('intake.css','utf8')).replace('<!--app-->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
