import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1550,height:915}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,550))})
 await p.goto(pathToFileURL('食忆智配.html').href)
 await p.waitForSelector('body.park #voicebar',{timeout:14000})
 const snap=async name=>{await p.waitForTimeout(1750);await p.screenshot({path:'/tmp/'+process.argv[2]+name+'.png'})}
 await snap('park')
 await p.click('#follow')
 await p.waitForFunction(()=>document.getElementById('follow').textContent==='返回全景')
 await snap('follow')
 await p.click('#follow')
 await p.waitForTimeout(1500)
 await p.click('#home');await p.waitForSelector('body:not(.park) #scenario')
 await snap('plant')
 console.log(errors)
 if(errors.length)process.exitCode=1
}finally{await b.close()}
