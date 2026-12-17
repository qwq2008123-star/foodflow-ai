import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38966'}})
let b
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('测试端口不可用')})])
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const url='http://127.0.0.1:38966'
 const desk=await b.newPage({viewport:{width:1490,height:900}}),p=await b.newPage({viewport:{width:420,height:880}})
 for(const t of [p,desk]){t.on('pageerror',e=>console.log('error',e.message));t.setDefaultTimeout(40000)}
 await desk.goto(url+'/desk');await p.goto(url+'/customer')
 await p.click('#sample');await p.uncheck('#auto');await p.click('#send')
 await p.waitForSelector('#reply');console.log(await p.innerText('#conversation'))
 await p.fill('#reply','大白菜每袋10公斤');await p.click('#submitReply')
 await p.waitForSelector('#confirm');await desk.waitForSelector('#inventory table')
 console.log(await p.innerText('#conversation'))
 await desk.screenshot({path:'/tmp/desk1.png'})
 const main=await b.newPage()
 await main.goto(url+'/command#purchase');await main.waitForSelector('#hub[open]')
 const old=await p.evaluate(()=>({id:location.hash.slice(1),rev:Number(document.getElementById('reply').dataset.rev)}))
 await p.click('#confirm');await desk.waitForFunction(()=>document.querySelector('#inventory').innerText.includes('已加入'))
 await main.waitForFunction(()=>document.querySelector('#work').innerText.includes('20kg'),null,{timeout:6000})
 const duplicate=await p.evaluate(o=>fetch('/inbox',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({...o,action:'confirm'})}).then(r=>r.json()).then(r=>r.error),old)
 assert.match(duplicate,/已更新/)
 console.log('已验证采购实时同步与重复确认保护')
 await desk.reload();await desk.waitForSelector('#inventory table')
 await desk.screenshot({path:'/tmp/desk2.png'})
 await desk.click('#demo');await desk.click('#answer')
 const frame=desk.frameLocator('#preview iframe')
 await frame.locator('#reply').waitFor()
 await frame.locator('#submitReply').click()
 await frame.locator('#confirm').click()
 await frame.getByText('已确认演示订单，未写入采购。').waitFor()
 await desk.click('#close')
 await desk.goto(url+'/command#purchase');await desk.waitForSelector('#hub[open]')
 console.log((await desk.innerText('#work')).slice(-320));assert.match(await desk.innerText('#work'),/20kg/)
}finally{server.kill();await b?.close()}
