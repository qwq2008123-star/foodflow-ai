import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:3796/command#intake')
 await p.waitForSelector('#approve')
 for(const [width,height] of [[1440,900],[1280,720],[390,844]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(280)
  const v=await p.evaluate(()=>{
   const dialog=document.querySelector('#hub'),a=document.querySelector('#approve').getBoundingClientRect()
   return [dialog.scrollWidth-dialog.clientWidth,a.bottom,document.elementFromPoint(a.x+10,a.y+10)?.closest('button')?.id]
  })
  console.log(width,v)
  await p.screenshot({path:'/tmp/layout-'+width+'.png'})
  assert.equal(v[0],0);assert.ok(v[1]<height);assert.equal(v[2],'approve')
 }
 assert.doesNotMatch(await p.innerText('#hub'),/deepseek/i)
 let called=false
 await p.route('**/ai',async r=>{
  called=r.request().postDataJSON().kind==='order'
  await r.fulfill({json:{rows:[{name:'测试学校',qty:8,food:'土豆',unit:'斤',day:'明天',area:'北区',due:'07:00'}]}})
 })
 await p.click('#deep')
 await p.waitForFunction(()=>document.querySelector('[data-col=name]')?.value==='测试学校')
 assert.ok(called)
 assert.deepEqual(errors,[])
}finally{await b.close()}
