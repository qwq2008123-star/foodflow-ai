// Public demonstration only. All simulated records stay in this browser.
import {workbenchService} from './workbench.mjs'
import {dailyService} from './daily.mjs'
import {receive} from './receiver.mjs'
import {combined} from './coordination.mjs'
import {readOrder} from './intake.js'
import {localParse} from './supply.js'
const key='foodflow-demo-v1'
const read=()=>JSON.parse(localStorage.getItem(key)||'{}')
const events=new Set()
const notify=()=>events.forEach(e=>e.onmessage?.({data:'update'}))
window.addEventListener('storage',e=>{if(e.key===key)notify()})
window.EventSource=class extends EventTarget{
 constructor(){super(); events.add(this);setTimeout(()=>this.onmessage?.({data:'connected'}),0)}
 close(){events.delete(this)}
}
let tx
function save(s){localStorage.setItem(key,JSON.stringify(s));setTimeout(notify,0)}
// Small synchronous adapter for the fixed statements used by the demo services.
const db={
 exec(sql){
  if(sql.startsWith('BEGIN'))tx=read()
  if(sql==='COMMIT'){const s=tx;tx=null;save(s)}
  if(sql==='ROLLBACK')tx=null
 },
 prepare(sql){
  const table=sql.match(/(?:FROM|INTO|UPDATE) (\w+)/i)[1]
  return {
   get(id='lunch'){return (tx||read())[table]?.[id]},
   all(since){
    const list=Object.values((tx||read())[table]||{}).sort((a,b)=>b.stamp-a.stamp)
    if(since==null)return list.slice(0,120)
    return list.filter(({stamp,body})=>{const o=JSON.parse(body);return stamp>=since&&!o.demo&&o.step===5})
   },
   run(...args){
    const s=tx||read(),update=sql.startsWith('UPDATE')
    const id=update?args.pop():args.shift()
    const row={body:args.at(-1)}
    if(table==='sessions')row.revision=args[0]
    if(table==='incoming')row.stamp=args[0]
    ;(s[table]??={})[id]=row
    if(!tx)save(s)
   }
  }
 }
}
function model({input,kind},image){
 if(image)throw Error('公开演示请使用文字或示例订单')
 if(kind==='edit')return {command:input}
 if(kind==='receive'||kind==='order')return readOrder(input,localParse)
 throw Error('公开演示使用本地规则，云端服务未启用')
}
const daily=dailyService(db,()=>{}),work=workbenchService(db,()=>{})
let inbox
function route(path,b){
 if(path==='/health')return {ok:true}
 if(path==='/workbench-api')return work(b)
 if(path==='/daily'){const d=daily(b);if(d.goods)d.ledger=combined(db,d);return d}
 if(path==='/inbox'){inbox??=receive(db,model,null);return inbox.action(b)}
 if(path==='/ai')return model(b)
 if(path==='/state'){
  const s=read(),row=s.sessions?.lunch,rev=row?.revision||0
  if(!b.data)return {rev,data:row?JSON.parse(row.body):null}
  if(b.rev!==rev)throw Error('请刷新后重试')
  s.sessions={lunch:{revision:rev+1,body:JSON.stringify(b.data)}};save(s)
  return {rev:rev+1}
 }
 throw Error('公开演示仅支持文字和示例订单，请勿输入真实资料')
}
const nativeFetch=window.fetch.bind(window)
window.fetch=async (path,opt={})=>{
 if(path!=='/health'&&opt.method!=='POST')return nativeFetch(path,opt)
 try{return Response.json(await route(path,typeof opt.body==='string'?JSON.parse(opt.body):{}))}
 catch(e){return Response.json({error:e.message},{status:400})}
}
// Do not request camera access when the public build has no vision backend.
document.addEventListener('click',event=>{
 if(!event.target.closest?.('#deep')||document.querySelector('#source')?.value.trim())return
 event.preventDefault()
 event.stopImmediatePropagation()
 alert('公网演示请先输入文字订单，或选择学校示例。')
},true)
