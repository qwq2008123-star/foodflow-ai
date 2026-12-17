import * as T from 'three'
import shutterD from './textures/painted_metal_shutter_diff_1k.jpg'
import shutterN from './textures/painted_metal_shutter_nor_gl_1k.jpg'
import shutterR from './textures/painted_metal_shutter_rough_1k.jpg'
import sheetD from './textures/box_profile_metal_sheet_diff_1k.jpg'
import sheetN from './textures/box_profile_metal_sheet_nor_gl_1k.jpg'
import sheetR from './textures/box_profile_metal_sheet_rough_1k.jpg'
import wallD from './textures/painted_plaster_wall_diff_1k.jpg'
import wallN from './textures/painted_plaster_wall_nor_gl_1k.jpg'
import wallR from './textures/painted_plaster_wall_rough_1k.jpg'

// World-scale UVs keep seams, dents and screw heads the same size on each panel.
export function finishes(load){
 function facade(key,tex,scale,metalness,roughness,strength,albedo){
  const m=new T.MeshStandardMaterial({
   map:load(tex[0]),normalMap:load(tex[1],false),roughnessMap:load(tex[2],false),
   metalness,roughness,normalScale:new T.Vector2(strength,strength)
  })
  m.customProgramCacheKey=()=>key
  m.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
    vec3 p=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    vec3 n=abs(normalize(mat3(modelMatrix*instanceMatrix)*objectNormal));
    vMapUv=(n.y>.7?p.xz:n.x>.7?p.zy:p.xy)/${scale.toFixed(2)};
    vNormalMapUv=vMapUv;
    vRoughnessMapUv=vMapUv;
    #include <project_vertex>
   `)
   s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
    vec3 t=texture2D(map,vMapUv).rgb;
    float y=(inverse(viewMatrix)*vec4(-vViewPosition,1.)).y;
    float streak=texture2D(map,vMapUv*vec2(4.,.21)).r;
    diffuseColor.rgb*=${albedo};
    diffuseColor.rgb*=mix(vec3(.42,.38,.32),vec3(1.),smoothstep(-.12,.46,y+.34*streak));
   `)
  }
  return m
 }
 return {
  shutter:facade('shutter',[shutterD,shutterN,shutterR],3.12,.37,.94,.83,'t*1.76'),
  cladding:facade('sheet',[sheetD,sheetN,sheetR],2.27,.28,.94,.8,'vec3(.12+t.r*3.55)'),
  plaster:facade('lime',[wallD,wallN,wallR],2.3,.02,1,.72,'vec3(.13)+t*1.94')
 }
}
