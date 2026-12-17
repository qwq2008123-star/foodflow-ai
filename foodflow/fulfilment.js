// Local simulation parameters. The second warehouse here is the next-day produce ledger.
const depot=[0,15,50,0,20,25,6,6,12,8]
const cleanable=new Set([1,5,6,7,8,9])
const round=x=>Math.round(x*1000)/1000
export const hhmm=m=>{
 const t=((Math.floor(m)%1440)+1440)%1440
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
}
// Simulated throughput, not a command to any production equipment.
// 60 kg = nominal load. The three stations share the rate equally.
export const lineRate=kg=>kg>0?round(Math.min(12,3+kg/20)):0
export const availableRate=(plan,fault)=>((plan.rate??6)*(fault?2:3))/3
// Half-open intervals let a batch start when the previous one finishes.
function nextSlot(requested,minutes,slots){
 let start=requested
 for(const slot of slots.slice().sort((a,b)=>a.start-b.start)){
  if(start+minutes<=slot.start)break
  start=Math.max(start,slot.end)
 }
 return start
}
// Project only the additional wait in this rehearsal. Never mutate an order
// or add the time already reserved by the enterprise desk a second time.
export function projectQueue(orders,occupied){
 const slots=occupied.slice()
 return orders.map(o=>{
  const p=o.plan
  if(!p?.kg)return o
  const start=nextSlot(p.start,p.minutes,slots)
  slots.push({start,end:start+p.minutes})
  const extra=start-p.start
  return extra?{...o,plan:{...p,start,wait:p.wait+extra,total:p.total+extra,eta:p.eta+extra}}:o
 })
}
export function planOrder(o,db){
 const key=o.id.slice(0,8).toUpperCase()
 const due=Number(o.due.slice(0,2))*60+Number(o.due.slice(3))
 const rows=o.checked.map(r=>{
  const left=db.depot?.[r.k]??depot[r.k]
  const transfer=Math.min(left,r.shortage),buy=round(r.shortage-transfer)
  return {...r,transfer,buy,local:round(r.qty-r.shortage),depotLeft:round(left-transfer),
   process:o.process&&cleanable.has(r.k)?r.k===5?'清洗 · 称重':r.k===6||r.k===7?'分级 · 包装':'净选 · 包装':'直配'}
 })
 const kg=round(rows.reduce((v,r)=>v+(r.process==='直配'?0:r.qty),0))
 const rate=lineRate(kg)
 const minutes=kg?Math.ceil(kg/rate):0
 const supply=rows.some(r=>r.buy)?8:rows.some(r=>r.transfer)?6:0
 // One sorting unit is 10 kg or 60 individually counted items.
 const load=rows.reduce((v,r)=>v+r.qty/(r.unit==='kg'?10:60),0)
 const sortSpeed=round(Math.min(1.8,.7+load*.05))
 const sort=Math.max(3,Math.ceil(load/sortSpeed))
 const drive=({东区:12,南区:14,北区:10,西区:16,中心区:8})[o.area]
 const requested=due-drive-sort-minutes
 const start=kg?nextSlot(requested,minutes,db.slots||[]):requested
 const wait=start-requested
 const total=8+supply+wait+minutes+sort+drive
 const begin=due+wait-total
 return {key,rows,kg,rate,minutes,supply,sort,sortSpeed,drive,due,wait,start,begin,total,eta:due+wait,
  vehicle:'冷链 · '+o.area,lot:'LOT-'+key,transfer:rows.some(r=>r.transfer)?'TR-'+key:'',purchase:rows.some(r=>r.buy)?'PO-'+key:''}
}
export function reserve(plan,db,id){
 db.depot??=[...depot]
 if(plan.kg)(db.slots??=[]).push({id,start:plan.start,end:plan.start+plan.minutes})
 for(const r of plan.rows){
  db.depot[r.k]=r.depotLeft
  if(r.shortage)(db.pending??=[]).push({id,k:r.k,qty:r.shortage})
 }
}
export function receiveGoods(db,id){
 for(const r of db.pending||[])if(r.id===id)db.stock[r.k]=round(db.stock[r.k]+r.qty)
 db.pending=(db.pending||[]).filter(r=>r.id!==id)
}

export function dispatch(o){
 const time=new Date().toTimeString().slice(0,5)
 const ref='FF-'+o.id.slice(0,6).toUpperCase()+' '+o.name+' · '
 const items=o.rows.map(r=>r.food+r.qty+r.unit).join('、')
 const gaps=o.checked.filter(r=>r.shortage).map(r=>r.food+r.shortage+r.unit)
 const plan=o.held?[['计调员','复核采购锁定或配送冲突，暂停发货']]:[
  ...(gaps.length?[['采购员','核实补货：'+gaps.join('、')]]:[]),
  ['仓库管理员','备货：'+items+(gaps.length?'，缺货到齐后放行':'')],
  ...(o.plan?.kg?[['净菜班组',hhmm(o.plan.start)+' 开工 · '+o.plan.kg+' kg · '+o.plan.rate+' kg/分 · '+o.plan.minutes+' 分钟，'+o.plan.lot]]:[]),
  ['分拣组','按单分拣、包装并核对 '+o.rows.length+' 项食材'],
  ['配送调度','安排'+o.area+'车辆，明天 '+o.due+' 前送达，出库前核实齐套']
 ]
 return plan.map(([who,detail],i)=>({incoming:o.id,job:o.id+'-'+i,who,note:ref+detail,detail,time,status:0}))
}
