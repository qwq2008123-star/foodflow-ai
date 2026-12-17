import {hhmm} from './fulfilment.js'
import {cargoState} from './cargo.js'
const $=id=>document.getElementById(id)
const fmt=n=>n.toLocaleString('zh-CN')
const clamp=n=>Math.max(0,Math.min(1,n))
// Each replay represents one van load; one shared snapshot drives the park and the desk.
export function dayRun(){
 if(!['#daily','#daily-local'].includes(location.hash))return null
 const demo=location.hash==='#daily'
 const embedded=location.pathname==='/kitchen'&&window.parent!==window
 if(embedded)document.body.classList.add('kitchenPreview')
 const panel=document.createElement('div')
 panel.id='dayRun';panel.className='outdoor'
 panel.innerHTML='<div><b id="dayHeading">正在同步今日餐数…</b><span id="dayVolume"></span></div><p id="dayTrip"></p><p id="dayChange"></p><div><button id="dayPeriod">查看午餐</button><button id="dayPause">暂停</button><button id="dayNext">下一车</button><a target="_blank" href="/operations'+(demo?'':'#local')+'">运营中心 ↗</a></div>'
 $('view').append(panel)
 document.body.classList.add('dayMode')
 let data,period='dinner',trips=[],idx=0,elapsed=0,motion=0,paused=false,pace=0,portion=0,efficiency=0
 function rebuild(){
  const d=data
  const previous=trips[idx],previousRate=efficiency,oldPortion=portion
  // The first available meal wins, even when a page started with an empty plan.
  if(!d[period]&&d.total)period=d.lunch?'lunch':'dinner'
  trips=[];idx=0
  const dinner=period==='dinner',label=dinner?'晚餐':'午餐'
  portion=d[period]
  if(d.running)for(const o of d.orders){
   for(let left=o[period];left>0;left-=d.cap)trips.push({id:o.id+'-'+period+'-'+left,name:o.name,school:o.kind==='学校',qty:Math.min(left,d.cap)})
  }
  const retained=trips.findIndex(t=>t.id===previous?.id)
  if(retained>=0)idx=retained
  else elapsed=0
  efficiency=Math.min(1,...d.staff.filter(r=>r.need).map(r=>Math.min(r.count/r.need,r.skilled/r.qualified)))
  if(retained>=0&&(previousRate!==efficiency||oldPortion!==portion)){
   const old=Math.ceil((7+oldPortion/850)/Math.max(.25,previousRate))
   const revised=Math.ceil((7+portion/850)/Math.max(.25,efficiency))
   elapsed=elapsed<old?elapsed*revised/old:elapsed+revised-old
  }
  pace=trips.length?Math.min(1.8,.45+portion/4800)*efficiency:(d.running ? .38 : 0)
  if(!trips.length)paused=false
  $('dayPause').textContent=paused?'继续':'暂停'
  $('dayPeriod').disabled=!(d.lunch&&d.dinner)
  $('dayHeading').textContent=(demo?'演示 · ':'本机 · ')+label+'运送推演'
  $('dayVolume').textContent='全天 '+fmt(d.total)+' 份 · '+label+' '+fmt(portion)+' 份 / '+trips.length+' 车次'
  const c=d.cases[0]
  $('dayChange').textContent=(c?c.name+' 退 '+fmt(c.qty)+' 份 · 撤销 '+c.trips+' 车次 · 待复核 '+fmt(c.hold)+' 份':'')+(d.add?'　岗位需支援 '+d.add+' 人':'')
  $('dayPeriod').textContent=dinner?'查看午餐':'查看晚餐'
  $('dayNext').disabled=trips.length<2
  $('dayPause').disabled=!d.running
  $('dayTrip').textContent=d.running?'等待首单 · 机械臂空载巡检 · 暂无生产任务':'请在运营中心启动自动运营'
 }
 function apply(d){
  if(d.demo!==demo)return
  if(data&&(data.date>d.date||data.date===d.date&&d.rev<data.rev))return
  if(data?.date===d.date&&data.rev===d.rev&&!$('dayHeading').textContent.includes('重连')&&!$('dayHeading').textContent.includes('连接中断'))return
  if(data&&data.date!==d.date){period='dinner';paused=false}
  data=d;rebuild()
 }
 if(embedded){
  window.addEventListener('message',e=>{
   if(e.origin!==location.origin||e.source!==parent)return
   if(e.data?.type==='kitchen-plan')apply(e.data.plan)
  })
  parent.postMessage({type:'kitchen-ready'},location.origin)
 }else{
  async function sync(){
   try{
    const r=await fetch('/daily',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({action:'get',demo})})
    const d=await r.json()
    if(!r.ok||d.error)throw Error()
    apply(d)
   }catch{$('dayHeading').textContent='连接中断 · 请核对运营中心'}
  }
  const stream=new EventSource('/events')
  stream.onmessage=sync
  stream.onerror=()=>{$('dayHeading').textContent='正在重连…'}
  sync()
  setInterval(sync,60000)
 }
 $('dayPeriod').onclick=()=>{if(data){period=period==='dinner'?'lunch':'dinner';rebuild()}}
 $('dayPause').onclick=()=>{paused=!paused;$('dayPause').textContent=paused?'继续':'暂停'}
 function next(){elapsed=0;idx=(idx+1)%trips.length}
 $('dayNext').onclick=()=>{if(trips.length)next()}
 let lastStatus=''
 function tick(dt){
  const processing=Math.ceil((7+portion/850)/Math.max(.25,efficiency)),start=period==='dinner'?840:540,total=processing+18
  if(!paused)motion+=dt*pace
  if(!paused&&trips.length&&efficiency){
   elapsed+=dt
   if(elapsed>=total+3)next()
  }
  const trip=trips[idx]
  const sort=clamp((elapsed-processing)/6),outbound=clamp((elapsed-processing-6)/12)
  const phase=!trip?(data?.running?'空载巡检':'待命'):!efficiency?'等待人员':elapsed<processing?'净菜加工':sort<1?'分拣装车':outbound<1?'配送':'模拟送达'
  const percent=Math.floor(clamp(elapsed/processing)*100)
  if(trip){
   const msg=trip.name+' · 第 '+(idx+1)+' / '+trips.length+' 车 · '+fmt(trip.qty)+' 份 · '+phase+(phase==='净菜加工'?' '+percent+'%':'')+' · 节拍 '+pace.toFixed(2)+'×'
   if($('dayTrip').textContent!==msg)$('dayTrip').textContent=msg
  }
  if(embedded&&data){
   const message=paused?'已暂停':!trip?'等待今日订餐，机械臂正在空载巡检':!efficiency?'岗位缺员，请核对排班与技能':$('dayTrip').textContent
   const status=[data.rev,phase,message].join('/')
   if(status!==lastStatus){
    lastStatus=status
    parent.postMessage({type:'kitchen-state',rev:data.rev,phase,message,period,pace,paused,progress:percent},location.origin)
   }
  }
  const time=Math.min(total,elapsed)
  return {phase,time,percent,total,school:!!trip?.school,day:'单车',clock:hhmm(start+time),timeAt:t=>hhmm(start+t),playing:!paused&&pace>0,idle:!trip||!efficiency,
   machine:{fault:false},motion:{time:motion,cellBeat:motion},inbound:0,prep:1,sort,outbound,
   cargo:trip?cargoState([{food:'鸡腿饭',qty:trip.qty,unit:'份'}],1,sort):null,staffScale:trips.length?efficiency:(data?.running ? .65 : 0)}
 }
 return {tick}
}
