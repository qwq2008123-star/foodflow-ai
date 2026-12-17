import {build} from 'esbuild'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {writeFile,mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {chromium} from 'playwright-core'
// 驾驶室/货车车轮转动、手持扫码枪与装车机械臂抓取的专项动画回归。
// 只在临时测试包中暴露对象变换，生产页面不包含此检查接口。
const order={"id":"9a042c73-ed36-4023-80b7-79213815ca5f","name":"江南酒店","area":"西区","due":"08:00","process":false,"demo":true,"rev":15,"created":1797505197592,"step":5,"status":"已确认","rows":[{"food":"鸡腿","code":"JL001","k":3,"unit":"kg","qty":140,"bags":0},{"food":"大米","code":"DM001","k":4,"unit":"kg","qty":80,"bags":0}],"checked":[{"food":"鸡腿","code":"JL001","k":3,"unit":"kg","qty":140,"bags":0,"available":120,"shortage":20},{"food":"大米","code":"DM001","k":4,"unit":"kg","qty":80,"bags":0,"available":55,"shortage":25}],"plan":{"key":"9A042C73","rows":[{"food":"鸡腿","code":"JL001","k":3,"unit":"kg","qty":140,"bags":0,"available":120,"shortage":20,"transfer":0,"buy":20,"local":120,"depotLeft":0,"process":"直配","vendor":"鲜达生鲜","price":15.6},{"food":"大米","code":"DM001","k":4,"unit":"kg","qty":80,"bags":0,"available":55,"shortage":25,"transfer":20,"buy":5,"local":55,"depotLeft":0,"process":"直配","vendor":"丰源农贸","price":4.3}],"kg":0,"rate":0,"minutes":0,"supply":8,"sort":13,"sortSpeed":1.8,"drive":16,"due":480,"wait":0,"start":451,"begin":435,"total":45,"eta":480,"vehicle":"冷链 · 西区","lot":"LOT-9A042C73","transfer":"TR-9A042C73","purchase":"PO-9A042C73"}}
const hook="window.__anim={\n receive:o=>live.receive([o]),seek:t=>live.seek(t),toggle:()=>live.toggle(),\n info(){\n  const g=handlerRig.root.getObjectByName('handheldScanner'),beam=scene.getObjectByName('handheldScannerBeam'),box=scene.getObjectByName('cargoDock')?.children[0],root=scene.getObjectByName('dispatchRobot'),upper=scene.getObjectByName('dispatchRobotUpper'),lower=scene.getObjectByName('dispatchRobotLower'),wrist=scene.getObjectByName('dispatchRobotWrist')\n  const p=o=>{if(!o)return null;const v=o.getWorldPosition(new T.Vector3());return [+v.x.toFixed(3),+v.y.toFixed(3),+v.z.toFixed(3)]}\n  const f=s=>{const o=scene.getObjectByName('gripperFinger:'+s);return o?+Math.abs(o.position.x).toFixed(4):null}\n  const wheels=[];for(const [name,car] of [['truck',truck],...town.cars.map((c,i)=>['car'+i,c])]){const a=[];car.traverse(o=>{if(o.name.startsWith('wheelRig:'))a.push(+o.rotation.z.toFixed(4))});wheels.push([name,a])}\n  return {phase:activeRun?.phase,u:activeRun?.cargo?.u,action:activeRun?.cargo?.action,out:activeRun?.outbound,inbound:activeRun?.inbound,gun:g?.visible,gunPos:p(g),door:scene.getObjectByName('doorScannerBeam')?.visible,beam:beam?.visible,beamPos:p(beam),robot:root?.visible,upper:upper?+upper.rotation.x.toFixed(4):null,lower:lower?+lower.rotation.x.toFixed(4):null,wristRot:wrist?+wrist.rotation.x.toFixed(4):null,wristPos:p(wrist),boxPos:p(box),fingers:[f('1'),f('-1')],arm1:handlerRig.arms[1].rotation.toArray().slice(0,3).map(v=>+v.toFixed(3)),cars:town.cars.map(c=>[+c.position.x.toFixed(3),+c.position.z.toFixed(3)]),wheels}\n }\n}"
const js=(await build({stdin:{contents:fs.readFileSync('app.js','utf8')+'\n'+hook,resolveDir:process.cwd()},bundle:true,write:false,minify:true,loader:{'.hdr':'binary','.jpg':'dataurl'}})).outputFiles[0].text
const dir=await mkdtemp(join(tmpdir(),'foodflow-anim-')),file=join(dir,'test.html')
await writeFile(file,fs.readFileSync('ui.html','utf8').replace('/* INTAKE */',()=>fs.readFileSync('intake.css','utf8')).replace('<!--app-->',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>'))
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1120,height:760}});const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(40000)
 await p.goto(pathToFileURL(file).href);await p.waitForSelector('body.park #voicebar',{timeout:40000})
 await p.evaluate(o=>window.__anim.receive(o),order);await p.waitForTimeout(400)
 const at=async t=>{await p.evaluate(t=>window.__anim.seek(t),t);await p.waitForTimeout(220);return p.evaluate(()=>window.__anim.info())}
 // 备货验收：工作人员举起手持扫码枪，枪口发出红色指示光束；装车机械臂此时隐藏。
 let s=await at(12.4);assert.equal(s.phase,'备货');assert.equal(s.action,'扫码核对');assert.equal(s.gun,true);assert.equal(s.beam,true);assert.equal(s.robot,false);assert.ok(s.arm1[0]<-0.9,'inbound scanner arm should be raised');assert.ok(s.arm1[2]>.45,'scanner should be held out clearly')
 await p.screenshot({path:'/tmp/anim-verify-inbound.png'})
 let later=await at(13.2);assert.equal(later.action,'搬运入库');assert.equal(later.gun,false);assert.equal(later.beam,false)
 // 分拣装车：先扫码、再由橙色装车机器人合拢夹爪并跟着料箱完成取货—搬运—入车。
 s=await at(17.2);assert.equal(s.phase,'分拣装车');assert.equal(s.action,'扫码核对');assert.equal(s.gun,true);assert.equal(s.beam,true);assert.equal(s.robot,true);assert.ok(s.fingers[0]>.38&&s.fingers[1]>.38,'gripper waits open above scanned crate')
 assert.ok(Number.isFinite(s.upper)&&Number.isFinite(s.lower));assert.ok(Math.abs(s.wristRot+(s.upper+s.lower))<1e-3,'gripper stays level while tracking')
 await p.screenshot({path:'/tmp/anim-verify-outbound-scan.png'})
 s=await at(18.1);assert.equal(s.action,'取货');assert.equal(s.gun,false);assert.equal(s.robot,true);assert.ok(s.fingers[0]<.33&&s.fingers[1]<.33,'fingers close onto the scanned crate')
 s=await at(18.9);assert.equal(s.action,'搬往车厢');assert.equal(s.robot,true);assert.ok(s.fingers[0]<.33,'gripper stays closed while carrying');let dist=Math.hypot(s.wristPos[0]-s.boxPos[0],s.wristPos[1]-(s.boxPos[1]+.235),s.wristPos[2]-s.boxPos[2]);assert.ok(dist<.06,'wrist follows the crate, distance '+dist)
 await p.screenshot({path:'/tmp/anim-verify-carry.png'})
 s=await at(20.7);assert.equal(s.action,'装入车厢');assert.equal(s.door,true);assert.equal(s.robot,true);assert.ok(s.upper!==null&&Math.abs(s.upper-(await at(17.2)).upper)>.05,'arm joints actually move during grabbing/loading')
 await p.screenshot({path:'/tmp/anim-verify-load.png'})
 s=await at(30.2);assert.equal(s.phase,'配送');assert.equal(s.door,false);assert.equal(s.robot,false);assert.equal(s.gun,false);assert.equal(s.beam,false)
 // 真实时间播放：来料补货车与配送车在行进中四轮连续旋转。
 await p.reload();await p.waitForSelector('body.park #voicebar',{timeout:40000})
 await p.locator('#speed').evaluate(e=>{e.selectedIndex=2;e.dispatchEvent(new Event('change'))})
 await p.evaluate(o=>window.__anim.receive(o),order)
 const inbound=[],outbound=[]
 for(let k=0;k<160;k++){
  await p.waitForTimeout(120);const i=await p.evaluate(()=>window.__anim.info())
  assert.equal(i.wheels.length,4)
  for(const [name,a] of i.wheels){assert.equal(a.length,4,name+' should have four wheels');for(const v of a)assert.ok(Math.abs(v-a[0])<1e-4,name+' wheels share rotation')}
  if(i.phase==='补货'&&i.inbound>0&&i.inbound<.8)inbound.push(i.wheels[1][1][0])
  if(i.phase==='配送'&&i.out>0&&i.out<.82)outbound.push(i.wheels[2][1][0])
  if(i.phase==='模拟送达')break
 }
 const increasing=a=>new Set(a).size>=5&&a.at(-1)<a[0]-.5
 assert.ok(increasing(inbound),'supply truck wheels should roll continuously: '+JSON.stringify(inbound.filter((_,i)=>i%4===0)))
 assert.ok(increasing(outbound),'delivery truck wheels should roll continuously: '+JSON.stringify(outbound.filter((_,i)=>i%4===0)))
 // 到达后无需任何点击，AI 自动从核对中进入最终对账结论。
 await p.waitForSelector('#autoAudit:not([hidden])',{timeout:10000})
 await p.waitForFunction(()=>document.querySelector('#autoAudit').innerText.includes('AI 自动对账完成'),null,{timeout:15000})
 const audit=await p.innerText('#autoAudit')
 assert.match(audit,/账实相符/);assert.match(audit,/无需调账/);assert.match(audit,/订单应收/);assert.match(audit,/扫码实装/);assert.match(audit,/模拟送达/);assert.match(audit,/模拟账单/)
 assert.equal(await p.locator('#autoAudit tbody tr').count(),2)
 assert.deepEqual(await p.locator('#autoAudit tbody tr td:last-child').allInnerTexts(),['✓ 相符','✓ 相符'])
 assert.deepEqual(await p.locator('#autoAudit tbody tr td:nth-child(6)').allInnerTexts(),['0','0'])
 assert.match(audit,/2 项商品数量全部相符/)
 await p.screenshot({path:'/tmp/auto-audit-pass.png'})
 assert.deepEqual(errors,[])
 console.log('手持扫码枪、装车机械臂抓取、来料/配送货车四轮转动、模拟送达后AI自动对账全部通过')
}finally{await browser.close();await rm(dir,{recursive:true,force:true})}
