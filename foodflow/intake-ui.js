const paths={
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 order:'M7 3h10v4H7z M6 5H4v16h16V5h-2 M8 11h8 M8 16h5',
 edit:'M14 5l5 5 M4 20l5-1L21 7l-5-5L5 14z M14 20h7',
 check:'M4 6h2l2-3 M11 5h10 M3 12l2 2 4-5 M11 12h10 M3 19l2 2 4-5 M11 19h10',
 mic:'M9 5a3 3 0 016 0v7a3 3 0 01-6 0z M5 11a7 7 0 0014 0 M12 18v4',
 upload:'M12 15V3m-5 5 5-5 5 5 M4 15v5h16v-5',
 ai:'M10 4q0 8 8 8-8 0-8 9 0-9-8-9 8 0 8-8z M19 2v6m-3-3h6',
 remove:'M3 6h18 M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7 M14 10v7',
 arrow:'M4 12h16m-6-6 6 6-6 6',
 box:'M12 2l10 5v10l-10 5-10-5V7z M2 7l10 5 10-5 M12 12v10 M7 5l10 5'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'
export function intakeTop({esc,btn,clients,activeClient,text,picture,instruction,exampleEdit,history,warning,draft}){
 const diff=history.flatMap(h=>h.split('｜　').at(-1).split('，')).map(t=>'<span>'+esc(t)+'</span>').join('')
 return `<div class="intakeGrid">
 <div class="entryPane">
 <div class="paneTop"><b>${icon('order')}原始订单</b>${btn('cameraOrder',icon('camera')+'拍照识别')}${btn('schoolDemo','学校示例')}${btn('sample','混合示例')}</div>
 <input type="file" id="file" accept=".xlsx,.png,.jpg,.jpeg" hidden>
 <div class="paper">${picture?'<a href="'+picture+'" target="_blank" rel="noopener"><img class="orderPic" src="'+picture+'" alt="查看原始采购单"></a>':''}
 <textarea id="source" aria-label="原始订单" placeholder="粘贴客户消息，或上传采购单图片、Excel 文件">${esc(text)}</textarea></div>
 <div class="paneTools">${btn('upload',icon('upload')+'图片 / Excel')}${btn('talk',icon('mic')+'语音录单')}<i></i>${btn('deep',icon('ai')+'智能识别',true)}</div>
 </div>
 <div class="entryPane">
 <div class="paneTop"><b>${icon('edit')}补充改单</b><select id="client" aria-label="选择改单客户"><option value="">选择客户</option>${clients.map(n=>'<option '+(n===activeClient?'selected':'')+'>'+esc(n)+'</option>').join('')}</select></div>
 <div class="paper correction"><textarea id="amend" aria-label="修改要求" placeholder="${exampleEdit}">${esc(instruction)}</textarea>
 <div id="diff">${diff||'可修改送达时间、商品规格和数量，多条要求用逗号隔开。'}</div></div>
 <div class="paneTools">${btn('voiceEdit',icon('mic')+'语音改单')}${btn('fillEdit','示例指令')}<i></i>${btn('applyEdit','应用到草稿'+icon('arrow'))}</div>
 </div></div>
 <div class="privacy">空白时点击「智能识别」打开摄像头，画面稳定后自动发送一帧到云端。输入文字、上传文件或改单时，相关内容会发送至云端。语音由浏览器转写。</div>
 <div class="reviewHead"><b>${icon('check')}商品核对</b><span>${draft.length} 项</span><p id="msg" role="status" class="warnText">${esc(warning)}</p></div>`
}
