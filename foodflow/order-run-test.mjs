import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const srv=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38968'}})
let b
try{
 await Promise.race([once(srv.stdout,'data'),once(srv,'exit').then(()=>{throw Error('port')})])
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const url='http://127.0.0.1:38968'
 const page=await b.newPage({viewport:{width:1470,height:775}}),desk=await b.newPage()
 const errors=[]
 for(const p of [page,desk])p.on('pageerror',e=>{console.log(e.message);errors.push(e)})
 await page.goto(url+'/command');await desk.goto(url+'/desk')
 await page.waitForSelector('body.park #voicebar')
 assert.equal(await page.locator('footer').isVisible(),false)
 await desk.click('#run')
 const phase=async name=>{await page.waitForFunction(n=>document.querySelector('#liveState').textContent===n,name,{timeout:40000});console.log(name)}
 await phase('补货')
 await page.waitForTimeout(2200)
 await page.screenshot({path:'/tmp/order3d.png'})
 const first=await page.innerText('#liveCode')
 console.log(first,await page.innerText('#liveItems'))
 await page.click('#livePause')
 await desk.click('#run')
 await page.waitForSelector('#liveQueue')
 assert.equal(await page.innerText('#liveCode'),first)
 const seek=async (value,time,stage)=>{
  await page.locator('#range').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},value)
  await page.waitForFunction(t=>document.querySelector('#now').textContent===t,time,{timeout:3000})
  assert.equal(await page.innerText('#liveState'),stage)
  assert.equal(await page.inputValue('#range'),String(value))
 }
 assert.equal(await page.innerText('#ticks span:first-child'),'06:28')
 assert.equal(await page.innerText('#ticks span:last-child'),'07:00')
 await seek(16,'06:44','分拣装车')
 await seek(22,'06:50','配送')
 await seek(31.9,'06:59','配送')
 await page.waitForTimeout(400)
 assert.equal(await page.innerText('#now'),'06:59')
 await page.click('#livePause')
 await page.screenshot({path:'/tmp/order3db.png'})
 await phase('模拟送达')
 assert.equal(await page.innerText('#now'),'07:00')
 assert.equal(await page.inputValue('#range'),'32')
 assert.equal(await page.locator('#liveBar').evaluate(e=>e.style.width),'100%')
 await page.screenshot({path:'/tmp/arrival.png'})
 await phase('新订单');assert.notEqual(await page.innerText('#liveCode'),first)
 await page.locator('#speed').evaluate(e=>{e.selectedIndex=2;e.dispatchEvent(new Event('change'))})
 await phase('配送')
 await phase('模拟送达')
 await page.click('#livePause')
 await phase('新订单')
 await page.click('#liveClose')
 await page.waitForSelector('#orderRun',{state:'hidden'})
 await page.waitForFunction(()=>document.querySelector('#ticks span').textContent==='08:00')
 assert.equal(errors.length,0)
}finally{srv.kill();await b?.close()}
