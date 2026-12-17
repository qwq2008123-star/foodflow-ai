import {mockFlash} from './test-flash-mock.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {zipSync,unzipSync,strFromU8,strToU8} from 'fflate'
import {once} from 'node:events'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38965'}})
let b
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('测试端口不可用')})])
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(15000)
 const click=s=>p.locator(s).first().click()
 await mockFlash(p)
 await p.goto('http://127.0.0.1:38965/command')
 await p.waitForSelector('.pin')
 await click('#operations')
 const file=unzipSync(readFileSync('../食材配送订单示例.xlsx')),key='xl/worksheets/sheet1.xml'
 file[key]=strToU8(strFromU8(file[key]).replace('<v>500</v>','<v>0.5</v>').replace('<c r="E2" t="inlineStr"><is><t>07:00</t></is></c>','<c r="E2" t="n"><v>0.25</v></c>'))
 await p.setInputFiles('#file',{name:'small.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(zipSync(file))})
 await p.waitForFunction(()=>document.querySelector('#source').value.includes('永钢'))
 await p.waitForSelector('#approve')
 assert.equal(await p.locator('[data-col=qty]').first().inputValue(),'0.25')
 assert.equal(await p.locator('[data-col=due]').first().inputValue(),'06:00')
 await p.fill('#source','实验学校 今天12:00 3000份鸡腿饭')
 await click('#deep');await p.waitForSelector('#approve')
 assert.equal(await p.locator('[data-col=qty]').first().inputValue(),'3000')
 await click('#dismiss')
 await click('#transfer')
 const saved=p.waitForResponse(r=>r.url().endsWith('/state')&&r.ok())
 await click('#dispatch');await saved
 await p.reload();await p.waitForSelector('#act')
 await click('#transfer');assert.match(await p.innerText('#content'),/可用 55 kg/)
 await click('#close')
 const seek=v=>p.locator('#range').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 await seek(35);await click('#transfer')
 const receipt=p.waitForResponse(r=>r.url().endsWith('/state')&&r.ok())
 await click('#receive');await receipt
 await p.reload();await p.waitForSelector('.pin');await click('#transfer')
 assert.match(await p.innerText('#content'),/可用 55 kg/)
 await click('#close');await click('#operations');await click('[data-tab="1"]');await click('#replenish')
 assert.match(await p.innerText('#content'),/TD-D01 入库 25 kg/)
 assert.deepEqual(errors,[]);console.log('Excel / meals / dispatch / receipt / reload OK')
}finally{await b?.close();server.kill()}
