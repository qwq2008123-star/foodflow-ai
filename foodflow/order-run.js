import {stockFlow} from './stock-flow.js'
import {manifest,cargoState} from './cargo.js'
import {availableRate,hhmm,projectQueue} from './fulfilment.js'
import {reconcile} from './audit.js'
// The order rehearsal owns its clock. It never writes to purchasing or marks real jobs done.
const $=id=>document.getElementById(id)
const number=o=>'FF-'+o.id.slice(0,6).toUpperCase()
const ready=o=>o.step===5&&!o.held
const progress=o=>o.log.find(e=>e.step===5)?.at||o.created
const clamp=x=>Math.min(1,Math.max(0,x))
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export function orderRun(){
 const panel=$('orderRun'), auditPanel=$('autoAudit'), queue=[], seen=new Set()
 let auditKey=''
 let active=null,first=true,elapsed=0,paused=false,finished=false,stages=[],current=-1,total=0,hidden=false
 let sheet,playback=0
 let due=0,hold=0,begin=0,faults=[],afterDelivery=0
 const timeAt=value=>hhmm(begin+value)
 const stamp=m=>(m<0?'今天 ':m>=1440?'后天 ':'')+hhmm(m)
 const completedSlots=[]
 let expanded=false,projected=[]
 const requested=new URLSearchParams(location.hash.slice(1)).get('order')
function start(o,continuing=false){
  if(!continuing)completedSlots.length=0
  auditPanel.hidden=true;auditPanel.replaceChildren();auditKey=''
  faults=[];afterDelivery=0
  $('scanFollow').hidden=$('seeLine').hidden=!ready(o)
  $('lineFault').hidden=!ready(o)||!o.plan?.kg
  $('lineFault').disabled=false
  hold=0;active=o;elapsed=0;paused=false;finished=false;current=-1;hidden=false
  panel.hidden=false
  $('liveCustomer').textContent=o.name
  $('liveCode').textContent=(o.demo?'演示 · ':'推演 · ')+number(o)+' · '+o.area+' · 明天 '+o.due
  const lines=o.rows.map(r=>r.food+(r.qty==null?r.bags+'袋':r.qty+r.unit)).join('、')
  $('liveItems').textContent=lines||o.log[0].message
  $('liveItems').title=$('liveItems').textContent
  $('livePause').hidden=!ready(o)
  $('livePause').textContent='暂停'
  $('liveBar').style.width='0%'
  $('kitchenLoad').hidden=$('liveSchedule').hidden=!ready(o)
  $('liveSteps').replaceChildren()
  if(!ready(o)){
   $('liveState').textContent=o.held?'暂停 · 待计调复核':o.status
   $('liveItems').textContent=o.log.at(-1).message
   $('liveItems').title=$('liveItems').textContent
   return
  }
  const gaps=(o.checked||[]).filter(r=>r.shortage)
  const gapText=gaps.map(r=>r.food+r.shortage+r.unit).join('、')
  const school=/学校|幼儿园|小学|中学|大学|学院/.test(o.name)
  // One playback second represents one simulated minute. Dates are relative to delivery day.
  const [hours,minutes]=o.due.split(':').map(Number)
  due=hours*60+minutes
  const p=o.plan
  const source=p?p.rows.filter(r=>r.shortage).map(r=>r.food+' '+[r.transfer?'调拨'+r.transfer+r.unit:'',r.buy?'采购'+r.buy+r.unit:''].filter(Boolean).join(' + ')).join('、'):gapText
  stages=[['新订单',4,'已派工 · '+lines],...(gaps.length?[['补货',p?.supply||8,'模拟补货 · '+source]]:[]),
   ['备货',4,lines],...(p?.wait?[['等线',p.wait,'净菜线占用，等待前单完成']]:[]),
   ...(p?.kg?[['净菜加工',p.minutes,p.kg+' kg']]:[]),
   ['分拣装车',p?.sort||6,lines],['配送',p?.drive||10,(school?'学校':'企业食堂')+'示意线路 · '+o.area],['模拟送达',0,lines]]
  begin=p?.begin??(due-stages.reduce((v,s)=>v+s[1],0))
  playback++
  sheet=manifest(o,begin+4+(p?.supply??(gaps.length?8:0)))
  panel.dataset.school=school?'1':'0'
  rebuild()
 }
 function output(t){
  const station=stages.find(s=>s[0]==='净菜加工')
  if(!station)return {fault:false,work:0,offline:0,span:0}
  const span=Math.max(0,Math.min(t-station.start,station[1]))
  const fault=faults.filter(f=>f<=t).length%2===1
  t=station.start+span
  let offline=0
  for(let i=0;i<faults.length;i+=2){
   offline+=Math.max(0,Math.min(t,faults[i+1]??t)-Math.max(station.start,faults[i]))
  }
  const full=availableRate(active.plan,false)
  const work=Math.min(active.plan.kg,(span-offline/3)*full)
  return {fault,work,offline,span,rate:availableRate(active.plan,fault)}
 }
 $('lineFault').onclick=()=>{
  faults=faults.filter(f=>f<=elapsed)
  faults.push(elapsed)
  const station=stages.find(s=>s[0]==='净菜加工')
  const v=output(elapsed)
  station[1]=Math.ceil(v.span+(active.plan.kg-v.work)/v.rate-1e-8)
  rebuild()
 }
 function rebuild(){
  current=-1
  $('liveSteps').replaceChildren()
  total=0
  for(const s of stages){
   s.start=total;total+=s[1]
   const el=document.createElement('span');el.textContent=s[0];$('liveSteps').append(el)
  }
  for(const [i,s] of stages.entries()){
   const el=$('liveSteps').children[i]
   el.title=s[0]+' · '+stamp(begin+s.start)+(s[1]?'–'+stamp(begin+s.start+s[1]):'')
  }
  count()
  paint()
 }
 function paint(){
  const i=stages.findLastIndex(s=>elapsed>=s.start)
  if(i!==current){
   current=i
   const [name,,text]=stages[i]
   $('liveState').textContent=name
   const delay=begin+total-due
   const eta=stamp(begin+total)
   $('liveItems').textContent=(name==='模拟送达'?'模拟到达 ':'预计 ')+eta+(delay>0?' · 延后 '+delay+' 分钟':'')+' ｜ '+text
   $('liveItems').title=text
   Array.from($('liveSteps').children).forEach((e,j)=>e.className=j<i?'past':j===i?'on':'')
  }
  const v=output(elapsed)
  const p=active.plan
  if(p?.kg){
   $('lineFault').disabled=v.work>=active.plan.kg
   $('lineFault').textContent=v.fault?'恢复 2 号机':'停用 2 号机'
   if(stages[i][0]==='净菜加工'){
    $('liveItems').textContent='预计 '+stamp(begin+total)+(begin+total>due?' · 延后 '+(begin+total-due)+' 分钟':'')+' ｜ '+(v.fault?'2 号机停机':'三机运行')+' · '+(v.work>=p.kg?'收尾检查':+v.rate.toFixed(2)+' kg/分')+' · 已加工 '+v.work.toFixed(1)+' / '+p.kg+' kg'
   }
  }
  const [phase,duration]=stages[i]
  const fraction=duration?clamp((elapsed-stages[i].start)/duration):1
  const station=stages.find(s=>s[0]==='净菜加工')
  const processing=phase==='净菜加工'
  const sorting=phase==='分拣装车'
  const pct=processing?v.work/p.kg:fraction
  const speed=processing?v.rate/6:pace(phase)
  const departure=stages.find(s=>s[0]==='配送').start
  const remaining=Math.ceil(stages[i].start+duration-elapsed)
  const left=processing?'剩余 '+Number((p.kg-v.work).toFixed(3))+' kg · '+remaining+' 分钟':
   finished?'本单已模拟送达':phase==='等线'?'距开工 '+remaining+' 分钟':phase+'还需 '+remaining+' 分钟'
  $('kitchenRemaining').textContent=left
  $('leaveAt').textContent=(elapsed<departure?'预计发车 ':'已发车 ')+stamp(begin+departure)
  $('deliveryAt').textContent=(finished?'送达 ':'预计送达 ')+stamp(begin+total)
  $('deliveryAt').style.color=begin+total>due?'#ffd28b':'#5de9d3'
  const target=station?('净菜 '+p.kg+' kg · '+stamp(begin+station.start)+'–'+stamp(begin+station.start+station[1])):'原料直配 · 跳过净菜'
  $('loadTarget').textContent=target
  $('loadRate').textContent=processing||sorting?(processing?'产能':'分拣')+' '+speed.toFixed(2)+'×':finished?'本单已结束':station&&elapsed<station.start?'计划 '+Number(v.rate.toFixed(2))+' kg/分':phase
  $('loadStage').textContent=(processing?'加工':'本阶段')+' '+Math.floor(pct*100)+'%'
  $('loadFill').style.width=pct*100+'%'
  $('liveBar').style.width=100*clamp(elapsed/total)+'%'
  $('livePause').textContent=finished?'重播':paused?'继续':'暂停'
 }
 function interval(){
  const line=stages.find(s=>s[0]==='净菜加工')
  return line?{start:begin+line.start,end:begin+line.start+line[1]}:null
 }
 function count(){
  const button=$('liveQueue'),list=$('waitingList')
  if(!queue.length)expanded=false
  button.textContent=expanded?'收起队列':'排队 · '+queue.length
  button.hidden=!queue.length
  button.setAttribute('aria-expanded',String(expanded))
  list.hidden=!expanded
  list.replaceChildren()
  projected=projectQueue(queue,[...completedSlots,interval()].filter(Boolean))
  if(!expanded)return
  for(const [i,o] of projected.entries()){
   const p=o.plan
   const row=document.createElement('div')
   const labels=[(i+1)+'. '+o.name+' · '+number(o),p?.kg?p.kg+' kg · '+stamp(p.start)+' 开工':'原料直配',
    (p?stamp(p.eta):o.due)+' 送达'+(p?.wait?' · 延后 '+p.wait+' 分钟':'')]
   labels.forEach((text,j)=>{
    const span=document.createElement('span')
    span.textContent=text
    if(j===2&&p?.wait)span.className='late'
    row.append(span)
   })
   list.append(row)
  }
 }
 function next(){
  if(!queue.length)return
  const slot=interval()
  if(slot)completedSlots.push(slot)
  queue.shift()
  start(projected[0],true)
 }
 $('liveQueue').onclick=()=>{expanded=!expanded;count()}
 function toggle(){
  if(finished)return start(active,true)
  paused=!paused;paint()
 }
 $('livePause').onclick=toggle
 function seek(value){
  afterDelivery=0
  elapsed=Math.max(0,Math.min(total,value));paused=true;finished=elapsed===total;hold=0
  paint()
 }
 $('liveClose').onclick=()=>{hidden=true;panel.hidden=true;next()}
 function receive(orders){
  if(!orders.length)return
  const latest=orders.slice().sort((a,b)=>progress(b)-progress(a))
  if(first){
   first=false
   const target=orders.find(o=>o.id===requested)||latest[0]
   for(const o of orders)if(o.step===5)seen.add(o.id)
   start(target)
   return
  }
  for(const o of latest.reverse()){
   if(o.step!==5||seen.has(o.id))continue
   seen.add(o.id)
   if(!active||!ready(active)||(finished&&!hold&&!queue.length)||hidden)start(o)
   else if(ready(o))queue.push(o)
  }
  if(!active||!ready(active)||(finished&&!hold&&!queue.length)||hidden){
   const recent=orders.find(o=>o.step<5&&o.stamp>=(active?.stamp||0))
   if(recent&&(!active||recent.id!==active.id||recent.rev!==active.rev))start(recent)
  }
  count()
 }
 function enabled(){return !!active&&!hidden&&ready(active)}
 // Integrate each stage separately so a change in speed never teleports a
 // joint or conveyor. Seeking to the same time always gives the same pose.
 function pace(phase){
  const p=active.plan
  switch(phase){
   case '净菜加工':return availableRate(p,false)/6
   case '分拣装车':return p?.sortSpeed??1
   case '备货':return (p?.sortSpeed??1)*.75
   case '补货':return (p?.sortSpeed??1)*.55
   default:return .38
  }
 }
 function movement(time){
  let motion=0,stopped=0
  for(const stage of stages){
   const start=stage.start
   if(time<=start)break
   const end=stage[0]==='模拟送达'?time:Math.min(time,start+stage[1])
   const rate=pace(stage[0])
   motion+=(end-start)*rate
   for(let i=0;i<faults.length;i+=2)
    stopped+=rate*Math.max(0,Math.min(end,faults[i+1]??end)-Math.max(start,faults[i]))
  }
  return {time:motion,cellBeat:motion-stopped}
 }
 // AI 自动对账：订单从 模拟送达 完成后自动开始，不依赖人工点击。
 const auditSteps=['读取订单与商品档案','核对扫码记录','核对实装明细','核对送达数量','比对电子账单','生成调账结论']
 const auditThresholds=[.42,.82,1.22,1.62,2.02,2.35]
 function drawAudit(audit,settle){
  if(!audit){if(!auditPanel.hidden){auditPanel.hidden=true;auditPanel.replaceChildren();auditKey=''};return}
  const done=auditThresholds.filter(t=>settle>=t).length,complete=done===auditSteps.length
  const key=[active?.id,audit.status,done,complete,audit.mismatchCount].join('/')
  if(key===auditKey)return
  auditKey=key;auditPanel.hidden=false
  const steps=auditSteps.map((name,i)=>`<span class="${i<done?'done':i===done?'doing':''}">${i<done?'✓ ':i===done?'◌ ':''}${name}</span>`).join('')
  if(!complete){
   auditPanel.innerHTML=`<div class="auditHead"><div class="auditTitle"><span class="aiSpark">✦</span>AI 自动对账 · 模拟送达后自动启动</div><span class="auditBadge checking">自动核对中 ${done}/${auditSteps.length}</span></div><div class="auditSteps">${steps}</div><div class="auditChecking">${done===0?'正在读取订单、批次与实物流水':done<2?'正在核对扫码枪逐筐扫描记录':done<3?'正在核对分拣装车实际数量':done<4?'正在核对模拟送达回执':done<5?'正在读取模拟电子账单并逐项比对':'正在生成对账结论'}</div>`
   return
  }
  const bad=audit.status!=='matched'
  const rows=audit.lines.map(l=>{
   const diff=Math.abs(l.diff)<1e-9?'0':(l.diff>0?'+':'')+Number(l.diff).toLocaleString('zh-CN',{maximumFractionDigits:3})+l.unit
   const cls=l.matched?'':' bad'
   const val=n=>Number(n).toLocaleString('zh-CN',{maximumFractionDigits:3})+l.unit
   return `<tr><td><b>${esc(l.food)}</b></td><td>${val(l.ordered)}</td><td>${val(l.loaded)}</td><td>${val(l.delivered)}</td><td>${val(l.bill)}</td><td class="diff${cls}">${diff}</td><td class="verdict${cls}">${l.matched?'✓ 相符':'⚠ '+esc(l.conclusion)}</td></tr>`
  }).join('')
  const actions=bad&&audit.actions.length?`<div class="auditAction"><b>AI 已自动生成的处置建议</b>${audit.actions.map(a=>`<div>• ${esc(a)}</div>`).join('')}</div>`:''
  auditPanel.innerHTML=`<div class="auditHead"><div class="auditTitle"><span class="aiSpark">✦</span>AI 自动对账完成 · ${bad?'发现数量差异':'账实相符'}</div><span class="auditBadge${bad?' bad':''}">${bad?'⚠ '+audit.mismatchCount+' 项需处理':'✓ 无需调账 · 已自动归档'}</span></div><div class="auditSteps">${steps}</div><table class="auditTable"><thead><tr><th>商品</th><th>订单应收</th><th>扫码实装</th><th>模拟送达</th><th>模拟账单</th><th>差异</th><th>AI 核对</th></tr></thead><tbody>${rows}</tbody></table><div class="auditFoot"><span>${esc(audit.verdict)}</span><span>账单口径：${esc(audit.billSource)} · 批次 ${esc(audit.lot)}</span></div>${actions}`
 }
 function tick(dt,speed){
  if(!enabled())return null
  if($('orderPicker')?.open)dt=0
  if(finished&&!paused)afterDelivery+=dt*speed
  if(finished&&hold>0){
   hold=Math.max(0,hold-dt)
   if(!hold)next()
  }else if(!paused&&!finished){
   elapsed=Math.min(total,elapsed+dt*speed)
   if(elapsed>=total){finished=true;hold=6.5}
   paint()
  }
  const phase=stages[current][0]
  const fraction=name=>{const s=stages.find(v=>v[0]===name);return s?clamp((elapsed-s.start)/s[1]):0}
  // Only output() affects kilograms and deadlines. The rest of the plant
  // continues through supply, loading, travel and the delivered-order screen.
  const motion=movement(elapsed+afterDelivery)
  const machine=output(elapsed)
  const percent=phase==='净菜加工'?Math.floor(machine.work/active.plan.kg*100):null
  const stock=stockFlow(sheet.rows,fraction('新订单'),fraction('备货'))
  const cargo=sheet.rows.length?cargoState(sheet.rows,stock.receiving,fraction('分拣装车'),phase==='分拣装车'||fraction('分拣装车')>0):null
  if(cargo&&phase==='备货'){
   const bin=stock.bins[cargo.index]
   if(stock.release>0)cargo.action='齐套出库'
   else if(!bin.gap)cargo.action=cargo.u<.38?'本仓扫码':'本仓备齐'
   else if(bin.received)cargo.action='已上架'
   else if(cargo.u>=.79)cargo.action='补货上架'
  }
  // 模拟送达后 AI 自动对账：全部数量来自本轮真实模拟进度与订单明细，无需手动点击。
  const audit=finished?reconcile(active,{scanned:cargo?Math.min(cargo.scanned,cargo.verified):0,loaded:cargo?.loaded??0,arrived:true,billRows:active.billRows||active.bill?.rows}):null
  drawAudit(audit,afterDelivery)
  return {phase,percent,motion,sheet,cargo,stock,audit,afterDelivery,destination:active.name,playback,machine:active.plan?.kg?machine:null,school:panel.dataset.school==='1',time:elapsed,inbound:fraction('补货'),prep:fraction('备货'),sort:fraction('分拣装车'),outbound:fraction('配送'),
   day:begin+elapsed<0?'今天':begin+elapsed>=1440?'后天':'明天',clock:timeAt(elapsed),timeAt,total,playing:!paused&&!finished}
 }
 function revisit(name){
  const stage=stages.find(s=>s[0]===name)
  if(!enabled()||!stage)return
  seek(stage.start+.001)
  toggle()
 }
 $('recheck').onclick=()=>revisit('备货')
 $('reloadCargo').onclick=()=>revisit('分拣装车')
 function bindPicker(listInbox,prepare){
  const dialog=$('orderPicker'),list=$('pickRows'),search=$('pickSearch'),hint=$('pickHint'),go=$('pickStart')
  let orders=[],selected=null,version=0
  const summary=o=>o.rows.map(r=>r.food+' '+(r.qty==null?r.bags+'袋':r.qty+r.unit)).join('、')
  function render(){
   const query=search.value.trim().toLowerCase()
   const matches=orders.filter(o=>[o.name,number(o),summary(o)].join(' ').toLowerCase().includes(query))
   if(!matches.includes(selected))selected=null
   list.replaceChildren()
   for(const o of matches){
    const row=document.createElement('button')
    row.disabled=!ready(o)
    row.setAttribute('aria-pressed',String(selected===o))
    const state=o.held?'待计调复核':!ready(o)?o.status||'待确认':o.id===active?.id&&!hidden?(finished?'已演示':'当前订单'):queue.some(q=>q.id===o.id)?'排队中':'可执行'
    for(const [tag,label] of [['b',o.name],['strong',state],['small',(o.demo?'演示 · ':'')+number(o)+' · '+o.area+' · 明天 '+o.due+' 送达'],['span',summary(o)||o.log[0]?.message]]){
     const el=document.createElement(tag)
     el.textContent=label
     row.append(el)
    }
    row.onclick=()=>{
     selected=o
     for(const el of list.children)el.setAttribute('aria-pressed',String(el===row))
     update()
    }
    list.append(row)
   }
   function update(){
    go.disabled=!selected
    hint.textContent=!matches.length?(orders.length?'没有匹配的订单':'暂无订单，请先在企业接单台接单。'):
     !matches.some(ready)?'订单尚未确认或需要复核。':selected?number(selected)+' · 从头模拟执行并自动跟拍，不重复下单。':'选择一张已确认订单，开始三维模拟。'
   }
   update()
  }
  search.oninput=render
  dialog.onclose=()=>{version++}
  $('pickClose').onclick=()=>dialog.close()
  $('pickOrder').onclick=async()=>{
   const v=++version
   selected=null;orders=[];search.value='';search.disabled=true;go.disabled=true
   list.inert=false;list.replaceChildren();hint.textContent='正在读取接单台…'
   dialog.showModal()
   try{
    const data=await listInbox()
    if(v!==version)return
    orders=data.slice().sort((a,b)=>Number(ready(b))-Number(ready(a))||progress(b)-progress(a))
    search.disabled=false
    render()
   }catch{if(v===version)hint.textContent='读取失败，请检查本机接单服务后重新打开。'}
  }
  go.onclick=async()=>{
   const v=version,pick=selected
   if(!pick)return
   go.disabled=true;search.disabled=true;list.inert=true
   try{
    const fresh=await listInbox()
    if(v!==version)return
    const o=fresh.find(r=>r.id===pick.id)
    if(!o||!ready(o)||o.rev!==pick.rev){
     orders=fresh;selected=null;render()
     hint.textContent='订单状态已变化，请重新选择。'
     return
    }
    const reason=prepare()
    if(reason){hint.textContent=reason;return}
    const idx=queue.findIndex(r=>r.id===o.id)
    if(idx>=0)queue.splice(idx,1)
    first=false
    for(const r of fresh)if(ready(r))seen.add(r.id)
    expanded=false
    start(o)
    dialog.close()
   }catch{if(v===version)hint.textContent='无法启动，请检查订单后重试。'}
   finally{if(v===version){go.disabled=!selected;search.disabled=false;list.inert=false}}
  }
 }
 return {receive,tick,enabled,toggle,seek,revisit,bindPicker}
}
