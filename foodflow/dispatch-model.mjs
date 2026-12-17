import {roles,capacity,planShift,sample} from './shift-rules.mjs'
import {modes,capacity as rate} from './line-capacity.mjs'

const sum=(items,fn)=>items.reduce((v,r)=>v+fn(r),0)
export const scenarios=['机械臂故障','企业退餐','临时加单','验货不合格','员工请假','车辆故障']
export function workload(event=-1,filled=false,carry=false){
 const orders=sample.map(row=>[...row])
 if(event===1)orders[0][3]=0
 if(event===2)orders.push(['临时客户','企业',3000,0])
 const total=sum(orders,r=>r[2]+r[3])
 const [am,pm]=[2,3].map(i=>sum(orders,r=>Math.ceil(r[i]/capacity)))
 const roster=roles.map(r=>r.slice(2))
 if(carry){
  const baseline=workload(-1,true)
  baseline.rows.forEach((r,i)=>{roster[i]=[r.count,r.skilled]})
 }
 if(event===4){roster[3][0]-=2;roster[3][1]--}
 const calculate=()=>planShift(total,Math.max(am,pm),roster)
 const initial=calculate()
 if(filled)initial.forEach((r,i)=>{
  roster[i][0]+=r.add
  roster[i][1]+=r.skillGap
 })
 const rows=calculate()
 return {rows,initial,total,am,pm,orders:orders.length,staff:sum(rows,r=>r.count),need:sum(rows,r=>r.need),
  missing:sum(rows,r=>r.missing),add:sum(rows,r=>r.add),support:sum(initial,r=>r.add)}
}
// Simulated marginal costs in yuan. Delays are minutes past the dispatch window.
export function compare(event){
 const w=workload(event,false,true),base=workload(-1,true)
 const options=[]
 function option(name,action,delay,cost){
  options.push({name,action,delay:Math.max(0,Math.ceil(delay)),cost:Math.round(cost)})
 }
 let issue,rule
 if(event===0){
  const slow=rate(0,true),normal=rate(0,false)
  issue='2 号机械臂停机，包装产能从 '+normal+' 降至 '+slow+' 份/分'
  rule='按损失份数 ÷ 正常产能向上取整。备用线可追回损失，每名维修员 ¥200，备用线切换需 3 分钟。'
  for(const crew of [1,2]){
   const minutes=30+6*(2-crew)
   option(crew+' 人维修',minutes+' 分钟复机',(normal-slow)*minutes/normal,200*crew)
  }
  const lost=(normal-slow)*3-(rate(2,true)-normal)*27
  option('启用备用线','1 人维修 36 分钟，备用线 '+rate(2,true)+' 份/分',lost,200+modes[2][2])
 }else if(event===1){
  const qty=base.total-w.total
  issue='永钢取消晚餐 '+qty+' 份，晚餐车次从 '+base.pm+' 趟降至 '+w.pm+' 趟'
  rule='按未加工原料估算，每份占用 ¥3。转配须满足批次与冷链条件，退供须经供应商确认。'
  option('暂停并隔离','全部待处理',0,qty*3)
  option('部分转配','转配 1,600 份原料',0,(qty-1600)*3+300)
  option('转配并退供','转配 1,600 份，退供余量',0,300+600)
 }else if(event===2){
  const qty=w.total-base.total,extra=w.am-base.am,staffCost=w.add*180
  issue='午餐追加 '+qty+' 份，需新增 '+extra+' 趟配送'
  rule='剩余 20 分钟，按新增量 ÷ 可用产能估算，含增派 '+extra+' 辆车每辆 ¥150、补位 '+w.add+' 人每人 ¥180。'
  ;[60,100,160].forEach((speed,i)=>option(['顺延加工','邻线分担','双线并行'][i],speed+' 份/分',qty/speed-20,staffCost+extra*150+[0,360,850][i]))
 }else if(event===3){
  issue='80 kg 青菜抽检未通过，已模拟隔离整批原料'
  rule='替换批次均需重新验收。等待时间含验收，备料余量 15 分钟。仅计加急与运输费。'
  option('原供应商换货','45 分钟验收完成',45-15,100)
  option('同城采购','22 分钟验收完成',22-15,320)
  option('二号仓调拨','12 分钟验收完成',12-15,180)
 }else if(event===4){
  issue='包装组请假 2 人，其中 1 人可独立上岗'
  rule='原补位计划保留，每空缺 1 人影响 12 分钟，临时支援每人 ¥180，外援每人 ¥260。'
  const gap=w.add
  option('原班组顺延','缺 '+gap+' 人',gap*12,0)
  option('跨班调岗','调入 2 人，含 1 名熟手',Math.max(0,gap-2)*12,360)
  option('外部支援','补齐 '+gap+' 名熟手',0,gap*260)
 }else{
  issue='午餐配送车故障，1 车次待接替'
  rule='按替代车辆到位时间扣除 8 分钟发车余量。费用为本次额外调车费。'
  option('现场抢修','35 分钟复驶',35-8,120)
  option('外部调车','15 分钟到位',15-8,300)
  option('备用冷链车','6 分钟到位',6-8,210)
 }
 const best=options.reduce((a,b)=>b.delay<a.delay||b.delay===a.delay&&b.cost<a.cost?b:a)
 return {issue,rule,options,best,w}
}
