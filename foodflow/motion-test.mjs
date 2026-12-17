import {build} from 'esbuild'
import fs from 'node:fs'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'

// Expose joint positions only in this temporary test bundle. Never add a
// control interface or test orders to the shipped page.
const inspect=`
 window.verifyMotion={
  receive:live.receive,seek:live.seek,toggle:live.toggle,
  pose(){
   const arms=[1,2,3].map(id=>{
    const root=scene.getObjectByName('arm'+id)
    const shoulder=root.children.find(child=>child.isGroup)
    return [root.rotation.y,shoulder.rotation.z]
   })
   return {arms,x:workers[0].position.x,torso:workers[3].children[0].rotation.y,
     phase:activeRun?.phase,qty:activeRun?.machine?.work,clock:activeRun?.time}
  }
 }
`
const js=(await build({stdin:{contents:fs.readFileSync('app.js','utf8')+inspect,resolveDir:process.cwd()},bundle:true,write:false,minify:true,loader:{'.hdr':'binary','.jpg':'dataurl'}})).outputFiles[0].text
const dir=await mkdtemp(join(tmpdir(),'foodflow-test-'))
const file=join(dir,'test.html')
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 await writeFile(file,fs.readFileSync('ui.html','utf8').replace('<!--app-->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(file).href+'#line')
 await p.waitForSelector('body.park #sceneView')
 async function compare(label,paused=false,fault=false){
  const frames=await p.evaluate(async()=>{
   const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   await frame()
   // A gripper dwells at pickup and release. Observe a sequence rather
   // than comparing two frames that may both fall within a dwell.
   const start=performance.now(),poses=[verifyMotion.pose()]
   do{await frame();poses.push(verifyMotion.pose())}
   while(performance.now()-start<1050||poses.length<7)
   return poses
  })
  const a=frames[0],b=frames.at(-1)
  console.log(label,a.phase,a.clock,b.clock)
  if(paused){assert.deepEqual(a,b);return}
  assert.notEqual(a.x,b.x)
  assert.notEqual(a.torso,b.torso)
  for(let i=0;i<3;i++){
   const delta=Math.max(...frames.flatMap(pose=>a.arms[i].map((angle,j)=>Math.abs(angle-pose.arms[i][j]))))
   assert.ok(fault&&i===1?delta<1e-7:delta>1e-7,'arm '+(i+1)+' at '+label)
  }
  if(label==='送达后'){assert.equal(a.clock,b.clock);assert.equal(b.qty,60)}
 }
 await compare('无订单')
 await p.evaluate(()=>verifyMotion.receive([{id:'test-0001',name:'学校',step:5,created:1,log:[],rows:[{food:'番茄',qty:60,unit:'kg'}],due:'07:00',area:'北区',checked:[{shortage:1,food:'番茄',unit:'kg'}],plan:{kg:60,minutes:10,supply:8,sort:6,drive:10,rows:[]}}]))
 const jump=n=>p.evaluate(t=>{verifyMotion.seek(t);verifyMotion.toggle()},n)
 await jump(5);await compare('补货')
 await p.evaluate(()=>verifyMotion.toggle());await compare('暂停',true)
 await jump(18);await p.click('#lineFault');await compare('故障',false,true)
 await p.click('#lineFault');await compare('恢复')
 await jump(36);await compare('配送')
 await p.evaluate(()=>{const t=Number(document.querySelector('#range').max);verifyMotion.seek(t-.01);verifyMotion.toggle()})
 await p.waitForFunction(()=>verifyMotion.pose().phase==='模拟送达')
 await compare('送达后')
 assert.deepEqual(errors,[])
}finally{await browser.close();await rm(dir,{recursive:true,force:true})}
