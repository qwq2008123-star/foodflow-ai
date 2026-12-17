import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'

// 总览入口、以计调工作台为唯一主功能、折叠专项工具及一键演示回归。使用独立端口与内存数据库。
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38990'}})
const url='http://127.0.0.1:38990'
let browser
try{
 await once(server.stdout,'data')
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1440,height:960}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(15000)
 const response=await page.goto(url+'/')
 assert.equal(response.status(),200)
 for(const [id,path] of [['open3D','/command'],['openWorkbench','/workbench'],['journeyTop','/command?journey=1']]){
  const link=page.locator('header #'+id)
  assert.equal(await link.getAttribute('href'),path)
  assert(await link.isVisible())
 }
 assert.equal(await page.locator('footer,.flow,.dot').count(),0)
 await page.waitForSelector('.online')
 assert.equal(await page.locator('.menu').isVisible(),false)
 await page.click('summary')
 for(const path of ['/desk','/operations#local','/command?workbench=shift','/demo','/workbench?demo=1']){
  assert(await page.locator('.menu a[href="'+path+'"]').isVisible())
 }
 await page.keyboard.press('Escape')
 assert.equal(await page.locator('.menu').isVisible(),false)
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.screenshot({path:'/tmp/portal-mobile.png',fullPage:true})
 await page.setViewportSize({width:1440,height:960})

 // 四模块指向的页面都可以打开；高级工具可直接打开对应工作台。
 for(const [path,pattern] of [['/workbench',/AI 智能计调工作台/],['/command',/食忆 FoodMemory/],['/desk',/企业接单台/],['/operations#local',/自主运营中心/],['/command?workbench=shift',/食忆 FoodMemory/]]){
  const p=await browser.newPage({viewport:{width:1440,height:960}})
  p.on('pageerror',e=>errors.push(e.message))
  const r=await p.goto(url+path)
  assert.equal(r.status(),200)
  if(path==='/operations#local')await p.waitForSelector('#start,#tools')
  if(path==='/workbench')await p.waitForSelector('#btnClarify')
  if(path.startsWith('/command'))await p.waitForSelector('.pin')
  if(path==='/command?workbench=shift'){await p.waitForSelector('#hub[open]');assert.match(await p.innerText('#hub .chosen'),/班组交接/)}
  assert.match(await p.title(),pattern)
  await p.close()
 }

 // 一键演示：无需点击其它按钮，自动完成四步并真实改变隔离演示状态。
 await page.goto(url+'/')
 await page.goto(url+'/demo')
 await page.waitForURL(url+'/demo')
 assert.equal(await page.locator('#tour').isVisible(),true)
 assert.equal(await page.evaluate(()=>document.body.classList.contains('tourMode')),true)
 await page.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('①'),null,{timeout:15000})
 let d=await page.evaluate(()=>fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({demo:true,action:'get'})}).then(r=>r.json()))
 assert.equal(d.running,true);assert.equal(d.total,10400);assert.equal(d.orders.length,4);assert.equal(d.missing,5);assert.equal(d.add,6)
 assert.equal(await page.evaluate(()=>document.querySelectorAll('#tourSteps .ts.now').length),1)
 console.log('一键演示 step 1:',await page.innerText('#tourTitle'))
 await page.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('②'),null,{timeout:15000})
 d=await page.evaluate(()=>fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({demo:true,action:'get'})}).then(r=>r.json()))
 assert.equal(d.add,0);assert.equal(d.missing,0)
 console.log('一键演示 step 2:',await page.innerText('#tourTitle'))
 await page.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('③'),null,{timeout:15000})
 await page.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('自动重排完成'),null,{timeout:15000})
 d=await page.evaluate(()=>fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({demo:true,action:'get'})}).then(r=>r.json()))
 assert.equal(d.running,true);assert.equal(d.total,7600);assert.equal(d.pm,1);assert.equal(d.cases.length,1);assert.equal(d.cases[0].qty,2800)
 const local=await page.evaluate(()=>fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({action:'get'})}).then(r=>r.json()))
 assert.equal(local.running,false);assert.equal(local.total,0)
 assert.equal(await page.locator('#tourSteps .ts.done').count(),4)
 assert.equal(await page.locator('#tourReplay').isDisabled(),false)
 assert.match(await page.innerText('#main'),/7,600/)
 assert.equal(await page.locator('#tourPause').isDisabled(),true)
 await page.waitForSelector('.scene.ready',{timeout:15000})
 await page.screenshot({path:'/tmp/tour-finished.png',fullPage:false})
 console.log('一键演示完成:',await page.innerText('#tourTitle'))
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.screenshot({path:'/tmp/tour-mobile.png',fullPage:false})
 await page.setViewportSize({width:1440,height:960})

 // 重播可重新运行；暂停会停在当前阶段而不是后台继续推进。
 await page.click('#tourReplay')
 await page.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('①'),null,{timeout:15000})
 await page.click('#tourPause')
 assert.equal(await page.innerText('#tourPause'),'继续导览')
 assert.equal(await page.locator('#tour').getAttribute('data-paused'),'true')
 await page.waitForTimeout(1400)
 assert.match(await page.innerText('#tourTitle'),/①/)
 d=await page.evaluate(()=>fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({demo:true,action:'get'})}).then(r=>r.json()))
 assert.equal(d.total,10400);assert.equal(d.cases.length,0);assert.equal(d.add,6)
 await page.click('#tourPause')
 assert.equal(await page.innerText('#tourPause'),'暂停导览')
 console.log('重播与暂停 OK')
 assert.deepEqual(errors,[])
 console.log('入口整合与一键演示通过')
}finally{await browser?.close();server.kill()}
