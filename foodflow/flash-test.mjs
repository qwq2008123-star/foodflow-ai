import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage();p.setDefaultTimeout(80000)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto('http://127.0.0.1:3796/command#intake')
 await p.waitForSelector('#approve')
 const wait=()=>p.waitForFunction(()=>!document.querySelector('#deep').disabled&&document.querySelector('#msg').textContent!=='正在处理，请稍候…')
 await p.setInputFiles('#file','视觉识别测试单.png')
 await wait()
 console.log(await p.inputValue('#source'),await p.innerText('#msg'),await p.locator('[data-col=qty]').allTextContents())
 assert.equal(await p.locator('[data-col=qty]').nth(1).inputValue(),'7.5')
 await p.click('#schoolDemo');await p.click('#deep');await wait()
 console.log(await p.innerText('#msg'),await p.locator('[data-col=qty]').count())
 await p.click('#fillEdit');await p.click('#applyEdit');await wait()
 console.log(await p.innerText('#msg'),await p.innerText('#diff'))
 assert.equal(await p.locator('[data-col=qty]').first().inputValue(),'35')
 assert.equal(await p.locator('[data-field=food]').nth(1).inputValue(),'7')
 await p.fill('#amend','大白菜每袋十公斤');await p.click('#applyEdit');await wait()
 console.log(await p.innerText('#msg'),await p.innerText('#diff'))
 assert.equal(await p.locator('[data-col=qty]').nth(3).inputValue(),'20')
}finally{await b.close()}
