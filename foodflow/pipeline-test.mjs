import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
const dir=await mkdtemp(tmpdir()+'/flow-')
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38980',FOOD_INBOX:dir}})
server.stderr.pipe(process.stderr)
let b
try{
 await once(server.stdout,'data')
 b=await chromium.launch({channel:'chrome'})
 const p=await b.newPage({viewport:{width:1470,height:880}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 await p.goto('http://127.0.0.1:38980/desk')
 const list=()=>p.evaluate(async()=> (await (await fetch('/inbox',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({action:'list'})})).json()).orders)
 await p.click('#multi')
 await p.waitForFunction(()=>document.querySelector('#streams').innerText.includes('已发现 4 笔'))
 await p.screenshot({path:'/tmp/scanfeed.png'})
 await p.waitForFunction(()=>document.querySelectorAll('.lane').length===4)
 await p.waitForTimeout(2600)
 await p.screenshot({path:'/tmp/stream.png'})
 await p.waitForFunction(()=>Array.from(document.querySelectorAll('.lane .pass')).length===24,null,{timeout:13500})
 await p.waitForTimeout(1400)
 console.log(await p.innerText('#pipeline'))
 await p.screenshot({path:'/tmp/stream2.png'})
 const orders=await list()
 assert.equal(new Set(orders.map(o=>o.name)).size,4)
 assert.equal(orders.find(o=>o.name==='江南酒店').checked[1].shortage,25)
 assert.equal(orders.filter(o=>o.plan.kg).length,2)
 assert.ok(orders.filter(o=>o.jobs.some(t=>t.status===1)).length>=2)
 await p.setViewportSize({width:390,height:840})
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 const file=JSON.stringify({name:'文件测试食堂',externalId:'C-123',area:'北区',day:'明天',due:'06:50',auto:true,items:[{food:'土豆',qty:6,unit:'斤'}]})
 for(const name of ['1','2'])await writeFile(dir+'/'+name+'.json',file)
 await writeFile(dir+'/bad.json','{')
 await p.waitForFunction(()=>document.querySelector('#streams').innerText.includes('文件测试食堂'))
 await p.waitForFunction(()=>document.querySelector('#scanIssues').innerText.includes('bad.json'))
 const real=(await list()).filter(o=>!o.demo)
 assert.equal(real.length,1);assert.equal(real[0].rows[0].qty,3);assert.equal(real[0].jobs[0].status,0)
 await p.waitForFunction(()=>document.querySelector('#streams').innerText.match(/全部任务完成/g)?.length===4,null,{timeout:48000})
 assert.ok((await list()).filter(o=>o.demo).every(o=>o.arrived&&!o.signed))
 assert.deepEqual(errors,[])
 console.log('通过')
}finally{server.kill();await b?.close();await rm(dir,{recursive:true,force:true})}
