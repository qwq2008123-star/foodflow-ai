import {chromium} from 'playwright-core'
import {compare,scenarios,workload} from './dispatch-model.mjs'
import assert from 'node:assert/strict'
assert.deepEqual([workload().total,workload().missing,workload().add],[10400,5,6])
assert.deepEqual(compare(0).options.map(o=>o.delay),[12,10,0])
assert.equal(workload(1).pm,1)
assert.equal(compare(0).w.staff,40)
assert.equal(compare(0).w.add,0)
assert.equal(compare(4).w.staff,38)
assert.equal(compare(4).w.add,2)
assert.equal(compare(2).w.am,8)
assert.equal(workload(2).total,13400)
for(const i of scenarios.keys())assert.equal(workload(i,true).add,0)
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:1390,height:810}})
 page.setDefaultTimeout(15000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.method()==='POST')errors.push(r.url())})
 await page.goto((process.env.TEST_ORIGIN||'http://127.0.0.1:3796')+'/command?journey=1')
 await page.click('#jDispatch')
 const modal=page.locator('#dispatchLab')
 await page.screenshot({path:'/tmp/dl-shift.png'})
 await page.click('[data-next]')
 assert.match(await modal.innerText(),/复核通过/)
 await page.click('[data-next]')
 await page.click('[data-next]')
 await page.screenshot({path:'/tmp/dl-compare.png'})
 for(const width of [1390,709,390]){
  await page.setViewportSize({width,height:810})
  for(const i of scenarios.keys()){
   await page.click('[data-event="'+i+'"]')
   assert((await modal.innerText()).includes(compare(i).issue))
   assert(await modal.evaluate(e=>e.scrollWidth<=e.clientWidth+1))
   if(width===390&&i===0)await page.screenshot({path:'/tmp/dl-mobile.png'})
   const {options,best}=compare(i)
   const ranked=[...options].sort((a,b)=>a.delay-b.delay||a.cost-b.cost)
   assert.equal(best,ranked[0])
   assert.equal(options.length,3)
   assert((await modal.locator('.dlChoices em').locator('..').innerText()).includes(best.name))
   for(const [j,option] of options.entries()){
    await modal.locator('[data-choice]').nth(j).click()
    await modal.locator('[data-next]').click()
    const result=await modal.locator('.dlNote').innerText()
    assert(result.includes('已模拟采用「'+option.name+'」'))
    assert(result.includes(option.delay?'延迟 '+option.delay+' 分钟':'准时'))
    const card=modal.locator('[data-choice][aria-pressed=true]')
    assert((await card.innerText()).includes('¥'+option.cost.toLocaleString('zh-CN')))
    const metrics=await modal.locator('.dlMetrics strong').allTextContents()
    if(i===4&&j===0)assert.deepEqual(metrics.slice(1,3),['38 人','2 人'])
    else assert.equal(metrics[2],'0 人')
    if(i===1)assert.deepEqual(metrics,['4 单 · 7,600 份','40 人','0 人','6 / 1 车次'])
    if(i===2)assert.deepEqual(metrics,['5 单 · 13,400 份','53 人','0 人','8 / 3 车次'])
   }
  }
 }
 await page.click('[data-close]')
 assert.equal(await modal.isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('6 scenarios × 3 options × 3 sizes, compare and apply OK')
}finally{await browser.close()}
