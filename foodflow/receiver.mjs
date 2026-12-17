import {pickup,samples} from './pickup.mjs'
import {planOrder,reserve,receiveGoods,dispatch} from './fulfilment.js'
import {randomUUID} from 'node:crypto'
import {catalog,canonical,code} from './intake.js'
import {create,vendors} from './supply.js'
const areas=['东区','南区','西区','北区','中心区']
const phase=['收到订单','AI 识别','补充追问','库存校验','客户确认','已确认']
const n=x=>Math.round(x*1000)/1000
export function receive(db,model,dir){
 db.exec('CREATE TABLE IF NOT EXISTS incoming(id TEXT PRIMARY KEY, stamp INTEGER, body TEXT)')
 const write=db.prepare('INSERT OR REPLACE INTO incoming VALUES(?,?,?)')
 const read=id=>JSON.parse(db.prepare('SELECT body FROM incoming WHERE id=?').get(id)?.body||'null')
 const list=()=>db.prepare('SELECT body FROM incoming ORDER BY stamp DESC LIMIT 120').all().map(r=>JSON.parse(r.body))
 const streams=new Set()
 function publish(){
  for(const res of streams)res.write('data: update\n\n')
 }
 function save(o,step,message,role='系统'){
  o.step=step;o.status=phase[step];o.stamp=Date.now();o.rev++
  if(message)o.log.push({step,role,message,at:o.stamp})
  write.run(o.id,o.stamp,JSON.stringify(o));publish()
 }
 for(const o of list())if([0,1,3].includes(o.step)){o.error=true;save(o,2,'服务已重启，请重新提交完整订单。')}
 function snapshot(){
  const row=db.prepare("SELECT revision,body FROM sessions WHERE id='lunch'").get()
  const data=row?JSON.parse(row.body):{db:create(false),events:[{at:0,mode:0,fault:false,reason:'午餐计划生效',stock:2100,extra:3000,rate:75,label:'原计划'}],minute:30,tasks:[]}
  return {revision:row?.revision||0,data}
 }
 function attach(orders){
  const byId=new Map()
  for(const t of snapshot().data.tasks)if(t.incoming){
   if(!byId.has(t.incoming))byId.set(t.incoming,[])
   byId.get(t.incoming).push(t)
  }
  for(const o of orders)if(!o.demo)o.jobs=byId.get(o.id)||[]
  return orders
 }
 function stock(o,data){
  const defaults=create(false),ledger=o.wave?waveStock(o):o.demo?defaults:data.db
  const check=o.rows.map(r=>{
   const reserved=ledger.rows.filter(t=>t.k===r.k).reduce((v,t)=>v+t.qty,0)
   const available=n(Math.max(0,(ledger.stock[r.k]??defaults.stock[r.k])-reserved))
   return {...r,available,shortage:n(Math.max(0,r.qty-available))}
  })
  return check
 }
 function summary(rows){
  const gaps=rows.filter(r=>r.shortage).map(r=>r.food+' 缺 '+r.shortage+r.unit)
  return gaps.length?gaps.join('，')+'，需补货。':'所有商品库存充足。'
 }
 function check(o){
  save(o,3,'已识别 '+o.rows.length+' 项商品，正在核对可用库存。','AI')
  const {data}=snapshot()
  o.checked=stock(o,data)
  save(o,4,summary(o.checked)+(o.auto?' 正在按授权自动确认。':' 请核对明细和送达时间，确认后提交。'),'AI')
  if(o.auto&&o.demo){
   const revision=o.rev
   setTimeout(()=>{if(read(o.id)?.rev===revision)confirm(o)},1100)
  }else if(o.auto)confirm(o)
 }
 function processResult(o,result){
  if(!Array.isArray(result.rows)||!result.rows.length||result.warning){
   o.error=true;save(o,2,(String(result.warning||'未识别到有效商品。')).slice(0,300)+' 请重新发送完整清单，包括商品、数量和单位。','AI');return
  }
  const lines=[],questions=[]
  for(const r of result.rows){
   const food=canonical(r.food),k=catalog.findIndex(c=>c[0]===food)
   const qty=Number(r.qty),unit=r.unit
   if(k<0||!(qty>0&&qty<=100000)||!['袋','枚','个','公斤','千克','kg','斤','克'].includes(unit)||(k===2)!==['枚','个'].includes(unit)||(k===2&&!Number.isInteger(qty))||(r.day&&r.day!=='明天')||(r.due&&r.due!==o.due)){
    o.error=true;save(o,2,'请核对「'+String(r.original||food).slice(0,80)+'」。仅接明日配送，时间须与表单一致。请重新发送完整清单。','AI');return
   }
   const q=n(qty*(unit==='斤'?.5:unit==='克'?.001:1))
   if(!q||unit==='袋'&&!Number.isInteger(qty))throw Error()
   if(unit==='袋')questions.push(food+' '+qty+' 袋，每袋多少公斤？')
   lines.push({food,code:code(food),k,unit:k===2?'个':'kg',qty:unit==='袋'?null:q,bags:unit==='袋'?qty:0})
  }
  o.error=false;o.rows=lines
  if(questions.length){
   save(o,2,questions.join(' '),'AI')
   if(o.demo&&o.auto)setTimeout(()=>reply(o,'每袋10公斤'),1300)
   return
  }
  const merged=[]
  for(const r of lines){
   const prior=merged.find(t=>t.k===r.k)
   if(prior)prior.qty=n(prior.qty+r.qty)
   else merged.push({...r})
  }
  o.rows=merged
  if(o.demo&&o.auto){
   save(o,3,'正在校验库存…','系统')
   setTimeout(()=>check(o),950)
  }else check(o)
 }
 async function analyze(o,image){
  save(o,1,'正在识别商品、规格和数量…','AI')
  try{
   let result
   if(o.items){
    await new Promise(resolve=>setTimeout(resolve,o.wave?1250+o.index*320:250))
    result={rows:o.items.map(r=>r.unit==='袋'&&o.input.includes('每袋10公斤')?{food:r.food,qty:r.qty*10,unit:'kg'}:r)}
   }else if(o.demo){
    await new Promise(resolve=>setTimeout(resolve,900))
    const match=o.input.match(/每袋\s*(\d+(?:\.\d+)?)\s*(?:公斤|kg)/i)
    const batch=o.batch??1
    result={rows:[{food:'土豆',qty:50*batch,unit:'斤'},{food:'大果番茄',qty:30*batch,unit:'斤'},{food:'大白菜',qty:2*batch*(match?Number(match[1]):1),unit:match?'kg':'袋'}]}
   }else{
    result=await model({kind:'receive',input:o.input},image)
    if(image){
     if(!result.text)throw Error()
     o.input=String(result.text).slice(0,4000)
     save(o,1,'图片转写 · '+o.input,'AI')
    }
   }
   processResult(o,result)
  }catch{ o.error=true;save(o,2,'识别未完成，请重新发送完整清单或联系接单员。','系统') }
 }
 function reply(o,text){
  if(read(o.id)?.rev!==o.rev)return
  if(o.error||!o.demo)delete o.items
  o.input=o.error?text:o.input+'\n客户补充：'+text
  o.checked=null;o.rows=[];o.error=false
  save(o,2,text,'客户');void analyze(o)
 }
 function inventory({stock,depot,slots,pending}){return {stock,depot,slots,pending}}
 function sync(payload){
  for(const res of streams)res.write('event: purchase\ndata: '+JSON.stringify(payload)+'\n\n')
 }
 function confirm(o){
  db.exec('BEGIN IMMEDIATE')
  try{
   const {revision,data}=snapshot()
   const fresh=stock(o,data)
   if(o.wave)o.checked=fresh
   if(JSON.stringify(fresh)!==JSON.stringify(o.checked)){
    o.checked=fresh;save(o,4,'库存已变化。'+summary(fresh)+' 请再次确认。','AI')
   }else{
    const due=Number(o.due.slice(0,2))*60+Number(o.due.slice(3))
    const area=areas.indexOf(o.area)
    const conflict=data.db.rows.some(r=>r.name===o.name&&(r.area!==area||r.due!==due))
    o.held=!o.demo&&Boolean(data.db.stage||conflict)
    if(!o.held){
     const ledger=o.wave?waveStock(o):o.demo?create(false):data.db
     o.plan=planOrder(o,ledger)
     for(const r of o.plan.rows)if(r.buy){
      const vendor=vendors[ledger.supplier[r.k]??create(false).supplier[r.k]]
      r.vendor=vendor[0];r.price=vendor[2][r.k]
     }
     if(!o.demo)reserve(o.plan,data.db,o.id)
     o.history=[{at:Date.now(),message:'订单已分配 · '+o.plan.lot}]
    }
    const jobs=dispatch(o)
    if(o.wave)schedule()
    if(o.demo)o.jobs=jobs
    else{
     if(!o.held)for(const r of o.rows)data.db.rows.push({name:o.name,k:r.k,area,due,qty:r.qty,incoming:o.id})
     data.tasks.unshift(...jobs)
     db.prepare('INSERT OR REPLACE INTO sessions VALUES (?,?,?)').run('lunch',revision+1,JSON.stringify(data))
    }
    const msg=o.demo?'已确认演示订单，未写入采购。':o.held?'采购已锁定或配送信息冲突，已转计调员复核。':'已确认，已加入明日采购与备料。'
    save(o,5,msg+(o.demo&&!o.auto?'':' 已派发 '+jobs.length+' 项任务。'),o.auto?'系统':'客户')
   }
   db.exec('COMMIT')
   if(o.step===5&&!o.demo)sync({revision,inventory:inventory(data.db),rows:o.held?[]:data.db.rows.slice(-o.rows.length),jobs:data.tasks.filter(t=>t.incoming===o.id)})
  }catch(e){db.exec('ROLLBACK');throw e}
 }
 // Batch rehearsals share one isolated ledger, including prior allocations.
 function waveStock(o){
  const ledger=create(false)
  for(const prior of list().filter(v=>v.wave===o.wave&&v.plan&&v.id!==o.id).sort((a,b)=>a.history[0].at-b.history[0].at)){
   reserve(prior.plan,ledger,prior.id)
   ledger.rows.push(...prior.rows)
  }
  return ledger
 }
 function accept(source){
  const input=source.items.map(r=>r.food+r.qty+r.unit).join('，')
  const o={...source,input,rev:0,log:[],rows:[],created:Date.now()}
  save(o,0,input,'客户')
  save(o,0,'自动收单 · '+o.source+(o.externalId?' · '+o.externalId:''))
  setTimeout(()=>void analyze(o),o.wave?850:50)
 }
 const monitor=pickup(db,dir,accept)
 // Simulated upstream channels. Only the poller moves staged orders into the inbox.
 let pending=null
 setInterval(()=>{
  if(!pending)return
  if(!pending.discovered){
   pending.discovered=Date.now()
   publish()
   return
  }
  for(const entry of pending.entries)accept(entry)
  pending=null
  schedule()
  publish()
 },1500).unref()
 // One active job per simulated team. Real work always requires operator feedback.
 function advance(){
  const batch=list().filter(o=>o.wave&&o.jobs?.some(t=>t.status<2)).sort((a,b)=>a.due.localeCompare(b.due))
  const used=new Set(batch.flatMap(o=>o.jobs.filter(t=>t.status===1).map(t=>t.who)))
  for(const o of batch){
   const task=o.jobs.find(t=>t.status<2)
   if(!task.status&&used.has(task.who))continue
   if(task.status===1&&Date.now()-o.history.at(-1).at<3500)continue
   used.add(task.who)
   action({action:'task',id:o.id,job:task.job,status:task.status})
  }
  if(batch.length)schedule()
 }
 let timer
 function schedule(){
  if(timer)return
  timer=setTimeout(()=>{timer=null;advance()},750)
  timer.unref()
 }
 if(list().some(o=>o.wave&&o.jobs?.some(t=>t.status<2)))schedule()
 function listen(res){
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache'})
   streams.add(res);res.write('data: connected\n\n')
   const timer=setInterval(()=>res.write(': ping\n\n'),20000)
   res.on('close',()=>{clearInterval(timer);streams.delete(res)})
  }
  function action(b){
   if(b.action==='monitor')return monitor
   if(b.action==='wave'){
    if(pending)return {id:pending.entries[0].id,wave:pending.entries[0].wave}
    const previous=list().find(o=>o.wave&&Date.now()-o.created<8000)
    if(previous)return {id:previous.id,wave:previous.wave}
    const batch=samples()
    pending={entries:batch,discovered:0}
    publish()
    return {id:batch[0].id,wave:batch[0].wave}
   }
   if(b.action==='list')return {orders:attach(list()),pending:pending&&{wave:pending.entries[0].wave,discovered:pending.discovered,sources:pending.entries.map(o=>o.source)}}
   if(b.action==='send'){
    const demo=b.demo===true
    const batch=demo&&b.process===true&&[.5,1,2,3].includes(b.batch)?b.batch:1
   const input=demo?'土豆'+50*batch+'斤，大果番茄'+30*batch+'斤，大白菜'+2*batch+'袋':String(b.text||'').trim()
    const image=demo?null:b.image
    if(image&&input)return {error:'图片或文字二选一'}
    if(image&&!/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(image))return {error:'仅支持 JPEG 或 PNG 照片'}
    if(!areas.includes(b.area)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.due)||!b.name?.trim()||b.name.length>36||(!input&&!image)||input.length>3500)return {error:'请核对客户、时刻和采购内容'}
    const o={id:randomUUID(),source:demo?'学校示例':image?'客户图片':'客户网页',name:b.name.trim(),due:b.due,area:b.area,input,demo,batch,process:b.process===true,auto:b.auto===true,rev:0,log:[],rows:[],created:Date.now()}
    save(o,0,image?'已发送采购单图片':input,'客户')
    void analyze(o,image)
    return {id:o.id}
   }
   const o=read(b.id)
   if(!o)return {error:'找不到该订单'}
   if(b.action==='get')return {order:o}
   if(b.action==='sign'){
    const signer=String(b.signer||'').trim()
    if(!signer||signer.length>32||!o.arrived||o.signed||o.rev!==b.rev)return {error:'请确认已送达、签收人和订单状态'}
    o.signed={signer,at:Date.now()}
    o.history.push({at:o.signed.at,message:'客户签收 · '+signer})
    save(o,5,'')
    return {ok:true}
   }
   if(b.action==='task'){
    const {revision,data}=snapshot()
    const tasks=(o.demo?o.jobs:data.tasks)?.filter(t=>t.incoming===o.id)||[]
    const task=tasks.find(t=>t.job===b.job)
    if(!task||task.status!==b.status||task.status>=2)return {error:'任务已更新，请重新查看'}
    const prior=tasks.slice(0,tasks.indexOf(task)).find(t=>t.status<2)
    if(prior&&o.plan)return {error:'请先完成'+prior.who+'任务'}
    task.status++
    const done=task.status===2
    if(o.plan){
     if(done&&task.who==='采购员'){
      if(!o.demo)receiveGoods(data.db,o.id)
      o.received=Date.now()
     }
     if(done&&task.who==='配送调度')o.arrived=Date.now()
     const detail=!done?'已接收':task.who==='采购员'?'补货已验收入库':task.who==='配送调度'?'已登记送达，等待客户签收':'已完成'
     o.history.push({at:Date.now(),message:task.who+' · '+detail})
    }
    db.exec('BEGIN IMMEDIATE')
    try{
     if(!o.demo)db.prepare('UPDATE sessions SET revision=?,body=? WHERE id=?').run(revision+1,JSON.stringify(data),'lunch')
     save(o,5,'')
     db.exec('COMMIT')
    }catch(e){db.exec('ROLLBACK');throw e}
    if(!o.demo)sync({revision,rows:[],task,inventory:inventory(data.db)})
    return {ok:true}
   }
   if(o.rev!==b.rev)return {error:'订单已更新，请查看最新状态'}
   if(b.action==='confirm'&&o.step===4&&!o.wave){confirm(o);return {ok:true}}
   const text=String(b.text||'').trim()
   if(b.action==='reply'&&[2,4].includes(o.step)&&text&&text.length<=2000){
    if(o.wave)return {error:'多单演示自动处理补充信息'}
    if(o.demo&&!/^每袋\s*\d+(\.\d+)?\s*(公斤|kg)$/i.test(text))return {error:'演示请按「每袋10公斤」的格式回复'}
    reply(o,text);return {ok:true}
   }
   return {error:'当前订单状态不允许此操作'}
  }
 return {listen,publish,action,submit:monitor.submit}
}
