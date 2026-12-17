import {dispatchView} from './dispatch-view.js'
import {code} from './intake.js'
import {planOrder} from './fulfilment.js'

// 五幕式全流程展示：场景都来自本轮真实模拟，镜头与特效只负责把关键动作讲清楚。
export function journey(live,ops){
 const $=id=>document.getElementById(id)
 document.title='食忆 · 一单到底全流程演示'
 document.body.classList.add('journey')
 const raw='永联学校食堂\n北区　明天 07:00\n土豆　50斤\n大果番茄　30斤\n大白菜　2袋'
 const id=crypto.randomUUID()
 let o,plan,rows
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
 const labels=['读懂订单','智能计调','现场执行','自动对账','一单到底']
 // 只缩放导览时钟，保留订单计划和各工序之间的相对时长。
 const playbackRate=.75
 const ACT1=12, T_START=ACT1+10.7,AUDIT_DONE=5.9,FINAL=4.8
 const steps=labels.map((t,i)=>`<li data-i="${i}"><b>${String(i+1).padStart(2,'0')}</b><span>${t}</span></li>`).join('')
 const ui=document.createElement('section');ui.id='journey';ui.dataset.act='0'
 ui.innerHTML=`
 <div class="jmShade"></div>
 <header class="jmTop">
  <div class="jmBrand"><svg viewBox="0 0 40 42" fill="none" stroke="#4debd5" stroke-width="2.2" stroke-linejoin="round"><path d="M20 2 37 11.5V30L20 40 3 30V11.5Z M3 11.5 20 21 37 11.5M20 21V40"/><path d="M3 11.5 20 2 37 11.5 20 21Z" fill="#4debd5" fill-opacity=".9"/></svg><div><b>食忆 · 永润智配</b><small>一单到底 · 全流程自动演示</small></div></div>
  <ol class="jmSteps" aria-label="五幕演示进度">${steps}</ol>
  <div class="jmCtl"><span class="jmClock" id="jClock">模拟订单</span><button id="jDispatch" type="button">排班与应急</button><button id="jPause" type="button">暂停</button><button id="jReplay" type="button">重播</button><a href="/">退出</a></div>
 </header>
 <div id="jmStage" aria-live="polite"></div>
 <footer class="jmFoot"><div class="jmNo"><b id="jActNo">01</b><span>/ 05</span></div><div class="jmCopy"><small id="jKicker"></small><h2 id="jTitle" role="status"></h2><p id="jNote"></p></div><div class="jmMeta"><span class="jmBadge" id="jBadge"></span><span class="jmMetaLine" id="jMetaLine"></span></div></footer>`
 ui.addEventListener('animationstart',event=>{
  for(const animation of event.target.getAnimations()){
   if(animation.animationName===event.animationName)animation.updatePlaybackRate(playbackRate)
  }
 })
 document.body.append(ui)
 const stage=$('jmStage')
 const dispatch=dispatchView()
 let briefed=false
 $('jDispatch').onclick=()=>{briefed=true;dispatch.open(false)}
 let paused=false,done=false,elapsed=0,started=false,act=-1,beat='',lastRun=null,lastClock='',copyKey='',auditKey=''
 $('jPause').onclick=()=>{if(done)return;paused=!paused;$('jPause').textContent=paused?'继续':'暂停';ui.dataset.paused=String(paused)}
 $('jReplay').onclick=()=>location.reload()
 function setAct(n){
  if(n===act)return;act=n;ui.dataset.act=String(n)
  for(const [i,el] of [...ui.querySelectorAll('.jmSteps li')].entries()){
   el.className=n===5||i<n-1?'done':i===n-1?'active':''
   el.querySelector('b').textContent=n===5||i<n-1?'✓':String(i+1).padStart(2,'0')
  }
  $('jActNo').textContent='0'+Math.min(5,n)
 }
 function copy(kicker,title,note,badge='',badgeTone='',meta=''){
  const key=[kicker,title,note,badge,badgeTone,meta].join('|')
  if(key===copyKey)return;copyKey=key
  $('jKicker').textContent=kicker;$('jTitle').textContent=title;$('jNote').textContent=note
  $('jBadge').textContent=badge;$('jBadge').className='jmBadge'+(badgeTone?' '+badgeTone:'');$('jBadge').hidden=!badge
  $('jMetaLine').textContent=meta
 }
 function show(key,html){if(key===beat)return;beat=key;stage.innerHTML=html}
 function clock(text){if(text===lastClock)return;lastClock=text;$('jClock').textContent=text}

 // ---------- 第一幕：手写单 → 结构化数据 ----------
 function work(step){
  if(beat===step)return
  show(step,'')
  const result=ops.demonstrate(step,o,raw)
  if(step==='追问'){
   const {draft,db}=result
   const ordered=draft.map(r=>({...r,code:code(r.food)}))
   rows=ordered.map(r=>({...r,available:db.stock[r.k],shortage:Math.max(0,r.qty-db.stock[r.k])}))
   const {name,area,due}=ordered[0]
   o={id,demo:true,process:true,created:Date.now(),step:5,status:'已确认',held:false,rev:0,name,area,due,rows:ordered,checked:rows,log:[{message:raw,at:Date.now(),step:5}]}
   plan=o.plan=planOrder(o,db)
  }
 }
 function paintAct1(t){
  setAct(1);clock('业务工作台')
  if(t<3){
   work('接单')
   copy('业务工作台 · 智能接单','收到永联学校食堂采购单','原始订单已自动录入，接下来识别商品、数量和送达时间。','模拟接单','warm','不写入正式订单')
  }else if(t<5.6){
   work('识别')
   copy('业务工作台 · 商品核对','两个品项自动匹配，大白菜待确认','土豆 50 斤换算为 25 公斤，大果番茄 30 斤换算为 15 公斤。','已识别 3 项','warm')
  }else if(t<7.6){
   work('询问')
   copy('业务工作台 · 补充改单','规格不清，自动追问','大白菜只写了 2 袋，已向学校询问每袋重量。','等待回复','warm')
  }else if(t<10){
   work('追问')
   copy('业务工作台 · 自动确认','2 袋 × 10kg = 20kg，订单核对完成','学校已回复每袋 10 公斤，系统将自动确认并生成订单。','共 60 kg','good')
  }else{
   work('核库')
   copy('业务工作台 · 采购与备料','订单已生成，开始核对库存','核对三项食材的需求、本仓领用量和缺口。','确认成功','good','模拟订单 FF-'+id.slice(0,6).toUpperCase())
  }
 }

 // ---------- 第二幕：核库与智能拆分货源 ----------
 function stockCard(r){
  const short=r.available<r.qty,gap=r.qty-r.available,max=Math.max(r.available,r.qty),w=Math.round(r.available/max*100)
  return `<div class="jmStockCard ${short?'short':'ok'}"><div class="jmStockTop"><div><em>${r.code}</em><b>${r.food}</b></div><span>${short?'缺 '+gap+'kg':'库存充足'}</span></div><div class="jmBar"><i style="width:${w}%"></i></div><div class="jmStockNums"><span>主仓可用 <b>${r.available}${r.unit}</b></span><span>订单需求 <b>${r.qty}${r.unit}</b></span></div></div>`
 }
 function flowRow(r){
  const local=Math.round((r.qty-r.shortage)*1000)/1000,parts=[['local',local,'主仓出库'],['transfer',r.transfer,'二号仓调拨'],['buy',r.buy,'外部采购']].filter(x=>x[1]>0)
  return `<div class="jmFlowRow"><div class="jmFlowName"><b>${r.food}</b><small>${r.code} · 需求 ${r.qty}${r.unit}</small></div><div class="jmSplit">${parts.map(([cls,v,label],i)=>`<i class="${cls}" style="width:${v/r.qty*100}%;animation-delay:${i*.16}s"><b>${label}</b><span>${v}${r.unit}</span></i>`).join('')}</div><div class="jmFlowResult">${r.shortage?'<b>已配齐</b><small>缺口'+r.shortage+'kg</small>':'<b>现货齐套</b><small>无需补货</small>'}</div></div>`
 }
 function paintAct2(t){
  if(beat==='核库')$('hub').close()
  setAct(2);clock('AI 计调演示')
  if(t<2.7){
   show('stock',`<div class="jmEnter jmBoard"><div class="jmBoardHead"><div><p>SMART INVENTORY CHECK</p><h2>订单标准化完成，AI 正在逐项核对可用库存</h2></div><span>实时核算 · 模拟库存</span></div><div class="jmStockGrid">${rows.map(stockCard).join('')}</div><div class="jmBoardFoot"><b>核库结论</b><span>马铃薯现货足够；大果番茄缺 10kg、大白菜缺 10kg —— 不整单拒接，自动拆解缺口。</span></div></div>`)
   copy('第二幕 · 自动核库','先算清有没有货，再决定怎么补','马铃薯库存充足；两种商品出现共 20kg 缺口。','核库完成 · 2 项缺口','warm','可用库存 − 订单需求 = 缺口')
  }else if(t<5.7){
   show('flow',`<div class="jmEnter jmBoard"><div class="jmBoardHead"><div><p>AI DISPATCH ENGINE</p><h2>同样缺货，AI 给出不同的补货组合</h2></div><span>优先同城调拨 · 不足再采购</span></div><div class="jmLegend"><i class="local"></i>主仓出库 <b>${plan.rows.reduce((a,r)=>a+r.local,0)}kg</b><i class="transfer"></i>二号仓调拨 <b>${plan.rows.reduce((a,r)=>a+r.transfer,0)}kg</b><i class="buy"></i>外部采购 <b>${plan.rows.reduce((a,r)=>a+r.buy,0)}kg</b></div><div class="jmFlowRows">${plan.rows.map(flowRow).join('')}</div><div class="jmBoardFoot"><b>AI 决策</b><span>能在同城调拨的优先调拨，剩余缺口才走采购；全部数量自动落到单据与备货任务。</span></div></div>`)
   copy('第二幕 · 智能计调','能调拨的不采购，缺多少补多少','大果番茄：调拨 6kg + 采购 4kg；大白菜：调拨 8kg + 采购 2kg。','调拨单 + 采购单已生成','good','主仓 40kg · 调拨 14kg · 采购 6kg')
  }else if(t<8.3){
   work('排程')
   copy('业务工作台 · 生产排程','所有任务已经排好','60 公斤食材安排在 06:34 至 06:44 加工，预留 6 分钟分拣装车。','生产计划已生成','good')
  }else{
   work('分拣')
   copy('业务工作台 · 分拣配送','三项分拣任务已下达','北区冷链车 06:50 发车，预计 07:00 送达永联学校食堂。','即将进入 3D 现场','live')
  }
 }

 // ---------- 第三幕：3D 现场直播（直接读取本轮 run 的真实进度） ----------
 function liveText(run){
  const {phase,cargo,machine,stock}=run,p=plan,row=cargo?.row,n=run.sheet.rows.length,count=run.sheet.rows.length
  if(phase==='新订单')return ['原料仓 · 按单出库',`工作人员按单逐项领料：马铃薯 ${p.rows[0].qty}kg、大果番茄 ${p.rows[1].qty}kg、大白菜 ${p.rows[2].qty}kg。`,'① 出库拣料']
  if(phase==='补货'){
   const t=run.inbound
   return ['二号仓 → 中央厨房 · 调拨在途',t>=.93?'车辆已靠台，开启厢门准备卸货；模拟车轮随行驶距离滚动。':t>=.8?'冷链车倒车入位，轮胎反向转动，准备开启车厢。':'调拨车辆驶出二号仓，胎纹与轮毂随车滚动；采购到位部分同步入库。','② 调拨补货']
  }
  if(phase==='备货'){
   const a=cargo?.action||'复核库存'
   if(a==='扫码核对')return ['验收入库 · 手持扫码枪',`工作人员举起手持扫码枪，对准 ${row?.food} 料箱：${a} · 已扫 ${cargo?.scanned||0}/${n}。`,'③ 验收入库']
   if(a==='卸货')return ['验收入库 · 随货核对批次',`从补货车卸下 ${row?.food} 料箱，核对品项与批次后入库；已扫 ${cargo?.scanned||0}/${n}。`,'③ 验收入库']
   return ['验收入库 · 批次与库存同步',`${row?.food} 验收入库并更新批次台账；已扫 ${cargo?.scanned||0}/${n} · 已上架库存实时可见。`,'③ 验收入库']
  }
  if(phase==='净菜加工')return ['中央厨房 · 机械臂自动加工',`三台机械臂正在按单抓取、分装：已加工 ${machine.work.toFixed(1)} / ${p.kg} kg · 当前产能 ${machine.rate} kg/分。`,'④ 净菜加工']
  if(phase==='分拣装车'){
   const a=cargo?.action||'取货',loaded=cargo?.loaded||0
   if(cargo.reader==='door')return ['分拣装车 · 入车复扫',`车厢口复核第 ${cargo.index+1} 筐，${row.food} ${row.qty}${row.unit}，通过后计入实装。`,'⑤ 入车复扫']
   if(a==='扫码核对')return ['分拣装车 · 出库前手持复核',`工作人员举起黄色手持扫码枪，红色光束扫过 ${row?.food} 箱面；扫码通过后才允许抓取装车。`,'⑤ 分拣装车']
   if(a==='取货'||a==='搬往车厢')return ['分拣装车 · 夹爪锁定，随箱入车',`扫码通过后，橙色机械臂合拢夹爪抓住 ${row?.food} 料箱，与工作人员协同送向冷链车厢。`,'⑤ 分拣装车']
   if(a==='装入车厢'||a==='已装车')return ['分拣装车 · 料箱精准入车',`${row?.food} 料箱入车定位，夹爪松开回缩；已完成 ${loaded} / ${count} 筐，批次 ${run.sheet.lot}。`,'⑤ 分拣装车']
   return ['分拣装车 · 整单装车完成',`本单 ${count} 筐全部扫码、抓取、入车并封签，批次 ${run.sheet.lot} 等待发车。`,'⑤ 分拣装车']
  }
  if(phase==='配送')return ['冷链配送 · 车轮随车滚动',`配送车驶离中央厨房，前往永联学校食堂；轮胎轮纹与螺母同步旋转，预计 ${String(Math.floor(plan.eta/60)).padStart(2,'0')}:${String(plan.eta%60).padStart(2,'0')} 送达。`,'⑥ 冷链配送']
  if(phase==='模拟送达')return ['模拟送达 · 触发 AI 自动对账','车辆已到站，订单状态更新为模拟送达；AI 立即接管数量核对。','到达']
  return [phase,'','']
 }
 function paintLive(run){
  setAct(3);clock(run.clock+' · '+run.phase)
  const [title,note,badge]=liveText(run)
  copy('第三幕 · 3D 现场直播',title,note,badge,'live',`模拟订单 FF-${id.slice(0,6).toUpperCase()} · ${run.clock}`)
  // 现场阶段不遮挡动作：只留上下轻量 HUD，3D 占满主画面。
  if(beat!=='live'){beat='live';stage.innerHTML=''}
 }

 // ---------- 第四幕：到达后自动对账 ----------
 const auditSteps=['读取订单与商品档案','核对扫码记录','核对实装明细','核对送达数量','比对电子账单','生成调账结论']
 const auditAt=[.42,.82,1.22,1.62,2.02,2.35]
 function paintAudit(run){
  setAct(4);clock(run.clock+' · AI 对账')
  const a=run.audit,settle=run.afterDelivery,doneSteps=auditAt.filter(t=>settle>=t).length,complete=doneSteps===auditSteps.length
  const key='audit/'+a.status+'/'+doneSteps+'/'+a.mismatchCount
  if(key!==auditKey){
   auditKey=key
   const steps=auditSteps.map((n,i)=>`<span class="${i<doneSteps?'done':i===doneSteps?'doing':''}">${i<doneSteps?'✓ ':i===doneSteps?'◌ ':''}${n}</span>`).join('')
   if(!complete){
    stage.innerHTML=`<div class="jmEnter jmAuditCard checking"><div class="jmAuditHead"><div><small>AI AUTO RECONCILIATION</small><h2>模拟送达完成 · AI 自动开始对账</h2></div><span class="jmAuditBadge wait">自动核对中 ${doneSteps} / ${auditSteps.length}</span></div><div class="jmAuditSteps">${steps}</div><div class="jmAuditScan"><i></i><p>${doneSteps<2?'读取订单与扫码流水…':doneSteps<4?'逐项核对实装与送达数量…':'读取模拟电子账单，比对每一个品项…'}</p></div></div>`
   }else{
    const bad=a.status!=='matched'
    const trs=a.lines.map(l=>{const diff=Math.abs(l.diff)<1e-9?'0':(l.diff>0?'+':'')+l.diff+l.unit;return `<tr><td><b>${esc(l.food)}</b><em>${esc(l.code||'')}</em></td><td>${l.ordered}${l.unit}</td><td>${l.loaded}${l.unit}</td><td>${l.delivered}${l.unit}</td><td>${l.bill}${l.unit}</td><td class="${l.matched?'ok':'bad'}">${diff}</td><td class="${l.matched?'ok':'bad'}">${l.matched?'✓ 相符':'⚠ '+esc(l.conclusion)}</td></tr>`}).join('')
    stage.innerHTML=`<div class="jmEnter jmAuditCard ${bad?'bad':'passed'}"><div class="jmAuditHead"><div><small>AI AUTO RECONCILIATION · COMPLETE</small><h2>✓ AI 自动对账完成 · ${bad?'发现数量差异':'账实相符'}</h2></div><span class="jmAuditBadge ${bad?'bad':''}">${bad?'⚠ '+a.mismatchCount+' 项需处理':'无需调账 · 已自动归档'}</span></div><div class="jmAuditSteps">${steps}</div><table class="jmAuditTable"><thead><tr><th>商品</th><th>订单应收</th><th>扫码实装</th><th>模拟送达</th><th>模拟账单</th><th>差异</th><th>AI 核对</th></tr></thead><tbody>${trs}</tbody></table><div class="jmAuditFoot"><span><b>${esc(a.verdict)}</b></span><span>账单口径：${esc(a.billSource)} · 批次 ${esc(a.lot)}</span></div>${bad?`<div class="jmAuditActions">${a.actions.map(x=>'• '+esc(x)).join('<br>')}</div>`:''}</div>`
   }
  }
  if(!complete)copy('第四幕 · 自动对账','到达即对账：AI 正在自动核对订单、实物与账单','无需财务或仓管点击。核对订单应收、扫码实装、模拟送达与电子账单数量。','AI 对账中 '+doneSteps+'/6','warm','全部数据来自本轮真实模拟')
  else copy('第四幕 · 自动对账','核对完成：'+a.verdict,'模拟账单按客户确认单生成；异常会给出冲销、补记、差异单等处置建议。',a.status==='matched'?'账实相符 · 已自动归档':'发现 '+a.mismatchCount+' 项差异',a.status==='matched'?'good':'warn','批次 '+a.lot)
 }

 // ---------- 第五幕：价值收束 ----------
 function paintFinal(run){
  if(act===5)return
  setAct(5);clock(run.clock+' · 演示完成')
  const a=run.audit
  stage.innerHTML=`<div class="jmEnter jmPoster"><div class="jmPosterGlow"></div><p class="jmPosterKicker">FOODFLOW AI · ONE ORDER, END TO END</p><h2>一张手写单，<br>一座会自己运转的<span>中央厨房</span>。</h2><p class="jmPosterLead">从 AI 读懂订单，到数据驱动三维现场，再到模拟送达后的自动对账。</p><div class="jmChain">${['手写识单','主动追问','智能计调','3D人机协同','自动对账'].map((x,i)=>`<span><i>${i+1}</i>${x}</span>`).join('<em>→</em>')}</div><div class="jmOutcomes"><div><b>3 / 3</b><span>品项标准化</span></div><div><b>${plan.kg}<small>kg</small></b><span>净菜加工</span></div><div><b>${run.sheet.rows.length}<small>筐</small></b><span>扫码入车</span></div><div><b>${a.matched} / ${a.total}</b><span>账单数量相符</span></div></div><div class="jmPosterFoot"><b>食忆 · 永润智配</b><span>AI 智能计调 · 三维数字孪生 · 全程可追溯</span><em>演示数据均为模拟</em></div></div>`
  copy('','','','','','')
 }

 let lastPhase=''
 function speedFor(phase){return {'新订单':1.33,'补货':1.78,'备货':.85,'净菜加工':2.6,'分拣装车':.59,'配送':1.65}[phase]||1}
 function tick(rawDt){
  if(dispatch.tick(rawDt))return lastRun
  const dt=paused||done?0:rawDt*playbackRate
  if(done)return lastRun
  elapsed+=dt
  if(!briefed&&elapsed>=ACT1+5.7){
   briefed=true
   dispatch.open(true)
   return null
  }
  if(!started){
   if(elapsed<T_START){
    if(elapsed<ACT1)paintAct1(elapsed);else paintAct2(elapsed-ACT1)
    return null
   }
   $('hub').close()
   live.receive([o]);started=true;beat=''
  }
  // 现场阶段按情节调节时间流速；对账继续使用同一导览时钟。
  const reader=lastRun?.cargo?.reader
  // Hold each scan long enough to see the beam without changing the delivery plan.
  const speed=lastRun?.finished?1:reader==='door'?.31:reader==='receipt'?.28:speedFor(lastRun?.phase||'新订单')
  const run=live.tick(dt,speed)
  if(!run)return null
  lastRun=run
  if(!run.audit)paintLive(run)
  else{
   if(run.afterDelivery<AUDIT_DONE)paintAudit(run)
   else{
    paintFinal(run)
    if(run.afterDelivery>=AUDIT_DONE+FINAL){
     done=true;$('jPause').hidden=true;ui.dataset.done='1'
    }
   }
  }
  return run
 }
 paintAct1(0)
 return tick
}
