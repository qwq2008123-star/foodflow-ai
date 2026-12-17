// Demo catalogue. Existing SKU indexes must stay stable for saved orders.
export const catalog=[
 ['猪肉','ZR001'],['青菜','SC005'],['鸡蛋','DD001','鲜鸡蛋'],['鸡腿','JL001'],['大米','DM001'],
 ['马铃薯','SC001','土豆','洋芋'],['番茄','SC002','西红柿','普通番茄','普通西红柿'],
 ['大果番茄','SC002-L','大果西红柿','西红柿大果','番茄大果'],['青菜（上海青）','SC003','上海青'],['大白菜','SC004']
]
const lookup=new Map(catalog.flatMap(([name,,...aliases])=>[name,...aliases].map(a=>[a,name])))
const names=[...lookup.keys()].sort((a,b)=>b.length-a.length).join('|')
export const canonical=name=>lookup.get(name)||name
export const code=name=>catalog.find(x=>x[0]===canonical(name))?.[1]||(name==='鸡腿饭'?'TC001':'待核对')
export const exampleOrder='永联学校食堂\n土豆 50斤\n西红柿 30斤\n上海青 20斤\n大白菜 2袋\n鸡蛋 100个'
export const exampleEdit='明天早上七点送到学校，土豆再加二十斤，西红柿换成大果'
const digits='零一二三四五六七八九'
const numeral='(?:\\d+(?:\\.\\d+)?|[一二三四五六七八九两十百千零]+)'
function number(str){
 if(/^\d+(\.\d+)?$/.test(str))return Number(str)
 const s=str.replaceAll('两','二')
 if(!/^(?:[一二三四五六七八九]千零?)?(?:[一二三四五六七八九]百零?)?(?:[一二三四五六七八九]?十)?[一二三四五六七八九]?$/.test(s)||s.endsWith('零'))return NaN
 let value=0,d=0
 for(const c of s){
  if(digits.includes(c))d=digits.indexOf(c)
  else {value+=(d||1)*({十:10,百:100,千:1000})[c];d=0}
 }
 return value+d
}
const unitRx='(?:公斤|千克|kg|斤|克|个|枚|袋)'
const kg=(q,u)=>q*(u==='斤'?.5:u==='克'?.001:1)
const round=n=>Math.round(n*1000)/1000
const clean=s=>s.normalize('NFKC').replaceAll('青菜(上海青)','青菜（上海青）').replace(/\s+/g,'').replace(/KG/gi,'kg')
function getTime(s){
 const m=s.match(new RegExp('(?:明天|明早|明日)?(?:早上|上午|早晨)?('+numeral+')(?:点|时|:)(半|[0-9一二三四五六七八九十零]+)?分?'))
 if(!m)return null
 const h=number(m[1]),min=m[2]==='半'?30:m[2]?number(m[2]):0
 if(!Number.isInteger(h)||!Number.isInteger(min)||h>23||min>59)return null
 return {raw:m[0],due:[h,min].map(n=>String(n).padStart(2,'0')).join(':')}
}
const profiles={'永联学校食堂':['北区','07:30'],'永联学校':['北区','07:30'],'永钢食堂':['东区','07:00'],'实验学校':['北区','06:45'],'江南酒店':['中心区','07:30']}
export function readOrder(input,legacy){
 const rows=[],bad=[]
 let header='',due='',area='',day=''
 for(const raw of input.split(/[\n;；]+/).filter(v=>v.trim())){
  let line=clean(raw)
  if(/^客户(名称)?食材/.test(line))continue
  if(line.includes('鸡腿饭')){
   const parsed=legacy(raw);rows.push(...parsed.rows);if(parsed.warning)bad.push(raw)
   header=due=area=day='';continue
  }
  const at=getTime(line)
  if(at)line=line.replace(at.raw,'')
  const zone=line.match(/中心区|东区|南区|西区|北区/)?.[0]
  const date=/今天|今日/.test(line)?'今天':/明天|明早|明日/.test(line)?'明天':''
  line=line.replace(zone||'','').replace(/今天|今日|明天|明早|明日|送达|送到|之前|早上/g,'').replace(/[,、。]/g,' ')
  const first=line.search(new RegExp(names))
  if(first<0){
   const unknown=line.trim().match(new RegExp('^([一-龥]{1,10}?):?(\\d+(?:\\.\\d+)?)('+unitRx+')$'))
   if(header&&unknown&&!/取消|修改|退单|减少|减去|负|不要|追加/.test(unknown[1])){
    const [,label,n,u]=unknown
    const profile=profiles[header]
    rows.push({name:header,food:'待确认',qty:u==='袋'?'':round(kg(+n,u)),unit:['个','枚'].includes(u)?'个':'kg',
     due:at?.due||due||profile?.[1]||'',area:zone||area||profile?.[0]||'',day:date||day||'明天',original:raw,
     bags:u==='袋'?+n:0,review:label})
    continue
   }
   if(/(?:学校|食堂|酒店|餐厅|公司|幼儿园|小学|中学|饭店|医院):?$/.test(line.trim())&&!/\d/.test(line)){
    header=line.trim().replace(/:$/,'');due=at?.due||'';area=zone||'';day=date
   }else if(header&&at&&!line.trim()){due=at.due}
   else bad.push(raw)
   continue
  }
  const customer=line.slice(0,first).trim().replace(/(?:需要|订购|要|订|:)$/,'').replace(/^客户:?/,'')
  if(customer){
   if(/[\d.负减]|取消|修改|退单|不要|改为|增加|减少/.test(customer)||customer.length>36){bad.push(raw);continue}
   header=customer;due=at?.due||'';area=zone||'';day=date
  }
  const profile=profiles[header]
  const found=[]
  let rest=line.slice(first).replace(new RegExp('('+names+'):?('+numeral+')('+unitRx+')','g'),(full,alias,n,u)=>{
   const food=canonical(alias),q=number(n),egg=food==='鸡蛋'
   if(!(q>0)||egg!==['个','枚'].includes(u)||egg&&!Number.isInteger(q))return full
   found.push({name:header,area:zone||area||profile?.[0]||'',day:date||day||'明天',due:at?.due||due||profile?.[1]||'',food,
    qty:u==='袋'?'':round(kg(q,u)),unit:egg?'个':'kg',original:full,bags:u==='袋'?q:0})
   return ''
  })
  if(rest.trim()||!found.length)bad.push(raw)
  else rows.push(...found)
 }
 return {rows,warning:bad.length?'未识别，请核对原文：'+bad.join('；'):''}
}
export function amend(source,customer,instruction){
 const rows=structuredClone(source),target=rows.filter(r=>r.name===customer&&r.food!=='鸡腿饭')
 const changes=[]
 if(!target.length)throw Error('请先选择次日配送客户')
 const parts=clean(instruction).replace(new RegExp('('+names+')(?=再加|加|追加|增加|减少|减去|减|改成|改为|每袋|换成|换为)','g'),',$1').split(/[,、;。！!]+/).filter(Boolean)
 for(let line of parts){
  if(line===customer)continue
  if(line.startsWith(customer))line=line.slice(customer.length)
  const t=getTime(line)
  if(t&&line.startsWith(t.raw)){
   const dest=line.slice(t.raw.length).replace(/^(送到|送达)/,'')
   if(dest&&!customer.includes(dest))throw Error('送达地点与选中客户不一致')
   changes.push('送达 '+(target[0].due||'未定')+' → '+t.due)
   target.forEach(r=>{r.due=t.due;r.day='明天'});continue
  }
  const m=line.match(new RegExp('^('+names+')(.*)$'))
  if(!m)throw Error('无法理解「'+line+'」，请分句说明商品和数量')
  const list=target.filter(r=>r.food===canonical(m[1]))
  if(list.length!==1)throw Error(m[1]+' 未找到唯一对应行，请直接编辑表格')
  const r=list[0]
  if(['番茄','大果番茄'].includes(r.food)&&/^(换成|改成|换为|改为)(大果|普通)(番茄|西红柿)?$/.test(m[2])){
   const next=m[2].includes('大果')?'大果番茄':'番茄'
   changes.push(r.food+' → '+next);r.food=next;continue
  }
  const v=m[2].match(new RegExp('^(再加|加|追加|增加|减少|减去|减|改成|改为|每袋)('+numeral+')('+unitRx+')$'))
  if(!v)throw Error('不支持「'+line+'」，请核对后重试')
  const [,op,n,u]=v,q=number(n),count=r.unit==='个'
  if(!(q>0)||u==='袋'||count!==['个','枚'].includes(u)||!['kg','斤','个'].includes(r.unit))throw Error('数量或计量单位有误')
  const old=kg(Number(r.qty),r.unit),delta=kg(q,u)
  let next
  if(op==='每袋'&&r.bags)next=delta*r.bags
  else if(op.startsWith('改'))next=delta
  else if(old>0&&op!=='每袋')next=old+(op.includes('减')?-delta:delta)
  else throw Error('请先确认该商品每袋重量')
  if(!(next>0&&next<=100000)||count&&!Number.isInteger(next))throw Error('修改后的数量超出范围')
  changes.push(r.food+' '+(r.qty?r.qty+r.unit:'待定')+' → '+round(next)+(count?'个':'kg'))
  r.qty=round(next);r.unit=count?'个':'kg'
 }
 if(!changes.length)throw Error('请先输入修改要求')
 return {rows,changes}
}
