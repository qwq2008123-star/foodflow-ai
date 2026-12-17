import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38972'}})
let b
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('测试端口不可用')})])
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const url='http://127.0.0.1:38972'
 const d=await b.newPage({viewport:{width:1490,height:1000}}),p=await b.newPage({viewport:{width:420,height:850}}),h=await b.newPage({viewport:{width:1470,height:775}})
 const errors=[]
 for(const page of [d,p,h]){page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(13000)}
 await d.goto(url+'/desk');await d.click('#processDemo')
 await d.waitForSelector('#historyBtn')
 await d.screenshot({path:'/tmp/newdesk.png',fullPage:true})
 const [documentFile]=await Promise.all([d.waitForEvent('download'),d.click('#exportPlan')])
 const {readFileSync}=await import('node:fs')
 const doc=readFileSync(await documentFile.path(),'utf8')
 assert.match(doc,/PO-/);assert.match(doc,/TR-/)
 const link=await d.locator('#inventory a.primary').getAttribute('href')
 await h.goto(url+link)
 await h.waitForSelector('#lineFault')
 await h.locator('#range').evaluate(e=>{e.value=18;e.dispatchEvent(new Event('input'))})
 await h.waitForFunction(()=>document.querySelector('#liveState').textContent==='净菜加工')
 await h.click('#lineFault')
 await h.waitForFunction(()=>document.querySelector('#liveItems').innerText.includes('07:04'))
 console.log(await h.innerText('#orderRun'))
 await h.click('#seeLine');await h.waitForTimeout(1800)
 await h.screenshot({path:'/tmp/newplant.png'})
 await h.click('#lineFault')
 await h.waitForFunction(()=>document.querySelector('#liveItems').innerText.includes('07:00'))
 await p.goto(url+await d.locator('#jobs a').getAttribute('href'))
 await p.waitForSelector('#conversation .chat')
 assert.equal(await p.locator('#sign').count(),0)
 for(let i=0;i<10;i++){
  const btn=d.locator('#jobs button').first()
  await btn.click()
  await d.waitForFunction(n=>[...document.querySelectorAll('#jobs .job .pill')].reduce((s,e)=>s+['待接收','处理中','已完成'].indexOf(e.innerText),0)===n,i+1)
 }
 await p.fill('#signer','学校收货员');await p.click('#sign')
 await d.waitForFunction(()=>document.querySelector('#detail').innerText.includes('已签收'))
 await d.reload();await d.click('#historyBtn')
 assert.match(await d.innerText('#trailBody'),/客户签收 · 学校收货员/)
 assert.equal(await h.locator('#trace').count(),0)
 assert.deepEqual(errors,[])
 console.log('演示排程、故障、恢复、签收和追溯通过')
}finally{server.kill();await b?.close()}
