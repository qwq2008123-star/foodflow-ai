import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',PORT:'38986'}})
let browser
try{
 await once(server.stdout,'data')
 // Probe only in the test page, using the same app source as build.mjs.
 const probe=`window.pose=()=>({
  arms:[1,2,3].map(n=>{const root=scene.getObjectByName('arm'+n);return [root.rotation.y,root.children.find(c=>c.isGroup).rotation.z]}),
  worker:workers[12].children[0].rotation.y,
  trays:scene.children.filter(c=>c.name==="testMeal"&&c.visible).length,
  idle:activeRun?.idle,phase:activeRun?.phase,progress:activeRun?.time,drive:activeRun?.outbound
 })`
 const js=(await build({stdin:{contents:readFileSync('app.js','utf8').replace('scene.add(tray);','tray.name="testMeal";scene.add(tray);')+probe,resolveDir:process.cwd()},bundle:true,write:false,minify:true,loader:{'.hdr':'binary','.jpg':'dataurl'}})).outputFiles[0].text
 const instrumented=readFileSync('ui.html','utf8').replace('<!--app-->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>')
 browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await browser.newPage({viewport:{width:1470,height:835}})
 await p.route('**/kitchen',route=>route.fulfill({contentType:'text/html;charset=utf-8',body:instrumented}))
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const url='http://127.0.0.1:38986'
 await p.goto(url+'/operations#local')
 await p.click('#start')
 await p.waitForFunction(()=>document.querySelector('#livePhase').innerText.includes('空载巡检'))
 const frame=p.frames().find(f=>f.url().includes('/kitchen'))
 async function observe(idle){
  const poses=await frame.evaluate(async()=>{
   const t=performance.now(),poses=[]
   do{await new Promise(requestAnimationFrame);poses.push(window.pose())}while(performance.now()-t<2600||poses.length<20)
   return poses
  })
  assert.equal(poses[0].idle,idle)
  assert.ok(poses.every(v=>idle?v.trays===0:v.trays>0))
  for(const i of [0,1,2])assert.ok(poses.some(v=>v.arms[i].some((a,j)=>Math.abs(a-poses[0].arms[i][j])>.01)),'arm '+i)
  assert.ok(poses.some(v=>Math.abs(v.worker-poses[0].worker)>.001))
  if(idle)assert.ok(poses.every(v=>v.progress===0&&v.drive===0))
  else assert.ok(poses.at(-1).progress>poses[0].progress)
  console.log(poses[0].phase,poses.length,'frames · joints and staff moving',poses[0].progress,poses.at(-1).progress)
 }
 await observe(true)
 await p.screenshot({path:'/tmp/idleKitchen.png'})
 const customer=await browser.newPage()
 await customer.goto(url+'/customer')
 await customer.click('#todayMeal');await customer.fill('#mealName','测试学校')
 await customer.selectOption('#mealKind','学校');await customer.fill('#mealLunch','1000')
 await customer.click('#mealSend')
 await p.bringToFront()
 await p.waitForFunction(()=>document.querySelector('#livePhase').innerText.includes('午餐'))
 await observe(false)
 await p.screenshot({path:'/tmp/activeKitchen.png'})
 assert.deepEqual(errors,[])
}finally{server.kill();await browser?.close()}
