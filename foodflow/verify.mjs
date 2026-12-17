import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1672,height:941}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.log(e.stack)})
 p.setDefaultTimeout(12000)
 await p.goto(process.argv[2]||pathToFileURL('食忆智配.html').href)
 const click=s=>p.locator(s).first().click(),read=s=>p.innerText(s)
 const seek=v=>p.locator('#range').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},v)
 const snap=async n=>{await p.waitForTimeout(900);await p.screenshot({path:'/tmp/flow-'+n+'.png'})}
 await p.waitForSelector('.pin')
 await seek(30);await snap('park')
 await click('#roof');await p.waitForTimeout(1300);await snap('roof')
 await click('#roof')
 await p.fill('#command','从二号仓调拨 25 公斤土豆');await click('#send');assert.equal(await p.inputValue('#amount'),'25')
 await p.fill('#amount','81');assert.ok(await p.isDisabled('#dispatch'))
 await p.fill('#amount','25');await click('#dispatch')
 await p.waitForSelector('#act');await click('#act');assert.match(await read('#content'),/在途/);await click('#close')
 await seek(32);await p.waitForFunction(()=>document.querySelector('#act').textContent.includes('验收'))
 await click('#act');await click('#receive');await click('#act')
 console.log((await read('#content')).slice(0,260));assert.match(await read('#content'),/TD-D01/)
 await click('#close');await click('#transfer');assert.match(await read('#content'),/可用 55 kg/)
 await click('#close');await seek(29);await p.waitForSelector('#statusBar',{state:'hidden'});await click('#transfer');assert.match(await read('#content'),/可用 80 kg/);await click('#close')
 await click('.pin:has-text("永联学校")');await click('#ride');await p.waitForTimeout(2150);await snap('ride')
 await click('#follow');await p.waitForTimeout(1850);await click('.pin:has-text("中央厨房")');await p.waitForSelector('body:not(.park) .stats')
 await snap('factory');await click('#home');await click('#factoryStock');await p.waitForSelector('#binPanel');await click('#exitStore')
 await click('#city');await p.waitForTimeout(1650);await click('#home');await click('#factoryStock');await p.waitForSelector('#binPanel')
 await click('#exitStore');await click('#city');await click('#routes');await p.waitForSelector('#hub[open]');await p.keyboard.press('Escape')
 await p.setViewportSize({width:390,height:844});await snap('mobile')
 assert.equal(errors.length,0);console.log('verified')
}finally{await b.close()}
