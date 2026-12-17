import {requestShift} from './shift-ai.mjs'
import {forecast} from './delivery.js'
import {meals,safeText} from './supply.js'

import {planShift,capacity as seats} from './shift-rules.mjs'

// Dedicated lunch drill roster in the same role order as the operations center.
const attendance=[[7,2],[12,4],[10,3],[20,5],[12,12],[6,3]]
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0)
export function chooseSupport(base,boost){
 return base.some((r,i)=>r.fixed.late>boost[i].fixed.late)?2:0
}

export function faultTour({state,clock,capacity,locate,stop,reinforce,restore,repairCrew}){
 const $=id=>document.getElementById(id)
 const params=new URLSearchParams(location.search)
 const repair=[15,30,60].find(v=>v===Number(params.get('minutes')))||30
 const tech=params.get('tech')==='2'?2:1
 const animateRepair=repairCrew(tech)
 const soloExtra=6
 const wait=repair+(2-tech)*soloExtra
 const at=30,normal=capacity(0,false)
 const origin=state(at),orders=meals(origin)
 const total=sum(orders,'qty')
 const trips=orders.reduce((n,o)=>n+Math.ceil(o.qty/seats),0)
 // The first minute runs without relief while people arrive.
 const lead=1,slow=capacity(0,true)
 const arrived={...origin,now:at+lead,exact:origin.exact+slow*lead,
  spans:[...origin.spans,{from:origin.exact,to:origin.exact+slow*lead,at,rate:slow}]}
 const estimate=(mode,minutes=wait)=>forecast({...arrived,rate:capacity(mode,true)},origin,orders,normal,minutes-lead)
 const base=estimate(0),boost=estimate(1)
 const extra=chooseSupport(base,boost)
 const rate=capacity(extra?1:0,true)
 const rows=extra?boost:base,last=rows.at(-1)
 const count=2-tech
 const delay=last.fixed.eta-last.base.eta
 const saving=base.at(-1).fixed.eta-boost.at(-1).fixed.eta
 const regular=planShift(total,trips,attendance)
 const peak=planShift(total,trips,attendance,extra)
 const initial=sum(regular,'count')+tech
 const dailyAdds=sum(regular,'add')
 const comparison=[1,2].map(n=>{
  const minutes=repair+(2-n)*soloExtra
  const eta=estimate(extra?1:0,minutes).at(-1).fixed.eta
  return n+' 人到岗停机 '+minutes+' 分钟，末单 '+clock(eta)
 }).join('。')
 const stages=['正常运行','2 号机停机','核对排班','模拟抢修','试机通过','演练总结']
 const root=document.createElement('section')
 document.body.classList.add('faultTour')
 root.id='drill'
 const select=(label,key,list,value)=>'<label>'+label+' <select id="drill-'+key+'">'+list.map(n=>'<option '+(n===value?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'
 const table=(heads,data)=>'<table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+data.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
 root.innerHTML=`<div id="drillTop"><b>故障演示</b><span>模拟数据 · 独立演练</span><button id="drillPause">暂停</button><button id="drillReplay">重播</button><a href="/command">退出</a></div>
 <div id="drillScene"><b id="drillTime"></b><span id="drillMachines"></span></div>
 <div id="drillReport">
 <div class="drillOptions">${select('维修分钟','minutes',[15,30,60],repair)}${select('维修到岗','tech',[1,2],tech)}<strong id="shiftSource">DeepSeek 核算中</strong></div>
 <small>建议 2 人 · 单人独立检修多用 ${soloExtra} 分钟 · 仅发送模拟汇总数据给 DeepSeek</small>
 <h2 id="drillTitle"></h2><div id="drillNote"></div><progress id="drillBar" max="24"></progress>
 <div id="drillMetrics">
  <div><span id="repairLabel"></span><b id="repairLeft"></b><span id="repairDetail"></span></div>
  <div>末单累计推迟<b id="lostTime"></b><span id="etaDetail"></span></div>
  <div>维修建议增员<b id="staffLeft"></b><span id="staffDetail"></span></div>
 </div>
 <div id="drillOutput"><span>已包装 <b id="packedNow"></b></span><span>待包装 <b id="packLeft"></b></span><span>少产 <b id="packLoss"></b></span></div>
 <section id="shiftSummary">
 <div class="shiftStats"><div>今日订单<b>${orders.length} 单 · ${total.toLocaleString('zh-CN')} 份</b></div><div>现场到岗<b id="shiftHere"></b></div><div>增援到岗<b id="shiftAdds"></b></div></div>
 <progress id="shiftProgress" max="1" value="0"></progress>
 <p id="shiftDecision" role="status"></p>
 </section>
 <h3>订单送达对比 <small id="orderBasis"></small></h3>
 <div id="drillOrders"></div>
 <p id="liveForecast"></p>
 <h3>岗位核算 <small>模拟午餐 · ${trips} 车次 · 含维修岗</small></h3>
 <div id="drillCrew"></div>
 <p id="drillAdvice"></p>
 <small>包装每人每班 900 份。熟练工占比至少 25%，质检 66%，司机 100%。维修建议配 2 名熟练工。推迟按正常计划计算，超承诺含原有延误。</small>
 </div>`
 document.body.append(root)
 root.querySelectorAll('select').forEach(el=>el.onchange=()=>{
  params.set(el.id.slice(6),el.value)
  location.search=params.toString()
 })
 let elapsed=0,phase=-1,paused=false
 $('drillReplay').onclick=()=>location.reload()
 $('drillPause').onclick=()=>{paused=!paused;$('drillPause').textContent=paused?'继续':'暂停'}
 locate()
 const messages=[
  '三台包装机运行中，每分钟包装 '+normal+' 份。08:30 模拟 2 号机故障。',
  '2 号机械臂停止，1、3 号继续运行。已生成维修任务，增援到齐前每分钟包装 '+slow+' 份。',
  '核对增援到岗进度。',
  '抢修期间每分钟包装 '+rate+' 份。预计 '+clock(at+wait)+' 完成维修与试机。',
  '2 号机械臂恢复运行，产能回到每分钟 '+normal+' 份。维修任务已模拟完成。',
  '维修到岗 '+tech+' 人，'+(count?'单人额外用时 '+soloExtra+' 分钟，':'')+'停机 '+wait+' 分钟，'+rows.filter(r=>r.fixed.eta>r.base.eta).length+' 单推迟，'+rows.filter(r=>r.fixed.late).length+' 单超承诺。末单比正常晚 '+delay+' 分钟。'
 ]
 const number=n=>n.toLocaleString('zh-CN')
 const duration=seconds=>Math.floor(seconds/60)+'分'+String(seconds%60).padStart(2,'0')+'秒'
 const text=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value}
 let previous='',lastTable=''
 function report(now,i){
  const down=Math.max(0,Math.min(wait,now-at))
  const second=Math.floor(down*60+1e-6)
  const s=state(now)
  const key=[i,second,s.done].join('/')
  if(previous===key)return
  previous=key
  const running=i>0&&i<4
  const shortfall=(normal-rate)*down+(rate-slow)*Math.min(lead,down)
  const lost=Math.round(shortfall)
  const lateSeconds=Math.round(shortfall*60/normal)
  text('repairLabel',!i?'预计停机':running?'距复机':'停机用时')
  text('repairLeft',running?duration(wait*60-second):wait+' 分钟')
  text('repairDetail',!i?'正常生产':running?'已检修 '+duration(second):clock(at+wait)+' 已复机')
  text('lostTime','+'+duration(lateSeconds))
  text('etaDetail',running?'按期修复 +'+delay+' 分钟':clock(i?last.fixed.eta:last.base.eta)+' 送达')
  text('staffLeft',i===0?'—':count+' 人')
  text('staffDetail',i===0?'故障前':count?'维修 1 人到岗':'维修 2 人到岗')
  text('packedNow',number(s.done)+' 份')
  text('packLeft',number(s.total-s.done)+' 份')
  text('packLoss',number(lost)+' 份')
  // Project from actual production spans, without charging future downtime twice.
  const current=forecast(s,origin,orders,normal,0)
  const end=current.at(-1).fixed.eta
  const tableKey=[i,...current.map(r=>r.fixed.eta)].join('/')
  if(lastTable!==tableKey){
   lastTable=tableKey
   text('orderBasis',running?'按此刻复机估算 · 分钟向上取整':'含装车 5 分钟、运输 20 分钟')
   $('drillOrders').innerHTML=table(['客户','正常',running?'此刻复机':'预计送达','推迟','超承诺'],current.map(r=>[safeText(r.name),clock(r.base.eta),clock(r.fixed.eta),'+'+(r.fixed.eta-r.base.eta)+' 分',r.fixed.late?r.fixed.late+' 分':'准时']))
   text('liveForecast',!i?'正常产能 '+normal+' 份/分钟，末单预计 '+clock(end)+' 送达。':running?'现在复机，末单 '+clock(end)+' 送达。按 '+clock(at+wait)+' 复机计划，末单预计 '+clock(last.fixed.eta)+' 送达。':'本次少产 '+number(lost)+' 份，末单预计 '+clock(end)+' 送达。'+comparison+'。')
  }
 }
 let plan=null,source='',lastRoster=''
 requestShift({total,trips,orders,regular,base,boost,extra,tech,wait}).then(result=>{
  plan=result
  source='DeepSeek 已核算'
 }).catch(e=>{
  source='本地排班 · '+(e.name==='TimeoutError'?'DeepSeek 超时':e.message.includes('核验')?e.message:'DeepSeek 不可用')
  plan={queue:regular.flatMap(r=>Array(r.add).fill(r.name)),extra,why:'按岗位缺口补位'}
 })
 function roster(i){
  const down=i>=1&&i<4
  const staff=down?peak:regular
  const queue=plan?[...plan.queue,...Array(down?plan.extra:0).fill('分拣包装')]:[]
  const dispatched=i>=3?queue.length:Math.floor(queue.length*Math.max(0,elapsed-3)/6)
  const key=[source,i,dispatched].join('/')
  if(lastRoster===key)return
  lastRoster=key
  const present=queue.slice(0,dispatched)
  const left=queue.length-dispatched
  text('shiftHere',(initial+dispatched)+' 人')
  text('shiftAdds',dispatched+' 人')
  $('shiftProgress').max=queue.length||1
  $('shiftProgress').value=dispatched
  if(plan)text('shiftSource',source)
  const action=extra?'临时增派 '+extra+' 名包装员，末单提前 '+saving+' 分钟。':'增派包装员无法缩短超时，不增派。'
  const decision=!plan?'DeepSeek 正在核对岗位、技能与配送时限…':
    !i?plan.why+'。常规岗位需补 '+dailyAdds+' 人。':
    left?'计划增派 '+queue.length+' 人，待到岗 '+left+' 人。下一岗 · '+queue[dispatched]+'。'+plan.why:
    down?'常规增援 '+dailyAdds+' 人已到岗。'+action:
    '保留常规增援 '+dailyAdds+' 人。'+(extra?'已复机，临时包装员已撤回。':'无需临时增派。')
  text('shiftDecision',decision)
  if(i===2)text('drillNote','初始 '+initial+' 人，增援到岗 '+dispatched+' / '+queue.length+' 人。'+(count?'维修岗仍按单人检修。':'两名维修工正在初检。'))
  const data=staff.map(r=>{
   const add=present.filter(name=>name===r.name).length
   return [r.name,r.need,r.count+add,(r.skilled+Math.min(add,r.skillGap))+' / '+r.qualified,
    !r.add?'充足':add===r.add?'已补 '+add:'缺 '+(r.add-add)]
  })
  data.unshift(['设备维修',2,tech,tech+' / 2',count?'建议补 1':'充足'])
  $('drillCrew').innerHTML=table(['岗位','建议','到岗','熟练 / 建议','调度'],data)
  text('drillAdvice','初始到岗 '+initial+' 人，按各岗位人数和技能缺口的较大值补位。'+(count?'维修按单人演练，不自动增派。':'维修人员充足。'))
 }
 return dt=>{
  if(!paused&&plan)elapsed=Math.min(24,elapsed+dt)
  const i=elapsed<3?0:elapsed<6?1:elapsed<9?2:elapsed<18?3:elapsed<24?4:5
  if(i!==phase){
   phase=i
   if(i===1)stop(at)
   if(i===3&&plan.extra)reinforce(at+lead)
   if(i===4)restore(at+wait)
   root.dataset.stage=stages[i]
   $('drillTitle').textContent=(i+1)+' / 6　'+stages[i]
   $('drillNote').textContent=messages[i]
   if(i===4&&$('drillReport').scrollHeight>$('drillReport').clientHeight){
    $('drillReport').scrollTo({top:$('drillReport').scrollHeight,behavior:'smooth'})
   }
   if(i===5){
    $('drillReport').scrollTo({top:0,behavior:'smooth'})
    $('drillPause').hidden=true
   }
  }
  roster(i)
  const now=i===0?at-1+elapsed/3:i<3?at+(elapsed-3)*lead/6:i===3?at+lead+(elapsed-9)*(wait-lead)/9:at+wait+(elapsed-18)/4
  animateRepair(elapsed)
  if(i===3)text('drillNote',(elapsed<11?tech+' 人到岗，检查 2 号机械臂关节':elapsed<16?'紧固机械臂底座，复核诊断读数':'收起工具，撤离后试机')+'。预计 '+clock(at+wait)+' 复机。')
  const broken=i>=1&&i<4
  report(now,i)
  text('drillTime',clock(now)+':'+String(Math.floor(now*60+1e-6)%60).padStart(2,'0'))
  $('drillMachines').textContent='1 号运行　'+(broken?'2 号停机':'2 号运行')+'　3 号运行'
  $('drillBar').value=elapsed
  return now
 }
}
