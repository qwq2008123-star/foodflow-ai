// The order clock is the sole source of scan and handling progress.
const clamp=x=>Math.min(1,Math.max(0,x))
const PI=Math.PI
const receiptStart=.15,receiptEnd=.38,pickEnd=.24,doorStart=.67,doorEnd=.84
export function cargoState(rows,prep,sort,loading=sort>0){
 const outbound=sort>0||prep===1&&sort===0
 const cycle=f=>{
  const x=f*rows.length,index=Math.min(rows.length-1,Math.floor(x))
  return {index,u:x-index}
 }
 const a=cycle(prep),b=cycle(sort)
 const {index,u}=loading?b:a
 const scanned=a.index+Number(a.u>=receiptEnd)
 const verified=b.index+Number(b.u>=pickEnd),loaded=b.index+Number(b.u>=doorEnd)
 // Derive the active reader and all counters from the same replayable clock.
 const reader=loading?(u<pickEnd?'pickup':u>=doorStart&&u<doorEnd?'door':''):
  u>=receiptStart&&u<receiptEnd?'receipt':''
 const progress=reader==='door'?(u-doorStart)/(doorEnd-doorStart):reader==='pickup'?u/pickEnd:
  reader==='receipt'?(u-receiptStart)/(receiptEnd-receiptStart):0
 return {index,u,reader,progress,scanned,verified,loaded,row:rows[index],action:loaded===rows.length?'装车完成':
 loading?u<pickEnd?'扫码核对':u<.34?'取货':u<.70?'搬往车厢':u<doorEnd?'装入车厢':'已装车':
 outbound?'收货完成':!prep?'待收货':u<receiptStart?'卸货':u<receiptEnd?'扫码核对':u<.8?'搬运入库':'已入库'}
}
export function manifest(o,receiptMinute){
 const day=new Date(o.created)
 day.setDate(day.getDate()+1)
 const date=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 const delivery=date(day)
 day.setDate(day.getDate()+Math.floor(receiptMinute/1440))
 const rows=o.plan?.rows||o.checked||o.rows
 return {delivery,receipt:date(day),lot:o.plan?.lot||'待核验',rows}
}
export function handling({T,scene,group,crate,B,R,C,flush,incoming,rig}){
 const dock=group(scene),box=group(dock),table=group(dock)
 dock.name='cargoDock'
 box.name='dispatchCargo'
 crate(0,0,0,.95,.76,.54,0xe77d21,0x7cba41)
 flush(box,true)
 box.scale.setScalar(.58)
 B(0,.68,0,.84,.1,.72,0x577486)
 for(const x of [-.32,.32])for(const z of [-.27,.27])B(x,.33,z,.043,.66,.043,0x374858)
 flush(table,true)
 const stacks=Array.from({length:9},(_,i)=>{
  const stored=box.clone()
  stored.position.set(14.81+.62*(i%3),.74+.49*Math.floor(i/3),-1.66)
  dock.add(stored)
  return stored
 })
 const waiting=Array.from({length:8},()=>{
  const tote=box.clone()
  tote.rotation.y=-Math.PI/2
  incoming.add(tote)
  tote.visible=false
  return tote
 })
 box.name='dispatchCargoActive'
 function tintBox(tote,food){
  if(tote.name===food)return
  tote.name=food
  const tint=new T.Color(/番茄|西红柿/.test(food)?0xeb4927:/马铃薯|土豆/.test(food)?0xcb984f:0x8bb94c)
  for(const mesh of tote.children)if(mesh.isInstancedMesh&&mesh.geometry.type==='SphereGeometry'){
   for(let i=0;i<mesh.count;i++)mesh.setColorAt(i,tint)
   mesh.instanceColor.needsUpdate=true
  }
 }
 const label=document.createElement('canvas');label.width=512;label.height=144
 const ctx=label.getContext('2d'),map=new T.CanvasTexture(label)
 map.colorSpace=T.SRGBColorSpace
 const tag=new T.Mesh(new T.PlaneGeometry(.8,.23),new T.MeshBasicMaterial({map}))
 tag.position.set(0,.28,.44);box.add(tag)
 const side=tag.clone()
 side.rotation.y=-Math.PI/2;side.position.set(-.502,.28,0);side.scale.x=.86;box.add(side)
 const laser=new T.Mesh(new T.PlaneGeometry(.44,.021),new T.MeshBasicMaterial({color:0x00fff0,toneMapped:false}))
 dock.add(laser)
 const sideBeam=laser.clone()
 sideBeam.rotation.y=-Math.PI/2
 sideBeam.scale.x=.84
 dock.add(sideBeam)
 const gate=group(dock)
 for(const s of [-1,1])B(.35*s,1,0,.04,.56,.06,0x193740)
 B(0,1.28,0,.74,.06,.07,0x193740);B(0,1.245,0,.56,.018,.06,0x00eac1)
 flush(gate,true)
 // Fixed reader on the inside edge of the truck door. Project a light fan
 // from its aperture to the moving barcode, in dock coordinates.
 const readerHead=group(dock,14.36,1.34,-.13)
 B(0,0,0,.13,.22,.18,0x172532)
 B(-.03,0,-.095,.08,.125,.018,0x00ffe0)
 flush(readerHead,true)
 const fanGeometry=new T.BufferGeometry()
 const pts=new Float32Array(9)
 fanGeometry.setAttribute('position',new T.BufferAttribute(pts,3))
 const fan=new T.Mesh(fanGeometry,new T.MeshBasicMaterial({color:0x00ffe1,transparent:true,opacity:.44,side:T.DoubleSide,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}))
 fan.name='doorScannerBeam'
 fan.frustumCulled=false
 dock.add(fan)
 let key=''
 const {root,arms,legs,body}=rig
 const original=root.position.clone(),yaw=root.rotation.y
  const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
  const ramp=(v,a,b)=>smooth((v-a)/(b-a))
 // Handheld pistol-grip barcode scanner in the handler's right hand.
 // It stays holstered (hidden) while carrying; during verification the
 // right arm lifts it and aims a visible laser at each crate label.
 const scannerGun=group(arms[1],0,-.478,.24)
 scannerGun.name='handheldScanner'
 R(0,-.028,.022,.105,.205,.108,0x485254)
 R(0,.076,.035,.132,.118,.17,0x1b2e3e)
 R(0,.102,.12,.166,.14,.242,0xe5a126)
 B(0,.164,.116,.102,.027,.148,0x303c46)
 B(0,.078,.151,.062,.022,.07,0xfff0d1)
 B(0,-.004,.063,.045,.055,.066,0x16222d)
 R(0,-.038,.112,.07,.031,.105,0xe2a33c)
 C(0,.102,.237,.091,.024,0x28ffff,PI/2)
 C(0,.102,.249,.061,.012,0x162b3a,PI/2)
 flush(scannerGun,true)
 scannerGun.visible=false
 const aimBeam=new T.Mesh(new T.CylinderGeometry(.011,.011,1,8),new T.MeshBasicMaterial({color:0xff5547,toneMapped:false,transparent:true,opacity:.86,depthWrite:false}))
 aimBeam.name='handheldScannerBeam';aimBeam.visible=false;scene.add(aimBeam)
 laser.material.color.setHex(0xff5547)
 // Articulated loading robot mounted just inside the refrigerated truck.
 // It waits above the staging crate, follows the scanned crate during pickup,
 // clamps it with two gripper fingers and folds back after it is loaded.
 const ARM_BASE=new T.Vector3(15.2,1.32,-.4),L1=1.15,L2=1.05
 const robotOrange=new T.MeshStandardMaterial({color:0xee8b22,roughness:.34,metalness:.38})
 const robotDark=new T.MeshStandardMaterial({color:0x26333d,roughness:.38,metalness:.62})
 const robotSteel=new T.MeshStandardMaterial({color:0xbec9cf,roughness:.28,metalness:.78})
 const loaderRoot=new T.Group();loaderRoot.name='dispatchRobot';loaderRoot.position.copy(ARM_BASE);scene.add(loaderRoot)
 const pedestal=new T.Mesh(new T.CylinderGeometry(.17,.215,.58,24),robotDark);pedestal.position.y=-.29;loaderRoot.add(pedestal)
 const baseJewel=new T.Mesh(new T.SphereGeometry(.155,20,14),robotOrange);loaderRoot.add(baseJewel)
 const loaderUpper=new T.Group();loaderUpper.name='dispatchRobotUpper';loaderRoot.add(loaderUpper)
 const upperShell=new T.Mesh(new T.CapsuleGeometry(.112,L1-.224,7,16),robotOrange);upperShell.rotation.x=PI/2;upperShell.position.z=L1/2;loaderUpper.add(upperShell)
 const upperStripe=new T.Mesh(new T.BoxGeometry(.062,.032,L1*.52),robotDark);upperStripe.position.set(0,.112,L1*.48);loaderUpper.add(upperStripe)
 const elbow=new T.Group();elbow.position.z=L1;loaderUpper.add(elbow)
 elbow.add(new T.Mesh(new T.SphereGeometry(.145,20,14),robotDark))
 const elbowCap=new T.Mesh(new T.CylinderGeometry(.083,.083,.305,20),robotOrange);elbowCap.rotation.z=PI/2;elbow.add(elbowCap)
 const loaderLower=new T.Group();loaderLower.name='dispatchRobotLower';elbow.add(loaderLower)
 const lowerShell=new T.Mesh(new T.CapsuleGeometry(.095,L2-.19,7,16),robotOrange);lowerShell.rotation.x=PI/2;lowerShell.position.z=L2/2;loaderLower.add(lowerShell)
 const lowerStripe=new T.Mesh(new T.BoxGeometry(.05,.03,L2*.46),robotDark);lowerStripe.position.set(0,.095,L2*.48);loaderLower.add(lowerStripe)
 const wrist=new T.Group();wrist.name='dispatchRobotWrist';wrist.position.z=L2;loaderLower.add(wrist)
 wrist.add(new T.Mesh(new T.SphereGeometry(.114,18,12),robotDark))
 const palm=new T.Mesh(new T.BoxGeometry(.74,.16,.18),robotDark);palm.position.z=.07;wrist.add(palm)
 const palmTrim=new T.Mesh(new T.BoxGeometry(.46,.035,.13),robotOrange);palmTrim.position.set(0,.093,.075);wrist.add(palmTrim)
 const fingers=[-1,1].map(side=>{
  const g=new T.Group();g.name=`gripperFinger:${side}`;wrist.add(g)
  const finger=new T.Mesh(new T.BoxGeometry(.064,.19,.28),robotSteel);finger.position.set(0,-.055,.15);g.add(finger)
  const pad=new T.Mesh(new T.BoxGeometry(.022,.11,.2),robotDark);pad.position.set(-side*.044,-.07,.17);g.add(pad)
  return g
 })
 loaderRoot.visible=false
 return run=>{
  const load=run?.phase==='分拣装车'
  // Stage only the shortage totes. Advance the next tote as the scan station clears.
  const inspect=run?.phase==='备货'&&run.stock&&!run.stock.release
  const index=inspect?run.cargo.index:-1
  const unloading=inspect&&run.stock.bins[index].gap>0
  const remaining=run?.stock&&(inspect||run.phase==='补货')?
   run.sheet.rows.filter((r,i)=>i>index&&r.shortage>0):[]
  const advance=unloading?1-smooth((run.cargo.u-.46)/.38):0
  waiting.forEach((tote,i)=>{
   tote.visible=i<remaining.length
   if(!tote.visible)return
   tintBox(tote,remaining[i].food)
   tote.position.set(-2.53+.56*(i%5+advance),.74,i<5?0:.65)
  })
  dock.visible=!!run?.cargo&&(load||run.phase==='备货'&&(!run.stock||!!run.stock.bins[run.cargo.index].gap&&!run.stock.release))
  root.visible=!run?.stock||dock.visible
  if(!dock.visible){
   root.position.copy(original);root.rotation.y=yaw;body.position.y=0;for(const leg of legs)leg.rotation.z=0
   scannerGun.visible=false;aimBeam.visible=false;laser.visible=false;sideBeam.visible=false;fan.visible=false
   loaderRoot.visible=false
   return
  }
  const {u,row,loaded,reader,progress}=run.cargo
  stacks.forEach((stored,i)=>{
   stored.visible=load&&i<loaded
   if(stored.visible&&run.sheet?.rows[i])tintBox(stored,run.sheet.rows[i].food)
  })
  const restock=!load&&run.stock?.bins[run.cargo.index]
  const title=row.food+' '+(restock?.gap||row.qty)+row.unit
  if(title!==key){
   tintBox(box,row.food)
   key=title;ctx.fillStyle='#fff';ctx.fillRect(0,0,512,144)
   ctx.fillStyle='#142036';ctx.font='bold 48px sans-serif';ctx.fillText(title,10,56,490)
   for(let i=0;i<95;i++)ctx.fillRect(15+i*5,72,(i*17+row.food.length)%4+1,60)
   map.needsUpdate=true
  }
  // Outbound cycle: scan at the staging position → pick up → carry → load.
  // Inbound keeps its unload → verify at table → carry to shelves timing.
  const from=load?pickEnd:receiptEnd,to=load?.70:.79
  const carry=smooth((u-from)/(to-from)),back=smooth((u-.84)/.16)
  const t=carry-back
  const x=load?13.98:-18.76,z=load?1.25:3.38
  table.position.set(load?x:-16.53,0,load?z:4.04)
  gate.visible=!load;gate.position.set(x,0,z-.31)
  const pos=v=>[x+(load?-.54:2.23)*v,z+(load?-2.43:.66)*v]
  const [bx,bz]=pos(carry),[wx,wz]=pos(t)
  const lift=load?ramp(u,.24,.34)*(1-ramp(u,.70,.78)):smooth((u-from+.085)/.085)-smooth((u-to+.08)/.08)
  const scan=reader==='receipt'||reader==='pickup'
  const scanPose=load?ramp(u,0,.075)*(1-ramp(u,.205,.244)):ramp(u,.125,.16)*(1-ramp(u,.38,.412))
  const motionTime=run.motion?.time??run.time??0
  box.position.set(bx+(load?1.26*smooth((u-.70)/.14):0),.74+.12*lift,bz-(load?0:.85*(1-smooth(u/.15))))
  box.visible=load?u<doorEnd:u<.79
  readerHead.visible=load
  const door=reader==='door'
  const stripeY=box.position.y+.13+.048*Math.sin(progress*PI*4)
  fan.visible=door
  if(door){
   const {x,z}=box.position
   pts.set([14.33,1.34,-.226,x-.22,stripeY,z+.268,x+.22,stripeY,z+.268])
   fanGeometry.attributes.position.needsUpdate=true
  }
  laser.visible=sideBeam.visible=scan||door
  laser.material.color.setHex(door?0x00ffe1:0xff4433)
  laser.position.set(box.position.x,stripeY,box.position.z+.268)
  sideBeam.position.set(box.position.x-.298,stripeY,box.position.z)
  const a=load?Math.PI-.5*Math.PI*t:Math.PI-.3*Math.sin(Math.PI*t)
  root.rotation.y=a
  root.position.set(wx-.46*Math.sin(a),0,wz-.46*Math.cos(a))
  if(load&&scanPose>0){
   // Turn slightly into a three-quarter side stance so the handheld scanner
   // is visible from the loading-lock camera instead of hidden behind the back.
   root.position.x+=(14.316-root.position.x)*scanPose
   root.position.z+=.28*scanPose
   root.rotation.y=a+.658*scanPose
  }
  const step=Math.sin(t*6*Math.PI)
  body.rotation.y=0;body.position.y=.019*Math.abs(step)
  const grip=smooth((u-.18)/.13)-smooth((u-.79)/.06)
  for(let j=0;j<2;j++){
   const sign=j?1:-1
   legs[j].rotation.x=load?sign*step*.42:0
   legs[j].rotation.z=load?0:sign*.16*Math.abs(step)+step*.18
   const base=load?-.64-.26*lift:-.18-.19*grip-.27*lift
   let rx=base,rz=sign*.1
   if(scanPose>0){
    if(j===1){
     // Right hand: lift the scanner from waist height and aim it at the label.
     const raised=-1.08+.06*Math.sin(motionTime*8.2)+.06*ramp(u,load?0:.15,load?.085:.235)
     rx=base*(1-scanPose)+raised*scanPose
     rz=.1*(1-scanPose)+(.62+.07*Math.cos(motionTime*6.4))*scanPose
    }else{
     // Left hand steadies the crate while the right hand sweeps the scanner.
     rx=base*(1-scanPose)+(-.5-.07*Math.sin(motionTime*5.1))*scanPose
     rz=-.1*(1-scanPose)+(-.28)*scanPose
    }
   }
   arms[j].rotation.set(rx,0,rz)
  }
  scannerGun.visible=scanPose>.035
  aimBeam.visible=scan&&scanPose>.62
  if(scannerGun.visible){
   root.updateMatrixWorld(true)
   if(scan){
    box.updateWorldMatrix(true,false)
    const target=box.localToWorld(new T.Vector3(.105*Math.sin(motionTime*15),(stripeY-box.position.y)/box.scale.y,.462))
    // Aim the barrel in wrist coordinates, compensating for its offset above the grip.
    const aim=arms[1].worldToLocal(target.clone()).sub(scannerGun.position)
    const pitch=Math.asin(clamp(.102/aim.length()))-Math.atan2(aim.y,Math.hypot(aim.x,aim.z))
    scannerGun.rotation.set(pitch,Math.atan2(aim.x,aim.z),0,'YXZ')
    const muzzle=scannerGun.localToWorld(new T.Vector3(0,.102,.265))
    const direction=target.clone().sub(muzzle),length=direction.length()
    aimBeam.position.copy(muzzle).lerp(target,.5)
    aimBeam.scale.set(1,Math.max(.001,length),1)
    aimBeam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize())
   }
  }
  // Collaborative loading robot: hover while the handler scans, close the
  // fingers on the scanned crate, follow it through pickup/carry/load,
  // release inside the truck, then fold back to the ready pose.
  loaderRoot.visible=load
  if(load){
   const follow=ramp(u,.205,.30)*(1-ramp(u,.84,.945))
   const close=ramp(u,.255,.315)*(1-ramp(u,.84,.905))
   const grip=new T.Vector3(box.position.x,box.position.y+.235,box.position.z)
   const target=new T.Vector3(13.98+(grip.x-13.98)*follow,1.265+(grip.y-1.265)*follow,1.25+(grip.z-1.25)*follow)
   const dx=target.x-ARM_BASE.x,dz=target.z-ARM_BASE.z,dy=target.y-ARM_BASE.y
   const horizontal=Math.hypot(dx,dz),raw=Math.hypot(horizontal,dy),reach=Math.min(L1+L2-.012,Math.max(Math.abs(L1-L2)+.012,raw))
   const phi=Math.atan2(-dy,horizontal)
   const bend=Math.acos(Math.max(-1,Math.min(1,(reach*reach-L1*L1-L2*L2)/(2*L1*L2))))
   const shoulder=phi-Math.atan2(L2*Math.sin(bend),L1+L2*Math.cos(bend))
   loaderRoot.rotation.y=Math.atan2(dx,dz)
   loaderUpper.rotation.x=shoulder
   loaderLower.rotation.x=bend
   wrist.rotation.x=-(shoulder+bend)
   fingers.forEach((finger,i)=>finger.position.x=(i?1:-1)*(.405-.105*close))
  }
 }
}

export function scanBoard(){
 const el=id=>document.getElementById(id)
 let previous=''
 return (sheet,cargo,phase,stock,destination)=>{
  const board=el('scanBoard')
  const loading=phase==='分拣装车',receiving=phase==='备货'&&!stock.release
  board.toggleAttribute('data-active',loading||receiving)
  if(loading||receiving){
   board.dataset.reader=cargo.reader
   board.toggleAttribute('data-truck',loading&&cargo.u>=.47)
   el('scanProgress').value=cargo.reader?cargo.progress:receiving&&cargo.scanned<=cargo.index?0:1
  }
  const key=[sheet.lot,destination,sheet.receipt,phase,cargo.reader,cargo.verified,...stock.bins.map(b=>b.balance),cargo.index,cargo.action,cargo.scanned,cargo.loaded].join('/')
  if(key===previous)return
  previous=key
  const {rows,receipt,delivery,lot}=sheet
  if(loading||receiving){
   const {reader,row,index,verified,loaded,scanned}=cargo
   const gap=stock.bins[index].gap
   const label=loading?(reader==='pickup'?'出库扫码中':reader==='door'?'入车复扫中':
    loaded>index?'复扫通过 · 已装车':'出库通过 · 搬运中'):
    (!gap?cargo.action:reader==='receipt'?'收货扫码中':scanned>index?'扫码通过 · '+cargo.action:'卸货 · 待扫码')
   el('scanStatus').textContent=label
   el('scanItem').textContent=row.food+'　'+(loading?row.qty:gap||row.qty)+' '+row.unit
   el('scanBatch').textContent=[row.code,lot,loading?delivery:receipt].filter(Boolean).join(' · ')
   el('scanRoute').textContent=loading?'配送至 '+destination:gap?'调拨 '+(row.transfer||0)+row.unit+' · 采购 '+(row.buy??gap)+row.unit:'本仓备货'
   const units=new Set(rows.map(r=>r.unit))
   const total=units.size===1?' · '+Number(rows.slice(0,loaded).reduce((sum,r)=>sum+r.qty,0).toFixed(3))+row.unit:''
   el('scanTotals').textContent=loading?'出库已扫 '+verified+'/'+rows.length+'　复扫装车 '+loaded+'/'+rows.length+total:
    '收货已扫 '+scanned+'/'+rows.length+'　订单需求 '+row.qty+row.unit
  }
  el('scanTitle').textContent=({'新订单':'原料仓 · 按单出库','补货':'二号仓 → 原料仓','等线':'等待产线','净菜加工':'净菜加工中','配送':'冷链配送中','模拟送达':'已模拟送达'})[phase]||cargo.action+' · '+cargo.row.food
  el('scanDates').textContent='模拟收货 '+receipt+'　配送 '+delivery
  el('scanLot').textContent=lot+' · 生产日期待核验'
  el('scanCount').textContent='已扫 '+(loading?cargo.verified:cargo.scanned)+'/'+rows.length+'　装车 '+cargo.loaded+'/'+rows.length
  const list=el('scanRows')
  list.replaceChildren()
  rows.forEach((r,i)=>{
   const tr=document.createElement('tr')
   if(i===cargo.index&&['备货','分拣装车'].includes(phase))tr.className='reading'
   const status=i<cargo.loaded?'已装车':loading&&i===cargo.index&&cargo.reader==='door'?'复扫中':i<(loading?cargo.verified:cargo.scanned)?'已扫':i===cargo.index&&(receiving||loading)?'核对中':'待扫'
   ;[r.food,r.qty+r.unit,r.shortage?r.shortage+r.unit:'—',stock.bins[i].balance+r.unit,status].forEach((text,j)=>{
    const td=document.createElement('td')
    td.textContent=text
    if(j===2&&r.shortage)td.className='short'
    tr.append(td)
   })
   list.append(tr)
  })
  const gaps=rows.filter(r=>r.shortage).map(r=>r.food+' '+[r.transfer?'调拨'+r.transfer+r.unit:'',r.buy?'采购'+r.buy+r.unit:''].filter(Boolean).join(' + '))
  el('scanGap').textContent=destination+' · '+(gaps.length?(stock.bins.some(b=>b.remaining)?'待补 · ':'已补齐 · ')+gaps.join('，'):'本仓齐备，无需调车')
 }
}
