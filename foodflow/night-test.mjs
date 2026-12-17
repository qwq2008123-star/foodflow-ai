import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 const page=await b.newPage(),errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('http://127.0.0.1:3796/')
 await page.waitForSelector('.online')
 for(const [width,height] of [[1671,941],[1470,774],[390,844],[709,766]]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(1050)
  await page.screenshot({path:'/tmp/ff-night'+width+'.png'})
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 const state=()=>page.locator('path').evaluate(e=>getComputedStyle(e).strokeDashoffset)
 await page.click('#pause')
 await page.locator("path").evaluate(e=>e.getAnimations()[0].ready.then(()=>true))
 const still=await state()
 await page.waitForTimeout(250)
 assert.equal(await state(),still)
 await page.click('#pause')
 await page.waitForTimeout(350)
 assert.notEqual(await state(),still)
 await page.goto(new URL('../食忆-夜班序曲.html',import.meta.url).href)
 assert.equal(await page.locator('footer,.dot,#play').count(),0)
 assert.equal(await page.locator('#journeyTop').getAttribute('href'),'http://127.0.0.1:3796/command?journey=1')
 assert.deepEqual(errors,[])
}finally{await b.close()}
