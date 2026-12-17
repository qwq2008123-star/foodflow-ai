import {workload,compare,scenarios} from './dispatch-model.mjs'

const fmt=n=>n.toLocaleString('zh-CN')
const eta=p=>p.delay?'延迟 '+p.delay+' 分钟':'准时'
export function dispatchView(){
 const view=document.createElement('dialog')
 view.id='dispatchLab'
 view.setAttribute('aria-label','当日团餐调度推演')
 document.body.append(view)
 let page=0,event=0,choice=-1,auto=false,age=0
 const duration=[8,5,6,11,6]
 const titles=['动态排班','补位结果','突发事件','方案对比','处置结果']
 function open(automatic){
  auto=automatic;page=0;event=0;choice=-1;age=0
  render();view.showModal()
 }
 function render(){
  const {issue,rule,options,best}=compare(event)
  const selected=options[choice]||best
  // Each event shares the same staffed baseline. An unfilled shift remains
  // short when the operator deliberately chooses to work through the delay.
  const resolve=page===4&&!(event===4&&selected===options[0])
  const w=page<2?workload(-1,page===1):workload(event,resolve,true)
  const metric=(k,v)=>'<div>'+k+'<strong>'+v+'</strong></div>'
  const metrics=metric('今日订单',w.orders+' 单 · '+fmt(w.total)+' 份')+metric('现场人员',w.staff+' 人')+metric('待补位',w.add+' 人')+metric('午餐 / 晚餐',w.am+' / '+w.pm+' 车次')
  let content=''
  if(page<2){
   const before=workload()
   content=`<h2>${page?'模拟补位完成，逐岗复核通过':'今天的人手够吗？'}</h2>
   <div class="dlTable"><div><b>岗位</b><b>需要</b><b>到岗</b><b>熟手 / 要求</b><b>补位</b></div>
   ${w.rows.map((r,i)=>`<div><b>${r.name}</b><span>${r.need}</span><span>${r.count}</span><span class="${r.skillGap?'warn':''}">${r.skilled} / ${r.qualified}</span><b class="${r.add?'warn':'ok'}">${page&&w.initial[i].add?'已补 '+w.initial[i].add:r.add?'缺 '+r.add:'充足'}</b></div>`).join('')}</div>
   <div class="dlNote">${page?'模拟支援 '+w.support+' 人，现场 '+before.staff+' → '+w.staff+' 人。':'按岗位产能和峰值车次排班。岗位缺 '+w.missing+' 人，另需 '+(w.add-w.missing)+' 人满足技能要求。'} ${w.initial.filter(r=>r.add).map(r=>r.name+' +'+r.add).join('　')}</div>`
  }else{
   const pickers=scenarios.map((s,i)=>`<button data-event="${i}" aria-pressed="${i===event}">${s}</button>`).join('')
   content=`<div class="dlCases">${pickers}</div><h2>${issue}</h2>`
   if(page===2){
    content+=`<div class="dlImpact">${metric('暂按「'+options[0].name+'」处理',eta(options[0]))}${metric('预计额外成本','¥'+fmt(options[0].cost))}</div><p>${rule}</p><div class="dlNote">正在比较 3 种方案，优先减少延误，同等时效选择成本更低的方案。</div>`
   }else{
    content+=`<div class="dlChoices">${options.map((o,i)=>`<button data-choice="${i}" aria-pressed="${o===selected}"><b>${o.name} ${o===best?'<em>推荐</em>':''}</b><span>${o.action}</span><strong class="${o.delay?'warn':'ok'}">${eta(o)}</strong><span>额外成本 ¥${fmt(o.cost)}</span></button>`).join('')}</div>
    <div class="dlNote">${page===4?'已模拟采用':'当前选择'}「${selected.name}」 · ${eta(selected)} · ${selected===options[0]?'首案基准':'比首案减少 '+(options[0].delay-selected.delay)+' 分钟，成本'+(selected.cost>=options[0].cost?'增加':'减少')+' ¥'+fmt(Math.abs(selected.cost-options[0].cost))}。</div><p>推荐依据：优先减少延误，再比较成本。${rule}</p>`
   }
  }
  view.innerHTML=`<div class="dlTop"><b>今日团餐推演</b><span>模拟数据 · 规则测算</span><button data-close>返回全流程</button></div>
   <div class="dlTabs">${titles.map((name,i)=>`<button data-page="${i}" aria-current="${page===i}">${name}</button>`).join('')}</div>
   <div class="dlMetrics">${metrics}</div>
   ${content}
   <div class="dlBottom"><button data-auto>${auto?'暂停推演':'自动播放'}</button><span>${auto?'自动推进':'可切换事件和方案'}</span><button data-next>${['模拟补位','触发事件','比较方案','模拟采用','返回全流程'][page]} →</button></div><progress max="${duration[page]}" value="${age}"></progress>`
  view.scrollTop=0
 }
 function next(){
  if(page===4){view.close();return}
  page++;age=0;render()
 }
 view.onclick=e=>{
  const b=e.target.closest('button')
  if(!b)return
  const d=b.dataset
  if('close' in d)return view.close()
  if('auto' in d){auto=!auto;render();return}
  auto=false;age=0
  if('next' in d)return next()
  if('event' in d){event=+d.event;choice=-1;page=3}
  if('page' in d)page=+d.page
  if('choice' in d){choice=+d.choice;page=3}
  render()
 }
 return {open,tick(dt){
  if(!view.open)return false
  if(auto){
   age+=dt
   view.querySelector('progress').value=age
   if(age>=duration[page])next()
  }
  return true
 }}
}
