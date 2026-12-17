import {catalog,canonical} from './intake.js'
import {planOrder,reserve} from './fulfilment.js'
import {create} from './supply.js'

// Two service dates share SKU codes, but never silently share physical stock.
function samples(){
 const ledger=create(false)
 return [
  ['学校采购平台','永联学校','07:00',[['土豆',100,'斤'],['青菜',300,'kg'],['鸡蛋',1500,'个']]],
  ['企业微信','永钢集团','07:30',[['青菜',200,'kg'],['大米',150,'kg']]]
 ].map(([source,name,due,items],i)=>{
  const id='SAMPLE0'+i
  const checked=items.map(([raw,n,u])=>{
   const food=canonical(raw),k=catalog.findIndex(c=>c[0]===food)
   const qty=u==='斤'?n/2:n,unit=u==='个'?u:'kg'
   const available=ledger.stock[k]
   ledger.stock[k]=Math.max(0,available-qty)
   return {food,k,qty,unit,available,shortage:Math.max(0,qty-available)}
  })
  const o={id,source,name,due,checked,process:true,area:'北区'}
  o.plan=planOrder(o,ledger);reserve(o.plan,ledger,id)
  return o
 })
}
const dateAt=ms=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(ms)
export function combined(db,d){
 const tomorrow=dateAt(Date.parse(d.date+'T12:00:00+08:00')+86400000)
 const orders=d.demo?(d.running?samples():[]):db.prepare("SELECT body FROM incoming WHERE json_extract(body,'$.demo')=0 AND json_extract(body,'$.step')=5 AND stamp>=?").all(Date.parse(d.date+'T00:00:00+08:00')).map(x=>JSON.parse(x.body)).filter(o=>dateAt(o.created)===d.date)
 const rows=[],sources=[]
 for(const g of d.goods)if(g.need||g.reserved)rows.push({date:d.date,food:g.food,unit:'kg',need:g.need,reserved:g.reserved,transfer:0,buy:g.buy})
 for(const o of orders){
  sources.push({name:o.name,source:o.source,due:o.due,lot:o.plan?.lot||'待复核',kg:o.plan?.kg||0})
  if(!o.plan||o.held)continue
  for(const t of o.plan.rows){
   let row=rows.find(r=>r.date===tomorrow&&r.food===t.food&&r.unit===t.unit)
   if(!row)rows.push(row={date:tomorrow,food:t.food,unit:t.unit,need:0,reserved:0,transfer:0,buy:0})
   for(const k of ['qty','transfer','buy']){
    const key=k==='qty'?'need':k
    row[key]=+(row[key]+t[k]).toFixed(3)
   }
  }
 }
 return {tomorrow,rows,sources}
}
