import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const src=fs.readFileSync('app.js','utf8')+`
window.pose=t=>{
 playing=false
 minute=t
 const s=state()
 for(const fn of animate)fn(s.motion*10,s.exact/7.5,s)
 const arm=i=>scene.getObjectByName('arm'+i)
 const pose=i=>[arm(i).rotation.y,arm(i).children.find(c=>c.isGroup).rotation.z,scene.getObjectByName('press'+i).position.y]
 return [pose(1),pose(2),pose(3),s.rate]
}
`
const js=(await build({stdin:{contents:src,resolveDir:process.cwd()},loader:{'.hdr':'binary','.jpg':'dataurl'},bundle:true,minify:true,write:false})).outputFiles[0].text
const body=fs.readFileSync('ui.html','utf8').replace('<!--app-->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>')
const srv=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'38963',FOOD_TEST:'1'}})
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1370,height:820}})
 const errors=[]
 p.on('pageerror',e=>{errors.push(e);console.log(e.message)})
 await p.route('http://127.0.0.1:38963/',r=>r.fulfill({contentType:'text/html',body}))
 await p.goto('http://127.0.0.1:38963/#factory')
 const click=s=>p.locator(s).click(),tab=i=>click('[data-tab="'+i+'"]')
 const step=t=>p.evaluate(t=>window.pose(t),t)
 await p.waitForTimeout(950)
 const before=await step(30.1)
 await click('#scenario');await click('#toggleFault')
 const after=await step(31.31)
 assert.deepEqual(after[1],before[1]);assert.notDeepEqual(after[0],before[0]);assert.notDeepEqual(after[2],before[2]);assert.equal(after[3],50)
 await p.waitForTimeout(1300)
 await p.screenshot({path:'/tmp/stopfm.png'})
 await click('#machineStop');await click('#toggleFault')
 assert.notDeepEqual((await step(32.7))[1],after[1])
 assert.deepEqual((await step(30.5))[1],before[1])
 await click('#scenario');await click('#school')
 await click('#accept0');await click('#accept1')
 assert.match(await p.innerText('#allocation'),/200 kg.*100 kg/)
 assert(await p.isDisabled('#commitTransfer'))
 await click('#chainOk');await click('#releaseOk')
 await p.screenshot({path:'/tmp/drillfm.png'})
 await click('#commitTransfer')
 await p.selectOption('#batchChoice','1')
 await p.selectOption('#custody','2')
 assert(await p.isDisabled('#accept0'))
 assert.match(await p.innerText('#allocation'),/隔离待判 300 份/)
 await click('#commitTransfer')
 assert.equal(await p.getByText('批次追溯',{exact:true}).count(),0)
 await tab(4);assert.match(await p.innerText('#work'),/配送调度/)
 await p.waitForTimeout(500)
 await p.reload();await click('#operations');await tab(5)
 await p.waitForSelector('#taskLink')
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await b.close();srv.kill()}
