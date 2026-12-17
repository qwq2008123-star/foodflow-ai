import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1500,height:860}}),errors=[]
 p.setDefaultTimeout(8500)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('request',r=>{if(r.method()==='POST')errors.push(r.url())})
 await p.goto((process.argv[2]||pathToFileURL('食忆智配.html').href)+'#fault')
 await p.waitForSelector('#repair');await p.waitForTimeout(2400)
 await p.screenshot({path:'/tmp/faultView.png'})
 console.log(await p.innerText('#impact'))
 assert.match(await p.innerText('#impactMetrics'),/75 → 50/)
 await p.click('#replayFault')
 await p.waitForSelector('#impact',{state:'hidden'})
 await p.waitForSelector('#impact',{timeout:20000})
 await p.click('#taskView');assert.match(await p.innerText('#tasks'),/维修班组/)
 await p.click('#tasks button');await p.click('#close')
 await p.waitForFunction(()=>document.querySelector('#taskView').innerText.includes('处理中'))
 await p.click('#repair');await p.waitForFunction(()=>document.querySelector('#faultHeadline').innerText.includes('已复机'))
 assert.match(await p.innerText('#impactMetrics'),/50 → 75/)
 await p.click('#repair')
 await p.setViewportSize({width:390,height:844});await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/faultMobile.png'})
 assert.deepEqual(errors,[])
}finally{await b.close()}
