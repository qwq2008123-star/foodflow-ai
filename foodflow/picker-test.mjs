import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const srv=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38967'}})
let browser
try{
 await Promise.race([once(srv.stdout,'data'),once(srv,'exit').then(()=>{throw Error('port')})])
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:709,height:766}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const url='http://127.0.0.1:38967'
 const desk=await browser.newPage()
 await desk.goto(url+'/desk')
 await desk.click('#run')
 await desk.waitForTimeout(4200)
 await desk.click('#run')
 await desk.waitForTimeout(4200)
 await page.bringToFront()
 await page.goto(url+'/command')
 await page.click('#pickOrder',{timeout:8000})
 const choices=page.locator('#pickRows button:enabled')
 await choices.nth(1).waitFor({timeout:8000})
 assert(await page.isDisabled('#pickStart'))
 const row=choices.nth(1)
 const name=await row.locator('b').innerText()
 const code=(await row.locator('small').innerText()).match(/FF-\w+/)[0]
 await page.fill('#pickSearch',code)
 await choices.first().click()
 await page.screenshot({path:'/tmp/ff-pick.png'})
 await page.click('#pickStart')
 await page.waitForSelector('#orderPicker',{state:'hidden',timeout:3500})
 assert.equal(await page.innerText('#liveCustomer'),name)
 assert((await page.textContent('#liveCode')).includes(code))
 assert.equal(await page.innerText('#liveState'),'新订单')
 assert.equal(await page.getAttribute('#scanFollow','aria-pressed'),'true')
 await page.waitForFunction(()=>document.querySelector('#liveState').textContent!=='新订单')
 await page.screenshot({path:'/tmp/ff-picked.png'})
 await page.click('#pickOrder',{timeout:4000})
 await choices.first().waitFor()
 await page.click('#pickClose')
 assert.deepEqual(errors,[])
 console.log('PASS',name,code)
}finally{srv.kill();await browser?.close()}
