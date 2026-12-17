import * as T from 'three'

// A static, local environment capture for glazing. Keep moving vehicles out
// of the probe so a reflection never leaves a parked duplicate on the road.
export function exteriorLens(renderer,scene,town,truckGlass){
 const probes={
  dock:[-20.4,2.12,-16.95],school:[8.6,2.6,-18.69],
  canteen:[29.65,2.38,8.12],field:[19.4,2.07,-21.99]
 }
 const glass=[town.surface.pane,town.surface.shopGlass,truckGlass]
 const reflections=new Map()
 function probe(name){
  const position=probes[name]
  if(position&&!reflections.has(name)){
   const target=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType})
   const camera=new T.CubeCamera(.19,180,target)
   camera.position.set(...position)
   const hidden=[...town.cars,town.guidance]
   const restore=hidden.map(o=>o.visible)
   hidden.forEach(o=>o.visible=false)
   try{
    camera.update(renderer,scene)
    reflections.set(name,target.texture)
   }finally{hidden.forEach((o,i)=>o.visible=restore[i])}
  }
  for(const m of glass){
   const map=reflections.get(name)||null
   if(m.envMap!==map){
    m.envMap=map
    m.envMapIntensity=name==='canteen' ? .75 : 1.08
    m.needsUpdate=true
   }
  }
 }
 // One full-screen pass. Opposite depth samples cancel the slope of a flat
 // surface, retaining contact shadows where different surfaces meet.
 const quadScene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1)
 const size=new T.Vector2()
 const uniforms={
  frame:{value:new T.Vector4(1,1,0,0)},source:{value:null},depth:{value:null},pixel:{value:new T.Vector2()},
  aerial:{value:0},inside:{value:0},near:{value:0},far:{value:0},focal:{value:1},defocus:{value:new T.Vector3()}
 }
 const mat=new T.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 screen;
   void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 screen;
   uniform sampler2D source,depth;
   uniform vec4 frame;
   uniform float near,far,focal,aerial,inside;
   uniform vec2 pixel;
   uniform vec3 defocus;
   float hash12(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float dist(vec2 p){
    float z=texture2D(depth,p).r;
    return near*far/(far-z*(far-near));
   }
   float slope(float z,vec2 offset,float radius){
    float delta=z-dist(screen+offset);
    return delta*inversesqrt(radius*radius+delta*delta)*(1.-smoothstep(.13,.68,abs(delta)));
   }
   void main(){
    float z=dist(screen);
    vec3 col=texture2D(source,screen).rgb;
    // Long-lens background separation. Only distance beyond the focus range
    // rolls off; the subject stays razor sharp. A 13-tap golden-angle disc
    // avoids polygonal bokeh and costs nothing in the aerial overview.
    float soft=smoothstep(defocus.x,defocus.y,z)*defocus.z;
    if(soft>.04){
     vec3 gather=col;
     for(int i=0;i<12;i++){
      float fi=float(i)+.5;
      float a=fi*2.39996323;
      float r=sqrt(fi/12.)*soft;
      gather+=texture2D(source,screen+vec2(cos(a),sin(a))*r*pixel).rgb;
     }
     col=gather/13.;
    }
    if(z<120.){
     float occ=0.;
     vec2 dir=vec2(.92388,.38268);
     for(int i=0;i<8;i++){
      float r=min((.023+.047*float(i))*(1.+aerial)*focal/z,38.);
      vec2 v=dir*pixel*r;
      float radius=r*z/focal;
      occ+=max(0.,slope(z,v,radius)+slope(z,-v,radius)-.064);
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
     }
     col*=1.-min(.74,occ*.145)*(1.-smoothstep(77.,120.,z));
    }
    // Bounded local contrast helps retain thin railings without edge halos.
    vec3 a=texture2D(source,screen+vec2(pixel.x,0.)).rgb;
    vec3 b=texture2D(source,screen-vec2(pixel.x,0.)).rgb;
    vec3 c=texture2D(source,screen+vec2(0.,pixel.y)).rgb;
    vec3 d0=texture2D(source,screen-vec2(0.,pixel.y)).rgb;
    vec3 delta=texture2D(source,screen).rgb-.25*(a+b+c+d0);
    col+=clamp((.19+.13*aerial)*delta,-.068*col,.068*col);
    // Photographic colour response: tame the saturated CG primaries, then let
    // the filmic curve roll off highlights before grading the developed image.
    float lum=dot(col,vec3(.2126,.7152,.0722));
    col=mix(vec3(lum),col,mix(mix(.94,.955,inside),.82,aerial));
    col=pow(max(vec3(0.),col),vec3(1.035))*1.012;
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    // Grade in display-linear light after the camera response. This behaves
    // like a photographic film stock rather than a translucent colour overlay:
    // cool open shadows, warm sunlit highlights, a soft shoulder and gentle
    // toe separation. Interior scenes get a clean neutral-warm daylight look.
    vec3 shot=max(gl_FragColor.rgb,0.);
    float key=dot(shot,vec3(.2126,.7152,.0722));
    float hi=smoothstep(.12,.82,key);
    vec3 shadowTint=mix(vec3(.955,.985,1.025),vec3(.982,.994,1.012),inside);
    vec3 lightTint=mix(vec3(1.038,1.012,.966),vec3(1.022,1.012,.986),inside);
    shot*=mix(shadowTint,lightTint,hi);
    // Shoulder compression keeps bright white cladding and steel detailed.
    shot=shot/(1.+max(shot-.84,0.)*.48);
    // Film-like S contrast with a restrained lift to avoid crushed blacks.
    float curve=mix(.245,.19,inside)*(1.-.32*aerial);
    vec3 s=shot*shot*(3.-2.*shot);
    shot=mix(shot,s,curve);
    shot=shot*.986+.004;
    float gradedLum=dot(shot,vec3(.2126,.7152,.0722));
    shot=mix(vec3(gradedLum),shot,mix(mix(.985,.96,inside),.935,aerial));
    // Natural lens falloff (much gentler than a graphic vignette).
    vec2 d=screen*frame.xy+frame.zw-.5;
    shot*=1.025-.145*dot(d,d);
    // Very fine, fixed sensor grain; it breaks flat procedural surfaces without
    // animating over time or turning into visible speckle in 4K stills.
    float grain=hash12(floor(screen/frame.xy*vec2(3840.,2160.)))-.5;
    shot+=grain*(.010+.003*aerial)*(1.-.45*smoothstep(.25,.95,gradedLum));
    gl_FragColor.rgb=clamp(shot,0.,1.);
    #include <colorspace_fragment>
   }`
 })
 quadScene.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
 let buffer,previous=''
 const enhanced=renderer.extensions.has('EXT_color_buffer_float')&&renderer.capabilities.maxSamples>=2
 return function draw(name,lens){
  if(name!==previous){probe(name);previous=name}
  renderer.getDrawingBufferSize(size)
  if(!enhanced||!name){
   renderer.render(scene,lens)
   return
  }
  if(!buffer){
   buffer=new T.WebGLRenderTarget(size.x,size.y,{
    type:T.HalfFloatType,samples:Math.min(2,renderer.capabilities.maxSamples),depthTexture:new T.DepthTexture(size.x,size.y)
   })
   uniforms.source.value=buffer.texture
   uniforms.depth.value=buffer.depthTexture
  }
  buffer.setSize(size.x,size.y)
  const v=lens.view
  if(v?.enabled)uniforms.frame.value.set(v.width/v.fullWidth,v.height/v.fullHeight,v.offsetX/v.fullWidth,1-(v.offsetY+v.height)/v.fullHeight)
  else uniforms.frame.value.set(1,1,0,0)
  uniforms.pixel.value.set(1/size.x,1/size.y)
  uniforms.focal.value=size.y*.5*lens.projectionMatrix.elements[5]
  uniforms.aerial.value=name==='air'?1:0
  uniforms.inside.value=name==='line'?1:0
  uniforms.near.value=lens.near
  uniforms.far.value=lens.far
  // Modes measured in metres from the lens: where background defocus begins,
  // where it reaches full strength, and the maximum blur radius in 4K pixels.
  const depthOfField={dock:[17.5,48,9],school:[21,58,7.5],yard:[32,112,10],canteen:[21,58,8],field:[17,48,7.5],load:[13,44,6.5],unload:[13,44,6.5],line:[7.1,15,2.1]}[name]
  uniforms.defocus.value.set(...(depthOfField||[0,1,0]))
  renderer.setRenderTarget(buffer)
  renderer.render(scene,lens)
  renderer.setRenderTarget(null)
  renderer.render(quadScene,cam)
 }
}
