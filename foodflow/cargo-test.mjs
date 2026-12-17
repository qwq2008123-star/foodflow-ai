import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'38976',FOOD_TEST:'1'}})
let b
try{
 await once(server.stdout,'data')
 const url='http://127.0.0.1:38976'
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const d=await b.newPage({viewport:{width:1470,height:850}})
 await d.goto(url+'/desk')
 const p=await b.newPage({viewport:{width:1470,height:850}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url+'/command')
 // Verify default panorama, explicit tracking, and returning to panorama.
 await p.locator('#speed').evaluate(e=>{e.selectedIndex=2;e.dispatchEvent(new Event('change'))})
 await p.evaluate(()=>{
  window.shots=[]
  function watch(){
   const phase=document.querySelector('#liveState').textContent
   const shot=[phase,document.querySelector('#sceneView').value,document.querySelector('#follow').textContent]
   if(phase&&phase!==window.shots.at(-1)?.[0])window.shots.push(shot)
   if(phase!=='模拟送达')requestAnimationFrame(watch)
  }
  watch()
 })
 await d.selectOption('#batch','3')
 await d.click('#processDemo')
 await d.waitForSelector('#historyBtn')

 await p.waitForSelector('#lineFault')
 const seek=async time=>{
  await p.locator('#range').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},time)
  await p.waitForTimeout(450)
 }
 for(const t of [6,14,47]){
  await seek(t)
  assert.equal(await p.inputValue('#sceneView'),'air')
  assert.equal(await p.innerText('#follow'),'跟随车辆')
 }
 await p.click('#follow')
 assert.equal(await p.inputValue('#sceneView'),'tracking')
 await p.selectOption('#sceneView','air')
 await seek(48)
 assert.equal(await p.innerText('#follow'),'跟随车辆')
 await seek(0)
 await p.evaluate(()=>window.shots=[])
 await p.click('#scanFollow')
 await p.click('#livePause')
 await p.waitForSelector('#scanBoard')
 assert.equal(await p.innerText('#scanFollow'),'退出跟拍')
 await p.waitForFunction(()=>window.shots.at(-1)?.[0]==='模拟送达',null,{timeout:90000})
 const shots=await p.evaluate(()=>window.shots)
 console.log(shots)
 for(const [phase,view] of Object.entries({'备货':'unload','净菜加工':'line','分拣装车':'load','配送':'tracking','模拟送达':'arrival'})){
  assert.ok(shots.some(([state,camera])=>state===phase&&camera===view))
 }
 assert.ok(shots.some(([state,,follow])=>state==='配送'&&follow==='返回全景'))
 for(const [time,shot] of [[6,'supply'],[12.36,'scan'],[14.16,'move'],[15.3,'refilled'],[21,'process'],[33,'load'],[37.6,'loaded'],[42.9,'complete'],[47,'depart'],[53,'arrival']]){
  await p.locator('#range').evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input'))},time)
  await p.waitForTimeout(610)
  assert.equal(await p.locator('#scanBoard').isVisible(),true)
  assert.equal(await p.inputValue('#sceneView'),time<12?'tracking':time<16?'unload':time<31?'line':time<43?'load':time<53?'tracking':'arrival')
  assert.equal(await p.innerText('#follow'),['supply','depart'].includes(shot)?'返回全景':'跟随车辆')
  assert.match(await p.innerText('#scanRows'),/马铃薯.*30kg/)
  if(['supply','refilled','process'].includes(shot)){
   const balance=await p.locator('#scanRows td:nth-child(4)').allTextContents()
   assert.deepEqual(balance,shot==='refilled'?['30kg','40kg','50kg']:['0kg','0kg','0kg'])
  }
  console.log(shot,await p.innerText('#scanTitle'),await p.innerText('#scanCount'))
  await p.screenshot({path:'/tmp/'+shot+'.png'})
 }
 assert.match(await p.innerText('#scanCount'),/装车 3\/3/)
 await p.click('#recheck')
 await p.waitForFunction(()=>document.querySelector('#sceneView').value==='unload')
 await p.click('#reloadCargo')
 await p.waitForFunction(()=>document.querySelector('#sceneView').value==='load')
 await p.selectOption('#sceneView','yard')
 await p.locator('#range').evaluate(e=>{e.value=47;e.dispatchEvent(new Event('input'))})
 await p.waitForFunction(()=>document.querySelector('#liveState').textContent==='配送')
 assert.equal(await p.inputValue('#sceneView'),'yard')
 assert.equal(await p.locator('#scanBoard').isVisible(),false)
 assert.deepEqual(errors,[])
 console.log('自动跟拍、回看和手动接管通过')
}finally{server.kill();await b?.close()}
