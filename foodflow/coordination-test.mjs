import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
const manager=randomUUID(),key=randomUUID(),port='38723',origin='http://127.0.0.1:'+port
const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,FOOD_TEST:'1',FOOD_INBOX:'',PORT:port,FOOD_MANAGER_KEY:manager,FOOD_BRIDGE_KEY:key}})
try{
 await Promise.race([once(server.stdout,'data'),once(server,'exit').then(()=>{throw Error('启动失败')})])
 const post=async(body,bridge=false)=>await (await fetch(origin+(bridge?'/bridge':'/daily'),{method:'POST',headers:bridge?{'x-bridge-key':key}:{origin,'x-food':'1'},body:JSON.stringify(body)})).json()
 let d=await post({action:'get'})
 const act=async(action,args={})=>{
  const data=await post({action,date:d.date,rev:d.rev,...args})
  assert.ok(!data.error,data.error)
  d=data
 }
 const order={name:'学校',externalId:'T01',day:'明天',area:'北区',due:'07:30',auto:true,items:[{food:'土豆',qty:160,unit:'斤'}]}
 const sent=await post({action:'order',order},true)
 assert.ok(sent.id)
 assert.equal((await post({action:'order',order},true)).duplicate,true)
 await new Promise(resolve=>setTimeout(resolve,800))
 await act('get')
 assert.equal(d.ledger.sources.length,1)
 assert.equal(d.ledger.rows[0].need,80)
 assert.equal(d.ledger.rows[0].buy,10)
 await act('add',{name:'企业',kind:'企业',lunch:9000,dinner:3000})
 await act('start')
 await act('support')
 const pass={secret:manager,actor:'测试主管',decision:'通过'}
 await act('audit',{...pass,type:'staff'})
 assert.ok(d.add>0)
 await act('approve')
 assert.ok((await post({action:'audit',date:d.date,rev:d.rev,...pass,secret:'x',type:'purchase'})).error)
 await act('audit',{...pass,type:'purchase'})
 const {purchase}=await post({action:'pending'},true)
 assert.equal(purchase.ref,d.approved.ref)
 d=await post({action:'receipt',date:d.date,rev:d.rev,ref:purchase.ref,number:'ERP-001'},true)
 assert.equal(d.approved.receipt,'ERP-001')
 await act('cancel',{id:d.orders[0].id,qty:1000,parts:[1000,0,0,0,0],fee:0})
 assert.equal(d.reconcile[0].ref,purchase.ref)
 assert.ok((await post({action:'approve',date:d.date,rev:d.rev})).error)
 await act('settle',{secret:manager,ref:purchase.ref,note:'测试撤回'})
 await act('approve')
 const sample=await post({demo:true,action:'get'})
 assert.equal(sample.ledger.sources.length,0)
 console.log('跨日核算、重复提交、主管审批、平台回执、退餐对账及隔离通过')
}finally{server.kill()}
