import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1440,height:855}})
p.on('pageerror',e=>console.log(e.stack));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,350))})
await p.goto(pathToFileURL('食忆智配.html').href)
await p.waitForTimeout(2500);await p.screenshot({path:'/tmp/city.png'})
console.log((await p.innerText('body')).slice(0,250))
}finally{await b.close()}
