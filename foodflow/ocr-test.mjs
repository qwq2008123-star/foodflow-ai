import {mockFlash} from './test-flash-mock.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 p.setDefaultTimeout(15000)
 const requests=[]
 p.on('request',r=>{if(r.method()==='POST')requests.push(new URL(r.url()).pathname)})
 await mockFlash(p)
 await p.goto('http://127.0.0.1:3796/command#intake')
 await p.waitForSelector('#approve')
 const sheet=await b.newPage()
 await sheet.setContent('<div style="font:40px/1.6 PingFang SC;background:white;color:black;padding:40px;width:480px">永联学校食堂<br>土豆 50斤<br>西红柿 30斤<br>上海青 20斤<br>大白菜 2袋<br>鸡蛋 100个</div>')
 const buffer=await sheet.locator('div').screenshot()
 await p.setInputFiles('#file',{name:'sample.png',mimeType:'image/png',buffer})
 await p.waitForSelector('.orderPic')
 console.log(await p.inputValue('#source'),await p.innerText('#msg'),await p.locator('[data-remove]').count())
 assert.deepEqual(requests,['/vision'])
 assert.equal(await p.locator('[data-remove]').count(),5)
 if(await p.locator('.needsCheck').count()){
  await p.click('#approve')
  assert.match(await p.innerText('#msg'),/标黄行/)
  await p.selectOption('.needsCheck',{label:'马铃薯'})
  await p.fill('#amend','土豆加二十斤')
  await p.click('#applyEdit')
  assert.equal(await p.locator('[data-col=qty]').first().inputValue(),'35')
 }
 console.log('OCR review OK')
}finally{await b.close()}
