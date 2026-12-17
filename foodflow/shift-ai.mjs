// Use the existing server-side DeepSeek adapter. Never send order names or staff identities.
export async function requestShift({total,trips,orders,regular,base,boost,extra,tech,wait}){
 const data={订单数:orders.length,份数:total,车次:trips,固定维修人数:tech,停机分钟:wait,
  岗位:regular.map(r=>[r.name,r.need,r.count,r.qualified,r.skilled]),
  不增派各单超时分钟:base.map(r=>r.fixed.late),临时增派两人各单超时分钟:boost.map(r=>r.fixed.late)}
 const input='模拟排班决策。岗位每行依次为岗位名、需求、到岗、熟练需求、熟练到岗。逐岗补人数取人数差和熟练差的较大值，最低为0。仅列需补岗位，按你判断的到岗优先级排序。维修人数固定。若临时增派能减少订单超时则另派2名包装员，否则0。answer字段用单行字符串，先写岗位名及补人数，以逗号分隔，再用竖线分隔临时包装人数和优先理由（20字内，不写数字）。格式示意 岗位甲1,岗位乙2|2|优先保障关键工序。数据 '+JSON.stringify(data)
 const res=await fetch('/ai',{method:'POST',headers:{'X-Food':'1','Content-Type':'application/json'},signal:AbortSignal.timeout(12000),body:JSON.stringify({kind:'ask',input})})
 if(!res.ok)throw Error('服务不可用')
 const {answer}=await res.json()
 const [list,temp,why]=String(answer).replace(/[：:\s]/g,'').split(/[|｜]/)
 const remaining=new Map(regular.filter(r=>r.add).map(r=>[r.name+r.add,r]))
 const queue=[]
 for(const token of list.split(/[,，、]/).filter(Boolean)){
  const key=token.replace(/人$/,'')
  const r=remaining.get(key)
  if(!r)throw Error('岗位核验未通过')
  queue.push(...Array(r.add).fill(r.name))
  remaining.delete(key)
 }
 if(remaining.size||temp!==String(extra)||!why)throw Error('人数核验未通过')
 return {queue,extra:Number(temp),why:why.slice(0,40)}
}
