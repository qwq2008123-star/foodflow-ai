// AI 自动对账：模拟送达后，按订单明细逐项核对 订单应收／扫码／实装／送达／模拟电子账单。
// 这是确定性的业务核对，不让大模型计算或编造数量；模型仅可在真实接入后解释差异。
const num=v=>Number(typeof v==='string'?v.replace(/[^0-9.\-]/g,''):v??0)
const fmt=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:3})

/**
 * @param order 订单；rows/checked 为订单应收明细，plan.rows 为计划明细。
 * @param facts {scanned:已扫码行数, loaded:已装车行数, arrived:是否已到达, billRows?:模拟电子账单明细}
 */
export function reconcile(order,facts={}){
 const rows=order.plan?.rows?.length?order.plan.rows:(order.checked?.length?order.checked:order.rows||[])
 const scanned=Number.isFinite(facts.scanned)?facts.scanned:rows.length
 const loaded=Number.isFinite(facts.loaded)?facts.loaded:rows.length
 const arrived=!!facts.arrived
 // 真实接入时 billRows 来自电子账单／平台对账单。当前为隔离模拟：按客户确认单生成模拟电子账单。
 const billGiven=Array.isArray(facts.billRows)
 const billRows=billGiven?facts.billRows:rows.map(r=>({food:r.food,qty:num(r.qty),unit:r.unit}))
 const lines=rows.map((r,i)=>{
  const ordered=num(r.qty)
  const loadedQty=i<loaded?ordered:0
  const delivered=arrived?loadedQty:0
  const bill=billRows[i]?num(billRows[i].qty):0
  const billUnit=billRows[i]?.unit||r.unit
  const diff=Math.round((bill-delivered)*1000)/1000
  const stockDiff=Math.round((delivered-ordered)*1000)/1000
  const scanOk=i<scanned
  const matched=scanOk&&Math.abs(diff)<1e-9&&Math.abs(stockDiff)<1e-9&&billUnit===r.unit
  let code='ok',conclusion='相符',action=''
  if(billUnit!==r.unit){code='unit';conclusion='单位不一致';action=`账单单位「${billUnit}」与订单单位「${r.unit}」不一致，转人工确认换算关系，系统不自动猜算。`}
  else if(!scanOk){code='unscanned';conclusion='未扫码';action=`${r.food}缺少扫码记录，暂停按账结算并补扫或复核实物。`}
  else if(stockDiff<0){code='short';conclusion='少送达 '+fmt(-stockDiff)+r.unit;action=`${r.food}实送比订单少 ${fmt(-stockDiff)}${r.unit}：自动生成差异单，按实收数量结算或补发。`}
  else if(stockDiff>0&&Math.abs(diff)<1e-9){code='extra';conclusion='超送 '+fmt(stockDiff)+r.unit;action=`${r.food}实送比订单多 ${fmt(stockDiff)}${r.unit}：自动生成超送确认单，未经客户确认不自动计费。`}
  else if(diff>0){code='over';conclusion='账单多计 '+fmt(diff)+billUnit;action=`${r.food}账单比实送多 ${fmt(diff)}${billUnit}：自动生成红字冲销建议，按实际送达数量改账。`}
  else if(diff<0){code='under';conclusion='账单少计 '+fmt(-diff)+billUnit;action=`${r.food}账单比实送少 ${fmt(-diff)}${billUnit}：自动生成补记应收建议，并通知客户确认。`}
  return {index:i+1,food:r.food,code:r.code||'',unit:r.unit,ordered,loaded:loadedQty,delivered,bill,diff,scanOk,scanned:scanOk,matched,conclusion,action,status:code}
 })
 const mismatches=lines.filter(l=>!l.matched)
 const over=lines.filter(l=>l.status==='over'||l.status==='under').length
 return {
  orderId:order.id,name:order.name,lot:order.plan?.lot||'待核验',due:order.due||'',
  billSource:billGiven?'电子账单／对账单（接入数据）':'模拟电子账单 · 按客户确认单生成',
  lines,matched:lines.length-mismatches.length,total:lines.length,mismatchCount:mismatches.length,over,
  status:mismatches.length?'mismatch':'matched',
  verdict:mismatches.length?`发现 ${mismatches.length} 项差异，已自动生成 ${mismatches.filter(l=>l.action).length} 条处置建议`:`${lines.length} 项商品数量全部相符，账实一致，无需调账`,
  actions:mismatches.map(l=>l.action).filter(Boolean),
  checkedAt:new Date().toLocaleString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})
 }
}
