import {canopy} from './canopy.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import skyBytes from './textures/qwantani_morning_puresky_2k.hdr'

export function daylight({kitchen,scene,world,renderer,grid,sun,B,C,put,group,flush,surface}){
 const studio=scene.environment
 const hdr=new HDRLoader().setDataType(T.FloatType).parse(skyBytes.buffer)
 // Preserve the sky range, but let the shadow-casting directional light own the solar disc.
 const pixels=new Uint16Array(hdr.data.length)
 for(let i=0;i<pixels.length;i++)pixels[i]=T.DataUtils.toHalfFloat(Math.min(8,hdr.data[i]))
 const sky=new T.DataTexture(pixels,hdr.width,hdr.height,T.RGBAFormat,T.HalfFloatType)
 sky.mapping=T.EquirectangularReflectionMapping;sky.colorSpace=T.LinearSRGBColorSpace
 sky.minFilter=sky.magFilter=T.LinearFilter;sky.flipY=true;sky.needsUpdate=true
 const haze=new T.Fog(0xcfcec5,35,160)
 const terrain=group(world),inside=group(world)
 let seed=329
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 // Continuous outer roads, verges and tree belts replace the display plinth.
 const floor=(x,z,w,d,y,col)=>B(x,y-.08,z,w,.16,d,col)
 B(0,-.34,0,425,.16,425,0x52633e,0,0,0,surface.grass)
 floor(3,-6,79,56,-.181,0x495056)
 for(let z of [-33.3,20]){
  for(let i=-96;i<96;i+=3)floor(i,z,1.65,.073,-.155,0xb8b3a4)
  B(0,-.25,z,213,.16,5,0xb0bac7,0,0,0,surface.asphalt)
 }
 for(const x of [-33,39]){
  B(x,-.254,0,5.5,.16,195,0xaab5c3,0,0,0,surface.asphalt)
  for(let i=-96;i<96;i+=3)if(Math.abs(i-20)>4&&Math.abs(i+33)>4)floor(x,i,.075,1.56,-.155,0xded5c1)
 }
 for(const k of [-1,1]){
  const z=k<0?-30.35:17.4
  floor(3,z,67,.6,-.047,0x97958c)
  for(let i=-30;i<37;i+=2.2){
   B(i,.53,z,.077,1.2,.077,0x404c54)
   for(let j=0;j<9;j++)B(i+j*.245,.5,z,.019,1,.019,0x3f4c54)
   for(const y of [.15,1.04])B(i+1.1,y,z,2.2,.045,.042,0x37424a)
  }
 }
 for(let j=0;j<4;j++){
  const cross=j>1,side=j%2?1:-1
  for(let i=-30;i<37;i+=9){
   const x=cross?3+side*32.7:i,z=cross?i-3:-6+side*23.35
   C(x,2.48,z,.085,5,0x60676a);C(x,.31,z,.182,.75,0x393f43)
   B(x,5,z,.074,.08,1.6,0x70767b)
   for(const s of [-1,1])B(x,5,z+s*.82,.26,.105,.58,0x383f45)
  }
 }
 // Outer boulevards, raised sidewalks, corner crossings and service lanes.
 for(const z of [-33.3,20]){
  for(const side of [-1,1]){
   for(const [x,w] of [[-66,60],[3,66],[72,60]]){
    floor(x,z+side*2.28,w,.065,-.145,0xe7e3ce)
    B(x,-.15,z+side*3.27,w,.19,1.48,0xbbb8ae,0,0,0,surface.concrete)
    floor(x,z+side*2.56,w,.135,-.024,0xa8a699)
   }
  }
  for(const x of [-33,39])for(const side of [-1,1]){
   for(let i=-5;i<=5;i++)floor(x+side*3.91,z+i*.4,1.24,.19,-.14,0xe8e6d9)
   floor(x+side*4.92,z+side*1.15,.12,2.21,-.14,0xe8e6d9)
  }
 }
 for(const x of [-33,39])for(const s of [-1,1]){
  floor(x+2.51*s,-6.65,.073,47.7,-.14,0xeeeacf)
  B(x+s*3.24,-.15,-6.65,.93,.19,47.7,0xbab9ae,0,0,0,surface.concrete)
 }
 // Service buildings behind the tree belt, with staggered roof equipment.
 for(const z of [-57,46])for(let i=-3;i<=3;i++){
  const x=17*i+3,h=3.8+1.1*Math.cos(i*7+z)
  if(Math.abs(x+33)<11||Math.abs(x-39)<11)continue
  B(x,h/2-.25,z,15,h,13,0xc5c7c3)
  B(x,h-.22,z,15.4,.19,13.4,0x879ca9)
  for(let j=-6;j<=6;j++){
   B(x+j,h-.095,z,.046,.075,13.32,0xb1bcc0)
   B(x+j,h-.98,z-Math.sign(z)*6.51,.92,.72,.04,0x455766)
  }
  for(let j=0;j<3;j++){
   B(x-4+j*4,h+.02,z,2.4,.26,1.22,0xcdcec4)
   for(const k of [-.56,.56])C(x-4+j*4+k,h+.172,z,.87,.05,0x414a51)
  }
 }
 flush(terrain)
 // Connect the back streets and service yards to the outer roads.
 for(const z of [-67,56]){
  B(0,-.28,z,131,.16,5.8,0xc5cbd0,0,0,0,surface.asphalt)
  for(let x=-63;x<=64;x+=3)floor(x,z,1.6,.08,-.175,0xece7dc)
  B(0,-.248,z-Math.sign(z)*11,126,.086,17,0xaaaeb0,0,0,0,surface.concrete)
  for(let x=-61;x<61;x+=2.3){
   if(Math.abs(x+33)<4||Math.abs(x-39)<4)continue
   floor(x,z+Math.sign(z)*5.75,.085,4.45,-.19,0xdbdbcd)
  }
  B(0,-.26,z+Math.sign(z)*6,130,.105,6.4,0xc6cbd0,0,0,0,surface.asphalt)
 }
 flush(terrain)
 const belt=canopy(terrain)
 for(let j=0;j<4;j++){
  const side=j%2?1:-1
  for(let i=-62;i<67;i+=1.28+rnd()*1.1){
   const x=j<2?i:3+side*(46+rnd()*8),z=j<2?-6+side*(32+rnd()*9):i
   const h=2.6+5*rnd()
   if(j<2&&(Math.abs(x+33)<3.8||Math.abs(x-39)<3.8))continue
   if(j>=2&&[-67,-33.3,20,56].some(lane=>Math.abs(z-lane)<3.6))continue
   C(x,h*.29,z,.22,h*.6,0x45382b)
   for(let k=0;k<6;k++){
    const a=k*2.4,r=rnd()*1.45
    const px=x+Math.sin(a)*r,py=h*.61+k*h*.064,pz=z+Math.cos(a)*r
    B(px,py-.21,pz,.16,.48,.15,0x4d4336)
    belt.spray(px,py,pz,.59+rnd()*.27,0x405837,10)
    belt.spray(px,py,pz,1.09+rnd()*.45,[0x577840,0x718841,0x446838,0x699051][Math.floor(h*3)%4],24)
   }
  }
 }
 belt.finish()
 // Layered skyline with recessed window strips, parapets and rooftop plant.
 for(let j=0;j<80;j++){
  const a=j*2.4,r=75+rnd()*68,x=Math.sin(a)*r,z=Math.cos(a)*r
  const n=3+Math.floor(rnd()**2*13),w=6+rnd()*8,d=5+rnd()*6,h=n*1.95
  if(Math.abs(x+33)<3+w/2||Math.abs(x-39)<3+w/2||Math.abs(z+67)<4+d/2||Math.abs(z-56)<4+d/2)continue
  B(x,h/2-.1,z,w,h,d,[0x9b9990,0xa9aba9,0x8e989e,0xb3a79b][j%4])
  B(x,h+.4,z,w*.54,1.1,d*.61,0x94989a)
  for(let k=0;k<n;k++){
   B(x,k*1.95+1.18,z,w+.025,.84,d+.03,0x4a6069)
   B(x,k*1.95+.65,z,w+.37,.091,d+.38,0x9c9e99)
  }
  for(const side of [-1,1]){
   B(x+side*w*.32,h/2,z,w*.113,h+.28,d+.92,0xc3bfb3)
   B(x,h/2,z+side*d*.42,w+.64,h+.23,d*.118,0x999c9e)
  }
  for(let k=-w/2;k<w/2;k+=1.72)B(x+k,h/2,z,.31,h,d+.17,0xa7a7a5)
  for(let k=-d/2;k<d/2;k+=1.75)B(x,h/2,z+k,w+.17,h,.29,0x9e9e9c)
 }
 flush(terrain,true)
 // Ceiling seen by the eye-level factory camera.
 B(0,5.68,0,34,.16,15,0xbac4c8)
 for(let i=-16;i<=16;i+=4){
  B(i,5.5,0,.15,.23,15,0x788185)
  for(const z of [-5,0,5]){
   B(i+1,5.38,z,2.54,.11,.48,0x545d65)
   B(i+1,5.306,z,2.41,.04,.38,0xffffff,0,0,0,lamp)
  }
 }
 for(const k of [-1,1]){
  const x=k*16.94
  B(x,4.71,0,.19,1.93,15,0xa3b1b9)
  for(let j=-7;j<=7;j++)B(x,2,j,.185,4.3,.1,0x8d9ea6)
  B(x,2,-1,.065,3.7,13,0x496678,0,0,0,surface.pane)
  for(const y of [.6,2.6,3.6])B(x,y,0,.19,.13,15,0xafb9bd)
 }
 for(let x=-16;x<=16;x+=2){
  B(x,2.67,7.48,.1,5.48,.11,0x98a6b2)
  B(x,4.65,-7.4,2,1.74,.18,0xb8c4cd)
 }
 for(let y of [2.6,4.2,5.3])B(0,y,7.48,34,.12,.16,0x95a0ad)
 for(let z of [1.5,2,3.4,4,6.4]){
  B(0,5.02,z,33.7,.065,.09,z===4?0xaa3922:0x475666)
  for(let x=-15;x<17;x+=3)B(x,5.32,z,.025,.66,.022,0x26333f)
 }
 flush(inside,true)
 // Sunlight enters through the glazing, interrupted by the service girders.
 for(const child of inside.children)child.castShadow=child.material!==lamp&&child.material!==surface.pane
 function sign(parent,text,x,y,z,w,h,background,ink){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=Math.round(2048*h/w)
  const c=canvas.getContext('2d');c.fillStyle=background;c.fillRect(0,0,canvas.width,canvas.height)
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.font='bold '+Math.round(canvas.height*.66)+'px sans-serif'
  c.fillText(text,1024,canvas.height*.51,1852)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=16
  const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map,roughness:.64}))
  panel.position.set(x,y,z);panel.receiveShadow=true;parent.add(panel)
 }
 sign(terrain,'永润智配   ·   二号仓',-18,4.56,-19.15,7.3,.67,'#164366','#f8ffff')
 for(const [i,x] of [-23,-18,-13].entries())sign(terrain,'0'+(i+1),x,2.65,-19.083,.88,.41,'#204873','#ffffff')
 sign(terrain,'南丰小学  ·  永联校区',3.92,.743,-14.999,5.87,.737,'#5b5b56','#ffe7b6')
 sign(terrain,'职 工 食 堂',29.7,2.125,7.909,3.06,.489,'#283338','#feecc3')
 for(const [i,x] of [-14,-8.5,0,7.3,13.5].entries())sign(inside,['原料仓','净菜区','热厨区','蒸煮区','包装线'][i],x,4.41,-6.95,2.1,.55,'#134555','#ffffff')
 let last=''
 function set(mode){
  if(last===mode)return
  last=mode
  const outdoor=!!mode
  inside.visible=mode==='line'
  terrain.visible=outdoor;grid.visible=!outdoor
  scene.background=outdoor?sky:null
  scene.backgroundIntensity=1.55
  scene.environment=inside.visible?kitchen:outdoor?sky:studio
  scene.environmentIntensity=inside.visible?.58:mode==='air'?.86:outdoor?.68:.31
  haze.color.setHex(mode==='air'?0xaec8dc:0xbfced9)
  haze.near=mode==='air'?105:14;haze.far=mode==='air'?220:122
  scene.fog=outdoor?haze:null
  renderer.toneMapping=outdoor?T.ACESFilmicToneMapping:T.NoToneMapping
  renderer.toneMappingExposure=inside.visible?.9:mode==='air'?.905:outdoor?.91:1
  sun.intensity=inside.visible?4.65:mode==='air'?3.72:outdoor?4.38:2.36
  sun.color.setHex(inside.visible?0xffeee0:mode==='air'?0xffeed8:outdoor?0xffe5c4:0xffe6c4)
  renderer.shadowMap.needsUpdate=true
 }
 return set
}
const lamp=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false})
