import {hhmm} from './fulfilment.js'
import {openOrderCamera} from './order-camera.js'
import {intakeTop,icon} from './intake-ui.js'
import {catalog,canonical,code,exampleOrder,exampleEdit,readOrder,amend} from './intake.js'
import {readSheet} from 'read-excel-file/browser'
const items=catalog.map(r=>r[0]),units=items.map((_,i)=>i===2?'个':'kg')
export const vendors=[
 ['丰源农贸',97,[23.8,3.4,.72,16,4.3,2.1,3.8,5.2,3,1.5]],
 ['惠农直供',92,[22,2.7,.69,15.9,4,2.25,3.6,5,3,1.4]],
 ['鲜达生鲜',99,[24,3.1,.8,15.6,4.5,2.2,4.1,4.9,3.3,1.7]]
]
const areas=['东区','南区','西区','北区','中心区'],coords=[[0,0],[9,1],[1,-8],[-7,-3],[-3,8],[3,3]]
const profiles=[['永钢食堂',0,420,[500,300,1000]],['实验学校',3,405,[200,150,500]],['江南酒店',4,450,[100,80,300]]]
const pad=n=>String(n).padStart(2,'0'),time=n=>(n>=1440?'次日 ':'')+pad(Math.floor(n/60)%24)+':'+pad(n%60)
const money=n=>'¥'+n.toFixed(2),num=n=>+n.toFixed(3),sum=a=>a.reduce((x,y)=>x+y,0)
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.split(' ').map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const select=(arr,i,key)=>'<select data-field="'+key+'">'+arr.map((v,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+v+'</option>').join('')+'</select>'
export function create(sample=true){
 let rows=[]
 if(sample)for(let [name,area,due,list] of profiles)list.forEach((qty,k)=>rows.push({name,area,due,qty,k}))
 return {rows,stock:[560,460,1300,120,100,45,12,5,12,10],supplier:items.map((_,k)=>vendors.reduce((best,v,j)=>v[1]>=95&&(vendors[best][1]<95||v[2][k]<vendors[best][2][k])?j:best,0)),stage:0,picked:[],depart:360,buffer:5}
}
function parse(input){
 const rows=[],bad=[]
 for(let line of input.split(/[\n；;]/).filter(s=>s.trim())){
  let txt=line.trim().replace(/[，、,\t]/g,' ').replace(/：/g,':').replace(/公斤|千克/gi,'kg')
  if(/^客户(名称)?\s+食材/.test(txt))continue
  let m=txt.match(/(\d{1,2}):(\d{2})/),area=areas.findIndex(a=>txt.includes(a))
  if(m&&(+m[1]>23||+m[2]>59)){bad.push(line);continue}
  if(m)txt=txt.replace(m[0],'')
  if(area>=0)txt=txt.replace(areas[area],'')
  let at=txt.search(new RegExp(items.join('|'))),name=txt.slice(0,at).replace(/[ ：:]+$/,'').replace(/(需要|订购|要|订)$/,'').trim()
  if(at<1||!name||name.length>36){bad.push(line);continue}
  let p=profiles.find(v=>v[0]===name),found=[],valid=true
  let rest=txt.slice(at).replace(/(猪肉|青菜|鸡蛋|鸡腿|大米|土豆)\s*[:]?\s*(\d+(?:\.\d+)?)\s*(kg|斤|个|枚)?/gi,(_,food,q,u)=>{
   let k=items.indexOf(food),qty=Number(q)*(u==='斤'?.5:1)
   if(!(qty>0&&qty<=100000)||(k===2&&!Number.isInteger(qty))||(u&&(['个','枚'].includes(u)!==(k===2))))valid=false
   found.push({name,k,qty:num(qty),area:area<0?p?.[1]??4:area,due:m?Number(m[1])*60+Number(m[2]):p?.[2]??450})
   return ''
  })
  if(!valid||!found.length||rest.replace(/\s|送达|之前|前|明早|。|送到/g,''))bad.push(line)
  else rows.push(...found)
 }
 return {rows,bad}
}
// One van, simulated distances, earliest arrival with a lateness penalty.
function route(customers,start){
 const km=(a,b)=>num(Math.hypot(coords[a][0]-coords[b][0],coords[a][1]-coords[b][1]))
 function evaluate(seq){
  let pos=0,t=start,distance=0,late=0
  const stops=seq.map(c=>{
   let d=km(pos,c.area+1)
   pos=c.area+1;t+=Math.ceil(d*2);distance+=d
   let arrival=t;t+=8;late+=Math.max(0,arrival-c.due)
   return {...c,arrival,d}
  })
  distance+=km(pos,0)
  return {stops,distance,late,score:late*1000+distance,fee:stops.length?60+distance*2.5:0}
 }
 let best=evaluate([])
 for(const c of [...customers].sort((a,b)=>a.due-b.due)){
  const seq=best.stops
  best=Array.from({length:seq.length+1},(_,i)=>evaluate([...seq.slice(0,i),c,...seq.slice(i)])).sort((a,b)=>a.score-b.score)[0]
 }
 return best
}
function calculate(db){
 const goods=items.map((name,k)=>{
  let demand=num(sum(db.rows.filter(r=>r.k===k).map(r=>r.qty))),stock=db.stock[k],price=vendors[db.supplier[k]][2][k]
  const target=Math.ceil(demand*(100+db.buffer)/100),buy=Math.max(0,num(target-stock))
  const available=num(stock+(db.stage>=2?buy:0))
  return {k,name,stock,demand,target,buy,available,price}
 })
 const customers=[...new Set(db.rows.map(r=>r.name))].map(name=>{
  const lines=db.rows.filter(r=>r.name===name)
  return {...lines[0],lines}
 })
 const trip=route(customers,db.depart)
 return {goods,customers,trip,spend:sum(goods.map(g=>g.buy*g.price))}
}

export const safeText=esc
export function meals(s){
 return [{name:'A 食堂',qty:8000,due:660},{name:'B 食堂',qty:7000,due:705},...(s.book||[{name:'临时加单',qty:s.extra,due:720}])].filter(o=>o.qty>0).map((o,i)=>({...o,id:o.id||'SC-'+pad(i+1)}))
}
const online=globalThis.location?.protocol.startsWith('http')&&location.pathname!=='/kitchen'&&!location.search.includes('journey=1')&&!['#fault','#delivery','#intake'].includes(location.hash)
const $=id=>document.getElementById(id)
async function call(path,body){
 if(!online&&!(location.hash==='#intake'&&location.protocol.startsWith('http')&&path!=='state'))throw Error('请双击「启动食忆智配.command」使用本机服务')
 const r=await fetch('/'+path,{method:'POST',headers:{'X-Food':'1'},body:body instanceof Blob?body:JSON.stringify(body)})
 const d=await r.json()
 if(!r.ok)throw Error(d.error||'请求失败')
 return d
}
export const listInbox=async()=> (await call('inbox',{action:'list'})).orders
const btn=(id,text,main=false)=>'<button id="'+id+'" class="'+(main?'primary':'')+'">'+text+'</button>'
const note=t=>'<div class="muted">'+t+'</div>'
function schedule(s){
 let start=0
 return meals(s).map(o=>{
  const before=start;start+=o.qty
  const left=Math.max(0,start-Math.max(s.done,before))
  const begin=s.now+Math.max(0,before-s.exact)/s.rate
  const finish=begin+left/s.rate
  return {...o,before,left,begin,finish,blocked:start>Math.min(s.veg,s.stock*10),late:Math.max(0,Math.ceil(finish+505-o.due-1e-6))}
 })
}
const example='永钢食堂 今天12:00送达 3000份鸡腿饭\n永钢食堂 明天07:00 东区 猪肉500斤 青菜200斤 鸡蛋1000个\n实验学校 明天06:45 北区 猪肉400kg 鸡蛋500个'
export function localParse(text){
 let rows=[],warning=[]
 for(let line of text.split(/[；;\n]/).filter(l=>l.trim())){
  line=line.replace(/：/g,':').trim()
  const m=line.match(/(\d+)\s*份(鸡腿饭)?/),due=line.match(/\d{1,2}:\d{2}/)?.[0],name=line.split(/[\s:，]|今天|明天|需要|订购|增加/)[0]
  if(line.includes('鸡腿饭')){
   // Reject ambiguous quantities instead of extracting a positive integer suffix.
   const quantity=line.match(/(?:[+＋\-−－负]\s*)?\d+(?:[.,，．]\d+)*\s*份/g)||[]
   if(!m||quantity.length!==1||!/^\d+\s*份$/.test(quantity[0])||+m[1]<=0||
      /取消|减少|减掉|修改|改为|减去|退单|不要|[负\-−－.．]\s*\d+\s*份/.test(line)||
      (line.match(/鸡腿饭/g)||[]).length!==1||/\d\s+\d+\s*份/.test(line.replace(/\d{1,2}:\d{2}/g,''))){
    warning.push(line);continue
   }
   rows.push({name,food:'鸡腿饭',qty:m[1],unit:'份',due,day:line.includes('明天')?'明天':'今天'})
   if(/猪肉|青菜|大米|土豆|鸡蛋/.test(line))warning.push(line)
  }else{
   const r=parse(line.replace(/今天|明天/g,'').replace(/(送达|送到)/g,''))
   warning.push(...r.bad)
   for(const v of r.rows)rows.push({name:v.name,area:areas[v.area],qty:v.qty,food:items[v.k],unit:units[v.k],due:due||time(v.due),day:line.includes('今天')?'今天':'明天'})
  }
 }
 return {rows,warning:warning.length?'请核对未完整识别的内容：'+warning.join('；'):''}
}
// Independent afternoon drill. The morning production and next-day delivery ledgers stay intact.
const batches=[
 {id:'XC-1215-01',food:'整箱土豆',unit:'kg',needs:[120,80,150],limit:960},
 {id:'XC-1215-02',food:'鸡腿饭',unit:'份',needs:[180,90,100],limit:845}
]
const custody=['未出库','在途未交接','已交付或退回','破损或记录不全']
const receivers=[
 {name:'永钢食堂',eta:800,due:815,use:825},
 {name:'江南酒店',eta:825,due:835,use:840},
 {name:'园区食堂',eta:855,due:840,use:870}
]
function transferRows(db,q=''){
 const rows=[]
 for(const record of db.transfers||[]){
  const {batch,from,qty,lines,left}=record
  const destinations=lines.filter(l=>l.take).map(l=>[l.name,l.take+batch.unit,'待调度复核'])
  if(left)destinations.push(['隔离待判',left+batch.unit,'禁止直接转供'])
  const base=['实验学校',batch.id,batch.food,from,qty+batch.unit]
  if([...base,...destinations.flat()].join(' ').toLowerCase().includes(q))
   for(const d of destinations)rows.push([...base,...d].map(esc))
 }
 return rows.length?'<b>下午退单演练 · 原批次去向</b>'+table('原客户 批次 货品 状态 退单量 去向 数量 处置',rows):''
}
function schoolDrill(work,db,api,refresh,ready){
 work.innerHTML='<div class="actions"><b>实验学校 · 下午放假取消配送</b><span class="warnText">13:00 独立演练 · 不实际发货</span></div>'+
 '<div class="fields"><label>原批次<select id="batchChoice">'+batches.map((b,i)=>'<option value="'+i+'">'+b.food+' · '+b.id+'</option>').join('')+'</select></label></div><div id="decision"></div>'
 function load(){
  const batch=batches[+$('batchChoice').value],{unit,needs,id}=batch
  const panel=$('decision')
  if(db.transfers?.some(t=>t.batch.id===id)){
   panel.innerHTML='<p>本批次已登记，禁止重复分配。可切换另一批次演练。</p>'+transferRows(db,id.toLowerCase())+btn('taskLink','查看班组交接')
   $('taskLink').onclick=()=>refresh(4)
   return
  }
  panel.innerHTML='<div class="fields"><label>配送状态<select id="custody">'+custody.map((v,i)=>'<option value="'+i+'" '+(i===1?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
   '<label>取消数量（'+unit+'）<input id="cancelQty" type="number" min="1" max="99999" value="300"></label>'+
   '<label>最晚使用时间（模拟）<input type="time" id="limit" value="'+time(batch.limit)+'"></label></div>'+
   '<div class="path" id="hold"></div>'+note('请按已扣除库存、在途供应和其他预留后的真实缺口填写。模拟车辆按表中顺序配送，时间含停靠。仅勾选已确认接收、规格与过敏原要求相符的客户。')+
   table('接收客户 净缺口 预计到达 收货截止 计划使用 确认接收 分配结果',receivers.map((r,i)=>[r.name,'<input type="number" min="0" max="99999" id="need'+i+'" value="'+needs[i]+'"> '+unit,time(r.eta),time(r.due),time(r.use),'<input aria-label="'+r.name+'确认接收" type="checkbox" id="accept'+i+'">','<span id="result'+i+'"></span>']))+
   '<div class="checks" id="gates"><label><input type="checkbox" id="chainOk">确认未交接、全程受控，封签包装、温控和时限记录完整合格</label><label><input type="checkbox" id="releaseOk">食品安全负责人已核实适用规定及合同允许本次转供，并批准当前方案</label></div>'+
   '<div class="path" id="allocation" aria-live="polite"></div><div class="actions">'+btn('commitTransfer','生成调拨交接单',true)+note('模拟数据仅用于本次下午演练，不改动午餐产量或明日订单。')+'</div>'
  function plan(){
   const stage=+$('custody').value,qty=+$('cancelQty').value,limit=$('limit').valueAsNumber/60000
   const blocked=stage>=2||limit<=780
   $('hold').textContent=blocked?'停止流转，隔离标记并交质检判定。禁止直接改送、混入库存或重新加工。':stage?'立即通知司机暂停交付，保持规定运输条件，核实当前位置、交接记录和剩余时限。':'暂停出库，解除学校预留前先复核本批次。尚未生产的部分应另行撤排。'
   $('gates').hidden=blocked
   let valid=Number.isFinite(limit)&&qty>0&&[...panel.querySelectorAll('input[type=number]')].every(el=>el.value!==''&&el.validity.valid)
   let left=qty
   const lines=receivers.map((r,i)=>{
    const need=+$('need'+i).value,accept=$('accept'+i)
    const reason=blocked?'禁止转供':r.eta>r.due?'到达过晚':r.use>limit?'使用超时':!need?'无缺口':''
    accept.disabled=!!reason
    if(reason)accept.checked=false
    const take=valid&&!reason&&accept.checked?Math.min(left,need):0
    left-=take
    $('result'+i).textContent=reason||(!accept.checked?'待确认':take?take+' '+unit:'已分完')
    return {...r,need,accepted:accept.checked,take}
   })
   const assigned=qty-left,approved=$('chainOk').checked&&$('releaseOk').checked
   $('allocation').textContent=!valid?'请填写有效的时间及整数数量。':('拟调拨 '+assigned+' '+unit+'　·　隔离待判 '+left+' '+unit+(assigned&&!approved?'　·　待质检与授权':''))
   $('commitTransfer').textContent=assigned?'确认模拟调拨并交接':'登记整批隔离待判'
   $('commitTransfer').disabled=!valid||!!assigned&&!approved||!ready()
   return {batch,from:custody[stage],qty,limit,lines,left,approved:!!assigned&&approved}
  }
  panel.oninput=e=>{
   if(e.target.id!=='releaseOk')$('releaseOk').checked=false
   if(['custody','limit','cancelQty'].includes(e.target.id)){
    $('chainOk').checked=false
    receivers.forEach((_,i)=>$('accept'+i).checked=false)
   }
   if(e.target.id.startsWith('need'))$('accept'+e.target.id.slice(4)).checked=false
   plan()
  }
  $('commitTransfer').onclick=()=>{
   const record=plan()
   if($('commitTransfer').disabled||db.transfers?.some(t=>t.batch.id===id))return
   ;(db.transfers??=[]).push(record)
   const {lines,left,qty,from}=record
   const label='下午退单演练 · 实验学校 '+id+' '+batch.food+' '+qty+unit+'（'+from+'）。'
   const summary=lines.filter(l=>l.take).map(l=>l.name+' '+l.take+unit+' 预计 '+time(l.eta)+' 到达').join('，')
   if(left)api.workOrder('质检员',label+left+unit+' 隔离待判，记录最终处置，禁止直接转供。',id)
   if(summary)api.workOrder('配送调度',label+'停止原配送，复核转供单和随车记录，按原批次追踪签收。'+summary+'。',id)
   load()
  }
  plan()
 }
 $('batchChoice').onchange=load
 load()
}

export function supplyHub(api){
 let incoming=[]
 function planned(q=''){
  return incoming.filter(o=>o.plan&&[o.name,'FF-'+o.plan.key.slice(0,6),o.plan.lot,o.plan.purchase,o.plan.transfer,...o.rows.map(r=>r.food)].join(' ').toLowerCase().includes(q))
 }
 function planTable(q=''){
  const list=planned(q)
  if(!list.length)return ''
  return '<b>次日订单 · 独立履约计划</b>'+table('客户 批次 加工 计划发车 预计到达 进度',list.map(o=>{
   const p=o.plan
   return [(o.demo?'演示 · ':'')+esc(o.name),'<a class="deskLink" target="_blank" rel="noopener" href="/desk#'+o.id+'">'+esc(p.lot)+' ↗</a>',p.kg?hhmm(p.start)+' – '+hhmm(p.start+p.minutes)+' · '+p.kg+' kg':'直配',hhmm(p.eta-p.drive),hhmm(p.eta)+(p.wait?' · 延后 '+p.wait+' 分钟':''),o.signed?'已签收':o.arrived?'待签收':esc(o.jobs?.find(t=>t.status<2)?.who||'待核对')]}))+'<hr>'
 }
 let unresolved='',picture='',instruction='',history=[],activeClient='',editing=''
 let db=create(false),rev=0,page=0,draft=[],warning='',text='',handover='',split=[],reply='',busy=false,ready=!online,saveQueue=Promise.resolve(),error='',epoch=0
 const hub=$('hub'),tabs=['智能接单','采购与备料','生产排程','分拣配送','班组交接','退单调拨']
 const status=()=>{if($('dbStatus'))$('dbStatus').textContent=error||(!online?'演示 · 不入库':ready?'SQLite · 已同步':'正在载入')}
 function save(){
  if(!online||!ready)return
  const data=structuredClone({db,...api.snapshot()})
  if($('dbStatus'))$('dbStatus').textContent='正在保存…'
  saveQueue=saveQueue.then(async()=>{if(error)return
   try{const r=await call('state',{rev,data});rev=r.rev}catch(e){error='保存失败 · '+e.message;alert(error)}
   status()
  })
 }
 if(online)call('state',{}).then(r=>{
  rev=r.rev;if(r.data){db=r.data.db
   const defaults=create(false)
   for(const field of ['stock','supplier'])db[field]=defaults[field].map((v,i)=>db[field][i]??v)
   api.restore(r.data)}
  ready=true;status();if(hub.open&&!busy)show(page)
 }).catch(e=>{error=e.message;status()})
 if(online&&typeof EventSource!=='undefined'){
  const stream=new EventSource('/events')
  let orderRequest=0
  stream.onmessage=async()=>{
   const request=++orderRequest
   try{
    const {orders}=await call('inbox',{action:'list'})
    if(request===orderRequest&&orders){
     incoming=orders;api.orders(orders)
     if(hub.open&&$('nextPlans'))$('nextPlans').innerHTML=planTable()
    }
   }catch(err){console.warn('订单同步失败',err)}
  }
  stream.addEventListener('purchase',async e=>{
   const {revision,rows,jobs,task,inventory}=JSON.parse(e.data)
   await saveQueue
   if(!ready||error||rev>revision)return
   if(rev!==revision){error='采购已更新，请刷新后操作';status();return}
   db.rows.push(...rows);rev++
   if(inventory)Object.assign(db,inventory)
   if(jobs)api.tasks().unshift(...jobs)
   if(task){
    const local=api.tasks().find(t=>t.job===task.job)
    if(local)local.status=task.status
   }
   api.refreshTasks()
   if(hub.open&&!busy&&(page===1||page===4))show(page)
   status()
  })
 }
 function bind(id,f){if($(id))$(id).onclick=f}
 function speech(id){
  const Voice=window.SpeechRecognition||window.webkitSpeechRecognition
  if(!Voice)return alert('浏览器未支持语音识别，可直接输入文字。')
  const v=new Voice();v.lang='zh-CN'
  const target=$(id)
  v.onresult=e=>{if(hub.open&&$(id)===target){if(id==='amend'&&target.value===exampleEdit)target.value='';target.value+=(target.value?(id==='source'?'\n':'，'):'')+e.results[0][0].transcript;$(id).dispatchEvent(new Event('input'))}}
  v.onerror=()=>alert('语音识别不可用，请检查麦克风权限和网络或改用文字。')
  v.start()
 }
 let selectedBatch=null
 function show(p=page){
  const batches=[db,...(db.supplements||[])]
  const batchIndex=selectedBatch??(batches.length-1)
  const batch=batches[batchIndex]
  page=p;epoch++
  if(!hub.open)api.guided?hub.show():hub.showModal()
  const s=api.state(),calc=calculate(batch),orders=schedule(s),g=api.goods(s)
  const {goods,customers,trip,spend}=calc
  const paused=s.veg<s.total||s.short>0
  const cards=[['今日午餐',s.total.toLocaleString()+' 份'],['已包装',s.done.toLocaleString()+' 份'],['明日食材配送',customers.length+' 家'],['待交接',api.tasks().filter(t=>t.status<2).length+' 项']]
  hub.innerHTML='<div class="bar"><h2>'+icon('box')+'食忆 <span>业务指挥中心</span></h2><small id="dbStatus"></small>'+(online?'<a class="deskLink" href="/desk" target="_blank" rel="noopener">实时接单台 ↗</a>':'')+btn('assistant',icon('ai')+'AI 助手')+btn('dismiss','×')+'</div><div class="tabs">'+tabs.map((t,i)=>'<button data-tab="'+i+'" class="'+(page===i?'chosen':'')+'">'+t+'</button>').join('')+'</div><section><div class="kpis">'+cards.map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('')+'</div><div id="work"></div></section>'
  if(!api.guided&&location.protocol.startsWith('http'))$('assistant').insertAdjacentHTML('beforebegin','<a id="workDemo" href="/command?journey=1" target="_blank" rel="noopener">▷ 全流程演示</a>')
  status();bind('dismiss',()=>hub.close());bind('assistant',()=>show(tabs.length))
  hub.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>show(+b.dataset.tab))
  const work=$('work')
  function go(id,i){bind(id,()=>show(i))}
  function external(id,fn){bind(id,()=>{hub.close();fn()})}
  async function run(fn){
   if(busy)return
   const generation=epoch;busy=true
   const label=$('msg');const locks=Array.from(work.querySelectorAll('button,textarea,input,select')).filter(el=>!el.disabled)
   locks.forEach(el=>el.disabled=true)
   label.textContent='正在处理，请稍候…'
   try{await fn();if(generation===epoch&&hub.open)show(page)}
   catch(e){label.textContent=e.message.replace(/DeepSeek( Flash)?/gi,'云端服务')+'。请重试或手动输入。'}
   finally{locks.forEach(el=>el.disabled=false);busy=false}
  }
  if(p===0){
   const clients=[...new Set(draft.filter(r=>r.name&&r.food!=='鸡腿饭').map(r=>r.name))]
   if(!clients.includes(activeClient))activeClient=clients.length===1?clients[0]:''
   work.innerHTML=intakeTop({esc,btn,clients,activeClient,text,picture,instruction,exampleEdit,history,warning,draft})
   if(draft.length)work.innerHTML+=table('客户 原文与编码 标准品种 数量 单位 日期 送达 片区 操作',draft.map((r,i)=>[
    '<input maxlength="36" style="width:128px" data-col="name" value="'+esc(r.name||'')+'">',
    '<small>'+esc(r.original||'手动核对')+'</small><br><strong class="sku">'+code(r.food)+'</strong>',
    select([...items,'鸡腿饭','待确认'],[...items,'鸡腿饭'].includes(r.food)?[...items,'鸡腿饭'].indexOf(r.food):items.length+1,'food'),
    '<input type="number" step="any" data-col="qty" placeholder="'+(r.bags?'填写总重量':'数量')+'" value="'+esc(r.qty??'')+'">'+(r.bags?'<small class="bag">'+r.bags+' 袋 · 总量</small>':''),
    select(['kg','斤','个','份','待确认'],['kg','斤','个','份'].includes(r.unit)?['kg','斤','个','份'].indexOf(r.unit):4,'unit'),
    select(['今天','明天','待确认'],r.day==='今天'?0:r.day==='明天'?1:2,'day'),
    '<input type="time" data-col="due" value="'+esc((r.due||'').toString().padStart(5,'0'))+'">',
    select([...areas,'待确认'],areas.includes(r.area)?areas.indexOf(r.area):5,'area'),'<button data-remove="'+i+'" aria-label="移除第'+(i+1)+'行" title="移除">'+icon('remove')+'</button>']))
   if(!draft.length)work.insertAdjacentHTML('beforeend','<div class="blankOrder">识别后可在此核对商品、数量和配送时间</div>')
   work.innerHTML+='<div class="orderSubmit">'+btn('manual','＋ 手动添加')+'<small>模拟商品编码与客户档案</small>'+(draft.length?btn('approve','确认并生成订单'+icon('arrow'),true):'')+'</div><details class="orderArchive"><summary>已接订单与生产计划</summary>'+note('今日鸡腿饭追加至现有 '+s.total+' 份计划。原料按明日配送单独备货。每次确认会替换当前时刻之后的模拟排程。')+table('生产单 客户 产品 份数 送达 已包装',orders.map(o=>[o.id,esc(o.name),'鸡腿饭',o.qty,time(o.due),o.qty-o.left]))
   if(customers.length)work.innerHTML+=table('明日客户 片区 送达 食材',customers.map(c=>[esc(c.name),areas[c.area],time(c.due),c.lines.map(l=>items[l.k]+l.qty+units[l.k]).join('、')]))
   if(customers.length)work.querySelector('.orderArchive').open=true
   if(batch.stage&&draft.some(r=>items.includes(r.food))){
    work.querySelector('.orderSubmit small').textContent='原采购已锁定，确认后单独生成补单'
   }
   function resetIntake(){
    unresolved='';draft=[];history=[];instruction='';activeClient='';warning='';editing=''
    if(picture)URL.revokeObjectURL(picture)
    picture=''
   }
   function recognizeLocal(){
    const result=readOrder(text,localParse)
    unresolved=result.warning;draft=result.rows;warning=result.warning||(!draft.length?'没有识别到订单':draft.some(r=>r.review)?'有商品尚未匹配，请对照原单选择标准品种并确认重量':draft.some(r=>r.bags)?'大包装需要确认总重量，可输入「大白菜每袋十公斤」':'草稿待确认')
   }
   const feedback=msg=>{warning=msg;$('msg').textContent=msg;$('msg').scrollIntoView({block:'nearest'})}
   $('source').oninput=e=>{
    work.querySelector('.reviewHead span').textContent='0 项'
    text=e.target.value;unresolved='';draft=[];history=[];instruction='';editing=''
    $('amend').value='';$('diff').textContent='原单已改变，请重新识别'
    $('msg').textContent='';work.querySelectorAll('[data-remove]').forEach(b=>b.closest('table').parentNode.hidden=true)
    if($('approve'))$('approve').hidden=true
   }
   $('amend').oninput=e=>instruction=e.target.value
   work.querySelectorAll('[data-col],td [data-field]').forEach(el=>el.addEventListener('change',()=>{syncDraft()}))
   $('client').onchange=e=>activeClient=e.target.value
   bind('schoolDemo',()=>{resetIntake();text=exampleOrder;recognizeLocal();show()})
   bind('sample',()=>{resetIntake();text=example;show()})
   bind('talk',()=>speech('source'));bind('upload',()=>$('file').click())
   bind('fillEdit',()=>{instruction=exampleEdit;$('amend').value=instruction})
   bind('voiceEdit',()=>speech('amend'))
   bind('applyEdit',()=>run(async()=>{
    syncDraft()
    if(!draft.length||!activeClient||!instruction.trim())throw Error('请先选择客户并输入改单要求')
    const input=JSON.stringify({客户:activeClient,食材:draft.filter(r=>r.name===activeClient).map(r=>r.food),要求:instruction})
    const reply=await call('ai',{kind:'edit',input})
    if(!reply.command||reply.warning)throw Error(reply.warning||'请核对修改要求')
    const result=amend(draft,activeClient,reply.command)
    history.push(activeClient+' · '+instruction+'　｜　'+result.changes.join('，'))
    draft=result.rows;instruction=''
    warning=unresolved|| (draft.some(r=>!r.qty)?'请补全包装重量后再确认':'已更新草稿，请核对修改内容')
   }))
   work.querySelectorAll('[data-field="food"]').forEach(el=>{
    const mark=()=>{el.classList.toggle('needsCheck',el.selectedOptions[0].text==='待确认');el.closest('tr').querySelector('.sku').textContent=code(el.selectedOptions[0].text)}
    el.onchange=mark;mark()
   })
   if(customers.length&&!batch.stage){
    work.insertAdjacentHTML('beforeend','<div class="actions"><b>修改已确认的明日配送单</b><div>'+customers.map((c,i)=>'<button data-revise="'+i+'">'+esc(c.name)+' · 改单</button>').join(' ')+'</div></div>')
    work.querySelectorAll('[data-revise]').forEach(b=>b.onclick=()=>{
     const c=customers[b.dataset.revise]
     if(c.lines.some(r=>r.incoming))return alert('已派工订单已预留库存，请通过接单台核对。')
     resetIntake();editing=c.name;activeClient=c.name
     draft=c.lines.map(v=>({name:c.name,food:items[v.k],qty:v.qty,unit:units[v.k],due:time(v.due),area:areas[v.area],day:'明天',original:v.qty+units[v.k]}))
     text=c.name+'\n'+draft.map(r=>r.food+r.qty+r.unit).join('\n')
     warning='修改 '+c.name+' 的明日配送单，确认后替换该客户原有明细';show()
    })
   }
   if(editing){
    $('source').readOnly=true
    for(const id of ['deep','talk','manual','cameraOrder'])$(id).disabled=true
    work.querySelectorAll('[data-col="name"]').forEach(el=>el.readOnly=true)
    if($('approve'))$('approve').textContent='确认替换 '+editing+' 的订单'
   }
   if(db.intakeLog?.length)work.insertAdjacentHTML('beforeend','<details><summary>接单记录 · 最近 '+db.intakeLog.length+' 次</summary>'+db.intakeLog.map(h=>'<pre style="white-space:pre-wrap">'+esc(h)+'</pre>').join('')+'</details>')
   const extract=input=>call('ai',{kind:'order',input})
   function acceptModel(result,raw,file){
    const rows=result.rows.filter(r=>r&&typeof r==='object').map(r=>{
     const name=String(r.name||''),food=canonical(r.food),profile=profiles.find(a=>a[0]===name)
     const bags=r.unit==='袋'&&Number.isFinite(+r.qty)?Number(r.qty):0
     const unit=({'公斤':'kg','千克':'kg','枚':'个','袋':'kg','克':'kg','斤':'kg'})[r.unit]||r.unit
     const qty=r.unit==='袋'||!(Number(r.qty)>0)||!Number.isFinite(+r.qty)?'':num(Number(r.qty)*(r.unit==='斤'?.5:r.unit==='克'?.001:1))
     const school=['永联学校食堂','永联学校'].includes(name)
     return {name,food,unit,qty,bags,original:String(r.original||r.food||''),day:r.day||(food==='鸡腿饭'?'今天':'明天'),
       area:r.area||(profile?areas[profile[1]]:school?'北区':''),due:r.due||(profile?time(profile[2]):school?'07:30':'')}
    })
    if(file){resetIntake();picture=URL.createObjectURL(file)}
    history=[];text=raw;draft=rows
    unresolved=String(result.warning||'')
    warning=unresolved||(!draft.length?'未识别到商品，请核对原文':draft.some(r=>!r.qty||!items.includes(r.food)&&r.food!=='鸡腿饭')?'请核对未匹配的商品或补全重量':'已识别，请核对客户、数量和配送时间')
   }
   function scanOrder(live){
    if(!online&&!(location.hash==='#intake'&&location.protocol.startsWith('http')))return feedback('请从「启动食忆智配.command」打开智能接单使用摄像头')
    openOrderCamera({hub,live,inspect:blob=>call('scan',blob),hasOrder:!!(text||draft.length),recognize:blob=>call('vision',blob),apply:(photo,raw,result)=>{
     if(raw===result.text.trim()){acceptModel(result,raw,photo);show(0);return}
     resetIntake();picture=URL.createObjectURL(photo);text=raw;show(0);$('deep').click()
    }})
   }
   bind('cameraOrder',()=>scanOrder(false))
   $('file').onchange=e=>run(async()=>{
    const file=e.target.files[0];if(!file)return
    if(file.size>8e6)throw Error('仅支持 8 MB 以内的文件')
    if(/xlsx$/i.test(file.name)){
     const rows=await readSheet(file)
     if(rows.length>201)throw Error('请将表格拆成每份不超过 200 行的订单')
     const timeColumn=rows[0]?.findIndex(h=>/时间|送达|时刻/.test(String(h)))
     const raw=rows.map(r=>r.map((v,col)=>v instanceof Date?v.toISOString().slice(11,16):typeof v==='number'&&col===timeColumn&&v>=0&&v<1?time(Math.round(v*1440)):v).join(' ')).join('\n')
     const result=await extract(raw)
     resetIntake();acceptModel(result,raw)
    }else{
     const result=await call('vision',file)
     acceptModel(result,result.text,file)
    }
   })
   bind('deep',()=>!text.trim()?scanOrder(true):run(async()=>{
    acceptModel(await extract(text),text)
   }))
   function syncDraft(){
    draft=Array.from(work.querySelectorAll('[data-remove]')).map((b,i)=>{
     let r={...draft[i]};b.closest('tr').querySelectorAll('input,select').forEach(el=>{r[el.dataset.col||el.dataset.field]=el.tagName==='SELECT'?el.selectedOptions[0].text:el.value.trim()});return r})
   }
   work.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{syncDraft();draft.splice(+b.dataset.remove,1);show()})
   bind('manual',()=>{if(draft.length)syncDraft();draft.push({name:'',food:'鸡腿饭',unit:'份',qty:100,due:'12:00',day:'今天',area:'中心区'});show()})
   bind('approve',()=>{
    syncDraft()
    let raws=[],book=structuredClone(s.book||[{name:'临时加单',qty:s.extra,due:720}]).filter(o=>o.qty)
    const fail=feedback
    if(instruction.trim()&&!confirm('还有未应用的改单指令。忽略这条指令并按当前表格提交？'))return
    if(online&&!ready)return fail('数据尚未加载，请稍后重试')
    if(!draft.length)return fail('没有可提交的订单')
    if(draft.some(r=>r.food==='待确认'))return fail('请先选择标黄行的标准商品，原始文字保留在编码上方')
    if(draft.some(r=>r.bags&&!r.qty))return fail('请填入每种袋装商品的总重量，或在改单栏说明每袋重量')
    if(unresolved&&!confirm('原文中有未识别内容，请核对是否漏单。仅提交表格中已核对的明细？\n'+unresolved))return
    if(error)return fail(error)
    const separate=batch.stage>0&&draft.some(r=>items.includes(r.food))
    if(separate&&editing)return fail('该订单已进入采购，请作为新订单录入')
    const retained=separate?[]:batch.rows.filter(v=>!editing||v.name!==editing)
    if(editing&&draft.some(r=>r.name!==editing||r.food==='鸡腿饭'))return fail('改单只允许修改原客户的次日食材')
    for(let r of draft){
     const k=items.indexOf(r.food),qty=Number(r.qty)*(r.unit==='斤'?.5:1),due=Number(r.due.slice(0,2))*60+Number(r.due.slice(3)),area=areas.indexOf(r.area)
     if(!r.name||!r.due||!(qty>0&&qty<=100000)||!Number.isFinite(due)||r.food==='待确认')return fail('请补全每一行的客户、品种、正数数量和时间')
     if(k<0){
      if(r.unit!=='份'||!Number.isInteger(qty)||r.day!=='今天')return fail('演示工厂仅支持今日鸡腿饭，按整份计')
      book.push({name:r.name,qty,due})
     }else{
      if(area<0||r.day!=='明天'||(k===2?r.unit!=='个'||!Number.isInteger(qty):!['kg','斤'].includes(r.unit)))return fail('明日食材请填写配送片区，鸡蛋按个，其余按斤或 kg')
      const prev=[...retained,...raws].find(v=>v.name===r.name)
      if(prev&&(prev.area!==area||prev.due!==due))return fail('同一配送客户请统一片区和送达时间')
      raws.push({name:r.name,area,k,qty,due})
     }
    }
    let extra=sum(book.map(o=>o.qty))
    if(extra>10000)return fail('今日累计加单上限 10,000 份')
    if([...raws,...(separate?batch.rows:retained)].some((r,i,a)=>a.slice(0,i).some(t=>t.name===r.name&&t.k===r.k&&t.qty===r.qty))||book.some((r,i)=>book.slice(0,i).some(t=>t.name===r.name&&t.qty===r.qty))){
     if(!confirm('有相同客户、品种、数量的重复记录，确认仍要追加？'))return
    }
    if(separate){
     // Locked batches retain their original stock, purchases and picking records.
     const next=create(false)
     next.stock.fill(0)
     next.rows=raws
     selectedBatch=(db.supplements??=[]).push(next)
    }else batch.rows=retained.concat(raws)
    const entry=[new Date().toLocaleString(),editing?'修改 '+editing:'新增订单',text,...history,...draft.map(r=>r.name+' '+code(r.food)+' '+r.food+' '+r.qty+r.unit+' '+r.day+' '+r.due)].join('\n')
    db.intakeLog=[entry,...(db.intakeLog||[])].slice(0,20)
    if(extra!==s.extra)api.change({extra,book},'确认午餐订单，累计加单 '+extra+' 份')
    else save()
    resetIntake();text='';show(1)
   })
  }
  if(p===1){
   work.innerHTML='<div class="actions"><b>今日午餐 · 鸡腿饭标准配方</b>'+btn('warehouse','查看原料仓')+'</div>'+
    table('食材 每份用量 计划用量 当前可用 订单缺口',g.map(v=>[v.name,v.grams+' g',num(s.total*v.grams/1000)+' kg',num(v.balance)+' kg',v.shortage?'<span class="warnText">'+v.shortage+' kg</span>':'充足']))+
    '<div class="actions">'+note('先补足生产缺口，再对比包装方案。蔬菜到货含安全余量。')+'<div>'+btn('replenish','蔬菜补货')+' '+btn('chicken','鸡腿补货')+' '+btn('schedule','查看排程',true)+'</div></div><hr><div class="actions"><b>明日食材直配　·　'+['待确认','已生成采购单','已验收入库','已发车','已签收'][batch.stage]+'</b><span>采购预算 <strong>'+money(spend)+'</strong></span></div>'
   if(batch.rows.length){
    work.innerHTML+=table('食材 需求 备货目标 可用库存 建议采购 供应商与报价 单项金额',goods.filter(o=>o.demand).map(o=>{
     const k=o.k,u=units[k]
     const choices=vendors.map(([name,score,pr])=>name+'　'+score+' 分　¥'+pr[k]+'/'+u)
     return [o.name,o.demand+u,o.target+u,num(o.available)+u,o.buy+u,batch.stage||!o.buy?choices[batch.supplier[k]]:select(choices,batch.supplier[k],k),money(o.buy*o.price)]
    }))+note('模拟库存独立核算。目标含 5% 余量，向上取整。默认推荐质量评分 ≥95 分中报价最低者，允许手动改选。')+
    '<div class="actions">'+btn('export','导出采购明细 CSV')+btn('nextPO',batch.stage===0?'确认生成采购单':batch.stage===1?'模拟验收入库':'进入分拣配送',true)+'</div>'
    work.querySelectorAll('select').forEach(el=>el.onchange=()=>{batch.supplier[el.dataset.field]=+el.value;save();show()})
    if(batch.pending?.length){
     $('nextPO').disabled=true
     $('export').disabled=true
     $('nextPO').textContent='待接单台补货验收'
     work.insertAdjacentHTML('beforeend','<p>当前缺口含已分配的调拨和采购需求。完成接单台采购员任务后重新计算余量，避免重复采购。</p>')
    }
    bind('nextPO',()=>{if(batch.stage>=2)return show(3);batch.stage++;save();show()})
    bind('export',()=>{
     const csv=['食材,数量,单位,供应商,单价,合计',...goods.filter(o=>o.buy).map(o=>[o.name,o.buy,units[o.k],vendors[batch.supplier[o.k]][0],o.price,(o.buy*o.price).toFixed(2)].join(','))]
     const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv.join('\r\n')],{type:'text/csv'}));a.download='明日采购.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    })
   }else work.innerHTML+='<p>暂无明日食材订单。</p>'+btn('new','去录入订单')
   go('new',0);go('schedule',2);external('warehouse',api.warehouse);external('replenish',api.buy);external('chicken',()=>s.short?$('plan').click():api.noShort())
  }
  if(p===2){
   const horizon=Math.max(240,...orders.map(o=>o.finish+25))-s.now
   work.innerHTML='<div class="actions"><b>'+api.clock(s.now)+'　'+s.label+' · '+s.rate+' 份/分钟</b><div>'+btn('fault','设备异常')+' '+btn('compare','对比生产方案',true)+'</div></div><p>'+(paused?'原料不足，下表假设立即补齐。':'按现有领料顺序连续加工，配送预留 25 分钟。')+'</p>'+
    table('生产单 客户 待包装 包装计划 预计送达 最晚送达 风险',orders.map(o=>[o.id,esc(o.name),o.left,o.left?api.clock(Math.ceil(o.begin-1e-6))+' – '+api.clock(Math.ceil(o.finish-1e-6)):'已完成',o.left?api.clock(Math.ceil(o.finish+25)):'—',time(o.due),!o.left?'已包装':o.blocked?'<span class="warnText">缺料</span>':o.late?'<span class="warnText">晚 '+o.late+' 分钟</span>':'准时']))+
    '<b>剩余工序 · 流水线推演</b><div class="path">'+[['净菜',110],['热厨',96],['蒸饭',102],['包装',s.rate]].map(([label,rate],j)=>{
     let cursor=s.now
     return '<div class="lane"><small>'+label+' '+rate+' 份/分</small><div>'+orders.map((o,i)=>{
      if(!o.left)return ''
      const begin=Math.max(o.begin,cursor),end=begin+o.left/rate;cursor=end
      return '<span title="'+esc(o.name)+' '+api.clock(begin)+' – '+api.clock(Math.ceil(end))+'" style="left:'+100*(begin-s.now)/horizon+'%;width:'+100*(end-begin)/horizon+'%;background:'+['#24e2d9','#8fb8ff','#ffbd65','#b69bf1'][i%4]+'">'+o.id+'</span>'}).join('')+'</div></div>'}).join('')+'</div>'+note('按整线吞吐量估算，假设各工序已有在制品、同步流水作业。未计算清洗换线、人员班次和真实路况。')+btn('pan','回到工厂')
   // Only reorder additions for which no portion has been consumed.
   const locked=orders.slice(2).filter(o=>o.before<s.exact),pending=orders.slice(2).filter(o=>o.before>=s.exact)
   const proposal=[...locked,...pending.sort((a,b)=>a.due-b.due)]
   const changed=proposal.some((o,i)=>o.id!==orders[i+2].id)
   function summary(seq,rate){
    let end=s.now
    const delayed=[]
    for(const o of seq){
     if(!o.left)continue
     end+=o.left/rate
     const late=Math.max(0,Math.ceil(end+505-o.due-1e-6))
     if(late)delayed.push({name:o.name,late})
    }
    return {delayed,minutes:sum(delayed.map(d=>d.late)),end}
   }
   const plans=api.options(s).flatMap(([name,rate,cost],mode)=>[false,...(changed?[true]:[])].map(sorted=>{
    const seq=sorted?[...orders.slice(0,2),...proposal]:orders
    return {name,rate,cost,mode,sorted,...summary(seq,rate)}
   })).sort((a,b)=>a.delayed.length-b.delayed.length||a.minutes-b.minutes||a.cost-b.cost||Number(a.sorted)-Number(b.sorted))
   if(s.done<s.total){
    work.innerHTML+='<hr><b>交付风险对比</b><p>锁定基础订单和已领料加单。按迟到客户单数、总迟到分钟、增量费用依次排序。'+(paused?'补货前仅可预览。':'')+'</p>'+
     table('候选方案 加单顺序 预计包装完成 超时订单 新增费用 操作',plans.map((v,i)=>[
      (i===0?'<strong>推荐 · </strong>':'')+v.name,v.sorted?'按送达时间':'原顺序',api.clock(Math.ceil(v.end-1e-6)),
      v.delayed.length?v.delayed.map(d=>'<span class="warnText">'+esc(d.name)+' +'+d.late+' 分</span>').join('<br>'):'可准时',money(v.cost),
      v.mode===s.mode&&!v.sorted?'当前方案':'<button data-choose="'+i+'" '+(paused?'disabled':'')+'>采用</button>'
     ]))
    work.querySelectorAll('[data-choose]').forEach(b=>b.onclick=()=>{
     const choice=plans[b.dataset.choose]
     const values={mode:choice.mode}
     if(choice.sorted)values.book=proposal.map(({qty,due,name,id})=>({name,qty,due,id}))
     api.change(values,'切换至'+choice.name+(choice.sorted?'，加单按送达时间排序':''))
     show(2)
    })
   }
   external('compare',()=>$('plan').click());external('fault',()=>$('scenario').click());bind('pan',()=>hub.close())
  }
  if(p===2)work.insertAdjacentHTML('afterbegin','<div id="nextPlans">'+planTable()+'</div>')
  if(p===3){
   const all=batch.rows.length&&batch.rows.every((_,i)=>batch.picked.includes(i))
   work.innerHTML='<div class="actions"><b>明日出库 · 已核对 '+batch.picked.length+' / '+batch.rows.length+'</b>'+btn('toPO','查看采购单')+'</div>'

   if(!batch.rows.length)work.innerHTML+='<p>尚未录入明日配送订单。</p>'
   else{
    work.innerHTML+=table('客户 任务号 食材 数量 目标片区 人工核验',batch.rows.map((r,i)=>[esc(r.name),'P-'+pad(i+1),items[r.k],r.qty+units[r.k],areas[r.area],'<button data-pick="'+i+'" '+(batch.stage!==2?'disabled':'')+'>'+(batch.picked.includes(i)?'✓ 已核对':batch.stage<2?'待入库':'确认分拣')+'</button>']))+
     '<div class="actions"><b>配送 01　·　06:00 发车</b><strong>'+trip.distance.toFixed(1)+' km　'+money(trip.fee)+'</strong></div>'+
     '<div class="path">中央厨房　→　'+trip.stops.map(c=>esc(c.name)+' '+time(c.arrival)+(c.arrival>c.due?' <span class="warnText">超时 '+(c.arrival-c.due)+' 分</span>':'')).join('　→　')+'　→　中央厨房</div>'+note('按片区模拟距离，30 km/h，每站卸货 8 分钟，逐站插入，优先减少迟到。未校验车辆限载。')+
     '<p>'+btn('ship',batch.stage===4?'已签收':batch.stage===3?'模拟全部签收':'模拟发车',true)+'</p>'
    if(batch.rows.some(r=>r.incoming))work.insertAdjacentHTML('beforeend',note('下方为独立合车模拟，模拟签收不替代接单台客户签收。'))
    $('ship').disabled=!all||batch.stage<2||batch.stage===4
    bind('ship',()=>{batch.stage++;save();show()})
    work.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>{let i=+b.dataset.pick;batch.picked=batch.picked.includes(i)?batch.picked.filter(x=>x!==i):batch.picked.concat(i);save();show()})
   }
  }
  if(p===3)go('toPO',1)
  if(p===3)work.insertAdjacentHTML('afterbegin','<div id="nextPlans">'+planTable()+'</div>')
  if(p===4){
   const pending=api.tasks().filter(t=>t.status<2)
   work.innerHTML='<b>当班交接摘要 · '+api.clock(s.now)+'</b><div class="path">待包装 '+(s.total-s.done)+' 份，'+(s.fault?'2 号机故障中':'设备运行正常')+'。'+(paused?'待补 '+g.filter(v=>v.shortage).map(v=>v.name+v.shortage+'kg').join('、'):'食材覆盖当前计划。')+'<br>'+pending.map(t=>esc(t.who)+' · '+esc(t.note)).join('<br>')+'</div><textarea id="handover" rows="3" placeholder="例如：二号包装机卡顿，下午两点跟进维修。另外青菜临期，请仓管先核对。">'+esc(handover)+'</textarea><div class="actions">'+btn('speak','语音输入')+btn('extract','智能拆分任务',true)+'</div><p id="msg"></p><div id="split"></div>'+btn('tasksView','接收及完成任务')
   $('handover').oninput=e=>{handover=e.target.value;split=[];$('split').innerHTML=''}
   bind('speak',()=>speech('handover'))
   bind('extract',()=>run(async()=>{
    if(!handover.trim())throw Error('请先填写交接事项')
    const data=await call('ai',{kind:'shift',input:handover})
    split=data.tasks.filter(t=>t&&typeof t.note==='string'&&t.note.trim()&&typeof t.who==='string')
    if(!split.length)throw Error('未识别到任务')
   }))
   if(split.length){
    $('split').innerHTML=table('负责人 事项',split.map(t=>['<input style="width:110px" value="'+esc(t.who)+'">','<input style="width:clamp(220px,42vw,620px)" value="'+esc(t.note)+'">']))+btn('confirmTasks','确认创建交接任务',true)
    bind('confirmTasks',()=>{
     const rows=Array.from($('split').querySelectorAll('tbody tr'),tr=>Array.from(tr.querySelectorAll('input'),i=>i.value.trim()))
     if(rows.flat().includes(''))return alert('请补齐交接内容')
     for(let [who,note] of rows)api.workOrder(who,note)
     split=[];handover='';show()
    })
   }
   external('tasksView',()=>$('shift').click())
  }
  if(p===5)schoolDrill(work,db,api,show,()=>ready&&!error)
  if(p===tabs.length){
   work.innerHTML='<b>AI 助手 · 生产问答</b><p>仅在你提问时发送本次问题和模拟产量、缺口、订单排程和交接待办。助手只提供建议。</p><textarea id="question" rows="2">今天哪些订单有延误风险？应该先处理什么？</textarea>'+btn('ask','分析当前生产',true)+'<p id="msg"></p><div id="answer"></div>'
   bind('ask',()=>run(async()=>{reply=await call('ai',{kind:'ask',input:JSON.stringify({问题:$('question').value,计划:s.total,已包装:s.done,缺口kg:g.map(v=>[v.name,v.shortage]),当前方案:s.label,故障:s.fault,订单:orders.map(o=>[o.name,o.qty,'预计迟到分钟',o.late,'缺料',o.blocked]),交接待办:api.tasks().filter(t=>t.status<2).length})})}))
   if(reply){
    const dest=['订单','采购','排产','配送','交接','仓库'].indexOf(reply.page)
    $('answer').innerHTML='<div class="path" style="white-space:pre-wrap">'+esc(reply.answer)+'</div>'+(dest>=0?btn('jump','查看'+esc(reply.page)):'')
    if(dest===5)external('jump',api.warehouse);else go('jump',dest)
   }
  }
  if(batches.length>1&&[0,1,3].includes(p)){
   const choices=batches.map((b,i)=>'<option value="'+i+'" '+(batchIndex===i?'selected':'')+'>'+(i?'补单 '+i:'原单')+' · '+b.rows.length+' 项</option>').join('')
   work.insertAdjacentHTML('afterbegin','<div class="actions"><label>明日配送　<select id="batchSwitch">'+choices+'</select></label><small>'+(batchIndex?'补单独立核算，原单库存不重复计入':'原单与补单分开处理')+'</small></div>')
   $('batchSwitch').disabled=!!editing
   $('batchSwitch').onchange=e=>{selectedBatch=Number(e.target.value);show()}
  }
  if(api.guided){
   hub.querySelector('.bar h2 span').textContent='业务工作台'
   $('dbStatus').textContent='模拟订单 · 不入库'
  }
  hub.scrollTop=0
  hub.querySelector('.chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
 }
 $('operations').onclick=()=>show(0)
 if(location.hash==='#purchase')setTimeout(()=>show(1),300)
 if(location.hash==='#orders')setTimeout(()=>show(0),300)
 if(location.hash==='#intake')setTimeout(()=>{show(0);$('schoolDemo').click();$('fillEdit').click()},300)
 // 统一入口通过 /command?workbench=… 直接打开指定工具。
 const workbenchPages={intake:0,purchase:1,schedule:2,delivery:3,shift:4,recall:5}
 const workbench=new URLSearchParams(location.search).get('workbench')
 if(workbench&&Object.hasOwn(workbenchPages,workbench)&&!['#fault','#delivery','#intake'].includes(location.hash))setTimeout(()=>show(workbenchPages[workbench]),350)
 // The guided run uses the same intake form and validation, in an isolated session.
 function demonstrate(step,order,raw){
  if(!api.guided||online)return
  hub.inert=true
  hub.dataset.guide=step
  if(step==='接单'){
   text=raw
   show(0)
   $('amend').placeholder='等待系统核对订单'
   $('diff').textContent='已收到学校采购单，准备识别商品'
  }else if(step==='识别'){
   const result=readOrder(text,localParse)
   draft=result.rows
   warning='大白菜 2 袋，待确认每袋重量'
   show(0)
   $('amend').placeholder='等待核对袋重'
   $('diff').textContent='已匹配两项，大白菜待确认袋重'
  }else if(step==='询问'){
   $('amend').value='请问大白菜每袋多少公斤？'
   $('diff').textContent='已向学校食堂追问袋重'
  }else if(step==='追问'){
   const answer='大白菜每袋10公斤'
   const result=amend(draft,activeClient,answer)
   draft=result.rows
   history.push('学校回复｜　'+result.changes.join('，'))
   warning='已补全袋重，准备生成订单'
   show(0)
   $('amend').value='学校回复　'+answer
   return {draft:draft.map(r=>({...r,k:items.indexOf(r.food)})),db}
  }else{
   const plan=order.plan
   if(step==='核库'){
    $('approve').click()
    if(page!==1||db.rows.length!==order.rows.length)throw Error('演示单核对未通过')
    incoming=[order]
   }else show({'采购':1,'排程':2,'分拣':3,'派工':4}[step])
   const rows=plan.rows
   const qty=n=>n+' kg'
   const summary='<div class="actions"><b>'+esc(order.name)+'</b><span>明天 '+order.due+' 送达</span></div>'
   const detail={
    '核库':()=>table('商品 需求 仓内可用 本仓领用 缺口',rows.map(r=>[r.food,qty(r.qty),qty(r.available),qty(r.local),r.shortage?'<strong class="warnText">'+qty(r.shortage)+'</strong>':'充足'])),
    '采购':()=>'<p>二号仓调拨　'+plan.transfer+'　·　采购补货　'+plan.purchase+'</p>'+table('商品 缺口 调拨 采购',rows.filter(r=>r.shortage).map(r=>[r.food,qty(r.shortage),qty(r.transfer),qty(r.buy)])),
    '排程':()=>planTable()+table('工序 商品 计划用量',rows.map(r=>[r.process,r.food,qty(r.qty)])),
    '分拣':()=>'<div class="path">'+plan.vehicle+'　·　中央厨房 → '+esc(order.name)+'　·　'+hhmm(plan.eta-plan.drive)+' 发车</div>'+table('分拣任务 商品 数量 状态',rows.map((r,k)=>['P-'+pad(k+1),r.food,qty(r.qty),'待拣货'])),
    '派工':()=>table('负责岗位 任务明细 状态',order.jobs.map(j=>[j.who,esc(j.detail),'已派发']))
   }
   $('work').innerHTML=summary+detail[step]()
  }
 }
 return {save,show,demonstrate}
}
