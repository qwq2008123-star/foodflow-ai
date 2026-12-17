export const roles=[
 ['收货验收',2600,4,2],['清洗切配',1300,6,2],['烹饪加工',1750,6,3],
 ['分拣包装',900,9,3],['配送司机',0,6,6],['质量检查',3500,3,1]
]
export const capacity=1600

export function planShift(total,trips,roster,extraPack=0){
 return roles.map(([name,per],i)=>{
  const need=per?Math.ceil(total/per)+(name==='分拣包装'?extraPack:0):trips
  const [count,skilled]=roster[i]
  const qualified=per?Math.ceil(need*(name==='质量检查'?.66:.25)):need
  const missing=Math.max(0,need-count),skillGap=Math.max(0,qualified-skilled)
  return {name,need,count,skilled,qualified,missing,skillGap,add:Math.max(missing,skillGap),per}
 })
}

export const sample=[['永钢集团','企业',3200,2800],['永联学校','学校',1800,0],['职工食堂','企业',1200,800],['南丰幼儿园','学校',600,0]]
