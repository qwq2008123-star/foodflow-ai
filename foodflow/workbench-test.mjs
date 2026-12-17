import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'

// AI 智能计调工作台：非标订单 → 标准化 → 计调 → 学校退单 → 逐批匹配 → 模拟审批 → 执行回写。
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38993'}})
const url='http://127.0.0.1:38993'
let browser
try{
 await once(server.stdout,'data')
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const page=await browser.newPage({viewport:{width:1470,height:950},locale:'zh-CN'})
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(20000)
 const get=()=>page.evaluate(()=>fetch('/workbench-api',{method:'POST',headers:{'X-Food':'1','Content-Type':'application/json'},body:JSON.stringify({action:'get'})}).then(r=>r.json()))
 await page.goto(url+'/workbench')
 await page.waitForSelector('#btnClarify')
 assert.equal((await get()).status,'draft')
 assert.match(await page.innerText('#content'),/每袋多少公斤/)
 await page.screenshot({path:'/tmp/workbench-draft.png'})

 // 客户补充：合并改单 + 袋重换算，不重复新增原行。
 await page.click('#btnClarify');await page.waitForSelector('#btnConfirm')
 let s=await get();assert.equal(s.status,'ready');assert.equal(s.lines.length,4)
 assert.deepEqual(s.lines.map(l=>[l.name,l.qty,l.unit,l.status]),[['马铃薯',35,'kg','amended'],['番茄',15,'kg','ok'],['大白菜',20,'kg','resolved'],['鸡腿饭',900,'份','ok']])
 assert.match(await page.innerText('#content'),/25kg → 35kg/)
 await page.screenshot({path:'/tmp/workbench-ready.png'})

 // 确认订单：生成主仓预留、二号仓调拨、生产工单和五批实物快照。
 await page.click('#btnConfirm');await page.waitForSelector('#btnCancel')
 s=await get();assert.equal(s.status,'fulfilling');assert.equal(s.plan.allocations.length,4);assert.equal(s.lots.length,5)
 assert.equal(s.plan.transfers[0].items,'马铃薯 15 kg')
 assert.match(await page.innerText('#content'),/二号仓调拨/)
 await page.screenshot({path:'/tmp/workbench-fulfilling.png',fullPage:true})

 // 同一订单插入突发退单，立即冻结并给出可解释的逐批方案。
 await page.click('#btnCancel');await page.waitForSelector('#btnApprove')
 s=await get();assert.equal(s.status,'review');const inc=s.incident
 assert.equal(inc.plans.length,6)
 const by=Object.fromEntries(inc.plans.map(p=>[p.id,p]))
 assert.equal(by['DSP-00'].kind,'unproduced');assert.equal(by['DSP-00'].qty,100)
 assert.deepEqual(by['DSP-01'].allocations.map(a=>[a.recipient,a.qty]),[['职工食堂',300]])
 assert.deepEqual(by['DSP-02'].allocations.map(a=>[a.recipient,a.qty]),[['职工食堂',180],['永钢集团',320]])
 assert.deepEqual(by['DSP-03'].allocations.map(a=>[a.recipient,a.qty]),[['职工食堂',20],['永钢集团',15]])
 assert.deepEqual(by['DSP-04'].allocations.map(a=>[a.recipient,a.qty]),[['南丰幼儿园',12],['江南酒店',8]])
 assert.deepEqual(by['DSP-05'].allocations.map(a=>[a.recipient,a.qty]),[['职工食堂',15]])
 assert.equal(by['DSP-01'].priority,'urgent');assert.equal(by['DSP-01'].reroute.to,'职工食堂')
 assert.equal(by['DSP-01'].residual,0);assert.equal(by['DSP-02'].residual,0)
 assert.equal(by['DSP-02'].rejected.length,2);assert.ok(by['DSP-02'].rejected.some(r=>r.recipient==='南丰幼儿园'&&r.reason.includes('年龄适配')))
 assert.equal(by['DSP-05'].rejected[0].recipient,'南丰幼儿园');assert.ok(by['DSP-05'].rejected[0].reason.includes('15:00'))
 assert.equal(inc.totals.exposure,11088);assert.equal(inc.totals.avoided,1200);assert.equal(inc.totals.recovered,7505);assert.equal(inc.totals.loss,2383)
 const text=await page.innerText('#content');assert.match(text,/待模拟审批/);assert.match(text,/¥11,088/);assert.match(text,/¥8,705/);assert.match(text,/¥2,383/);assert.match(text,/78\.51%/)
 assert.match(text,/为什么不给他们/);assert.match(await page.locator('#content').textContent(),/菜单与年龄适配规则不通过/)
 await page.screenshot({path:'/tmp/workbench-review.png',fullPage:true})

 // 未审批不能执行；审批只能模拟放行，不提前回写批次。
 const denied=await page.evaluate(()=>fetch('/workbench-api',{method:'POST',headers:{'X-Food':'1','Content-Type':'application/json'},body:JSON.stringify({action:'execute'})}).then(r=>r.json()))
 assert.match(denied.error,/请先完成处置方案审批/)
 await page.click('#btnApprove');await page.waitForSelector('#btnExecute')
 s=await get();assert.equal(s.status,'approved');assert.equal(s.incident.plans.filter(p=>p.status==='approved').length,6)
 assert.equal(s.lots.find(l=>l.id==='LOT-05').status,'inTransit');assert.equal(s.incident.result,null)
 await page.screenshot({path:'/tmp/workbench-approved.png'})

 // 执行：批次日账、价值账、车辆去向与报告同时回写。
 await page.click('#btnExecute');await page.waitForSelector('#btnAgain')
 s=await get();assert.equal(s.status,'closed');const r=s.incident.result
 assert.equal(r.recovered,7505);assert.equal(r.loss,2383);assert.equal(r.recoveryRate,78.51)
 assert.deepEqual(s.lots.map(l=>l.status),['reallocated','cold_redistributed','reallocated','redistributed','rerouted'])
 const truck=s.lots.find(l=>l.id==='LOT-05');assert.equal(truck.destination,'职工食堂');assert.equal(truck.originalDestination,'永联学校（已拦截）');assert.equal(truck.eta,'14:13')
 const dest=Object.fromEntries(r.byRecipient.map(x=>[x.recipient,x]))
 assert.deepEqual(dest['职工食堂'].items,['20kg 马铃薯','15kg 番茄','480份 鸡腿饭']);assert.equal(dest['职工食堂'].recovery,4579)
 assert.deepEqual(dest['永钢集团'].items,['15kg 马铃薯','320份 鸡腿饭']);assert.equal(dest['南钢集团']?.x,undefined)
 assert.deepEqual(dest['南丰幼儿园'].items,['12kg 大白菜']);assert.deepEqual(dest['江南酒店'].items,['8kg 大白菜'])
 assert.equal(r.avoided+r.recovered+r.loss,r.exposure)
 const done=await page.innerText('#content');assert.match(done,/退单处置报告/);assert.match(done,/已执行/);assert.match(done,/货去哪了/);assert.match(done,/综合价值回收率\s*78\.51%/)
 assert.match(done,/职工食堂/);assert.match(done,/永钢集团/);assert.doesNotMatch(done,/待模拟审批/)
 await page.screenshot({path:'/tmp/workbench-closed.png',fullPage:true})

 // 窄屏、重载持久、手动重置。
 await page.setViewportSize({width:390,height:844});await page.waitForTimeout(250)
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.screenshot({path:'/tmp/workbench-mobile.png',fullPage:false})
 // 普通入口默认全新开始，不再残留上次最终报告；显式 resume 才恢复上次结果。
 await page.goto(url+'/workbench?resume=1');await page.waitForSelector('#btnAgain');assert.equal((await get()).status,'closed');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.goto(url+'/workbench');await page.waitForSelector('#btnClarify');assert.equal((await get()).status,'draft');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 await page.click('#btnReset');await page.waitForSelector('#btnClarify');assert.equal((await get()).status,'draft')

 // 一键演示：真实调用同一套动作，从手写单自动走到退单处置完成。
 await page.setViewportSize({width:1470,height:950})
 const tour=await browser.newPage({viewport:{width:1470,height:950},locale:'zh-CN'})
 const tourErrors=[];tour.on('pageerror',e=>tourErrors.push(e.message));tour.setDefaultTimeout(65000)
 await tour.goto(url+'/workbench?demo=1')
 await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('①'))
 assert.equal(await tour.locator('#tour').isVisible(),true)
 await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('②'),null,{timeout:15000})
 await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('③'),null,{timeout:15000})
 await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('④'),null,{timeout:15000})
 assert.equal(await tour.locator('#tourSteps .now').count(),1)
 assert.match(await tour.innerText('#tourTitle'),/学校临时放假/)
 await tour.screenshot({path:'/tmp/workbench-tour.png'})
 await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('执行完成'),null,{timeout:40000})
 assert.equal(await tour.locator('#tourSteps .done').count(),7)
 assert.equal(await tour.locator('#tourReplay').isDisabled(),false)
 assert.equal(await tour.locator('#content').evaluate(el=>el.textContent.includes('退单处置报告')),true)
 const end=await tour.evaluate(()=>fetch('/workbench-api',{method:'POST',headers:{'X-Food':'1','Content-Type':'application/json'},body:JSON.stringify({action:'get'})}).then(r=>r.json()))
 assert.equal(end.status,'closed');assert.equal(end.incident.result.recovered,7505)
 await tour.screenshot({path:'/tmp/workbench-tour-done.png'})
 // 重播并暂停：后台状态不继续推进。
 await tour.click('#tourReplay');await tour.waitForFunction(()=>document.querySelector('#tourTitle').textContent.includes('①'))
 await tour.click('#tourPause');assert.equal(await tour.innerText('#tourPause'),'继续导览');await tour.waitForTimeout(1400);assert.match(await tour.innerText('#tourTitle'),/①/)
 const paused=await tour.evaluate(()=>fetch('/workbench-api',{method:'POST',headers:{'X-Food':'1','Content-Type':'application/json'},body:JSON.stringify({action:'get'})}).then(r=>r.json()));assert.equal(paused.status,'draft')
 await tour.click('#tourPause');assert.equal(await tour.innerText('#tourPause'),'暂停导览')
 assert.deepEqual(errors,[]);assert.deepEqual(tourErrors,[])
 console.log('AI 智能计调工作台：手动全流程、退单匹配、审批门禁、执行回写、窄屏、持久化与一键演示全部通过')
}finally{await browser?.close();server.kill()}
