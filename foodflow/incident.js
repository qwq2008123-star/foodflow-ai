import {safeText} from './supply.js'
export function impactPanel({delivery,clock,capacity,fmt,shift,trigger,locate,history,played,isolated}){
 const $=id=>document.getElementById(id)
 let hidden=false,key=''
 $('compareFault').onclick=()=>$('plan').click()
 $('taskView').onclick=()=>shift()
 $('panelClose').onclick=()=>{hidden=true;display(false)}
 $('repair').onclick=()=>trigger()
 function display(on){
  $('impact').hidden=$('armState').hidden=!on
  document.body.classList.toggle('impactOn',on)
 }
 function open(){hidden=false;key='';locate()}
 function draw(s,visible,tasks){
  if(!visible||hidden){display(false);return}
  const ev=history()
  const index=ev.findLastIndex((v,i)=>v.at<=s.now&&v.fault&&!ev[i-1]?.fault)
  if(index<0){display(false);return}
  display(true)
  const incident=ev[index],normal=capacity(s.mode,false)
  const before=s.fault?normal:capacity(s.mode,true)
  const task=tasks.find(t=>incident.ticket?t.batch===incident.ticket:t.who==='维修班组'&&t.time===clock(incident.at))
  const stopped=s.done>=Math.min(s.veg,s.stock*10,s.total)
  const running=played()&&!stopped
  const token=[s.at,s.done,s.fault,s.rate,task?.status,running,Math.floor(s.now),s.total].join()
  if(key===token)return
  key=token
  $('faultHeadline').innerHTML=s.fault?'<span class="red">2 号包装机 · 停机</span>':'<strong>2 号包装机 · 已复机</strong>'
  const healthy=running?'运行中':!played()?'已暂停':s.done===s.total?'已完成':'待料'
  $('armState').innerHTML=[1,2,3].map(i=>i===2&&s.fault?'<b class="down">Ⅱ　2 号停机</b>':'<span>● '+i+' 号'+healthy+'</span>').join('')
  let count=0,late=0
  const rows=[]
  const batch=delivery.data(s,Infinity).rows
  const last=batch.at(-1)
  $('deliveryLink').innerHTML='<span>全部送达 '+clock(last.current.eta)+'</span><span>交付推演 ↗</span>'
  for(const o of batch){
   const base=o.base.eta,now=o.current.eta,delay=o.current.late
   if(delay)late++
   if(now>base)count++
   rows.push('<div class="row"><span>'+safeText(o.name)+'<small>承诺 '+String(Math.floor(o.due/60)).padStart(2,'0')+':'+String(o.due%60).padStart(2,'0')+'</small></span><span>'+clock(base)+' → '+clock(now)+'</span><span>'+(delay?'<em>晚 '+delay+' 分</em>':'<strong>准时</strong>')+'</span></div>')
  }
  $('impactMetrics').innerHTML='<small>'+clock(incident.at)+' 发生故障 · '+(isolated?'独立演练，不写入业务库':'当前生产模拟')+'</small>'+
   '<div class="rates row"><div><small>产能 · 份 / 分钟</small><b>'+before+' → <span class="'+(s.fault?'red':'')+'">'+s.rate+'</span></b></div><div><small>剩余待包装</small><b>'+fmt(s.total-s.done)+'</b></div></div>'+
   '<div class="row"><b>预计送达</b><em>'+count+' 单推迟 · '+late+' 单超时</em></div><small>未发生本次故障 → 当前状态，含配送 25 分钟</small>'+
   ((s.short||s.total>s.veg)?'<div class="red">预测假设原料立即补齐</div>':'')
  const html=rows.join('')||'全部包装完成'
  if($('impactRows').innerHTML!==html)$('impactRows').innerHTML=html
  $('taskView').innerHTML='维修班组 · '+(task?['待接收','处理中','已完成'][task.status]:'查看记录')+'<strong>查看交接 ↗</strong>'
  $('repair').textContent=s.fault?'模拟维修完成':'再次模拟故障'
  $('repair').disabled=!s.fault&&s.done>=s.total
 }
 return {draw,open}
}
