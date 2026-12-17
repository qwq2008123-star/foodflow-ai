import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const page=await b.newPage({viewport:{width:1440,height:860},deviceScaleFactor:1})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message.slice(0,240)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 await page.addInitScript(()=>localStorage.setItem('foodmemory.resolution','smooth'))
 await page.goto(pathToFileURL('食忆智配.html').href+'#dock')
 await page.waitForSelector('body.park #sceneView')
 assert.equal(await page.locator('#saveFrame').count(),0)
 const size=()=>page.evaluate(()=>{const c=document.querySelector('main>canvas');return [c.width,c.height,c.clientWidth,c.clientHeight]})
 assert.equal(await page.locator('#resolution').count(),0)
 for(const [width,height] of [[1440,860],[1080,810],[390,844],[1440,860]]){
  await page.setViewportSize({width,height})
  await page.waitForFunction(w=>document.querySelector('main>canvas').clientWidth===w,width)
  const d=await size()
  console.log('4K',d)
  assert.deepEqual(d.slice(0,2),width>height?[3840,2160]:[2160,3840])
 }
 const original=await size()
 const scenes=process.argv.slice(2)
 for(const name of scenes.length?scenes:['dock']){
  await page.selectOption('#sceneView',name)
  await page.waitForTimeout(1000)
  assert.deepEqual(await size(),original)
  console.log(name,await size())
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
