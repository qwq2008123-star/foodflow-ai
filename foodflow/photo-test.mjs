import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1500,height:850}})
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,950));errors.push(m.text())}})
 await p.goto(pathToFileURL('食忆智配.html').href)
 await p.waitForSelector('body.park #sceneView',{timeout:25000})
 for(const name of process.argv.slice(2)){
  await p.selectOption('#sceneView',name)
  await p.waitForTimeout(850)
  await p.screenshot({path:'/tmp/photo-'+name+'.png'})
  console.log(name)
 }
 if(errors.length)process.exitCode=1
}finally{await b.close()}
