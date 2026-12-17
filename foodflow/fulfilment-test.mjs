import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {receive} from './receiver.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE sessions(id TEXT PRIMARY KEY,revision INTEGER,body TEXT)')
const record=()=>JSON.parse(db.prepare('SELECT body FROM sessions').get().body)
const {action}=receive(db,async()=>({rows:[{food:'土豆',qty:80,unit:'kg'}]}))
const get=id=>action({action:'list'}).orders.find(o=>o.id===id)
async function submit(name,process=true){
 const {id}=action({action:'send',name,process,area:'北区',due:'07:00',text:'土豆80公斤',auto:true})
 await new Promise(r=>setImmediate(r))
 return get(id)
}
const a=await submit('学校甲'),b=await submit('学校乙')
assert.equal(a.plan.rows[0].transfer,25)
assert.equal(a.plan.rows[0].buy,10)
assert.equal(b.plan.rows[0].transfer,0)
assert.equal(b.plan.rows[0].buy,80)
assert.equal(a.plan.rate,7)
assert.equal(a.plan.minutes,12)
assert.equal(b.plan.wait,12)
assert.equal(b.plan.eta,432)
const id=a.id
const advance=(t,status)=>action({action:'task',job:t.job,status,id})
assert.ok(advance(a.jobs[2],0).error)
const sign=()=>action({action:'sign',id,rev:get(id).rev,signer:'测试收货员'})
assert.ok(sign().error)
for(const t of a.jobs){
 assert.ok(advance(t,0).ok)
 assert.ok(advance(t,1).ok)
 assert.ok(advance(t,1).error)
}
assert.equal(record().db.stock[5],80)
assert.equal(record().db.pending.length,1)
assert.ok(sign().ok)
assert.ok(sign().error)
assert.ok(get(id).signed)
assert.equal(get(id).history.length,12)
assert.equal((await submit('食堂丙',false)).plan.kg,0)
console.log('调拨预留、采购、产线冲突、任务顺序、验收入库与签收通过')
