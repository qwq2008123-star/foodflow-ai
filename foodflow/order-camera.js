import {icon} from './intake-ui.js'

export function openOrderCamera({hub,inspect,recognize,apply,hasOrder,live=false}){
 const dialog=document.createElement('dialog')
 dialog.id='orderCamera'
 dialog.setAttribute('aria-labelledby','cameraTitle')
 dialog.innerHTML=`<div class="camHead"><h2 id="cameraTitle">${icon('camera')} ${live?'实时识别采购单':'拍照识别采购单'}</h2><select hidden id="camChoice" aria-label="切换摄像头"></select><button id="camClose" aria-label="关闭摄像头">×</button></div>
 <div class="camFrame"><video autoplay muted playsinline></video><canvas hidden></canvas><div class="camGuide"></div></div>
 <p id="camStatus" role="status">请允许使用摄像头，将整张订单放入画面。</p>
 <textarea hidden id="camText" aria-label="核对识别文字" rows="5"></textarea>
 <div class="camActions"><button id="camUpload">选择图片</button><button id="retryCam" hidden>重新拍摄</button><button id="captureOrder" class="primary" disabled>拍照识别</button><button id="usePhoto" class="primary" hidden>使用识别结果</button></div>
 <small>${live?'本机检测到订单后才发送单帧到云端识别，不录音、不上传视频。识别结果仅生成草稿':'点击拍照识别会将当前照片发送至云端，不上传视频。确认后生成草稿'}${hasOrder?'，将替换当前输入和草稿':''}。</small>`
 document.body.append(dialog)
 const el=s=>dialog.querySelector(s)
 const video=el('video'),canvas=el('canvas'),status=el('#camStatus'),snap=el('#captureOrder'),retry=el('#retryCam'),accept=el('#usePhoto'),text=el('#camText')
 const choice=el('#camChoice')
 let stream,shot,result,timer,version=0,attempts=0
 choice.onchange=()=>start(choice.value)
 async function devices(source){
  const list=(await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='videoinput'&&d.deviceId)
  if(stream!==source||list.length<2)return
  choice.replaceChildren(...list.map((d,i)=>new Option(d.label||'摄像头 '+(i+1),d.deviceId)))
  choice.value=source.getVideoTracks()[0].getSettings().deviceId||''
  choice.hidden=false
 }
 function stop(){
  clearInterval(timer);dialog.classList.remove("scanning")
  stream?.getTracks().forEach(t=>t.stop())
  stream=null;video.srcObject=null
 }
 function cleanup(){
  version++;stop()
  hub.removeEventListener('close',close)
  window.removeEventListener('pagehide',close)
  document.removeEventListener('visibilitychange',hide)
  dialog.remove()
 }
 function close(){stop();dialog.close()}
 function hide(){if(document.hidden&&(stream||live))close()}
 hub.addEventListener('close',close)
 window.addEventListener('pagehide',close)
 document.addEventListener('visibilitychange',hide)
 dialog.onclose=cleanup
 el('#camClose').onclick=close
 el('#camUpload').onclick=()=>{close();document.getElementById('file')?.click()}
 function failed(msg){
  version++;
  stop();status.textContent=msg;snap.hidden=true;retry.hidden=false
 }
 async function start(device=choice.value){
  attempts=0
  const token=++version
  stop();shot=null;video.hidden=false;canvas.hidden=retry.hidden=accept.hidden=text.hidden=true
  snap.hidden=live;snap.disabled=true
  status.textContent='正在打开摄像头，请允许浏览器访问。'
  if(!navigator.mediaDevices?.getUserMedia)return failed('当前浏览器无法使用摄像头，请在本机服务中用 Chrome 打开，或选择图片。')
  try{
   const source=await navigator.mediaDevices.getUserMedia({audio:false,video:{...(device?{deviceId:{exact:device}}:{facingMode:{ideal:'environment'}}),width:{ideal:2560},height:{ideal:1920}}})
   if(!dialog.open||token!==version||document.hidden){source.getTracks().forEach(t=>t.stop());if(dialog.open&&document.hidden)close();return}
   stream=source;video.srcObject=source
   source.getVideoTracks()[0].onended=()=>{if(stream===source)failed('摄像头已断开，请重新连接后重试。')}
   await video.play()
   if(token!==version||stream!==source)return
   status.textContent='将订单放平，确保四角完整、文字清晰，再点击拍照识别。'
   snap.disabled=false
   devices(source).catch(()=>{})
   if(live)watch()
  }catch(e){
   if(dialog.open&&token===version)failed(({NotAllowedError:'未获得摄像头权限。请在浏览器网站设置中允许使用摄像头，或选择图片。',NotFoundError:'没有检测到摄像头，可改为选择图片。',NotReadableError:'摄像头可能正在被其他应用使用，请关闭占用后重试。'})[e.name]||'无法打开摄像头，请重试或选择图片。')
  }
 }
 // Probe locally in sequence. Never send the next frame in place of a checked one.
 function watch(message='请将订单对准镜头，保持文字清晰。'){
  const token=version
  retry.textContent='重新扫描'
  dialog.classList.add('scanning')
  status.textContent=message
  const w=128,h=96,probe=document.createElement('canvas')
  probe.width=w;probe.height=h
  const ctx=probe.getContext('2d',{willReadFrequently:true})
  let prev,steady=0
  timer=setInterval(()=>{
   if(!dialog.open||document.hidden||!stream||!hub.open)return close()
   if(video.readyState<2||!video.videoWidth||token!==version)return
   ctx.drawImage(video,0,0,w,h)
   const pixels=ctx.getImageData(0,0,w,h).data
   let change=0
   if(prev)for(let i=1;i<pixels.length;i+=4)change+=Number(Math.abs(pixels[i]-prev[i])>42)
   steady=prev&&change/(w*h)<.018?steady+1:0
   prev=pixels
   if(steady>=4){
    clearInterval(timer)
    capture()
   }
  },220)
 }
 snap.onclick=capture
 async function capture(){
  if(!video.videoWidth||!video.videoHeight)return failed('尚未取得画面，请重新拍摄。')
  const token=version
  snap.disabled=true
  try{
   canvas.width=video.videoWidth;canvas.height=video.videoHeight
   canvas.getContext('2d').drawImage(video,0,0)
   if(!live){stop();video.hidden=true;canvas.hidden=false;snap.hidden=true}
   status.textContent=live?'本机正在检查订单文字…':'正在云端识别订单和商品…'
   shot=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.94))
   if(!dialog.open||token!==version)return
   if(!shot||shot.size>8e6)throw Error('照片过大或未能生成，请重新拍摄。')
   let local
   if(live){
    local=await inspect(shot)
    if(!dialog.open||token!==version||!stream||document.hidden)return
    if(local.hint)return watch(local.hint)
    attempts++
    status.textContent='已检测到订单，正在云端识别商品…'
    dialog.classList.remove('scanning')
   }
   try{
    result=await recognize(shot)
    if(live&&(!result.text?.trim()||!result.rows?.length))throw Error('未读到有效订单')
   }catch(err){
    if(!live)throw err
    if(!dialog.open||token!==version||!stream)return
    if(local.rows?.length){
     result={...local,warning:'云端识别未完成，以下为本机识别，请逐项核对。'+(local.warning||'')}
    }else if(attempts<2)return watch('未读清商品，请调整距离，正在自动重试…')
    else return failed('两次未读清订单，请调整角度后重新扫描或选择图片。')
   }
   if(!dialog.open||token!==version)return
   if(live){if(!stream)return;stop();video.hidden=true;canvas.hidden=false}
   text.value=result.text.trim()
   if(live&&!hasOrder&&hub.open){close();apply(shot,text.value,result);return}
   status.textContent=text.value?'请对照照片核对文字，可直接修正后使用。':'未读到文字，请重新拍摄或在下方补充。'
   text.hidden=accept.hidden=retry.hidden=false
   accept.disabled=!text.value
  }catch(e){if(dialog.open&&token===version)failed(e.message||'云端识别失败，请重新拍摄。')}
 }
 text.oninput=()=>accept.disabled=!text.value.trim()
 accept.onclick=()=>{if(hub.open&&shot&&text.value.trim()){close();apply(shot,text.value.trim(),result)}}
 retry.onclick=()=>start()
 dialog.showModal();start()
}
