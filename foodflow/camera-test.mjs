import {mockFlash} from './test-flash-mock.mjs'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1440,height:940}})
 p.setDefaultTimeout(10000)
 const posts=[],errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.method()==='POST')posts.push(new URL(r.url()).pathname)})
 await p.addInitScript(()=>{
  window.tracks=[]
  navigator.mediaDevices.getUserMedia=async opts=>{
   if(window.rejectCamera)throw new DOMException('denied','NotAllowedError')
   if(opts.audio)throw Error('unexpected audio')
   const c=document.createElement('canvas');c.width=1080;c.height=650
   const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='black';g.font='48px PingFang SC'
   ;['永联学校食堂','土豆 50斤','西红柿 30斤','上海青 20斤','大白菜 2袋','鸡蛋 100个'].forEach((v,i)=>g.fillText(v,210,105+i*86))
   window.movePage=()=>{
    const frame=g.getImageData(0,0,c.width,c.height)
    const timer=setInterval(()=>{g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.putImageData(frame,Math.floor(performance.now()/310)%3*140,0)},100)
    window.freezePage=()=>{clearInterval(timer);g.putImageData(frame,0,0)}
   }
   window.surface=c;const stream=c.captureStream(10);window.tracks.push(stream.getVideoTracks()[0]);return stream
  }
 })
 await mockFlash(p)
 await p.goto('http://127.0.0.1:3796/command#intake')
 const click=id=>p.click('#'+id)
 await click('cameraOrder')
 await p.waitForSelector('#captureOrder:enabled')
 await p.screenshot({path:'/tmp/camera-live.png'})
 await click('captureOrder')
 await p.waitForSelector('#usePhoto:enabled')
 console.log(await p.inputValue('#camText'))
 await p.screenshot({path:'/tmp/camera-read.png'})
 assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')))
 await click('retryCam')
 await p.waitForSelector('#captureOrder:enabled')
 await click('captureOrder')
 await p.waitForSelector('#usePhoto:enabled')
 await p.fill('#camText','永联学校食堂\n土豆 50斤\n西红柿 30斤')
 await click('usePhoto');await p.waitForSelector('#approve')
 assert.equal(await p.locator('[data-remove]').count(),2)
 assert.equal(await p.locator('[data-col=qty]').first().inputValue(),'25')
 await click('cameraOrder');await p.waitForSelector('#captureOrder:enabled');await p.keyboard.press('Escape')
 await p.waitForSelector('#orderCamera',{state:'detached'})
 assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')))
 await p.evaluate(()=>window.rejectCamera=true)
 await click('cameraOrder')
 await p.waitForSelector('#retryCam')
 assert.match(await p.innerText('#camStatus'),/权限/)
 await click('camClose')
 assert.equal(await p.locator('[data-remove]').count(),2)
 assert.deepEqual(posts,['/vision','/vision','/ai']);assert.deepEqual(errors,[])
 await p.reload()
 posts.length=0
 await p.fill("#source","")
 await click('deep')
 await p.waitForSelector('#orderCamera.scanning')
 await p.evaluate(()=>movePage())
 await p.waitForTimeout(2000)
 assert.deepEqual(posts,[])
 await p.evaluate(()=>freezePage())
 await p.waitForSelector('#approve',{timeout:6500})
 assert.equal(await p.locator('[data-remove]').count(),5)
 assert.deepEqual(posts,['/scan','/vision'])
 assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')))
 assert.deepEqual(errors,[])
 console.log('camera OK · live scan OK')
 if(process.env.ORDER_FIXTURE){
  const image=(await import('node:fs')).readFileSync(process.env.ORDER_FIXTURE).toString('base64')
  await p.reload()
  await p.fill('#source','')
  await p.route('**/vision',r=>r.fulfill({json:{text:'',rows:[]}}))
  posts.length=0
  await click('deep')
  await p.waitForSelector('#orderCamera.scanning')
  await p.evaluate(()=>{const g=surface.getContext('2d');g.fillStyle='#edd';g.fillRect(0,0,1080,650);g.fillStyle='#333';g.fillText('办公室 海报',240,250);tracks.at(-1).requestFrame()})
  await p.waitForFunction(()=>document.querySelector('#camStatus').innerText.includes('正在等待订单'))
  assert.ok(!posts.includes('/vision'))
  await p.evaluate(async src=>{
   const img=new Image();img.src='data:image/png;base64,'+src;await img.decode()
   const g=surface.getContext('2d');g.fillStyle='#444';g.fillRect(0,0,1080,650);g.drawImage(img,295,0,488,650);tracks.at(-1).requestFrame()
  },image)
  await p.waitForSelector('#approve')
  console.log(posts,await p.innerText('#msg'))
  assert.deepEqual(await p.locator('[data-col=qty]').evaluateAll(list=>list.map(el=>+el.value)),[32,19,16,45,260,80])
  assert.equal(posts.filter(x=>x==='/vision').length,1)
  assert.ok(await p.evaluate(()=>tracks.every(t=>t.readyState==='ended')))
  console.log('handwriting fallback OK')
 }
}finally{await b.close()}
