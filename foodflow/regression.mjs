import {localParse} from './supply.js'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 p.setDefaultTimeout(8000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const click=s=>p.locator(s).first().click()
 const command=async t=>{await p.fill('#command',t);await click('#send')}
 await p.goto(pathToFileURL('食忆智配.html').href)
 await p.waitForSelector('.pin')
 await command('从二号仓调拨二十十公斤土豆')
 if(await p.isVisible('#amount')){errors.push('无效中文数量被当作 '+await p.inputValue('#amount'));await click('#close')}
 await command('从二号仓调拨五十斤土豆')
 assert.equal(await p.inputValue('#amount'),'25');await click('#close')
 await click('#operations')
 for(const s of ['实验学校 今天12:00 鸡腿饭 -20份','实验学校 今天12:00 鸡腿饭 1.5份','实验学校 今天12:00 鸡腿饭 1份 鸡腿饭 2份']){
  assert.equal(localParse(s).rows.length,0)
 }
 assert.equal(+localParse('实验学校 今天12:00 鸡腿饭 120份').rows[0].qty,120)
 await click('#dismiss');await click('#home')
 await p.waitForTimeout(150);await p.mouse.move(600,400);await p.mouse.wheel(0,-60)
 await p.waitForTimeout(1700)
 if(await p.locator('body.park').count())errors.push('切换工厂时滚轮打断导致停在园区')
 console.log(errors);assert.deepEqual(errors,[])
}finally{await b.close()}
