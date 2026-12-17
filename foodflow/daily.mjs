import {randomUUID} from 'node:crypto'
const sum=(rows,f)=>rows.reduce((total,r)=>total+f(r),0)
import {roles,capacity,planShift} from './shift-rules.mjs'
const recipes=[['大米',110,1,850],['鸡腿',150,1.04,1300],['青菜',100,1.08,800]]
export const stages=['未采购','已采购未加工','已切配','已烹饪','已装车']
import {sample} from './shift-rules.mjs'
const dateKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const valid=(v,max=50000)=>Number.isInteger(v)&&v>=0&&v<=max
const now=()=>Date.now()
function blank(){
 return {rev:0,running:false,orders:[],roster:roles.map(r=>r.slice(2)),inventory:recipes.map(r=>r[3]),cases:[],reports:[],log:[],approved:null}
}
function add(s,name,kind,lunch,dinner){
 check(typeof name==='string'&&name.trim()&&name.length<=36&&['学校','企业'].includes(kind),'请填写客户和类型')
 check(valid(lunch)&&valid(dinner)&&lunch+dinner>0,'餐数须为整数，每餐最多 50000 份')
 check(!s.orders.some(o=>o.name===name.trim()),'该客户已有当日计划，请勿重复录入')
 s.orders.push({id:randomUUID(),name:name.trim(),kind,lunch,dinner,original:dinner,created:now()})
}
function log(s,message){s.log.unshift({message,at:now()})}
function summary(s){
 const lunch=sum(s.orders,o=>o.lunch),dinner=sum(s.orders,o=>o.dinner),total=lunch+dinner
 const cap=capacity
 const groups=['企业','学校'].map(kind=>{
  const orders=s.orders.filter(o=>o.kind===kind)
  const l=sum(orders,o=>o.lunch),d=sum(orders,o=>o.dinner)
  return {kind,lunch:l,dinner:d,total:l+d,am:sum(orders,o=>Math.ceil(o.lunch/cap)),pm:sum(orders,o=>Math.ceil(o.dinner/cap))}
 })
 const am=sum(groups,g=>g.am),pm=sum(groups,g=>g.pm)
 const staff=planShift(total,Math.max(am,pm),s.roster)
 // Food already purchased or processed for cancelled orders is not free stock.
 const committed=sum(s.cases,c=>c.qty-c.parts[0])
 const goods=recipes.map(([food,grams,factor],i)=>{
  const kg=q=>Math.ceil(q*grams*factor/10-1e-8)/100
  const stock=s.inventory[i],need=kg(total),reserved=kg(committed)
  return {food,grams,factor,stock,need,reserved,buy:Math.max(0,Math.round((need+reserved-stock)*100)/100)}
 })
 const tasks=[
  ['采购员',goods.filter(g=>g.buy>0).map(g=>g.food+' '+g.buy+' kg').join('、')||'库存覆盖，无需新增采购'],
  ['收货验收','核对 '+goods.length+' 种原料，隔离退餐批次'],
  ['清洗切配','青菜 '+goods[2].need+' kg · 鸡腿 '+goods[1].need+' kg'],
  ['烹饪加工','午餐 '+lunch+' 份 · 晚餐 '+dinner+' 份'],
  ['分拣包装','分装 '+total+' 份 · '+s.orders.filter(o=>o.lunch+o.dinner).length+' 家客户'],
  ['质量检查','按客户及餐次核验 '+sum(s.orders,o=>Number(o.lunch>0)+Number(o.dinner>0))+' 批'],
  ['配送司机','午餐 '+am+' 车次 · 晚餐 '+pm+' 车次']
 ].map(([role,detail])=>({role,detail,short:staff.find(r=>r.name===role)?.add||0}))
 return {cap,lunch,dinner,total,groups,am,pm,staff,goods,tasks:total?tasks:[],missing:sum(staff,r=>r.missing),add:sum(staff,r=>r.add),committed}
}
function evaluate(s){
 if(!s.running)return
 const p=summary(s)
 const alerts=p.staff.filter(r=>r.add).map(r=>r.name+'：'+[r.missing?'缺 '+r.missing+' 人':'',r.skillGap?'可独立上岗人员缺 '+r.skillGap+' 人':''].filter(Boolean).join('，'))
 const key=JSON.stringify(alerts)
 if(key!==s.alertKey){
  for(const r of s.reports)if(!r.closed)r.closed=now()
  if(alerts.length){
   s.reports.unshift({at:now(),alerts,add:p.add,total:p.total})
   log(s,'已报送本机主管台 · '+alerts.length+' 个岗位需支援')
  }
  s.alertKey=key
 }
}
function proposal(s,b){
 const o=s.orders.find(o=>o.id===b.id)
 check(o&&s.running,'订单不存在或尚未启动')
 check(valid(b.qty)&&b.qty>0&&b.qty<=o.dinner,'退餐数量超出当前晚餐订单')
 check(Array.isArray(b.parts)&&b.parts.length===5&&b.parts.every(n=>valid(n))&&sum(b.parts,v=>v)===b.qty,'五个阶段的份数之和必须等于退餐量')
 const parts=b.parts
 // Candidate demand only; no assumed transfer or stock release.
 const alternatives=s.orders.filter(v=>v.id!==o.id&&v.dinner>0).map(v=>({name:v.name,limit:v.dinner}))
 const stop=parts[0],hold=b.qty-stop
 const sunk=parts[1]*5+parts[2]*7+parts[3]*10+parts[4]*11
 const fee=b.fee??0
 check(valid(fee,1000000),'费用须为非负整数')
 const handoff=['采购员','仓库管理员','清洗切配','质量检查','配送司机'].map((role,index)=>({role,index,qty:parts[index]})).filter(t=>t.qty)
 return {id:o.id,handoff,caseId:randomUUID(),name:o.name,qty:b.qty,parts,stop,hold,alternatives,fee,sunk,
  avoided:12*b.qty-sunk,at:now(),trips:Math.ceil(o.dinner/capacity)-Math.ceil((o.dinner-b.qty)/capacity)}
}
export function dailyService(db,publish,authorize=()=>false){
 db.exec('CREATE TABLE IF NOT EXISTS daily_ops (day TEXT PRIMARY KEY, body TEXT NOT NULL)')
 const read=db.prepare('SELECT body FROM daily_ops WHERE day=?')
 const write=db.prepare('INSERT OR REPLACE INTO daily_ops VALUES (?,?)')
 return b=>{
  const date=dateKey(),demo=b.demo===true,key=date+(demo?'-demo':'-local')
  let s=JSON.parse(read.get(key)?.body||'null')||blank()
  const view=()=>({date,demo,...s,...summary(s),stages})
  if(b.action==='get')return view()
  if(b.action!=='book'&&(b.date!==date||b.rev!==s.rev))return {error:'当日计划已更新，请刷新后核对'}
  try{
   switch(b.action){
    case 'start':
     check(!s.running,'已经启动')
     if(demo&&!s.orders.length)for(const order of sample)add(s,...order)
     if(demo)s.orders.forEach((o,i)=>o.source=['企业微信','学校采购平台','企业微信','学校采购平台'][i]||'手工录入')
     s.running=true
     log(s,'启动自动运营 · 接收 '+s.orders.length+' 笔订餐，自动核算用料、排班与运力')
     break
    case 'book':
     check(!demo,'客户订餐只写入本机计划')
    case 'add':
     check(!demo||s.running,'请先启动演示')
     add(s,b.name,b.kind,b.lunch,b.dinner)
     log(s,b.name+' · 接收午餐 '+b.lunch+' 份，晚餐 '+b.dinner+' 份')
     break
    case 'settings':
     check(Array.isArray(b.roster)&&b.roster.length===roles.length&&b.roster.every(a=>Array.isArray(a)&&a.length===2&&a.every(n=>valid(n,999))&&a[0]>=a[1]),'可独立上岗人数不能大于到岗人数')
     check(Array.isArray(b.inventory)&&b.inventory.length===3&&b.inventory.every(v=>Number.isFinite(v)&&v>=0&&v<=1000000),'库存数量有误')
     s.roster=b.roster;s.inventory=b.inventory;s.configured=now();log(s,'更新到岗、技能和可用库存')
     break
    case 'support':{
     const report=s.reports.find(r=>!r.closed)
     check(report&&s.running,'暂无待处理的人员预警')
     if(!demo){
      check(!report.requested,'支援申请已登记')
      report.requested=now();log(s,'主管已登记支援申请，等待核实到岗')
     }else{
      for(const [i,r] of summary(s).staff.entries())s.roster[i]=[r.count+r.add,r.skilled+r.add]
      log(s,'模拟调班 · 增派 '+report.add+' 名符合岗位要求的人员')
     }
     break
    }
    case 'simulatePurchase':{
     check(demo&&s.running&&s.draft&&!s.approved,'仅限演示中尚未提交的采购草稿')
     const ref='SIM-'+s.draft.number
     s.approved={ref,at:now(),audit:{actor:'模拟主管',decision:'通过',at:now()},receipt:'ACK-'+ref}
     log(s,'模拟主管审批通过 · 供应商模拟回执 '+s.approved.receipt)
     break
    }
    case 'audit':{
     check(!demo&&authorize(b.secret),'主管凭证未配置或不正确')
     const actor=String(b.actor||'').trim()
     check(actor&&actor.length<=32&&['通过','驳回'].includes(b.decision),'请填写审核人和决定')
     const target=b.type==='staff'?s.reports.find(r=>!r.closed&&r.requested):b.type==='purchase'?s.approved:null
     check(target&&!target.audit,'申请不存在或已处理')
     target.audit={actor,decision:b.decision,at:now()}
     log(s,actor+' · '+b.decision+' · '+(target.ref||'人员支援申请')+(b.decision==='通过'?(target.ref?' · 待采购平台接收':' · 等待核实到岗'):''))
     if(b.decision==='驳回'){
      if(target.ref)s.approved=null
      else {delete target.requested;delete target.audit}
     }
     break
    }
    case 'receipt':{
     check(!demo&&authorize(b.secret,true)&&s.approved?.ref===b.ref&&s.approved?.audit?.decision==='通过','采购申请已变化或尚未获批')
     check(typeof b.number==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(b.number)&&!s.approved.receipt,'外部单号无效或已登记')
     s.approved.receipt=b.number
     log(s,b.ref+' · 平台回执 '+b.number+' · 待到货验收')
     break
    }
    case 'settle':{
     check(!demo&&authorize(b.secret),'主管凭证未配置或不正确')
     const item=s.reconcile?.find(r=>!r.closed&&r.ref===b.ref)
     check(item&&typeof b.note==='string'&&b.note.trim()&&b.note.length<=120,'请填写原单处理记录')
     item.closed=now();item.note=b.note.trim()
     log(s,item.ref+' · 原单核对完成 · '+item.note)
     break
    }
    case 'approve':
     check(!s.reconcile?.some(r=>!r.closed),'请先核对原采购单，避免重复采购')
     check(s.running&&summary(s).goods.some(g=>g.buy>0)&&!s.approved,'无需重复生成采购单')
     s.approved={at:now(),ref:'PR-'+date.replaceAll('-','')+'-'+(s.rev+1)}
     log(s,'生成内部采购申请 '+s.approved.ref+' · 等待采购员审核')
     break
    case 'preview':return {proposal:proposal(s,b)}
    case 'cancel':{
     const c=proposal(s,b)
     s.orders.find(o=>o.id===c.id).dinner-=c.qty
     s.cases.unshift(c)
     log(s,c.name+' · 停止 '+c.qty+' 份晚餐任务，撤销 '+c.trips+' 个计划车次，'+c.hold+' 份待复核')
     break
    }
    case 'handoff':{
     const c=s.cases.find(c=>c.caseId===b.caseId)
     const task=c?.handoff.find(t=>t.index===b.index)
     check(c?.reviewed&&task&&!task.accepted,'请先进行主管交接并确认任务未被领取')
     task.accepted=now()
     log(s,task.role+'接收退餐任务 · '+c.name+' · '+stages[b.index]+' '+task.qty+' 份')
     break
    }
    case 'review':{
     const c=s.cases.find(c=>c.caseId===b.caseId)
     check(c&&!c.reviewed,'该事件已处理或不存在')
     c.reviewed=now()
     log(s,c.name+' · 主管已接收退餐交接，尚未放行')
     break
    }
    case 'reset':
     check(demo,'仅支持重置演示')
     s={...blank(),rev:s.rev};break
    default:throw Error('未知操作')
   }
   if(s.running){
    const plan=summary(s)
    const items=plan.goods.filter(g=>g.buy>0).map(g=>({food:g.food,qty:g.buy}))
    if(JSON.stringify(s.draft?.items||[])!==JSON.stringify(items)){
     if(demo&&s.approved?.receipt)log(s,'模拟供应商已撤回原单 '+s.approved.ref)
     if(!demo&&s.approved?.audit?.decision==='通过'){
      ;(s.reconcile??=[]).push({...s.approved,items:s.draft.items})
      log(s,s.approved.ref+' 需求变化 · 请先与平台核对原单')
     }
     if(s.approved)log(s,s.approved.ref+' 已失效，需按最新需求重新审核')
     s.approved=null
     s.draft=items.length?{items,at:now(),number:'CG-'+date.replaceAll('-','')+'-'+(s.rev+1)}:null
     if(s.draft)log(s,'自动生成采购草稿 '+s.draft.number+' · '+items.length+' 种原料')
    }
    const assigned=plan.tasks.map(t=>{
     const old=s.assignments?.find(a=>a.role===t.role&&a.detail===t.detail&&a.short===t.short)
     return old||{...t,at:now(),job:randomUUID()}
    })
    const changed=assigned.filter(t=>!s.assignments?.some(a=>a.job===t.job))
    if(changed.length)log(s,'自动派工 · '+changed.map(t=>t.role).join('、'))
    s.assignments=assigned
   }
   evaluate(s)
   s.rev++
   write.run(key,JSON.stringify(s))
   publish()
   if(b.action==='book')return {id:s.orders.at(-1).id,running:s.running,date}
   return view()
  }catch(e){return {error:e.message}}
 }
}
