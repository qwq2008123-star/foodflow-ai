import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38994'}})
let browser
try{
 await once(server.stdout,'data')
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1210,height:766}})
 p.setDefaultTimeout(7000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 p.on('dialog',d=>d.accept())
 await p.goto('http://127.0.0.1:38994/command')
 const click=s=>p.click(s)
 const synced=()=>p.waitForFunction(()=>document.querySelector('#dbStatus')?.textContent.includes('已同步'))
 const order=async qty=>{
  await click('#schoolDemo')
  await p.locator('input[data-col=qty]').nth(3).fill(qty)
  await click('#approve')
  await p.waitForSelector('#nextPO')
  await synced()
 }
 await click('#operations');await synced()
 await order('20')
 await click('#nextPO');await synced()
 await click('[data-tab="0"]');await order('24')
 assert.equal(await p.inputValue('#batchSwitch'),'1')
 assert.match(await p.innerText('#nextPO'),/确认生成/)
 await click('#nextPO');await synced()
 await click('#nextPO');await synced()
 await click('#nextPO')
 await click('[data-pick="0"]');await synced()
 await p.reload();await click('#operations');await synced()
 await click('[data-tab="3"]')
 assert.match(await p.innerText('#work'),/已核对 1 \/ 5/)
 await p.selectOption('#batchSwitch','0')
 assert.match(await p.innerText('#work'),/已核对 0 \/ 5/)
 await click('#toPO')
 assert.match(await p.innerText('#nextPO'),/模拟验收入库/)
 await click('#dismiss');await click('#home')
 await p.waitForSelector('#factoryStock')
 assert.equal(await p.locator('#chain').count(),0)
 assert.match(await p.innerText('#stockSummary'),/蔬菜 6 种/)
 await click('#factoryStock');await p.waitForSelector('#binPanel')
 assert.deepEqual(errors,[])
 console.log('补单保存、独立采购、拣货、原料仓通过')
}finally{server.kill();await browser?.close()}
