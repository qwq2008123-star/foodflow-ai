import {finishes} from './finishes.js'
import roadUrl from './textures/road.jpg'
import roadNormal from './textures/road-normal.jpg'
import cementUrl from './textures/cement.jpg'
import * as T from 'three'

// Tileable aggregate, brushed paving and safety markings. Generated once, no network assets.
export function campusMaterials(){
 let seed=4387
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 function surface(base,contrast){
  const canvas=document.createElement('canvas')
  const n=512
  canvas.width=canvas.height=n
  const c=canvas.getContext('2d'),img=c.createImageData(n,n)
  for(let i=0;i<img.data.length;i+=4){
   img.data.fill(base+contrast*(rnd()+rnd()-1),i,i+3);img.data[i+3]=255
  }
  c.putImageData(img,0,0)
  for(let i=0;i<650;i++){
   const x=rnd()*n,y=rnd()*n,r=1+rnd()**3*60
   const g=c.createRadialGradient(x,y,0,x,y,r)
   g.addColorStop(0,rnd()>.5?'#ffffff12':'#00000012');g.addColorStop(1,'#88888800')
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
  }
  const map=new T.CanvasTexture(canvas)
  map.wrapS=map.wrapT=T.RepeatWrapping;map.anisotropy=4
  return map
 }
 const load=(url,color=true)=>{
  const t=new T.TextureLoader().load(url)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
  if(color)t.colorSpace=T.SRGBColorSpace
  return t
 }
 const grain=load(roadUrl),slabs=load(cementUrl),grass=surface(218,129)
 function horizontal(map,scale,roughness,color=0xffffff){
  const mat=new T.MeshStandardMaterial({map,roughness,color})
  if(map===grain){mat.normalMap=load(roadNormal,false);mat.normalScale.set(.45,.45)}
  mat.onBeforeCompile=shader=>{
   shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
    vec4 pavement=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     pavement=instanceMatrix*pavement;
    #endif
    vMapUv=(modelMatrix*pavement).xz/${scale.toFixed(2)};
    #ifdef USE_NORMALMAP
     vNormalMapUv=vMapUv;
    #endif
    #include <project_vertex>
   `)
  }
  mat.customProgramCacheKey=()=>String(scale)
  return mat
 }
 const basin=new T.MeshStandardMaterial({color:0x195470,metalness:.44,roughness:.22})
 const wave={value:0}
 basin.onBeforeCompile=shader=>{
  shader.uniforms.waterTime=wave
  shader.fragmentShader='uniform float waterTime;\n'+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
   vec2 p=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xz;
   float ripples=sin(p.y*27.+sin(p.x*5.+waterTime)+waterTime*1.3)+.6*cos(p.x*12.-p.y*17.+waterTime);
   normal=normalize(normal+vec3(.055*sin(p.x*9.+p.y*5.+waterTime),.14*ripples,0.));
  `)
 }
 const shopGlass=new T.MeshPhysicalMaterial({transparent:true,opacity:.405,depthWrite:false,roughness:.093,metalness:.39,side:T.DoubleSide})
 const pane=new T.MeshStandardMaterial({metalness:.79,roughness:.066})
 pane.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 p=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).xyz;
   float top=fract((p.y-.27)/1.62);
   float room=fract(sin(dot(floor((p+vec3(.38,0.,.33))*vec3(.55,.618,.57)),vec3(14.32,5.93,2.46)))*831.1);
   float blinds=smoothstep(.74,.82,room+top*.4)*(.6+.4*smoothstep(.11,.22,fract(p.y*26.)));
   outgoingLight=outgoingLight*(.45+.65*top)+vec3(.067,.059,.052)*blinds;
   outgoingLight+=smoothstep(.935,.96,room)*vec3(.26,.18,.08)*(.25+top);
   #include <opaque_fragment>
  `)
 }
 return {...finishes(load),shopGlass,asphalt:horizontal(grain,5,.84,0xd6e2ec),concrete:horizontal(slabs,6,.83),grass:horizontal(grass,2.05,1,0xfafff9),track:horizontal(grass,2.21,.94,0xe3dbd7),pane,basin,wave}
}

// Soft baked contact shadows at ground level, combined into one transparent draw.
export function contacts(parent){
 const c=document.createElement('canvas')
 c.width=2048;c.height=1536
 const g=c.getContext('2d')
 g.scale(c.width/68,c.height/48);g.translate(31,30)
 function shadow(x,z,w,d,alpha=.6){
  g.save();g.translate(x,z);g.scale(w/2,d/2)
  const f=g.createRadialGradient(0,0,0,0,0,1)
  f.addColorStop(0,'rgba(4,14,26,'+alpha+')');f.addColorStop(.55,'rgba(4,14,26,'+alpha*.55+')');f.addColorStop(1,'rgba(4,14,26,0)')
  g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
 }
 for(const [x,z,w,d] of [[-18,-23.5,15,8],[9,-24,16,6],[29.7,3,6,7],[0,0,34,15]]){
  for(let i=-w/2;i<=w/2;i+=1)for(const k of [-1,1])shadow(x+i,z+k*d/2,4.6,3.4,.44)
  for(let i=-d/2;i<=d/2;i++)for(const k of [-1,1])shadow(x+k*w/2,z+i,3.6,4,.38)
 }
 const tex=new T.CanvasTexture(c)
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})
 const plane=new T.Mesh(new T.PlaneGeometry(68,48),mat)
 plane.rotation.x=-Math.PI/2;plane.position.set(3,.022,-6);parent.add(plane)
 return shadow
}
