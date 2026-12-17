// AI 智能计调工作台（一单到底）
// 全部为隔离的模拟业务数据：非标手写单 → 标准化 → 计调 → 学校临时退单 → 批次处置 → 执行结果。
// 业务数量、库存、金额均由这里的台账计算，前端只负责展示和发起动作。

const pad=n=>String(n).padStart(2,'0')
const hhmm=m=>`${pad(Math.floor(m/60)%24)}:${pad(m%60)}`
const dateKey=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date())
const compact=d=>d.replaceAll('-','')
function addDays(date,n){
 const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)
}
const round2=n=>Math.round(n*100)/100
const yuan=n=>'¥'+Number(n).toLocaleString('zh-CN',{minimumFractionDigits:0,maximumFractionDigits:2})
const check=(ok,msg)=>{if(!ok)throw Error(msg)}

export const master=[
 {sku:'SC001',name:'马铃薯',category:'生鲜原料',unit:'kg',aliases:['土豆','洋芋','马铃薯'],storage:'常温、避光'},
 {sku:'SC002',name:'番茄',category:'生鲜原料',unit:'kg',aliases:['西红柿','番茄'],storage:'0–4℃冷藏'},
 {sku:'SC004',name:'大白菜',category:'生鲜原料',unit:'kg',aliases:['白菜','大白菜'],storage:'常温或冷藏'},
 {sku:'FP001',name:'鸡腿饭',category:'成品套餐',unit:'份',aliases:['鸡腿饭','鸡腿套餐'],storage:'保温≥60℃或冷链'}
]

// 可调配需求池：只列已经确认、规格匹配、愿意接收的真实缺口（本演示全部为模拟数据）。
// status=rejected 的记录用于说明为什么不能分配，不参与自动匹配。
export const demandPool=[
 {id:'DM-01',sku:'SC001',recipient:'职工食堂',kind:'集团内部食堂',need:20,unit:'kg',unitValue:3.20,valueLabel:'内部结算 ¥3.20/kg',distanceKm:1.2,transitMin:8,receiveBy:'今日 16:00',temperature:'常温',status:'confirmed',reason:'同规格、原包装未拆，可立即入库'},
 {id:'DM-02',sku:'SC001',recipient:'永钢集团',kind:'兄弟单位食堂',need:15,unit:'kg',unitValue:3.20,valueLabel:'内部结算 ¥3.20/kg',distanceKm:4.2,transitMin:15,receiveBy:'今日 16:30',temperature:'常温',status:'confirmed',reason:'同规格，晚班备餐存在确认缺口'},
 {id:'DM-03',sku:'SC004',recipient:'南丰幼儿园',kind:'集团内部食堂',need:12,unit:'kg',unitValue:3.10,valueLabel:'内部结算 ¥3.10/kg',distanceKm:2.1,transitMin:10,receiveBy:'今日 16:00',temperature:'常温',status:'confirmed',reason:'原料未切配、按原包装交接；由接收方自行加工'},
 {id:'DM-04',sku:'SC004',recipient:'江南酒店',kind:'合作团餐客户',need:8,unit:'kg',unitValue:3.10,valueLabel:'内部结算 ¥3.10/kg',distanceKm:3.4,transitMin:12,receiveBy:'今日 16:30',temperature:'常温',status:'confirmed',reason:'同规格，已确认临时补货缺口'},
 {id:'DM-05',sku:'SC002',recipient:'职工食堂',kind:'集团内部食堂',need:15,unit:'kg',unitValue:6.60,valueLabel:'半成品折价回收 ¥6.60/kg',distanceKm:1.2,transitMin:8,receiveBy:'今日 15:30',temperature:'0–4℃冷藏',status:'confirmed',reason:'同规格切配番茄，确认用于今日晚餐；须在保质期内使用'},
 {id:'DM-06',sku:'FP001',recipient:'职工食堂',kind:'集团内部食堂',need:480,unit:'份',unitValue:9.20,valueLabel:'回收结算 ¥9.20/份',distanceKm:1.2,transitMin:8,receiveBy:'今日 16:00',temperature:'保温配送',status:'confirmed',reason:'同款鸡腿饭，晚餐有临时缺口，已确认接收并具备保温暂存'},
 {id:'DM-07',sku:'FP001',recipient:'永钢集团',kind:'兄弟单位食堂',need:320,unit:'份',unitValue:8.80,valueLabel:'回收结算 ¥8.80/份',distanceKm:4.2,transitMin:15,receiveBy:'今日 16:30',temperature:'保温配送',status:'confirmed',reason:'同款鸡腿饭，已确认增加夜班餐并具备保温接收'},
 {id:'DM-R1',sku:'SC002',recipient:'南丰幼儿园',kind:'集团内部食堂',need:10,unit:'kg',unitValue:0,valueLabel:'—',distanceKm:2.1,transitMin:10,receiveBy:'今日 15:00',temperature:'0–4℃冷藏',status:'rejected',reason:'要求15:00前送达，半成品还须质检放行，预计时限不能满足'},
 {id:'DM-R2',sku:'FP001',recipient:'南丰幼儿园',kind:'集团内部食堂',need:100,unit:'份',unitValue:0,valueLabel:'—',distanceKm:2.1,transitMin:10,receiveBy:'今日 16:00',temperature:'保温配送',status:'rejected',reason:'菜单与年龄适配规则不通过：本批为成人口味鸡腿饭'},
 {id:'DM-R3',sku:'FP001',recipient:'江南酒店',kind:'合作团餐客户',need:120,unit:'份',unitValue:0,valueLabel:'—',distanceKm:3.4,transitMin:12,receiveBy:'今日 16:30',temperature:'常温',status:'rejected',reason:'未配置同菜单保温接收条件，不符合成品转配硬性要求'}
]

export const stageNames=['未采购／未投料','已采购未加工','已切配','已烹饪','已装车／在途']
const stageIndex={'未采购／未投料':0,'已采购未加工':1,'已切配':2,'已烹饪':3,'已装车／在途':4}
const finishedName='鸡腿饭'
const finishedUnitCost=12
const finishedUnproduced=100

function contactLog(s,role,text,at){s.log.push({at:at||hhmm(s.clock),role,text})}
function lineFor(s,sku){return s.lines.find(l=>l.sku===sku)}

export function blank(date=dateKey()){
 const d=compact(date)
 return {
  rev:0,date,status:'draft',clock:14*60+5,
  order:{
   id:`FF-${d}-001`,customer:'永联学校',customerType:'政企学校客户',channel:'手写采购单',due:'明天 07:00',contact:'食堂采购经办人（模拟）',
   rawText:'永联学校\n土豆　50斤\n西红柿　30斤\n大白菜　2袋\n鸡腿饭　900份\n明天07:00送达',note:'模拟扫描件 · 手写单原图文字'
  },
  supplement:'土豆再加二十斤，大白菜每袋10公斤。',
  supplementAt:'昨日 16:21',
  lines:[
   {id:'L1',rawName:'土豆',rawQty:'50斤',sku:'SC001',name:'马铃薯',category:'生鲜原料',qty:25,unit:'kg',conversion:'50斤 ÷ 2 = 25 kg',note:'俗称匹配 · 计量单位换算',status:'ok'},
   {id:'L2',rawName:'西红柿',rawQty:'30斤',sku:'SC002',name:'番茄',category:'生鲜原料',qty:15,unit:'kg',conversion:'30斤 ÷ 2 = 15 kg',note:'俗称匹配 · 计量单位换算',status:'ok'},
   {id:'L3',rawName:'大白菜',rawQty:'2袋',sku:'SC004',name:'大白菜',category:'生鲜原料',qty:null,unit:'袋',conversion:'2袋 × 每袋？kg',note:'包装规格缺失 · 等待客户补充',status:'pending'},
   {id:'L4',rawName:'鸡腿饭',rawQty:'900份',sku:'FP001',name:'鸡腿饭',category:'成品套餐',qty:900,unit:'份',conversion:'成品直接按份计数',note:'标准成品 · 无需单位换算',status:'ok'}
  ],
  question:{sku:'SC004',text:'大白菜 2 袋已记下，请问每袋多少公斤？',from:'AI 计调助手',at:'昨日 16:18'},
  pendingProduction:{sku:'FP001',qty:finishedUnproduced,unit:'份',workOrder:`WO-${d}-01`,label:'鸡腿饭尚未投料'},
  plan:null,lots:[],incident:null,
  log:[
   {at:'昨日 16:18',role:'客户',text:'发来一张手写采购单：土豆50斤、西红柿30斤、大白菜2袋、鸡腿饭900份，明天07:00送达。'},
   {at:'昨日 16:18',role:'AI 计调助手',text:'已识别 4 个品项：土豆→马铃薯、西红柿→番茄、大白菜、鸡腿饭。大白菜缺少每袋重量，已向客户追问。'}
  ]
 }
}

export function buildPlan(s){
 const d=compact(s.date),potato=lineFor(s,'SC001'),tomato=lineFor(s,'SC002'),cabbage=lineFor(s,'SC004'),meal=lineFor(s,'FP001')
 return {
  createdAt:'今日 10:30',
  allocations:[
   {id:'AL-01',sku:'SC001',name:'马铃薯',demand:potato.qty,unit:'kg',sources:[{type:'stock',label:'主仓 A-02 现货',qty:20,doc:`主仓预留 YH-${d}-01`},{type:'transfer',label:'二号仓调拨',qty:15,doc:`调拨 DB-${d}-03`,transit:'约25分钟'}]},
   {id:'AL-02',sku:'SC002',name:'番茄',demand:tomato.qty,unit:'kg',sources:[{type:'stock',label:'主仓 B-01 现货',qty:15,doc:`主仓预留 YH-${d}-02`}]},
   {id:'AL-03',sku:'SC004',name:'大白菜',demand:cabbage.qty,unit:'kg',sources:[{type:'stock',label:'主仓 A-05 现货',qty:20,doc:`主仓预留 YH-${d}-03`}]},
   {id:'AL-04',sku:'FP001',name:'鸡腿饭',demand:meal.qty,unit:'份',sources:[{type:'produce',label:'中央厨房生产',qty:meal.qty,doc:`生产工单 WO-${d}-01`,note:'热厨 → 分装 → 成品暂存 → 装车'}]}
  ],
  transfers:[{doc:`DB-${d}-03`,from:'二号仓',to:'中央厨房',items:'马铃薯 15 kg',purpose:'补足主仓现货缺口；同城冷链约25分钟'}],
  purchases:[],
  notes:['马铃薯主仓可用20 kg，缺口15 kg优先由二号仓同城调拨，不新增外部采购。','所有原料按学校订单预留；鸡腿饭由中央厨房按单生产。']
 }
}

export function buildLots(s){
 const d=compact(s.date),tomorrow=addDays(s.date,1)
 return [
  {id:'LOT-01',sku:'SC001',name:'马铃薯',category:'生鲜原料',qty:35,unit:'kg',stage:'已采购未加工',batch:`YN-${d}-01`,location:'主仓 A-02 货位',storage:'常温、避光',timeline:'今日 08:40 验收入库',safeUntil:`保质期至 ${addDays(s.date,15)}`,quality:'合格 · 原包装未拆',bookUnit:3.20,bookValue:112,status:'reserved'},
  {id:'LOT-02',sku:'SC002',name:'番茄',category:'生鲜原料',qty:15,unit:'kg',stage:'已切配',batch:`QP-${d}-03`,location:'净菜车间 · 冷藏待配区',storage:'0–4℃冷藏',timeline:'今日 09:10 切配分装',safeUntil:'限今日 18:00 前使用',quality:'待放行 · 已记录切配时间',bookUnit:7.60,bookValue:114,status:'reserved'},
  {id:'LOT-03',sku:'SC004',name:'大白菜',category:'生鲜原料',qty:20,unit:'kg',stage:'已采购未加工',batch:`YN-${d}-04`,location:'主仓 A-05 货位',storage:'常温、避光',timeline:'今日 08:45 验收入库',safeUntil:`保质期至 ${addDays(s.date,10)}`,quality:'合格 · 原包装未拆',bookUnit:3.10,bookValue:62,status:'reserved'},
  {id:'LOT-04',sku:'FP001',name:'鸡腿饭',category:'成品套餐',qty:500,unit:'份',stage:'已烹饪',batch:`CP-${d}-12`,location:'成品保温暂存间',storage:'保温暂存 ≥60℃',timeline:'今日 13:20 分装完成',safeUntil:'限今日 16:15 前交付',quality:'已熟制 · 待质量放行',bookUnit:12,bookValue:6000,status:'reserved'},
  {id:'LOT-05',sku:'FP001',name:'鸡腿饭',category:'成品套餐',qty:300,unit:'份',stage:'已装车／在途',batch:`ZX-${d}-08`,location:'配送车 冷链01 · 在途',storage:'保温配送 ≥60℃',timeline:'今日 13:40 发车 · 原计划14:20到校',safeUntil:'限今日 16:45 前食用',quality:'封签完整 · 中心温度64℃（模拟）',bookUnit:12,bookValue:3600,status:'inTransit',vehicle:'冷链01',originalDestination:'永联学校',eta:'14:20',temperature:'64℃'}
 ]
}

const actionRules={
 '已采购未加工':{action:'return_reallocate',label:'回库并转配其他确认缺口',roles:['调度主管'],requirements:['批次质量合格、原包装未拆，可按原贮存条件继续使用','释放学校预留，重新分配给已确认需求并更新批次台账']},
 '已切配':{action:'coldchain_transfer',label:'冷链限时转配（须质检放行）',roles:['食品安全负责人','调度主管'],requirements:['复核切配时间、中心温度与保质期（今日18:00前使用）','0–4℃全程冷链，接收方须在约定时限内接收并尽快使用','保留切配、留样与交接记录']},
 '已烹饪':{action:'finished_redirect',label:'成品白名单定向转配',roles:['食品安全负责人','调度主管'],requirements:['仅可转给已确认缺口、同菜单、具备保温/冷藏条件并同意接收的白名单客户','质量负责人核对烹饪、保温、留样记录并放行','重新打印标签、生成定向配送单与交接凭证']},
 '已装车／在途':{action:'transit_reroute',label:'在途拦截并改道',roles:['食品安全负责人','调度主管'],requirements:['立即通知司机暂停原交付、保持保温并改道','核对在途时长、温度（模拟64℃）与封签完整','更新电子路单、预计到达时间并取得接收方确认']}
}

export function buildIncident(s){
 const plans=[],available=new Map(demandPool.filter(d=>d.status==='confirmed').map(d=>[d.id,d.need]))
 // 在途/易腐批次先处置；未切配的标准原料随后。每个批次只分给满足硬条件的确认需求。
 const ordered=[...s.lots].sort((a,b)=>(b.status==='inTransit'?1:0)-(a.status==='inTransit'?1:0)||b.qty-a.qty)
 for(const lot of ordered){
  const rule=actionRules[lot.stage]
  const allocations=[]
  let remain=lot.qty
  const eligible=demandPool.filter(d=>d.sku===lot.sku&&d.status==='confirmed').sort((a,b)=>b.unitValue-a.unitValue||a.transitMin-b.transitMin)
  for(const d of eligible){
   if(remain<=0)break
   const take=Math.min(remain,available.get(d.id)||0)
   if(take<=0)continue
   available.set(d.id,available.get(d.id)-take);remain-=take
   allocations.push({demandId:d.id,recipient:d.recipient,kind:d.kind,qty:take,unit:d.unit,unitValue:d.unitValue,valueLabel:d.valueLabel,recovery:round2(take*d.unitValue),distanceKm:d.distanceKm,transitMin:d.transitMin,receiveBy:d.receiveBy,temperature:d.temperature,reason:d.reason})
  }
  const rejected=demandPool.filter(d=>d.sku===lot.sku&&d.status==='rejected').map(d=>({recipient:d.recipient,need:d.need,unit:d.unit,reason:d.reason}))
  const recovery=round2(allocations.reduce((a,v)=>a+v.recovery,0))
  const id=`DSP-${String(plans.length+1).padStart(2,'0')}`
  const plan={id,lotId:lot.id,sku:lot.sku,name:lot.name,unit:lot.unit,qty:lot.qty,bookValue:lot.bookValue,stage:lot.stage,batch:lot.batch,location:lot.location,storage:lot.storage,timeline:lot.timeline,safeUntil:lot.safeUntil,quality:lot.quality,vehicle:lot.vehicle||null,eta:lot.eta||null,priority:lot.status==='inTransit'?'urgent':'normal',...rule,allocations,rejected,residual:remain,allocated:lot.qty-remain,recovery,loss:round2(lot.bookValue-recovery),status:'proposed',approval:null,execution:null}
  if(lot.status==='inTransit'&&allocations.length){
   const a=allocations.find(x=>x.qty>0)
   plan.reroute={from:'原定送往永联学校',to:a.recipient,newEta:hhmm(s.clock+a.transitMin),transitMin:a.transitMin}
  }
  if(!allocations.length)plan.label='暂无可接收需求 · 转人工处置'
  plans.push(plan)
 }
 // 尚未投料的100份不是实物库存：直接撤排，停止未来投入。
 const avoided=round2(finishedUnproduced*finishedUnitCost)
 const unproduced={id:'DSP-00',kind:'unproduced',sku:'FP001',name:'鸡腿饭',qty:finishedUnproduced,unit:'份',stage:'未采购／未投料',action:'cancel_unproduced',actionLabel:'撤销未投料工单',label:'撤销未投料工单 · 不再发生投入',batch:`WO-${compact(s.date)}-01`,bookUnit:finishedUnitCost,bookValue:avoided,recovery:avoided,loss:0,status:'approved',allocations:[],rejected:[],requirements:[`生产工单仅剩尾批 ${finishedUnproduced} 份尚未领料、未投料，可直接撤排`],approval:{role:'调度系统',by:'自动冻结未执行任务',at:hhmm(s.clock)},execution:null}
 const physical=[...plans].sort((a,b)=>a.id.localeCompare(b.id))
 const recovered=round2(plans.reduce((a,p)=>a+p.recovery,0))
 const book=round2(plans.reduce((a,p)=>a+p.bookValue,0))
 const rawBookValue=round2(plans.filter(p=>p.unit==='kg').reduce((a,p)=>a+p.bookValue,0))
 const totals={exposure:round2(book+avoided),avoided,recovered,savedTotal:round2(avoided+recovered),rawBookValue,finishedBookValue:round2(book-rawBookValue),bookValue:book,loss:round2(book-recovered),netLoss:round2(book-recovered),recoveryRate:round2((avoided+recovered)/(book+avoided)*100),rawKg:70,finishedQty:800,unproducedQty:finishedUnproduced,batches:plans.length}
 return {
  id:`EX-${compact(s.date)}-01`,type:'school_holiday',title:'学校临时放假 · 取消整单',severity:'high',clock:hhmm(s.clock),receivedAt:hhmm(s.clock),source:'客户电话通知 + 经办人书面确认（模拟）',notice:`因学校今天下午起临时放假，原定今天及明天的供餐全部停止，已下的订单不再接收。`,status:'frozen',
  frozen:[
   {id:`WO-${compact(s.date)}-01`,name:'鸡腿饭生产工单',detail:`已入库成品800份；剩余${finishedUnproduced}份尚未领料、未投料`,result:'停止投料并撤销尾批'},
   {id:`PS-${compact(s.date)}-07`,name:'学校配送任务',detail:'成品500份待发，另有1车300份在途',result:'冻结发车；在途车辆暂停原交付'}
  ],
  plans:[unproduced,...physical],totals,result:null,log:[
   {at:hhmm(s.clock),role:'客户',text:'永联学校：今天下午起临时放假，原订单全部取消，请停止送货。'},
   {at:hhmm(s.clock),role:'AI 计调助手',text:'已受理退单并立即冻结该订单：停止未投料尾批、暂停发车、保留在途保温。正在按批次盘点实物与可接收缺口。'}
  ]
 }
}

function commit(s,publish,delay=0){
 s.rev++
 s.updatedAt=Date.now()
 s.clock+=delay
 publish?.()
 return s
}

export function workbenchService(db,publish){
 db.exec('CREATE TABLE IF NOT EXISTS workbench_state (id TEXT PRIMARY KEY, body TEXT NOT NULL)')
 const key='workbench-demo'
 const read=()=>{const r=db.prepare('SELECT body FROM workbench_state WHERE id=?').get(key);return r?JSON.parse(r.body):null}
 const write=s=>db.prepare('INSERT OR REPLACE INTO workbench_state VALUES (?,?)').run(key,JSON.stringify(s))
 return function act(b={}){
  let s=read()||blank()
  const action=b.action||'get'
  if(action==='get')return s
  try{
   if(action==='reset'){
    const oldRev=s.rev||0;s=blank();s.rev=oldRev
    write(s);publish?.();return s
   }
   if(action!=='reset'&&b.rev!==undefined&&b.rev!==s.rev)throw Error('工作台数据已更新，请先刷新后操作')
   const next={...s,lines:s.lines.map(l=>({...l})),log:[...s.log]}
   switch(action){
    case 'clarify':{
     check(s.status==='draft','当前没有等待客户的补充')
     const potato=lineFor(next,'SC001'),tomato=lineFor(next,'SC002'),cabbage=lineFor(next,'SC004')
     potato.qty=35;potato.rawQty='50斤 + 20斤';potato.conversion='(50斤 + 20斤) ÷ 2 = 35 kg';potato.note='原单25kg + 追加10kg，已合并到原行';potato.status='amended'
     cabbage.qty=20;cabbage.unit='kg';cabbage.rawQty='2袋 × 10kg/袋';cabbage.conversion='2袋 × 10kg/袋 = 20 kg';cabbage.note='包装规格由客户补充 · 自动换算';cabbage.status='resolved'
     next.status='ready';next.question=null
     contactLog(next,'客户',s.supplement,'昨日 16:21')
     contactLog(next,'AI 计调助手','已合并改单：马铃薯由25kg调整为35kg；大白菜按每袋10kg换算为20kg；番茄15kg、鸡腿饭900份保持不变。请确认标准化结果。','昨日 16:21')
     s=commit(next,publish,0);break
    }
    case 'confirm':{
     check(s.status==='ready','请先完成客户补充与商品标准化')
     next.status='fulfilling';next.plan=buildPlan(next);next.lots=buildLots(next);next.clock=14*60+5
     contactLog(next,'调度主管','已确认标准订单。生成主仓预留、二号仓调拨单与生产工单，订单进入履约。','今日 10:30')
     contactLog(next,'AI 计调助手','计调完成：主仓出库65kg，二号仓调拨马铃薯15kg，中央厨房生产鸡腿饭900份。')
     s=commit(next,publish,0);break
    }
    case 'cancel':{
     check(s.status==='fulfilling','只有履约中的订单才能发起本场景的突发退单')
     next.incident=buildIncident(next);next.status='review';next.clock+=0
     s=commit(next,publish,0);break
    }
    case 'approve':{
     check(s.incident&&['review','approved'].includes(s.status),'当前没有待审批的处置方案')
     check(s.status==='review','处置方案已经审批')
     s.clock+=1
     for(const p of next.incident.plans){
      if(p.kind==='unproduced')continue
      p.status='approved';p.approval={roles:p.roles,by:'模拟审批人（主管／质量负责人）',at:hhmm(s.clock)}
     }
     next.status='approved';next.incident.status='approved';next.incident.approvedAt=hhmm(s.clock)
     next.incident.log.push({at:hhmm(s.clock),role:'模拟审批台',text:'已模拟完成审批：普通原料转配由调度主管批准；半成品、成品转配及在途改道由食品安全负责人与调度主管共同放行。'})
     s=commit(next,publish,1);break
    }
    case 'execute':{
     check(s.incident&&s.status==='approved','请先完成处置方案审批')
     s.clock+=1
     const incident=s.incident
     for(const p of incident.plans){
      if(p.kind==='unproduced'){p.execution={at:hhmm(s.clock),note:`尾批${p.qty}份已撤排，停止未来投入，无实物报废`};continue}
      p.status='executed';p.execution={at:hhmm(s.clock),by:'调度中心自动生成执行单',note:''}
      const lot=s.lots.find(l=>l.id===p.lotId)
      if(lot){
       lot.status=p.action==='transit_reroute'?'rerouted':p.action==='coldchain_transfer'?'cold_redistributed':p.action==='finished_redirect'?'redistributed':'reallocated'
       lot.disposition=p.id;lot.destinations=p.allocations.map(a=>({recipient:a.recipient,qty:a.qty,unit:a.unit,recovery:a.recovery}))
       if(p.action==='return_reallocate'){lot.location='主仓 · 重新预留待发';lot.quality='合格 · 原包装未拆';p.execution.note='释放学校预留并回库，已拆分为新客户预留记录'}
       if(p.action==='coldchain_transfer'){lot.location='冷链暂存 → 职工食堂';lot.quality='质检已放行 · 0–4℃交接';p.execution.note='已放行并生成限时冷链交接单；须16:00前交付，今日18:00前使用'}
       if(p.action==='finished_redirect'){lot.location='成品暂存 → 定向配送月台';lot.quality='质量放行 · 留样签封';p.execution.note='已生成定向转配单并重贴目的地标签，按批准顺序出库'}
       if(p.action==='transit_reroute'){lot.location=`在途改道 → ${p.allocations[0].recipient}`;lot.originalDestination='永联学校（已拦截）';lot.destination=p.allocations[0].recipient;lot.eta=p.reroute.newEta;p.execution.note=`司机已确认改道；目的地由原学校改为${p.allocations[0].recipient}，预计${p.reroute.newEta}到达`}
      }
     }
     const t=incident.totals
     incident.result={
      at:hhmm(s.clock),
      avoided:t.avoided,recovered:t.recovered,exposure:t.exposure,loss:round2(t.exposure-t.avoided-t.recovered),netLoss:round2(t.exposure-t.avoided-t.recovered),recoveryRate:round2((t.avoided+t.recovered)/t.exposure*100),
      rawReallocatedKg:t.rawKg,finishedRedirected:t.finishedQty,unproducedCancelled:t.unproducedQty,batches:t.batches,
      byRecipient:(()=>{const m=new Map();for(const p of incident.plans)for(const a of p.allocations){const cur=m.get(a.recipient)||{recipient:a.recipient,items:{},recovery:0};cur.items[p.name]=(cur.items[p.name]||0)+a.qty;cur.recovery=round2(cur.recovery+a.recovery);m.set(a.recipient,cur)}return [...m.values()].map(v=>({...v,items:Object.entries(v.items).sort((a,b)=>master.findIndex(x=>x.name===a[0])-master.findIndex(x=>x.name===b[0])).map(([name,qty])=>`${qty}${master.find(x=>x.name===name)?.unit||''} ${name}`)}))})()
     }
     incident.status='executed';incident.executedAt=hhmm(s.clock)
     s.status='closed';next.status='closed'
     incident.log.push({at:hhmm(s.clock),role:'执行结果',text:`处置执行完成：未投料${t.unproducedQty}份直接撤排；原料${t.rawKg}kg全部转配；成品${t.finishedQty}份全部匹配接收方；无实物报废。`})
     s=commit(next,publish,2);break
    }
    default:throw Error('未知操作')
   }
   write(s);return s
  }catch(e){return {error:e.message}}
 }
}
