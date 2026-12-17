import * as T from 'three'

// Local radiance field for the stainless line. Dimensions are metres, relative
// to the middle arm. Separate from the sky used for the outdoor glass.
export function kitchenLight(pm){
 const room=new T.Scene()
 room.background=new T.Color(.11,.13,.15)
 const geo=new T.BoxGeometry(),materials=new Map()
 function panel(x,y,z,w,h,d,level,tint=0xf4faff){
  const id=level+':'+tint
  if(!materials.has(id))materials.set(id,new T.MeshBasicMaterial({color:new T.Color(tint).multiplyScalar(level)}))
  const mesh=new T.Mesh(geo,materials.get(id))
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);room.add(mesh)
 }
 panel(0,4.18,-2,45,.1,18,.52)
 panel(0,-1.58,-2,45,.1,18,.18,0xa2a6a1)
 for(const z of [-9,5]){
  panel(0,1,z,42,7,.1,.47)
  for(let i=-16;i<=17;i+=2){
   if(z===5)panel(i,.78,4.84,1.84,3.42,.08,3.7,0xfff1d9)
   else panel(i,.64,-8.84,1.78,1.67,.08,.065)
   panel(i,-.81,z*.82,1.86,1.15,.07,.16)
  }
 }
 for(let x=-16;x<=16;x+=4)for(const z of [-7,-2.1,2.7]){
  panel(x,3.67,z,2.65,.08,.47,19)
  panel(x+.1,3.93,z-.7,3.99,.12,.18,.045)
 }
 // Diffuse return, dark belt, and alternating panels on the process side.
 for(let i=-8;i<=8;i++){
  panel(i*1.54,-.46,-3,1.48,1.95,.8,i%3===0?.045:.38)
  panel(i*1.54,1.25,-3,.72,1.36,.38,i%2===0?.95:.16)
  panel(i*1.54,-1,1.65,1.48,.99,.42,i%2===0?.1:.28)
 }
 const target=pm.fromScene(room,.015,.1,60)
 geo.dispose()
 for(const m of materials.values())m.dispose()
 return target.texture
}

// Mip-filtered grain in object space. The brushing follows each moving joint
// and remains continuous across 4K export tiles.
export function shopMaterials(){
 const size=512,bytes=new Uint8Array(size*size*4)
 let seed=8763
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)-.5
 for(let y=0;y<size;y++){
  const stripe=rand()
  let groove=0
  for(let x=0;x<size;x++){
   const i=(x+y*size)*4
   groove=.91*groove+.09*rand()
   bytes[i]=128+stripe*93+rand()*72+groove*120
   bytes[i+1]=128+rand()*138
   bytes[i+2]=128+rand()*174
   bytes[i+3]=255
  }
 }
 const grain=new T.DataTexture(bytes,size,size)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.magFilter=T.LinearFilter;grain.minFilter=T.LinearMipmapLinearFilter
 grain.generateMipmaps=true;grain.anisotropy=4;grain.needsUpdate=true
 function finish(kind,m,r){
  const mat=new T.MeshStandardMaterial({metalness:m,roughness:r})
  mat.customProgramCacheKey=()=>kind
  mat.onBeforeCompile=s=>{
   s.uniforms.grainMap={value:grain}
   s.vertexShader='varying vec3 vStock; varying vec3 vFace;\n'+s.vertexShader.replace('#include <project_vertex>',`
    vStock=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vFace=normal;
    #include <project_vertex>`)
   s.fragmentShader='varying vec3 vStock; varying vec3 vFace; uniform sampler2D grainMap;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec3 weights=abs(vFace);
    vec2 p=weights.y>.72?vStock.xz:weights.x>.72?vStock.zy:vStock.xy;
    vec3 grit=texture2D(grainMap,p*vec2(1.1,2.2)).rgb-.5;
    float satin=texture2D(grainMap,p*vec2(.42,.68)).r-.5;
    roughnessFactor=clamp(roughnessFactor+grit.r*.21+satin*.13,.14,.96);
    diffuseColor.rgb*=1.+grit.g*.14+satin*.12;
   `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 axis=abs(normal.y)<.86?vec3(0.,1.,0.):vec3(1.,0.,0.);
    vec3 tangentB=normalize(cross(axis,normal));
    normal=normalize(normal+tangentB*grit.g*.03+cross(normal,tangentB)*(grit.r*.064+satin*.046));
   `)
  }
  return mat
 }
 return {steel:finish('inox',.83,.285),coat:finish('powder',.19,.32),rubber:finish('belt',.07,.62),floor:finish('epoxy',.14,.39)}
}

// Reusable small-print panels. Draw once, all stations share the same maps.
export function machinePanels(){
 function face(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h;draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return new T.MeshStandardMaterial({map:t,roughness:.37,metalness:.1})
 }
 const screen=face(512,336,c=>{
  c.fillStyle='#102127';c.fillRect(0,0,512,336)
  c.fillStyle='#225b67';c.fillRect(0,0,512,51)
  c.font='bold 25px sans-serif';c.fillStyle='#e4ffff';c.fillText('FF  /  PACKING    自动包装',15,34)
  c.fillStyle='#56e4ca'
  for(let i=0;i<4;i++){
   c.fillRect(15+i*123,285,111,32)
   c.fillRect(25+i*121,74,18,18)
  }
  c.strokeStyle='#395257';c.lineWidth=2
  for(let i=0;i<8;i++)c.strokeRect(16,118,480,20*i)
  c.strokeStyle='#58dace';c.lineWidth=5;c.beginPath()
  for(let i=0;i<480;i++)c.lineTo(16+i,191+Math.sin(i*.052)*29+Math.sin(i*.124)*7)
  c.stroke()
 })
 screen.emissiveMap=screen.map;screen.emissive.setScalar(.72)
 const plate=face(512,230,c=>{
  c.fillStyle='#cfd2ce';c.fillRect(0,0,512,230);c.fillStyle='#1a2628'
  c.fillRect(0,0,512,60);c.fillStyle='#eee';c.font='bold 37px sans-serif';c.fillText('FOODMEMORY    F / 06',15,45)
  c.fillStyle='#242a28';c.font='27px monospace'
  c.fillText('AUTOMATIC TRAY SEALER',15,98);c.fillText('SERIES   FM-304     LINE A',15,137)
  for(let i=0;i<77;i++)c.fillRect(20+i*6,156,1+(i*7%5),52)
 })
 const caution=face(256,256,c=>{
  c.fillStyle='#161d21';c.beginPath();c.moveTo(127,4);c.lineTo(253,237);c.lineTo(3,237);c.closePath();c.fill()
  c.fillStyle='#fec928';c.beginPath();c.moveTo(127,30);c.lineTo(232,223);c.lineTo(24,223);c.closePath();c.fill()
  c.fillStyle='#1a1c20';c.font='bold 158px sans-serif';c.fillText('!',101,205)
 })
 return {screen,plate,caution}
}

// Elliptical sections follow the shoulders, waist and limbs. The light
// corrugation is fixed to the cloth, rather than to the camera or screen.
function tailoring(sections,creases=.015,pleats=9){
 const geo=new T.BufferGeometry(),v=[],uv=[],idx=[],sides=36
 sections.forEach(([y,w,d,z=0],j)=>{
  for(let i=0;i<sides;i++){
   const a=2*Math.PI*i/sides
   const fold=1+creases*(Math.cos(a*pleats+y*4)+.5*Math.sin(13*a-y*15)+.33*Math.sin(6*a+y*10))
   v.push(w*Math.sin(a)*fold,y,z+d*Math.cos(a)*fold)
   uv.push(i/sides,j/(sections.length-1))
   const b=j*sides+i,c=j*sides+(i+1)%sides
   if(j)idx.push(b-sides,c-sides,b,b,c-sides,c)
  }
 })
 geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx);geo.computeVertexNormals()
 return geo
}
export function uniforms(){
 return {
  suit:tailoring([[.652,0,0],[.663,.246,.16],[.677,.249,.158],[.69,.243,.156],[.81,.23,.142],[.84,.225,.146],[.875,.211,.132],[.92,.213,.138],[1,.204,.136],[1.084,.228,.153],[1.19,.243,.148],[1.24,.249,.144],[1.283,.22,.126],[1.322,.115,.094],[1.38,.093,.086],[1.384,0,0]],.028),
  head:tailoring([[1.366,0,0,.032],[1.392,.07,.086,.043],[1.46,.108,.121,.014],[1.54,.122,.122,.012],[1.61,.118,.126],[1.673,.092,.088],[1.7,0,0]],0),
  cover:tailoring([[1.339,0,0,-.052],[1.38,.112,.092,-.069],[1.49,.141,.103,-.05],[1.543,.14,.126,-.012],[1.563,.138,.143],[1.574,.145,.148],[1.587,.147,.15],[1.62,.159,.161,-.009],[1.663,.159,.173,-.021],[1.71,.139,.157,-.022],[1.734,.092,.096,-.02],[1.746,0,0]],.038,17),
  leg:tailoring([[-.602,0,0],[-.584,.074,.078],[-.54,.083,.09],[-.515,.077,.082],[-.48,.092,.092],[-.403,.09,.098],[-.35,.084,.087,.017],[-.331,.093,.10,.018],[-.284,.088,.113,.02],[-.18,.105,.129,.005],[-.05,.119,.133],[.04,.11,.105],[.064,0,0]],.026),
  sleeve:tailoring([[-.337,0,0],[-.322,.082,.081],[-.295,.079,.091],[-.278,.093,.097],[-.25,.082,.086],[-.095,.095,.101],[.002,.093,.106],[.047,.071,.083],[.068,0,0]],.035),
  cuff:tailoring([[-.253,.042,.044],[-.24,.052,.054],[-.213,.064,.066],[-.18,.059,.062],[-.157,.074,.072],[-.062,.081,.084],[-.04,.089,.092],[0,.077,.077],[.023,0,0]],.034)
 }
}

// Individual grains, greens, carrots and glazed chicken pieces in a pressed tray.
export function fillTray({R,B,put,S}){
 let seed=5461
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const grain=new T.SphereGeometry(.5,6,4)
 const lump=new T.DodecahedronGeometry(.5,0)
 const rice=0xe8dfc6
 R(0,0,0,.595,.091,.84,0xe2ddd2)
 R(0,.039,0,.627,.022,.872,0xf3eee0)
 R(0,.053,-.169,.552,.035,.41,0x998e75)
 R(0,.072,-.169,.527,.036,.386,rice)
 for(const x of [-.135,.135])R(x,.055,.213,.249,.031,.307,0x66512b)
 for(let j=0;j<185;j++){
  const x=(rnd()-.5)*.49,z=(rnd()-.5)*.35
  put(grain,x,.088+.011*rnd(),z-.17,.032,.021,.046,[0xf2eadb,0xdcd3b8,0xfff8e5,0xdbd6c5][j%4],.25,rnd()*3,.28)
 }
 for(let j=0;j<51;j++){
  const x=(rnd()-.5)*.176,z=(rnd()-.5)*.24
  put(lump,x-.134,.084+rnd()*.031,z+.215,.066,.048,.083,[0x59772b,0x49722d,0x325d17,0x8da634,0xb95d21][j%5],rnd(),rnd()*4,rnd())
 }
 for(let j=0;j<14;j++){
  const x=(rnd()-.5)*.133,z=(rnd()-.5)*.2
  put(lump,x+.134,.094+rnd()*.03,z+.214,.122,.081,.134,[0x904219,0xc57831,0x743616,0xbe651e][j%4],rnd(),rnd()*3,rnd())
 }
 for(let i=0;i<18;i++)B(.066+rnd()*.138,.146,.12+rnd()*.184,.017,.012,.024,i%2?0x5b7d2b:0xe5be70,.25,i,.3)
}
