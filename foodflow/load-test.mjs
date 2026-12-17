import assert from 'node:assert/strict'
import {planOrder} from './fulfilment.js'
import {orderRun} from './order-run.js'

const element=()=>({style:{},dataset:{},setAttribute(k,v){this[k]=v},children:[],append(c){this.children.push(c)},replaceChildren(){this.children=[]}})
const elements=new Map()
globalThis.document={createElement:element,getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)}}
globalThis.location={hash:''}
for(const kg of [30,60,120,180,360]){
 const checked=[{qty:kg,k:5,shortage:0,food:'马铃薯',unit:'kg'}]
 const o={id:'sample',step:5,area:'北区',due:'07:00',process:true,name:'学校',checked,rows:checked,log:[]}
 const p=o.plan=planOrder(o,{})
 const run=orderRun()
 run.receive([o])
 const at=t=>{run.seek(t);return run.tick(0,1)}
 const start=p.start-p.begin
 const a=at(start+1),b=at(start+2)
 assert.equal(b.machine.work,2*p.rate)
 assert.ok(Math.abs((b.motion.time-a.motion.time)*6-p.rate)<1e-7)
 assert.equal(at(start+p.minutes).machine.work,kg)
 assert.equal(at(start+p.minutes).phase,'分拣装车')
 assert.equal(at(p.total).clock,'07:00')
 assert.equal(at(p.total).outbound,1)
 assert.equal(at(p.total).phase,'模拟送达')
 at(start+2)
 const fault=elements.get('lineFault')
 fault.onclick()
 const c=at(start+3)
 assert.ok(Math.abs(c.motion.cellBeat-b.motion.cellBeat)<1e-7)
 assert.ok(Math.abs(c.machine.work-(2+2/3)*p.rate)<1e-7)
 fault.onclick()
 const d=at(start+4)
 assert.ok(d.motion.cellBeat>c.motion.cellBeat)
 assert.ok(Math.abs(d.machine.work-c.machine.work-p.rate)<1e-7)
 console.log(kg,p.rate,p.minutes,p.sort,p.total)
}

// Overlapping orders in one rehearsal. Include a direct shipment and a
// pre-booked second batch to check that waiting isn't counted twice.
function sample(id,process=true,slots=[]){
 const checked=[{qty:60,k:5,shortage:0,food:'马铃薯',unit:'kg'}]
 const o={id:String(id),created:id,step:5,area:'北区',due:'07:00',process,name:'学校'+id,checked,rows:checked,log:[]}
 o.plan=planOrder(o,{slots})
 return o
}
const first=sample(1),second=sample(2,true,[{start:394,end:404}]),direct=sample(3,false),third=sample(4)
const run=orderRun(), get=id=>elements.get(id)
run.receive([first])
run.seek(10)
run.receive([first,second,direct,third])
get('liveQueue').onclick()
const queueText=()=>get('waitingList').children.map(r=>r.children.map(e=>e.textContent).join(' '))
assert.match(queueText()[0],/06:44 开工 07:10 送达/)
assert.match(queueText()[1],/原料直配 07:00 送达/)
get('lineFault').onclick()
assert.equal(get('kitchenRemaining').textContent,'剩余 48 kg · 12 分钟')
assert.match(queueText()[0],/06:48 开工 07:14 送达/)
assert.match(queueText()[2],/06:58 开工 07:24 送达/)
assert.equal(second.plan.eta,430)
run.seek(13)
get('lineFault').onclick()
assert.match(queueText()[0],/06:45 开工 07:11 送达/)
run.toggle()
assert.equal(run.tick(50,1).clock,'07:01')
// 送达后保留 6.5 秒供核对账单，再自动切到下一单。
assert.equal(run.tick(4,1).phase,'模拟送达')
assert.equal(run.tick(2.5,1).phase,'新订单')
assert.equal(get('liveCustomer').textContent,'学校2')
run.seek(18)
assert.equal(run.tick(0,1).phase,'等线')
run.seek(19)
assert.equal(run.tick(0,1).phase,'净菜加工')
assert.equal(get('deliveryAt').textContent,'预计送达 07:11')
assert.match(queueText()[1],/06:55 开工 07:21 送达/)
console.log('排队、故障、恢复和交接通过')
