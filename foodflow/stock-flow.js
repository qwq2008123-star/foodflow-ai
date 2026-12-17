// A replayable snapshot of the order's allocated bins, separate from lunch inventory.
const clamp=x=>Math.max(0,Math.min(1,x))
const round=x=>Math.round(x*1000)/1000
export function stockFlow(rows,pick,prep){
 const receiving=clamp(prep/.8)
 const release=clamp(prep*5-4)
 const gaps=rows.filter(r=>r.shortage>0).length
 let rank=0
 const bins=rows.map((r,i)=>{
  const gap=r.shortage||0,local=round(r.qty-gap)
  const initial=r.available??local
  const take=clamp(pick*rows.length-i)
  const put=clamp((receiving*rows.length-i-.79)/.2)
  const picked=take>=.35?local:0
  const received=put>=1?gap:0
  const issue=gap?clamp((release-.38)/.62*gaps-rank++):0
  const issued=issue>0?received:0
  return {initial,local,gap,take,put,issue,picked,received,issued,
   balance:round(initial-picked+received-issued),remaining:round(gap-received)}
 })
 return {bins,receiving,release,pick,index:Math.min(rows.length-1,Math.floor(pick*rows.length))}
}
