import {DatabaseSync} from 'node:sqlite'
import assert from 'node:assert/strict'
import {receive} from './receiver.mjs'
const db=new DatabaseSync(':memory:')
db.exec('CREATE TABLE sessions(id TEXT PRIMARY KEY,revision INTEGER,body TEXT)')
const record=()=>JSON.parse(db.prepare('SELECT body FROM sessions').get().body)
const {action}=receive(db,async()=>({rows:[{food:'土豆',qty:2,unit:'斤'}]}))
async function order(name,auto=true){
 const {id}=action({action:'send',name,area:'北区',due:'07:00',text:'土豆2斤',auto})
 await new Promise(r=>setImmediate(r))
 return action({action:'list'}).orders.find(o=>o.id===id)
}
const manual=await order('食堂甲',false)
const a=await order('食堂乙')
assert.deepEqual(a.jobs.map(t=>t.who),['仓库管理员','分拣组','配送调度'])
assert.equal(record().db.rows[0].qty,1)
const request={action:'task',id:a.id,job:a.jobs[0].job,status:0}
assert.ok(action(request).ok)
assert.ok(action(request).error)
action({action:'confirm',id:manual.id,rev:manual.rev})
assert.equal(action({action:'get',id:manual.id}).order.step,4)
const state=record()
state.db.stage=1
db.prepare('UPDATE sessions SET body=?').run(JSON.stringify(state))
const b=await order('食堂丙')
assert.ok(b.held)
assert.deepEqual(b.jobs.map(t=>t.who),['计调员'])
assert.equal(record().db.rows.length,1)
console.log('库存充足、重复接收、库存变化、采购锁定通过')
