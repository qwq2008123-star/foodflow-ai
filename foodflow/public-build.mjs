import fs from 'node:fs'
import {build} from 'esbuild'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const dir='../public-build/foodflow-demo'
fs.mkdirSync(dir,{recursive:true})
const opts={absWorkingDir:process.cwd(),bundle:true,minify:true,write:false,plugins:[{name:'browser',setup(b){
 b.onResolve({filter:/^node:/},a=>({path:a.path,namespace:'stub'}))
 b.onLoad({filter:/.*/,namespace:'stub'},()=>({contents:'export default {};export const randomUUID=()=>crypto.randomUUID()'}))
 b.onLoad({filter:/receiver\.mjs$/},a=>({contents:fs.readFileSync(a.path,'utf8').replaceAll('.unref()', '.unref?.()').replace('for(const o of list())if([0,1,3].includes(o.step))','for(const o of list())if(Date.now()-o.stamp>60000&&[0,1,3].includes(o.step))')}))
}}]}
const base='/foodflow-demo/'
const links=s=>s.replace(/(["'`(])\/(command|demo|operations|customer|desk|workbench|kitchen|overview)(?=[?"'`#])/g,'$1'+base+'$2/').replaceAll('/previews/',base+'previews/').replaceAll('href="/"','href="'+base+'"')
const service=await build({...opts,entryPoints:['browser-service.js']})
fs.writeFileSync(dir+'/demo.js',links(service.outputFiles[0].text))
fs.cpSync('previews',dir+'/previews',{recursive:true,filter:f=>!f.includes('/')||/\.(jpg|png)$/.test(f)})
fs.writeFileSync(dir+'/.nojekyll','')
for(const [file,names] of Object.entries({portal:['','overview'],desk:['desk','customer'],operations:['operations','demo'],workbench:['workbench'],食忆智配:['command','kitchen']})){
 let html=links(fs.readFileSync(file+'.html','utf8')).replace('<meta charset="utf-8">','<meta charset="utf-8"><script src="'+base+'demo.js"></script>').replaceAll('系统在线','公网演示 · 仅限模拟数据').replaceAll('SQLite · 已同步','浏览器模拟数据').replaceAll('本机服务在线','公网演示')
 if(!html.includes('demo.js'))html='<meta charset="utf-8"><script src="'+base+'demo.js"></script>'+html
 html=html.replace('<meta charset="utf-8">','<meta charset="utf-8"><style>#cameraOrder,#image[type=file],#hub #upload{display:none!important}</style>')
  .replace('文字或图片二选一。发送后交由云端模型识别。','公网演示仅支持模拟文字订单，数据保存在当前浏览器。')
  .replace('回复会发送至云端识别','回复使用本地规则解析')
 if(file==='食忆智配')html=html.replace(/<div class="privacy">[^<]*<\/div>/g,'<div class="privacy">公网演示使用本地规则。请使用模拟文字订单，勿填真实资料。</div>')
 for(const name of names){
  fs.mkdirSync(dir+'/'+name,{recursive:true})
  fs.writeFileSync(dir+'/'+name+'/index.html',html)
 }
}
