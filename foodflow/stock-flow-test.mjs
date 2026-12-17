import assert from 'node:assert/strict'
import {stockFlow} from './stock-flow.js'
import {planOrder} from './fulfilment.js'
const rows=[{k:5,qty:25,available:45,shortage:0},{k:7,qty:15,available:5,shortage:10},{k:9,qty:20,available:10,shortage:10}]
const plan=planOrder({id:'demo',due:'07:00',area:'北区',checked:rows,process:true},{})
assert.equal(plan.eta,420)
assert.equal(plan.begin+4+plan.supply+4+plan.minutes+plan.sort+plan.drive,420)
const snapshot=(pick,prep)=>stockFlow(plan.rows,pick,prep).bins.map(b=>b.balance)
assert.deepEqual(snapshot(0,0),[45,5,10])
assert.deepEqual(snapshot(1,0),[20,0,0])
assert.deepEqual(snapshot(1,.4),[20,0,0])
assert.deepEqual(snapshot(1,.6),[20,10,0])
assert.deepEqual(snapshot(1,.81),[20,10,10])
assert.deepEqual(snapshot(1,1),[20,0,0])
assert.deepEqual(snapshot(1,.81),[20,10,10])
for(let i=0;i<=1000;i++){
 const flow=stockFlow(plan.rows,1,i/1000)
 for(const b of flow.bins){
  assert.ok(b.balance>=0)
  assert.equal(b.balance+b.picked+b.issued,b.initial+b.received)
  if(b.issued)assert.equal(b.remaining,0)
 }
}
const full=planOrder({id:'test',due:'07:00',area:'北区',checked:rows.slice(0,1)},{})
assert.equal(full.supply,0)
console.log('核对出库、在途、补货、齐套、时间回拨、无缺口与 07:00 送达通过')
