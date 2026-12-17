import assert from 'node:assert/strict'
import {planShift} from './shift-rules.mjs'
import {chooseSupport} from './fault-tour.js'
const roster=[[7,2],[12,4],[10,3],[20,5],[12,12],[6,3]]
const additions=(qty,trips,extra)=>planShift(qty,trips,roster,extra).map(r=>r.add)
assert.deepEqual(additions(9000,6,0),[0,0,0,0,0,0])
assert.deepEqual(additions(18000,12,0),[0,2,1,0,0,1])
assert.deepEqual(additions(18000,12,2),[0,2,1,2,0,1])
assert.deepEqual(additions(9000,14,0),[0,0,0,0,2,0])
const late=n=>[{fixed:{late:n}}]
assert.equal(chooseSupport(late(0),late(0)),0)
assert.equal(chooseSupport(late(3),late(3)),0)
assert.equal(chooseSupport(late(5),late(2)),2)
console.log('排班、技能缺口、临时增派和无需增派测试通过')
