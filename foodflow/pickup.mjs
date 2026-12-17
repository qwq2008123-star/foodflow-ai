import fs from 'node:fs'
import path from 'node:path'
import {randomUUID} from 'node:crypto'
import {catalog,canonical} from './intake.js'

// A feed can place one complete UTF-8 order per file. Source files stay intact.
export function pickup(db,dir,accept){
 db.exec('CREATE TABLE IF NOT EXISTS picked_orders(ref TEXT PRIMARY KEY, id TEXT UNIQUE)')
 const known=db.prepare('SELECT id FROM picked_orders WHERE ref=?')
 const add=db.prepare('INSERT INTO picked_orders VALUES(?,?)')
 const state={enabled:!!dir,at:0,found:0,total:0,issues:[]}
 function submit(d,source='文件收单'){
     if(typeof d?.externalId!=='string'||!d.externalId.trim()||d.externalId.length>80)throw Error('缺少有效外部单号')
     const ref=d.externalId.trim()
     const old=known.get(ref);if(old)return {...old,duplicate:true}
     if(typeof d.name!=='string'||!d.name.trim()||d.name.length>36||!['东区','南区','西区','北区','中心区'].includes(d.area)||typeof d.due!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(d.due)||d.day!=='明天')throw Error('核对客户、片区、明天及送达时刻')
     if(!Array.isArray(d.items)||!d.items.length||d.items.length>60)throw Error('商品清单无效')
     const items=d.items.map(r=>{
      const k=catalog.findIndex(c=>c[0]===canonical(r?.food))
      if(k<0||!Number.isFinite(r.qty)||r.qty<=0||r.qty>100000||!(k===2?['个','枚'].includes(r.unit)&&Number.isInteger(r.qty):['公斤','kg','千克','斤','克'].includes(r.unit)))throw Error('核对商品、数量和单位')
      return {food:r.food,qty:r.qty,unit:r.unit}
     })
     const id=randomUUID()
     db.exec('BEGIN IMMEDIATE')
     try{
      add.run(ref,id)
      accept({id,externalId:ref,name:d.name.trim(),area:d.area,due:d.due,process:d.process===true,auto:d.auto===true,source,demo:false,items})
      db.exec('COMMIT')
      return {id,duplicate:false}
     }catch(err){db.exec('ROLLBACK');throw err}
 }
 Object.defineProperty(state,'submit',{value:submit})
 function scan(){
  if(!dir)return state
  const issues=[]
  let found=0
  try{
   fs.mkdirSync(dir,{recursive:true})
   for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
    if(!entry.isFile()||!entry.name.endsWith('.json')||entry.name.startsWith('.'))continue
    const file=path.join(dir,entry.name)
    try{
     if(fs.statSync(file).size>65536)throw Error('超过 64 KB')
     const d=JSON.parse(fs.readFileSync(file,'utf8'))
     if(!submit(d).duplicate)found++
    }catch(e){issues.push(entry.name+' · '+(e instanceof SyntaxError?'JSON 格式有误':e.message))}
   }
  }catch{issues.push('订单目录不可用')}
  Object.assign(state,{at:Date.now(),found,total:state.total+found,issues:issues.slice(0,5)})
  return state
 }
 if(dir){scan();setInterval(scan,3000).unref()}
 return state
}

export function samples(){
 const wave=randomUUID()
 return [
  ['永联学校食堂','学校采购平台','北区','07:00',true,[['土豆',50,'斤'],['大果番茄',30,'斤'],['大白菜',2,'袋']]],
  ['永钢职工食堂','企业微信','东区','07:15',false,[['鸡蛋',450,'个'],['大米',45,'kg']]],
  ['南丰幼儿园','客户小程序','南区','07:30',true,[['上海青',16,'斤'],['西红柿',18,'斤']]],
  ['江南酒店','采购文件','西区','08:00',false,[['鸡腿',140,'公斤'],['大米',80,'kg']]]
 ].map(([name,source,area,due,process,lines],index)=>({
  id:randomUUID(),wave,name,source,area,due,process,auto:true,demo:true,
  items:lines.map(([food,qty,unit])=>({food,qty,unit})),index
 }))
}
