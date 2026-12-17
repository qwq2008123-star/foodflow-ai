import {meals,safeText} from './supply.js'
const ceil=x=>Math.ceil(x-1e-7)
const time=m=>[Math.floor((480+ceil(m))/60), (480+ceil(m))%60].map(v=>String(v).padStart(2,'0')).join(':')
const duration=n=>n>=60?Math.floor(n/60)+' 小时 '+(n%60?n%60+' 分':''):n+' 分'
const load=5,road=20
// The line works on consecutive lots. Each completed lot gets a dedicated vehicle.
export function forecast(s,origin,orders,normal,repair=Infinity){
 let total=0
 return orders.map(o=>{
  const before=total
  total+=o.qty
  const finish=(base,n,wait)=>{
   const span=base.spans.find(a=>a.to>=n-1e-7)
   if(span)return span.at+(n-span.from)/span.rate
   const left=Math.max(0,n-base.exact)
   return base.now+Math.min(left/base.rate,wait)+Math.max(0,left-wait*base.rate)/normal
  }
  const start=s.spans.find(a=>a.to>before+1e-7)
  const begin=start?start.at+Math.max(0,before-start.from)/start.rate:finish(s,before,Infinity)
  const plan=(base,wait)=>{
   const pack=ceil(finish(base,total,wait))
   const depart=pack+load,eta=depart+road
   return {pack,depart,eta,late:Math.max(0,480+eta-o.due)}
  }
  return {...o,begin:ceil(begin),base:plan(origin,0),current:plan(s,Infinity),fixed:plan(s,repair),blocked:total>Math.min(s.stock*10,s.veg)}
 })
}
export function deliveryView({state,events,capacity,fmt}){
 const $=id=>document.getElementById(id)
 function data(s,wait){
  const event=events().findLast((e,i,a)=>e.at<=s.now&&e.fault&&!a[i-1]?.fault)
  if(!event)return
  const origin=state(event.at),normal=capacity(s.mode,false)
  return {event,origin,normal,rows:forecast(s,origin,meals(s),normal,wait)}
 }
 function open(){
  const s=state(),dialog=$('delivery')
  if(!data(s,0))return
  $('repairWait').value=30
  const paint=()=>{
   const wait=Number($('repairWait').value)
   const {event,origin,normal,rows}=data(s,wait)
   const last=rows.at(-1),delta=last.current.eta-last.base.eta,saved=last.current.eta-last.fixed.eta
   const blocked=last.blocked
   const late=k=>rows.filter(r=>r[k].late).length
   $('deliveryContext').textContent=time(event.at)+' 故障　·　当时已包装 '+fmt(origin.done)+' / '+fmt(s.total)+' 份　·　当前 '+s.label+'　·　'+normal+' → '+s.rate+' 份/分'
   $('deliveryTitle').textContent='2 号包装机'+(s.fault?'停机':'已复机')+' · 全程交付推演'
   $('waitBox').hidden=!s.fault||s.done===s.total
   $('waitValue').textContent=wait?'再等 '+wait+' 分钟，'+time(s.now+wait)+' 复机':'现在复机'
   $('saveTime').textContent='最后一单提前 '+saved+' 分钟'
   const card=(label,value,sub,tone)=>'<div class="'+tone+'"><small>'+label+'</small><b>'+value+'</b><span>'+sub+'</span></div>'
   $('deliveryStats').innerHTML=card('未发生本次故障',time(last.base.eta),'08:00 开工 · '+duration(last.base.eta),'')+
    card(s.fault?'持续停机 · 全部送达':'当前预计全部送达',time(last.current.eta),'全程 '+duration(last.current.eta)+' · '+late('current')+' 单超时','bad')+
    card('相对正常交付',delta>0?'+'+delta+' 分钟':delta+' 分钟','最后一单承诺 '+time(last.due-480),'bad')+
    card(s.fault?'按预计时间复机':'已恢复生产',time(last.fixed.eta),'全程 '+duration(last.fixed.eta)+' · '+late('fixed')+' 单超时','good')
   const limit=Math.ceil((Math.max(last.current.eta,last.base.eta,last.fixed.eta)+30)/60)*60
   const pc=v=>(100*v/limit)+'%'
   const lanes=[['base','正常运行'],['current',s.fault?'持续停机':'实际进度'],...(s.fault?[['fixed','预计复机']]:[])]
   const band=(a,b,c)=>'<i class="'+c+'" style="left:'+pc(a)+';width:'+pc(b-a)+'"></i>'
   $('deliveryGantt').innerHTML='<div class="ticksD">'+Array.from({length:Math.min(9,limit/60+1)},(_,i)=>{
    const t=i*60*Math.ceil(limit/480)
    return t<=limit?'<span style="left:'+pc(t)+'">'+time(t)+'</span>':''
   }).join('')+'</div>'+lanes.map(([k,name])=>{
    const d=last[k]
    return '<div class="laneD"><span>'+name+'</span><div>'+band(0,Math.min(event.at,d.pack),'past')+(k==='fixed'?band(Math.min(event.at,d.pack),Math.min(s.now+wait,d.pack),'current')+band(Math.min(s.now+wait,d.pack),d.pack,k):band(Math.min(event.at,d.pack),d.pack,k))+band(d.pack,d.depart,'load')+band(d.depart,d.eta,'road')+'<u title="故障时刻" style="left:'+pc(event.at)+'"></u>'+(k==='fixed'&&s.now+wait<d.pack?'<u class="resume" title="复机时刻" style="left:'+pc(s.now+wait)+'"></u>':'')+'</div><b>'+time(d.eta)+'</b></div>'
   }).join('')
   $('deliveryOrders').innerHTML=rows.map(o=>{
    const d=o.current,phase=s.now>=d.eta?'已送达':s.now>=d.depart?'配送中':s.now>=d.pack?'装车中':o.blocked?'待补料':s.now>=o.begin?'生产中':'待生产'
    return '<tr><td>'+safeText(o.name)+' <small>'+fmt(o.qty)+' 份</small></td><td>'+phase+'</td><td>'+time(o.begin)+' – '+time(d.pack)+'</td><td>'+time(d.depart)+'</td><td>'+time(o.due-480)+'</td><td>'+time(o.base.eta)+'</td><td>'+time(d.eta)+' <span class="'+(d.late?'lateD':'okD')+'">'+(d.late?'晚 '+d.late+' 分':'准时')+'</span></td><td>'+time(o.fixed.eta)+'</td></tr>'
   }).join('')
   $('deliveryWarning').hidden=!blocked
   $('frozenAt').textContent='模拟暂停于 '+time(Math.floor(s.now))
   $('fixedHead').textContent=s.fault?'预计复机后送达':'复机后送达'
  }
  $('repairWait').oninput=paint
  paint();dialog.showModal()
 }
 $('deliveryLink').onclick=open
 $('exitDelivery').onclick=()=>$('delivery').close()
 return {open,data}
}
