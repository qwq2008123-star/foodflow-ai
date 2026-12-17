import assert from 'node:assert/strict'
import {reconcile} from './audit.js'
// 对账引擎规则测试：全部为模拟订单，不访问数据库或外部服务。
const order={id:'T-001',name:'测试学校',rows:[{food:'鸡腿',qty:140,unit:'kg'},{food:'鸡蛋',qty:360,unit:'个'}],plan:{lot:'LOT-TEST',rows:[{food:'鸡腿',qty:140,unit:'kg'},{food:'鸡蛋',qty:360,unit:'个'}]},due:'08:00'}
let a=reconcile(order,{scanned:2,loaded:2,arrived:true})
assert.equal(a.status,'matched');assert.equal(a.matched,2);assert.equal(a.mismatchCount,0);assert.match(a.verdict,/2 项商品数量全部相符/);assert.match(a.billSource,/模拟电子账单/);assert.deepEqual(a.lines.map(l=>[l.ordered,l.loaded,l.delivered,l.bill,l.diff,l.matched]),[[140,140,140,140,0,true],[360,360,360,360,0,true]])
// 账单多计：AI 自动发现并建议冲销，不篡改实际送达数量。
a=reconcile(order,{scanned:2,loaded:2,arrived:true,billRows:[{food:'鸡腿',qty:145,unit:'kg'},{food:'鸡蛋',qty:360,unit:'个'}]})
assert.equal(a.status,'mismatch');assert.equal(a.mismatchCount,1);assert.equal(a.lines[0].status,'over');assert.equal(a.lines[0].diff,5);assert.match(a.lines[0].action,/多 5kg.*红字冲销/);assert.equal(a.lines[1].matched,true);assert.equal(a.over,1);assert.match(a.verdict,/1 项差异/)
// 账单少计：建议补记应收，仍保留实送与订单数据。
a=reconcile(order,{scanned:2,loaded:2,arrived:true,billRows:[{food:'鸡腿',qty:140,unit:'kg'},{food:'鸡蛋',qty:330,unit:'个'}]})
assert.equal(a.lines[1].status,'under');assert.equal(a.lines[1].diff,-30);assert.match(a.lines[1].action,/少 30个.*补记应收/);assert.equal(a.mismatchCount,1)
// 少送达：按实收数量结算或补发，不能按全额账单默认相符。
a=reconcile(order,{scanned:2,loaded:1,arrived:true})
assert.equal(a.lines[0].matched,true);assert.equal(a.lines[1].delivered,0);assert.equal(a.lines[1].status,'short');assert.match(a.lines[1].conclusion,/少送达 360个/);assert.match(a.lines[1].action,/差异单.*按实收数量结算或补发/);assert.equal(a.status,'mismatch')
// 扫码缺口与计量单位不一致都不能放过。
a=reconcile(order,{scanned:1,loaded:2,arrived:true})
assert.equal(a.lines[1].status,'unscanned');assert.match(a.lines[1].action,/缺少扫码记录/);assert.equal(a.mismatchCount,1)
a=reconcile(order,{scanned:2,loaded:2,arrived:true,billRows:[{food:'鸡腿',qty:0.14,unit:'吨'},{food:'鸡蛋',qty:360,unit:'个'}]})
assert.equal(a.lines[0].status,'unit');assert.match(a.lines[0].action,/不一致.*不自动猜算/);assert.equal(a.mismatchCount,1)
// 尚未送达时所有实收为 0；对账由模拟完成后自动触发，而不是把账单当作实收。
a=reconcile(order,{scanned:2,loaded:2,arrived:false})
assert.ok(a.lines.every(l=>l.delivered===0&&!l.matched));assert.equal(a.status,'mismatch')
console.log('AI 自动对账规则：账实相符、账单多计/少计、少送达、未扫码、单位不一致全部通过')
