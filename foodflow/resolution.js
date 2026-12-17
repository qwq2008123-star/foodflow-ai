export function imageQuality(renderer,light){
 const canvas=renderer.domElement
 const gl=renderer.getContext()
 const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const scale=Math.min(1,limit/3840)
 const long=Math.floor(3840*scale),short=Math.floor(2160*scale)
 light.shadow.mapSize.setScalar(Math.min(limit,4096))
 renderer.shadowMap.needsUpdate=true
 let renderWidth,renderHeight
 function resize(w,h){
  // The lens and pointer coordinates use the CSS aspect, independently of
  // the 4K drawing buffer. Rotate the buffer for a portrait viewport.
  renderWidth=w>=h?long:short
  renderHeight=w>=h?short:long
  if(canvas.width!==renderWidth||canvas.height!==renderHeight)
   renderer.setDrawingBufferSize(renderWidth,renderHeight,1)
  canvas.style.width=w+'px'
  canvas.style.height=h+'px'
 }
 return {resize}
}
