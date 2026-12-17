
import * as T from 'three'

// Vegetable lots for the current simulated lunch. Quantities are kilograms.
const foods=[
 ['番茄','FQ',0xd72714,12,530,'联丰农场'],
 ['土豆','TD',0xe9ad49,20,406,'丰源农贸'],
 ['青菜','QC',0x65b527,10,475,'绿源蔬菜基地'],
 ['胡萝卜','HL',0xfe6714,20,360,'田园直供'],
 ['茄子','QZ',0x731983,8,350,'联丰农场'],
 ['青椒','QJ',0x48962d,6,275,'绿源蔬菜基地']
]
const css=['#25ed96','#ffe145','#ff525e','#ffac26'],status=['正常','不足','告急','临期']
const layout=[4,5,0,3, 1,0,2,4, 0,4,1,3, 2,1,5,0, 4,5,2,3, 2,3,1,5, 1,0,3,2, 4,3,5,1, 0,2,4,5]
const kg=n=>Number(n.toFixed(1))+' kg',pad=i=>String(i).padStart(2,'0')
const $=id=>document.getElementById(id)
export function vegLimit(e){
 return Math.min(...foods.map((f,k)=>Math.floor((f[4]+(e.refills||[]).reduce((n,v)=>n+(v.k===k?v.qty:0),0))*1000/f[3])))
}
export function racks({B,S,C,R,group,flush,scene,orange,black,light,glow,steel}){
 const lots=[],shelves=[],count=foods.map(()=>0)
 const edge=new T.MeshBasicMaterial({color:0xffcc42})
 const shell=new T.MeshBasicMaterial({color:0xff9300,transparent:true,opacity:.12,depthWrite:false})
 const frame=group()
 for(const side of [-1,1])for(const h of [0,.72]){
  B(0,h,side*.644,1.108,.023,.024,0xffffff,0,0,0,edge)
  B(side*.544,h,0,.023,.023,1.29,0xffffff,0,0,0,edge)
 }
 for(const x of [-.544,.544])for(const z of [-.644,.644])B(x,.36,z,.024,.72,.024,0xffffff,0,0,0,edge)
 const halo=new T.MeshBasicMaterial({color:0xffcc42,transparent:true,opacity:.31,blending:T.AdditiveBlending,depthWrite:false})
 for(const sign of [-1,1]){
  B(sign*.54,.36,.65,.079,.78,.064,0xffffff,0,0,0,halo)
  B(0,.36+sign*.36,.65,1.16,.082,.06,0xffffff,0,0,0,halo)
 }
 B(0,.36,0,1.08,.72,1.27,0xffffff,0,0,0,shell)
 flush(frame,true);frame.visible=false
 for(let row=0;row<3;row++){
  const shelf=group(scene,-14.2,0,.45-3.1*row);shelves.push(shelf)
  for(let x of [-2.3,0,2.3])for(let s of [-.69,.69]){
   B(x,1.74,s,.085,3.48,.088,0x124480)
   for(let h=.16;h<3.4;h+=.16)B(x,h,s+.045,.028,.066,.006,black)
  }
  for(let level=0;level<3;level++)B(0,.16+level*1.12,0,4.78,.135,1.49,orange)
  flush(shelf)
  for(let j=0;j<12;j++){
   let i=lots.length,k=layout[i],n=++count[k],f=foods[k],pos=String.fromCharCode(65+row)+'-'+pad(1+Math.floor(j/4))+'-'+pad(j%4+1)
   let box=group(shelf,(j%4-1.5)*1.12,.233+Math.floor(j/4)*1.12,0)
   const opening=k===2?(i===6?102.5:74.5):f[4]/6
   const lot={i,k,row,pos,box,opening,days:[6,12,17].includes(i)?1:3+n,code:i===6?'QC-1213-06':f[1]+'-1214-'+pad(k===2?n+6:n)}
   lots.push(lot)
   B(0,.041,0,1.032,.08,1.2,0x964115)
   for(const s of [-1,1]){
    for(let y of [.09,.31,.54,.655]){
     B(0,y,s*.588,1.04,.091,.064,orange)
     B(s*.494,y,0,.06,.091,1.16,orange)
    }
    for(let t=-4;t<=4;t++){
     B(t*.12,.34,s*.595,.062,.6,.06,0xde6012)
     B(s*.497,.34,t*.142,.056,.6,.073,0xe96811)
    }
   }
   B(0,.393,.634,.365,.203,.015,0xf5f6eb)
   for(let l=0;l<17;l++)B(-.148+l*.018,.401,.645,l%3?.007:.015,.117,.006,black)
   flush(box)
   const stock=group(box)
   for(let p=0;p<20;p++){
    let x=(p%4-1.5)*.222,z=(Math.floor(p/4)-2)*.213,y=.69+.038*Math.sin(p*11)
    const col=new T.Color(f[2]).multiplyScalar(.69+.33*Math.cos(p*7))
    if(k===2){
     for(let s=-1;s<=1;s++){
      S(x+s*.042,y,z,.127,.4,.163,s?col:0xaed948,-.3,0,-s*.36)
      S(x+s*.027,y-.126,z+.04,.082,.18,.105,0xd6ed92,-.22,0,-s*.35)
     }
    }else if(k===3){
     C(x,y,z,.145,.34,col,-.43)
     S(x,y+.154,z-.07,.137,.06,.14,0x6e9f25)
    }else{
     S(x,y,z,.222,k===4?.39:k===1?.26:.214,.209,col,-.5,0,Math.sin(p)*.26)
     if(k!==1)S(x,y+(k===4?.15:.103),z-.04,.102,.052,.091,0x417122)
    }
   }
   B(0,.267,0,.89,.5,1.08,new T.Color(f[2]).multiplyScalar(.36))
   flush(stock,true)
   const led=new T.Mesh(new T.BoxGeometry(.34,.043,.026),new T.MeshBasicMaterial())
   led.position.set(0,-.066,.755);box.add(led)
   box.traverse(o=>o.userData.lot=i)
   lot.stock=stock;lot.led=led
  }
 }
 const groups=foods.map((f,k)=>lots.filter(l=>l.k===k).sort((a,b)=>a.days-b.days))
 return {lots,groups,frame,edge,shell,halo,shelves}
}

export function warehouse(rack,{cutaway,cam,lens,controls,fly,show,change,state,clock,workOrder,reset}){
 const {lots,groups,frame,edge,shell,halo,shelves}=rack
 let active=false,chosen=lots[6],summary=[],last='',cached='',countsKey='',mobile=()=>innerWidth<=760
 const markers=[8,10,11,6].map((i,j)=>{
  const el=document.createElement('button');el.className='binTag';el.onclick=()=>pick(lots[el.dataset.lot])
  $('bins').append(el);return el
 })
 function calculate(s){
  const token=[s.done,s.total,s.rate,s.at,JSON.stringify(s.refills)].join()
  if(token===cached)return
  cached=token
  summary=foods.map(([name,code,color,grams,base],k)=>{
   const use=grams/1000,deposits=(s.refills||[]).filter(v=>v.k===k)
   const remaining=Math.max(0,s.total-s.done)*use
   const total=base+deposits.reduce((sum,r)=>sum+r.qty,0)
   const balance=Math.max(0,total-s.done*use)
   const need=Math.max(0,Math.ceil((s.total+6000)*use-total-1e-7))
   const shortage=Math.max(0,Math.ceil(s.total*use-total-1e-7))
   let consumed=s.done*use,queue=0
   for(const lot of groups[k]){
    lot.qty=Math.max(0,lot.opening-consumed)
    consumed=Math.max(0,consumed-lot.opening)
    lot.ahead=queue;queue+=lot.qty
    lot.eta=Math.ceil(queue/(s.rate*use))
    lot.codeState=lot.qty<.001?2:lot.days===1?3:balance<=remaining+.001?2:need?1:0
    lot.led.material.color.set(css[lot.codeState])
    lot.stock.visible=lot.qty>.001
    lot.stock.scale.y=.23+.77*lot.qty/lot.opening
    lot.stock.scale.z=.46+.54*lot.qty/lot.opening
   }
   return {name,k,balance,remaining,need,shortage,grams,deposits,reserve:Math.max(0,balance-queue)}
  })
 }
 function aim(){
  const small=mobile(),ratio=$('view').clientWidth/$('view').clientHeight
  let zoom=small?5.45:Math.min(3.07,ratio*1.7)
  const point=new T.Vector3(-14.2+(small?0:1.99),small?-.35:1.63,chosen.box.parent.position.z+.37)
  if(small)point.y=1.82-cam.top/zoom*.26
  fly(point,zoom)
 }
 function pick(lot,move=false){
  const switched=lot.row!==chosen.row
  if(chosen!==lot){
   $('checkBin').disabled=false
   $('checkBin').textContent='提交仓库复核'
  }
  chosen=lot
  shelves.forEach((s,i)=>s.visible=i>=lot.row)
  frame.position.copy(lot.box.getWorldPosition(new T.Vector3()))
  frame.visible=true
  if(switched||move)aim()
  last='';render(state())
 }
 function enter(i=6){
  active=true;cutaway.visible=false;document.body.classList.add('storage')
  controls.minZoom=1.5
  pick(lots[i],true)
 }
 function exit(){
  active=false;cutaway.visible=true;controls.minZoom=.65
  document.body.classList.remove('storage');frame.visible=false
  shelves.forEach(s=>s.visible=true)
 }
 function render(s){
  calculate(s)
  if(!active){
   const missing=summary.filter(g=>g.shortage).length
   const label='蔬菜 '+summary.length+' 种 · 余 '+Math.floor(summary.reduce((n,g)=>n+g.balance,0))+' kg · '+(missing?missing+' 种缺货':'库存充足')
   if($('stockSummary').textContent!==label)$('stockSummary').textContent=label
   return
  }
  const a=chosen,g=summary[a.k],f=foods[a.k],code=a.codeState
  const key=[cached,a.i].join()
  if(key!==last){
   last=key
   const c=css[code]
   edge.color.set(c);shell.color.set(c);halo.color.set(c)
   const counts=css.map((_,n)=>lots.filter(l=>l.codeState===n).length)
   if(countsKey!==counts.join()){
    countsKey=counts.join()
    $('binCounts').innerHTML=status.map((name,n)=>'<button data-state="'+n+'" style="--led:'+css[n]+'">'+name+' <b>'+counts[n]+'</b></button>').join('')
   }
   $('binTitle').textContent=f[0];$('binBadge').textContent=code===3?'剩余 1 天':status[code]
   $('binBadge').style.color=c
   $('binInfo').innerHTML=[['货位',a.pos],['批次',a.code],['供应商',f[5]],['当前库存',kg(a.qty)],['预计耗尽',!a.qty?'已用完':a.ahead+a.qty>g.remaining+.001?'本单有余量':a.eta+' 分钟后']].map(([key,value])=>'<div><span>'+key+'</span><b>'+value+'</b></div>').join('')
   const urgent=summary.filter(v=>v.need).sort((a,b)=>b.need-a.need)[0]
   $('suggest').textContent=(!a.qty?'本批已用完':a.days===1?'本批'+f[0]+'优先出库':f[0]+'合计可用 '+kg(g.balance))
   $('buyHint').textContent=urgent?urgent.name+'建议补货 '+kg(urgent.need):'计划用量与安全库存均已覆盖'
   $('shelf').value=a.row
   markers.forEach((el,j)=>{
    const l=j===3?a:lots[12*a.row+[8,10,11][j]]
    el.dataset.lot=l.i;el.hidden=l===a&&j!==3
    el.textContent=foods[l.k][0]+' · '+status[l.codeState]
    el.style.setProperty('--led',css[l.codeState]);el.classList.toggle('sel',j===3)
   })
  }
 }
 function project(){
  if(!active)return
  const w=$('view').clientWidth,h=$('view').clientHeight,small=mobile()
  const occupied=[]
  for(let j of [3,0,1,2]){
   const el=markers[j],l=lots[el.dataset.lot]
   const p=l.box.localToWorld(new T.Vector3(0,.615,.45)).project(lens)
   let x=(p.x+1)*w/2,y=(1-p.y)*h/2
   const max=small?w:w-$('binPanel').offsetWidth-36
   el.hidden=(j!==3&&(l===chosen||small))||x<0||x>max||y<0||y>h
   if(el.hidden)continue
   const ew=el.offsetWidth,eh=el.offsetHeight
   x=T.MathUtils.clamp(x,ew/2+5,max-ew/2-5)
   let top=Math.max(small?106:95,y-(j===3?64:84))
   for(let [ox,oy] of occupied)if(Math.abs(x-ox)<ew+10&&Math.abs(top-oy)<eh+5)top=oy-eh-7
   if(top<75&&j!==3){el.hidden=true;continue}
   el.style.left=x+'px';el.style.top=top+'px';el.style.setProperty('--line',Math.max(0,y-top)+'px')
   occupied.push([x,top])
  }
 }
 function list(filter){
  let set=lots.filter(l=>filter==null||l.codeState===filter)
  show('库存明细 · '+(status[filter]||'全部货位'),set.map(l=>'<button class="lotLink" data-bin="'+l.i+'"><span>'+l.pos+'　'+foods[l.k][0]+'</span><span style="color:'+css[l.codeState]+'">'+kg(l.qty)+' · '+status[l.codeState]+'</span></button>').join('')||'<p>暂无对应货位</p>')
  document.querySelectorAll('[data-bin]').forEach(b=>b.onclick=()=>{$('modal').close();pick(lots[b.dataset.bin],true)})
 }
 $('binCounts').onclick=e=>{let b=e.target.closest('button');if(b)list(+b.dataset.state)}
 $('allBins').onclick=()=>list()
 $('shelf').onchange=e=>pick(lots[12*Number(e.target.value)+6],true)
 $('refocus').onclick=aim
 $('checkBin').onclick=()=>{
  const a=chosen,g=summary[a.k]
  workOrder('仓库管理员','复核 '+a.pos+' '+g.name+' 批次 '+a.code+'，账面余量 '+kg(a.qty),a.code)
  $('checkBin').textContent='已加入班组交接'
  $('checkBin').disabled=true
 }
 $('buyBins').onclick=()=>{
  let needed=summary.filter(g=>g.need)
  show('蔬菜补货建议','<p>按剩余订单和 6,000 份安全余量计算，每份用量来自模拟配方。到货批次单独存放在备用区。</p>'+summary.map(g=>'<div class="card"><div class="row"><b>'+g.name+' · '+g.grams+' g/份</b><strong>'+(g.need?'补 '+kg(g.need):'充足')+'</strong></div><small>可用 '+kg(g.balance)+'　订单还需 '+kg(g.remaining)+(g.shortage?'　缺 '+kg(g.shortage):'')+'</small>'+(g.deposits.length?'<small>备用区剩余 '+kg(g.reserve)+' · '+g.deposits.map(d=>d.code+' 入库 '+kg(d.qty)).join('，')+'</small>':'')+'</div>').join('')+(needed.length?'<p>从当前模拟时刻到货，覆盖后续推演记录。</p><button class="primary" id="confirmBins">模拟到货 '+kg(needed.reduce((n,g)=>n+g.need,0))+'</button>':''))
  if(needed.length)$('confirmBins').onclick=()=>{
   const old=state().refills||[]
   change({refills:old.concat(needed.map(g=>({k:g.k,qty:g.need,code:foods[g.k][1]+'-R'+pad(old.length+1)})))},'蔬菜到货 '+needed.map(g=>g.name+kg(g.need)).join('、'))
  }
 }
 $('factoryStock').onclick=()=>enter()
 $('exitStore').onclick=$('mini').onclick=reset
 return {enter,exit,pick,buy:()=>{calculate(state());$('buyBins').onclick()},render,project,aim,get selected(){return chosen},get row(){return chosen.row},get active(){return active}}
}

export function materialPlan(s){
 return [['鸡腿','JL',0,100,s.stock],['大米','DM',0,100,3000],...foods].map(([name,,color,grams,stock],i)=>{
 const base=stock+(s.refills||[]).filter(v=>v.k===i-2).reduce((a,v)=>a+v.qty,0)
 return {name,grams,balance:Math.max(0,base-s.done*grams/1000),shortage:Math.max(0,Math.ceil(s.total*grams/1000-base-1e-6)),price:[16,4.3,5,2.3,3,3.8,5.1,6][i]}
 })
}

// Use the front shelf for the current dispatch. The regular shelf remains intact underneath.
export function dispatchShelf(rack,{group,crate,flush,B}){
 const shelf=rack.shelves[0]
 const slots=rack.lots.filter(l=>l.row===0)
 const layer=group(shelf)
 layer.visible=false
 const bays=slots.map(slot=>{
  const root=group(layer,...slot.box.position.toArray())
  const bin=group(root)
  crate(0,0,0,.97,1.03,.62,0xe76b24,0x8abc41)
  flush(bin,true)
  const canvas=document.createElement('canvas')
  canvas.width=384;canvas.height=88
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const plate=new T.Mesh(new T.PlaneGeometry(1.05,.24),new T.MeshBasicMaterial({map,toneMapped:false}))
  plate.position.set(0,.05,.77);root.add(plate)
  const shuttle=bin.clone();root.add(shuttle)
  // A picked tote stays on the staging bench until the kitchen takes it.
  const staged=bin.clone();root.add(staged)
  const top=bin.clone();root.add(top)
  for(const tote of [shuttle,staged,top])tote.scale.set(.57,.51,.43)
  const stripe=new T.Mesh(new T.BoxGeometry(.59,.022,.012),new T.MeshBasicMaterial({color:0x04fff1}))
  staged.add(stripe);stripe.scale.set(1.6,2,2)
  const bench=group(root)
  B(0,.67,0,.72,.1,.69,0x52697d)
  for(const dx of [-.29,.29])for(const dz of [-.26,.26])B(dx,.31,dz,.042,.62,.042,0x324559)
  flush(bench,true)
  const lift=group(root),mast=group(lift)
  B(0,.105,0,.68,.15,.66,0x154658)
  B(0,.18,0,.66,.045,.65,0x13d5cf)
  for(const x of [-.29,.29])for(const z of [-.2,.2])B(x,.05,z,.12,.1,.15,0x17202a)
  flush(lift,true)
  B(0,.5,0,.21,1,.19,0x71818a)
  flush(mast,true)
  B(0,.21,0,.67,.06,.57,0x405162)
  flush(lift,true)
  return {root,bin,shuttle,staged,top,bench,stripe,lift,mast,map,ctx:canvas.getContext('2d')}
 })
 let previous
 return run=>{
  const flow=run?.stock
  if(!flow&&!layer.visible)return
  if(previous!==run?.sheet){
   previous=run?.sheet
   slots.forEach((slot,i)=>slot.box.visible=!flow||i>=flow.bins.length)
  }
  layer.visible=!!flow
  if(!flow)return
  bays.forEach(({root,bin,shuttle,staged,top,bench,stripe,lift,mast,map,ctx},i)=>{
   const b=flow.bins[i]
   root.visible=!!b
   if(!b)return
   const r=run.sheet.rows[i]
   const text=r.food+' '+b.balance+r.unit
   if(map.name!==text){
    if(bin.name!==r.food){
     bin.name=r.food
     const color=new T.Color(/番茄/.test(r.food)?0xe64123:/马铃薯/.test(r.food)?0xc3944f:/大米|鸡蛋/.test(r.food)?0xf0ddbb:0x84bc40)
     for(const group of [bin,shuttle,staged,top])for(const mesh of group.children){
      if(mesh.geometry.type!=='SphereGeometry')continue
      for(let j=0;j<mesh.count;j++)mesh.setColorAt(j,color)
      mesh.instanceColor.needsUpdate=true
     }
    }
    map.name=text
    ctx.fillStyle=b.balance?'#08454c':'#692f13';ctx.fillRect(0,0,384,88)
    ctx.fillStyle='white';ctx.font='bold 46px sans-serif';ctx.textAlign='center'
    ctx.fillText(text,192,60,370);map.needsUpdate=true
   }
   bin.visible=b.balance>0
   const taking=b.local>0&&b.take>=.35&&b.take<1
   const putting=b.gap>0&&b.put>0&&b.put<1
   const issuing=b.issue>0&&b.issue<1
   const destX=-1.15+.78*(i%4)-root.position.x,destZ=3.04+.83*Math.floor(i/4)
   const floor=-root.position.y
   bench.position.set(destX,floor,destZ)
   staged.position.set(destX,floor+.72,destZ)
   bench.visible=['新订单','补货','备货'].includes(run.phase)
   staged.visible=bench.visible&&((b.local>0&&b.take>=1)||b.issue===1)
   top.visible=bench.visible&&b.local>0&&b.issue===1
   top.position.set(destX,floor+1.15,destZ)
   const scan=run.phase==='备货'&&run.cargo.index===i&&!b.gap
   stripe.visible=scan&&run.cargo.u<.38
   stripe.position.set(0,.3+.19*Math.sin(run.cargo.u*25),.61)
   lift.visible=shuttle.visible=taking||putting||issuing
   if(!shuttle.visible)return
   const ease=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v)}
   const t=putting?1-b.put:taking?(b.take-.35)/.65:b.issue
   const reach=ease(t/.32)
   const endX=putting?-2.33-root.position.x:destX
   const endZ=putting?3.59:destZ
   const targetHeight=putting?.74:issuing&&b.local>0?1.15:.72
   const y=root.position.y+(targetHeight-root.position.y)*ease((t-.23)/.43)
   // Clear the shelf before moving sideways, then approach the bench straight on.
   const across=ease((t-.32)/.36),approach=ease((t-.68)/.32)
   shuttle.position.set(endX*across,floor+y,1.58*reach+(endZ-1.58)*approach)
   lift.position.set(shuttle.position.x,floor,Math.max(1.22,shuttle.position.z))
   mast.scale.y=Math.max(.01,y-.21)
  })
 }
}
