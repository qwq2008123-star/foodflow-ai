import {shopMaterials,machinePanels,kitchenLight,uniforms,fillTray} from './factory-look.js'
import {dayRun} from './day-run.js'
import {handling,scanBoard} from './cargo.js'
import {imageQuality} from './resolution.js'
import {exteriorLens} from './lens-effects.js'
import {daylight} from './landscape.js'
if(location.protocol==='file:')document.getElementById('deskNav').hidden=true
import {deliveryView} from './delivery.js'
import {faultTour} from './fault-tour.js'
import {impactPanel} from './incident.js'
const isolated=['#fault','#delivery'].includes(location.hash)
import {journey} from './journey.js'
const guided=location.search==='?journey=1'
const demoOrders=guided||location.hash==='#intake'
import {orderRun} from './order-run.js'
import {district} from './city.js'
import {supplyHub,meals,safeText} from './supply.js'
import {materialPlan} from './warehouse.js'
let ops
import {warehouse,racks,vegLimit,dispatchShelf} from './warehouse.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
const $=s=>document.getElementById(s),view=$('view'),renderer=new T.WebGLRenderer({alpha:true,antialias:true})
view.append(renderer.domElement)
const scene=new T.Scene(),cam=new T.OrthographicCamera(-20,20,12,-12,.1,180),controls=new OrbitControls(cam,renderer.domElement)
controls.maxPolarAngle=1.39;controls.minPolarAngle=.22;controls.minZoom=.65;controls.maxZoom=6;controls.enableDamping=true;controls.dampingFactor=.14
const pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromScene(new RoomEnvironment(),.04).texture;scene.environmentIntensity=.31
const sun=new T.DirectionalLight(0xffe6c4,2.36);sun.position.set(-16,17,14);scene.add(sun,new T.HemisphereLight(0xcfe7ff,0x607691,.52))
sun.castShadow=true;Object.assign(sun.shadow.camera,{left:-22,right:22,top:21,bottom:-21,near:1,far:60});sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00018;sun.shadow.normalBias=.012;sun.shadow.radius=1.45
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
const rim=new T.DirectionalLight(0xc1e1ff,.65)
rim.position.set(8,6,-16);scene.add(rim)
const grid=new T.GridHelper(160,120,0x34517b,0x34517b);grid.position.y=-.6;grid.material.transparent=true;grid.material.opacity=.075;scene.add(grid)
const PI=Math.PI,sin=Math.sin,cos=Math.cos,steel=0xbac2c5,light=0xe2e6e4,dark=0x485254,black=0x202629,orange=0xbd581b,blue=0x1b757e,yellow=0xe99a10,cyan=0x28ffff,amber=0xffb120
let seed=91;function rnd(){seed=seed*16807%2147483647;return seed/2147483647}
const cube=new T.BoxGeometry(),round=new RoundedBoxGeometry(1,1,1,2,.14),ball=new T.SphereGeometry(.5,12,9),tube=new T.CylinderGeometry(.5,.5,1,28),ring=new T.TorusGeometry(.5,.024,8,32),hood=new T.CylinderGeometry(.28,.65,1,4,1,false,PI/4),dummy=new T.Object3D()
const finish=shopMaterials(),plates=machinePanels(),metal=finish.steel,paint=new T.MeshStandardMaterial({roughness:.52}),glow=new T.MeshBasicMaterial(),hot=new T.MeshStandardMaterial({color:0xb7bebe,metalness:.78,roughness:.29}),glass=new T.MeshStandardMaterial({color:0xb9dadb,transparent:true,opacity:.16,depthWrite:false,metalness:.54,roughness:.09})
// Render a low-resolution, softened mirror over the epoxy slab.
const epoxy=new Reflector(new T.PlaneGeometry(34,15),{textureWidth:640,textureHeight:360,multisample:0})
epoxy.rotation.x=-PI/2;epoxy.position.y=.001;epoxy.renderOrder=-2
epoxy.material.transparent=true;epoxy.material.depthWrite=false
epoxy.material.fragmentShader=epoxy.material.fragmentShader.replace('gl_FragColor = vec4( blendOverlay( base.rgb, color ), 1.0 );',`
 vec2 uv=vUv.xy/vUv.w;
 vec2 blur=vec2(.002,.005);
 vec3 sum=base.rgb*2.;
 sum+=texture2D(tDiffuse,uv+blur).rgb+texture2D(tDiffuse,uv-blur).rgb;
 blur.x=-blur.x;
 sum+=texture2D(tDiffuse,uv+blur).rgb+texture2D(tDiffuse,uv-blur).rgb;
 gl_FragColor=vec4(sum/6.+vec3(.035,.058,.09),.235);
`)
scene.add(epoxy)

let batch=new Map(),zone=-1
function put(g,x,y,z,w,h,d,c,rx=0,ry=0,rz=0,m){
 m=m||(c===yellow?finish.coat:[steel,light,dark].includes(c)?metal:[cyan,amber,0x19ef86].includes(c)?glow:paint)
 let k=g.uuid+m.uuid
 if(!batch.has(k))batch.set(k,{g,m,items:[]})
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz);dummy.updateMatrix()
 batch.get(k).items.push([dummy.matrix.clone(),new T.Color(c)])
}
const B=(...a)=>put(cube,...a),R=(...a)=>put(round,...a),S=(...a)=>put(ball,...a),C=(x,y,z,d,h,c,rx=0,rz=0)=>put(tube,x,y,z,d,h,d,c,rx,0,rz)
function group(parent=scene,x=0,y=0,z=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
function flush(parent=scene,moving=false){
 for(const {g,m,items} of batch.values()){
 const obj=new T.InstancedMesh(g,m,items.length)
 items.forEach(([t,c],i)=>{obj.setMatrixAt(i,t);obj.setColorAt(i,c)})
 obj.receiveShadow=m!==glow;obj.castShadow=(!moving||zone>=0&&zone<=4)&&m!==glass&&m!==glow;obj.userData.zone=zone;parent.add(obj)
 }batch.clear()
}
function pipe(x,y,z,a,b,c,r=.035,col=steel){
 let v=new T.Vector3(a-x,b-y,c-z),e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize()))
 put(tube,(x+a)/2,(y+b)/2,(z+c)/2,r*2,v.length(),r*2,col,e.x,e.y,e.z)
}
function panel(x,y,z){B(x,y,z,.39,.52,.13,dark);B(x,y+.06,z+.07,.32,.25,.02,0xffffff,0,0,0,plates.screen);for(let i=-1;i<=1;i++)C(x+i*.11,y-.15,z+.08,.055,.035,i?0x19ef86:0xff4220,PI/2)}
function crate(x,y,z,w=1,d=.85,h=.62,c=orange,veg=false){
 B(x,y+h*.43,z,w,h*.86,d,c)
 for(const side of [-1,1]){
  for(let j=-2;j<=2;j++)for(const t of [.32,.63])B(x+side*(w*.5+.002),y+t*h,z+j*d*.159,.009,.10*h,.095*d,0x492718)
  B(x+side*(w*.5+.008),y+h*.79,z,.016,.084*h,.25*d,0x492718)
 }
 for(let j=0;j<3;j++)B(x,y+h*(.18+.37*j),z,w+.04,.045,d+.04,c)
 for(let j=-2;j<=2;j++)B(x+j*w*.214,y+h*.48,z,.036,h*.88,d+.05,c)
 B(x,y+h*.55,z+d/2+.028,w*.35,h*.31,.012,light)
 for(let i=-3;i<=3;i++)for(let j of [.3,.65])B(x+i*w*.135,y+h*j,z+d*.5+.009,w*.078,h*.18,.014,0x532d19)
 if(veg)for(let i=0;i<20;i++){
 let v=(i%4-1.5)*.22,u=(Math.floor(i/4)-2)*.176
 const a=rnd(),b=rnd(),q=rnd(),angle=rnd()
  S(x+v*w,y+h*.92+a*.074,z+u*d,.21,.21+b*.16,.19,new T.Color(veg).multiplyScalar(.35+q*.66),-.46,0,.24*angle)
  if(veg===0x86ac24||veg===0x90ce44){
   for(let i=0;i<3;i++)S(x+v*w+.06*sin(i*2+q),y+h*1.01+a*.075,z+u*d+.049*cos(i*2),.112,.34,.054,i===2?0x306521:0x599338,-.52+i*.31,q*4,.42*cos(i*3))
  }
 }
}
function belt(x,z,w,d,h=1,col=dark){
 B(x,h-.12,z,w,.22,d,steel);B(x,h,z,w,.04,d-.09,col,0,0,0,finish.rubber)
 for(let s of [-1,1]){
 B(x,h+.08,z+s*d/2,w,.08,.05,light)
 for(let i=.15;i<w;i+=1.4){let a=x-w/2+i;B(a,h/2,z+s*(d/2-.06),.08,h,.08,steel);B(a,.07,z+s*(d/2-.06),.15,.14,.15,black)}
 }
 for(let i=.12;i<w;i+=.24)B(x-w/2+i,h+.023,z,.013,.008,d-.1,0x71838f)
}
// Inlaid epoxy forklift lane and hazard zones clear of the drive aisle.
for(const z of [5.19,7.16]){
 B(0,.008,z,33,.009,.087,0xedbc49)
 for(let x=-16;x<16;x+=.8)B(x,.015,z,.29,.008,.088,0x303b41,0,.27)
}
for(const x of [-15.95,-10.99,-5.21,4.38,10.65,16.23]){
 for(let z=-6.55;z<4.7;z+=.58)B(x,.012,z,.098,.01,.35,0xcad5d4)
}
for(const x of [-2,3.15,8.65,13.4]){
 for(const k of [-1,1]){
  C(x+k*.56,.68,4.51,.092,1.31,0xf0ab22)
  for(const y of [.21,.47,.73,.99])C(x+k*.56,y,4.51,.098,.12,0x2e3638)
  C(x+k*.56,.04,4.51,.19,.065,steel)
 }
}
B(0,-.28,0,34,.55,15,0x89929f);B(0,-.045,0,34,.09,15,0x839296,0,0,0,finish.floor)
for(let i=-16;i<=16;i+=2)B(i,.002,0,.012,.003,15,0x415261)
for(let i=-7;i<=7;i+=2)B(0,.002,i,34,.003,.012,0x415261)
B(0,-.24,7.51,34,.038,.02,steel)
for(let i=0;i<17;i++){
 let x=i*2-16
 B(x,1,-7.4,2,2,.2,0xafbed1);B(x,3.53,-7.4,2,.64,.22,light)
 B(x,2.59,-7.4,2,1.25,.12,0x51647a);B(x,2.83,-7.32,2,.05,.08,steel)
 B(x-1,1.9,-7.23,.12,3.8,.23,light);B(x,1.95,-7.25,2,.09,.13,steel)
 if(i%2)B(x,3.54,-7.25,1.55,.07,.13,0xfff4db,0,0,0,glow)
 else {
  B(x,3.51,-7.21,1.32,.476,.31,steel)
  for(let n of [-.35,.35]){C(x+n,3.51,-7.03,.385,.065,dark,PI/2)
   for(let j=0;j<5;j++)B(x+n,3.39+j*.058,-6.99,.32,.014,.029,steel)}
 }
}
flush();const cutaway=group()
for(let x of [-16.92,-11.3,-5.4,4.2,10.5,16.93]){
 let len=x>16?4:x< -16?10:6
 B(x,.41,-7.3+len/2,.12,.82,len,light);B(x,3.73,-7.3+len/2,.14,.17,len,light)
 B(x,2.2,-7.3+len/2,.045,2.85,len,0xffffff,0,0,0,glass)
 for(let z=0;z<=len;z+=2)B(x,1.88,-7.3+z,.12,3.76,.12,steel)
 if(x===-16.92)flush(cutaway)
}
for(let z of [5.3,7.07])B(0,.014,z,33,.02,.025,0x499597)
for(let x=-16;x<16;x+=2.5)for(let i of [-1,1])B(x,.021,6.18+i*.15,.56,.024,.095,0xe9e5ce,0,i*.56)
// Low windowed perimeter, sanitary channel drains and service manifolds
for(let i=0;i<17;i++){
 const x=i*2-16
 B(x,.085,7.47,2,.17,.13,light);B(x,.8,7.47,2,.095,.14,light)
 B(x-.96,.445,7.47,.095,.65,.14,light)
 B(x,.45,7.47,1.91,.59,.048,0xffffff,0,0,0,glass)
 B(x,.175,7.47,1.88,.04,.08,dark)
 if(i%3===0){
  for(let y of [3.23,3.41])C(x,y,-6.97,.095,5.95,steel,0,PI/2)
  C(x,1.76,-6.91,.11,3.2,steel)
  for(let y of [.6,1.9,2.85])C(x,y,-6.91,.17,.08,dark)
 }
}
for(let x of [-11.27,-5.39,4.19,10.44]){
 B(x,.007,-2.25,.26,.009,8.85,dark)
 for(let z=-6.62;z<2.17;z+=.103)B(x,.014,z,.24,.009,.042,light)
 B(x+.22,.014,-2.25,.046,.008,8.85,cyan)
}
for(let x of [-15.24,-8.38,1.2,8.9,14.74]){
 B(x,1.47,-7.15,1.62,2.93,.11,dark)
 for(let s of [-1,1]){
 B(x+s*.384,1.44,-7.07,.735,2.83,.1,0x667f8a)
 B(x+s*.384,1.98,-7,.53,.88,.06,0x20394b)
 B(x+s*.09,1.1,-6.98,.036,.29,.06,light)
 }
 B(x,3.12,-7.07,.64,.16,.1,0x219371)
}
for(let x=-15.9;x<16;x+=2.5)B(x-.45,.021,6.18,1.3,.022,.094,0xe9e5ce)
for(let z of [5.12,7.23])for(let x=-16;x<16;x+=.48)B(x,.018,z,.23,.018,.031,light)
for(let x of [14.65,17.48]){
 B(x,1.82,-2.58,.15,3.64,.28,dark)
 for(let y=.2;y<3.5;y+=.53)B(x,y,-2.425,.145,.24,.032,yellow)
}
B(16.07,3.58,-2.58,3,.24,.27,dark)
B(19.1,-.26,-1.1,4.2,.51,4,0x667385)
for(let z of [-2.64,.45])B(19.1,.01,z,4.15,.012,.06,yellow)

// Receiving dock with insulated shutter, buffer bollards and a parked reefer
B(-18.9,-.27,2.35,3.8,.53,10.3,0x76828e)
for(let x of [-20.56,-17.21])B(x,.014,2.34,.07,.012,10,0xe1a84a)
flush()
for(let z of [2.74,5.22]){
 B(-16.93,1.87,z,.19,3.72,.19,light)
 B(-17.06,1.4,z,.16,2.8,.21,dark)
 for(let i=0;i<6;i++)B(-17.161,.24+i*.43,z,.045,.24,.21,yellow)
}
B(-16.94,3.33,4,.23,.85,2.72,light)
B(-17.08,2.87,4,.14,.12,2.52,black)
B(-17.16,2.86,4,.03,.06,1.81,0xffe7ae,0,0,0,glow)
flush(cutaway)
// Open receiving bay with a recessed floor and visible pallet space.
for(const x of [-19.86,-17.66])B(x,1.78,.57,.09,2.22,4.92,0xc7d1dc)
for(const y of [.68,2.85])B(-18.76,y,.57,2.29,.09,4.92,0xc7d1dc)
B(-18.76,1.78,-1.84,2.29,2.22,.1,0x364859)
for(const x of [-19.33,-18.22])for(let j=0;j<2;j++)crate(x,.73+j*.59,1.45,.94,.86,.57,orange)
B(-18.76,.55,-.2,2.3,.27,6.68,dark)
R(-18.76,1.42,-2.73,2.28,1.95,1.67,light)
R(-18.76,1.81,-2.87,2.3,.7,1.43,black)
B(-18.76,2.65,3.043,2.16,.26,.04,black)
B(-18.76,.695,3.25,1.94,.08,.55,0x42515d)
for(let i=0;i<11;i++)B(-18.76,2.89,-1.74+.44*i,2.22,.027,.045,steel)
for(let s of [-1,1]){
 for(let z of [-2.7,1.97]){C(-18.76+s*1.07,.46,z,.91,.32,black,0,PI/2);C(-18.76+s*1.07,.46,z,.56,.35,steel,0,PI/2)}
 B(-18.76+s*1.08,1.78,3.08,.055,2.22,.04,steel)
 B(-18.76+s*.86,2.73,3.081,.21,.067,.035,amber)
}
const receivingBay=group(scene)
flush(receivingBay)
const parkedCargo=group(scene)
for(let i=0;i<2;i++)crate(-18.56,.13+i*.65,3.55,1.25,.95,.63,orange)
for(let x of [-18.98,-18.14])C(x,.111,3.49,.21,.17,black,0,PI/2)

flush(parkedCargo)
zone=0
const rack=racks({B,S,C,R,group,flush,scene,orange,black,light,glow,steel})
zone=1
B(-10.97,.72,3.57,3.13,.81,1.87,steel)
B(-10.97,1.147,3.57,2.96,.045,1.69,0x147991)
for(let s of [-1,1]){
 B(-10.97,1.21,3.57+s*.91,3.15,.18,.065,light)
 for(let x of [-12.42,-9.51])C(x,.64,3.57+s*.84,.092,1.28,steel)
}
for(let x of [-12.2,-11.42,-10.62,-9.84]){
 C(x,1.92,3.57,.07,1.89,light,PI/2)
 for(let s of [-1,1])C(x,1.56,3.57+s*.88,.07,.73,steel)
 for(let z of [3.06,3.58,4.08]){
 C(x,1.82,z,.107,.17,steel)
 for(let i=-2;i<3;i++)pipe(x,1.75,z,x+i*.065,1.18,z+.04,.009,0xa9e3ff)
 }
}
for(let i=0;i<175;i++)S(-12.32+rnd()*2.72,1.18+rnd()*.056,2.8+rnd()*1.52,.138,.103,.142,[0xa9d9ed,0x61a832,0x37834c,0xf5fafb][i%4])

for(let x of [-10,-7.25]){
 B(x,.59,-3.25,1.94,1.15,6.4,steel);B(x,1.18,-3.25,1.75,.035,6.16,0x0f90a2)
 for(let s of [-1,1]){B(x+s*.96,1.26,-3.25,.1,.26,6.4,light);C(x+s*.95,1.65,-3.25,.09,6.5,steel,PI/2)}
 for(let z=-6;z<0;z+=1.2){C(x,1.69,z,.105,2.1,light,0,PI/2);for(let i=-1;i<=1;i++)C(x+i*.52,1.47,z,.036,.42,cyan)}
 for(let i=0;i<85;i++)S(x+(rnd()-.5)*1.57,1.22,-6.1+rnd()*5.8,.24,.18,.31,rnd()>.3?0x4c921b:0xc7e859)
 panel(x+.72,1.4,.04)
}
belt(-8.2,1.38,5.5,1.22,1.03,blue);belt(-7.2,3.75,4,1.25,1,steel)
for(let i=0;i<4;i++)crate(-8.7+i,1.03,3.75,.87,.86,.28,steel,[0xf7750c,0x6bb535,0xe73819,0x9fc835][i])
flush()
zone=2
let pots=[]
for(let x of [-3.8,-1.38,1.04,3.02]){
 for(let z of [-4.9,-1.6]){
 let d=1.79
 C(x,.28,z,1.32,.42,dark);C(x,.91,z,d,1.04,steel);C(x,1.46,z,d+.04,.13,light)
 C(x,1.54,z,1.64,.035,0x983b0a);pots.push([x,z])
 for(let i=0;i<118;i++){let a=rnd()*6.28,r=Math.sqrt(rnd())*.74;S(x+cos(a)*r,1.56+rnd()*.05,z+sin(a)*r,.118,.11,.122,[0xd37517,0x6c8218,0xd54b18,0xf5b03a][i%4])}
 for(let s of [-1,1])B(x+s*.89,.77,z,.16,1.48,.44,steel)
 panel(x+.48,1,z+.83)
 put(hood,x,2.99,z,2.27,.65,2.3,steel);B(x,2.67,z,2.13,.15,2.08,light);C(x,3.6,z,.54,.67,steel)
 }
 S(x,3.89,-1.51,.62,.64,.62,steel);C(x,3.91,-4.26,.63,5.58,steel,PI/2);for(let z=-6.6;z<-1.4;z+=.82)C(x,3.91,z,.68,.06,light,PI/2)
}
for(let x of [-3.8,-1.38,1.04,3.02]){
 for(let z of [-4.9,-1.6]){
  for(let y of [.47,1.33,1.54])put(ring,x,y,z,1.805,1.805,1.805,light,PI/2)
  for(let s of [-1,1]){
   C(x+s*.72,.49,z+.53,.08,.96,steel)
   C(x+s*.72,.066,z+.53,.15,.09,black)
   C(x+s*.67,1.27,z+.74,.116,.35,dark,PI/2)
   C(x+s*.67,1.27,z+.922,.112,.05,orange,PI/2)
  }
  C(x,.56,z+.98,.115,.39,steel,PI/2)
  B(x,.69,z+1.15,.26,.045,.064,0xe1482c)
  B(x,2.595,z+.883,1.75,.045,.034,0xfff3cf,0,0,0,glow)
 }
 for(let s of [-1,1]){
  C(x+s*.49,3.59,-4.05,.078,5.41,steel,PI/2)
  for(let z of [-6,-3.67,-1.55])C(x+s*.49,3.49,z,.063,.4,steel)
 }
}

belt(-3.42,1,2.69,1,1,steel)
for(let i=0;i<2;i++)C(-4+i*1.08,1.12,1,.85,.16,dark)
flush()
zone=3
for(let x of [5.58,7.38,9.17])for(let z of [-5.6,-2.66]){
 B(x,.46,z,1.58,.86,1.65,steel);C(x,1.71,z,1.48,1.78,steel)
 for(let y of [.91,2.39,2.6])C(x,y,z,1.55,.09,light)
 S(x,2.64,z,1.46,.38,1.46,light);C(x,2.91,z,.14,.31,dark);panel(x,1.49,z+.75)
 for(let y of [1.08,2.24])put(ring,x,y,z,1.493,1.493,1.493,light,PI/2)
 C(x-.55,1.53,z+.54,.066,1.78,light)
 for(let sy of [.83,1.95])C(x-.55,sy,z+.54,.116,.08,dark)
 for(let i=0;i<4;i++)B(x,.26+.088*i,z+.832,.91,.04,.022,black)
 
 pipe(x,2.9,z,x+.56,2.9,z,.065);C(x+.56,1.7,z,.11,2.4,steel)
}
belt(7.45,-.53,5.9,1,1,blue)
flush()
zone=4
const beacon=new T.MeshBasicMaterial({color:0x19ef86})
belt(5.75,3.41,17,1.49,1.04,black)
for(let x=-2.4;x<14;x+=.89){
 if([-2,3.15,8.65,13.4].some(v=>Math.abs(x-v)<.86))continue
 B(x,.544,4.023,.854,.67,.173,steel)
 B(x,.54,4.12,.763,.586,.03,0x4e6575)
 B(x,.54,4.145,.723,.543,.026,steel)
 for(let i=0;i<4;i++)B(x,.44+i*.065,4.162,.414,.024,.013,dark)
 B(x,.76,4.174,.19,.032,.032,light)
}
for(let x=-2.6;x<14;x+=.32)C(x,.922,4.17,.048,.039,dark,PI/2)

for(let x of [-2,3.15,8.65,13.4]){
 B(x,.5,3.41,1.25,.92,1.87,steel)
 B(x,2.265,4.065,.79,.37,.025,steel)
 B(x,2.265,4.081,.58,.248,.014,0xffffff,0,0,0,plates.plate)
 B(x+.494,2.55,4.442,.156,.156,.015,0xffffff,0,0,0,plates.caution)
 for(const k of [-1,1]){
  for(const y of [1.31,2.56])B(x+.56*k,y,4.374,.067,.16,.063,dark)
  for(const y of [2.16,2.37])C(x+k*.35,y,4.084,.022,.017,light,PI/2)
  C(x+k*.46,2.95,3.55,.08,.5,dark)
  for(let i=0;i<6;i++)C(x+k*.46,2.83+i*.036,3.55,.103,.018,light)
  for(let i=0;i<9;i++)B(x+k*.32,2.63,3.04+i*.101,.5,.018,.046,dark)
 }
 for(let i=0;i<18;i++)B(x-.54+.062*i,2.31,4.07,.024,.23,.003,black)

 for(let dx of [-.61,.61])for(let z of [2.49,4.33])B(x+dx,1.83,z,.075,1.76,.075,light)
 B(x,2.66,3.41,1.42,.2,1.99,steel);B(x,2.26,3.41,1.01,.6,1.28,dark)
 for(let i of [-.35,.35])C(x+i,2.87,3.42,.36,.87,light,PI/2)
 for(let i=0;i<7;i++)B(x-.42+.135*i,.62,4.36,.061,.38,.055,dark)
 for(let s of [-1,1]){
  C(x+s*.515,1.86,4.256,.048,1.55,steel)
  B(x+s*.52,1.42,4.322,.095,.15,.05,black)
  C(x+s*.45,2.3,4.32,.09,.04,light,PI/2)
 }
 B(x,1.88,4.32,1.2,1.38,.04,0xffffff,0,0,0,glass)
 C(x+.42,2.94,4,.07,.48,black);put(tube,x+.42,3.16,4,.15,.23,.15,x===3.15?0xffffff:0x19ef86,0,0,0,x===3.15?beacon:glow);panel(x,1.62,4.42)
}
for(let s of [-1,1]){
 for(let y of [.15,1.13])put(cube,5.75,y,3.41+s*.97,17.1,.044,.048,0xffffff,0,0,0,hot)
 for(let x of [-2.77,14.27])put(cube,x,.64,3.41+s*.97,.045,1,.045,0xffffff,0,0,0,hot)
}
for(let x of [-2,3.15,8.65,13.4]){
 for(let dx of [-.71,.71])put(cube,x+dx,1.92,4.42,.04,1.67,.04,0xffffff,0,0,0,hot)
 put(cube,x,2.76,4.42,1.47,.04,.04,0xffffff,0,0,0,hot)
}
for(let z of [-5.9,-4.3])for(let x of [11.6,12.8,14])for(let y=0;y<2;y++)crate(x,.04+y*.72,z,1,1,.68,orange)
flush()
// Woven cleanroom uniforms: a rough dielectric with a soft fibre sheen,
// instead of the default painted-metal finish shared by equipment shells.
const uniformCloth=new T.MeshPhysicalMaterial({roughness:.86,metalness:0,sheen:.62,sheenRoughness:.78,sheenColor:new T.Color(0xc6dde4)})
const skinFinish=new T.MeshStandardMaterial({roughness:.56,metalness:0})
const clothes=uniforms(),animate=[],workers=[]
function part(parent,x,y,z){let g=group(parent,x,y,z);flush(g,true);return g}
let handlerRig
function person(x,z,angle,area,walk=0,maintenance=false){
 zone=area
 let root=group(scene,x,0,z),body=group(root),legs=[],arms=[],phase=rnd()*6
 root.scale.set(.87,.95,.87);root.rotation.y=angle;root.userData.worker=workers.length;workers.push(root)
 const fabric=maintenance?0x185585:workers.length%3===0?0xb9d0d6:0xcbdadf
 const hairnet=workers.length%4===0?0x5f9eaf:0x76b1c0
 const glove=0x268c9d
 const skin=[0xb87959,0xc38d71,0xd7a587,0xb77b5b][workers.length%4]
 const head=1+(workers.length%3-1)*.012
 root.scale.y*=head
 put(clothes.suit,0,0,0,1,1,1,fabric,0,0,0,uniformCloth)
 B(0,1.01,.147,.016,.554,.009,0xa1b6bd)
 for(let j=0;j<5;j++)C(.01,1.204-j*.09,.154,.013,.006,0xc3d1d0,PI/2)
 C(0,1.347,0,.194,.038,0x99b2bb)
 B(0,.893,-.138,.446,.034,.013,0xafc3c8)
 B(0,1.061,-.151,.19,.047,.008,0x296373)
 for(let j=0;j<6;j++)B(-.067+j*.024,1.061,-.157,.013,.018,.003,0xe7edee)
 B(.119,1.14,.141,.103,.066,.014,0x33687c)
 C(0,1.376,0,.15,.148,skin)
 put(clothes.head,0,0,0,1,1,1,skin,0,0,0,skinFinish)
 put(clothes.cover,0,0,0,1,1,1,hairnet,0,0,0,uniformCloth)
 S(0,1.574,.079,.277,.026,.217,0xe6ebea)
 S(0,1.451,.103,.228,.139,.133,0x79b5c4)
 for(let j=0;j<4;j++)S(0,1.423+j*.019,.132,.191,.011,.072,0x9bc9d0)
 for(const side of [-1,1]){
  S(.112*side,1.485,.001,.036,.069,.032,skin)
  S(.047*side,1.526,.127,.028,.012,.012,0x2e251f)
  B(.047*side,1.543,.127,.049,.008,.009,0x513d33,0,.34*side,-.07*side)
  for(const y of [1.42,1.49])pipe(.087*side,y,.115,.126*side,1.50,-.009,.007,0xe3e8e9)
 }
 flush(body,true)
 for(const s of [-1,1]){
  put(clothes.leg,0,0,0,1,1,1,0xaabfc6,0,0,0,uniformCloth)
  C(0,-.59,0,.169,.204,0x465459)
  C(0,-.512,0,.177,.035,0x283a40)
  R(0,-.685,.044,.18,.117,.302,0x405359)
  R(0,-.735,.044,.185,.04,.315,0x253138)
  legs.push(part(root,.115*s,.755,0))
  put(clothes.sleeve,0,0,0,1,1,1,fabric,0,0,0,uniformCloth)
  put(clothes.cuff,0,-.301,.002,1,1,1,fabric,-.969,0,0,uniformCloth)
  pipe(0,-.422,.176,0,-.459,.232,.056,glove)
  S(0,-.478,.245,.111,.081,.132,glove,-.83)
  S(-.043*s,-.474,.222,.056,.057,.115,glove,-.56)
  for(let i=0;i<4;i++)S((i-1.5)*.024,-.508,.286,.027,.052,.085,glove,-.62)
  arms.push(part(body,.257*s,1.245,0))
 }
 if(maintenance){workers.pop();delete root.userData.worker;return {root,arms,legs,body}}
 if(workers.length===2)handlerRig={root,arms,legs,body}
 const scanner=workers.length===1;let reader
 if(scanner){
  R(0,-.49,.31,.164,.14,.253,black);B(0,-.442,.21,.109,.071,.054,cyan)
  C(0,-.52,.43,.04,.013,cyan,PI/2)
  flush(arms[1],true)
  reader=group(arms[1],0,-.52,.43)
  const laser=new T.Mesh(new T.CylinderGeometry(.002,.023,1,8),new T.MeshBasicMaterial({color:cyan,transparent:true,opacity:.65,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(laser)
  animate.push(t=>{
   laser.visible=store?.active&&Math.sin(t*4)>.12
   if(!laser.visible)return
   const start=reader.getWorldPosition(new T.Vector3()),end=store.selected.box.localToWorld(new T.Vector3(Math.sin(t*12)*.112,.414,.665))
   laser.position.lerpVectors(start,end,.5)
   laser.scale.y=start.distanceTo(end)
   laser.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),start.sub(end).normalize())
  })
 }
 animate.push(t=>{
 if(scanner&&store?.active){
  root.position.set(store.selected.box.position.x-13.45,.01,2.19-3.1*store.row)
  root.rotation.y=PI+.54
  arms[1].rotation.x=-1.07+sin(t*2.4)*.18
  arms[0].rotation.x=-.33;body.rotation.y=.06*sin(t)
  for(const leg of legs)leg.rotation.x=0
  return
 }
 let a=phase+t*4.6
 if(walk){let u=t*.43+phase;root.position.x=x+walk*sin(u);root.rotation.y=PI/2+PI*(1-Math.tanh(9*cos(u)))/2;body.position.y=.024*Math.abs(sin(a))}
 for(let j=0;j<2;j++){let k=j?1:-1;legs[j].rotation.x=walk?k*sin(a)*.49:0;arms[j].rotation.x=walk?-k*sin(a)*.54:-.59+k*.34*sin(a*.61);arms[j].rotation.z=walk?0:k*-.24}
 body.rotation.y=sin(a*.41)*.16
 })
}
;[[-14.3,2.12,0,0,1.65],[-18.51,4.52,PI,0],[-9,2.48,PI,1],[-6.6,4.87,PI,1],[-5.35,-2.5,1.6,2],[-2.8,-.14,PI,2],[1.4,-.16,PI,2],[3.18,1.09,0,3,.73],[8.25,.51,PI,3],[10.38,-3.38,-1.6,3],[-3.7,3.46,1.6,4],[3.15,4.95,PI,4],[8.65,4.95,PI,4],[14.85,3,-1.5,4],[12.8,.54,0,4,1.27]].forEach(a=>person(...a))
zone=4
// A tray stays in the same pool slot from the feed lane to the dispatch end.
// All phases derive from production progress, including during reverse seeking.
const smooth=(v,a,b)=>{const u=T.MathUtils.clamp((v-a)/(b-a),0,1);return u*u*(3-2*u)}
const mod=(n,d)=>((n%d)+d)%d
const alarm=new T.Group()
scene.add(alarm)
for(const x of [3.15,5.75]){
 const frame=new T.Mesh(new T.TorusGeometry(.73,.045,8,48),beacon)
 frame.rotation.x=PI/2;frame.position.set(x,1.31,x===3.15?3.41:2.22);alarm.add(frame)
}
for(const dx of [-.68,.68]){
 const strip=new T.Mesh(new T.BoxGeometry(.09,1.72,.07),beacon)
 strip.position.set(3.15+dx,1.94,4.47);alarm.add(strip)
}
for(const [i,x] of [-2,3.15,8.65,13.4].entries()){
 B(0,0,0,.86,.12,1.04,steel);C(0,.21,0,.23,.39,dark)
 const press=part(scene,x,1.8,3.41)
 press.name='press'+(i+1)
 animate.push((t,m,s)=>{
  const phase=mod(i===1?s.cellBeat:m/1.8,1)
  press.position.y=1.84-.42*(smooth(phase,0,.14)-smooth(phase,.18,.34))
 })
}
const meal=new T.Group()
fillTray({R,B,put,S})
flush(meal,true)
for(const [station,x] of [.35,5.75,11.15].entries()){
 const reach=1.19,baseZ=2.22,deck=1.04+.027+.0455,offset=.47
 belt(x-.85,baseZ-reach,2.68,1.17,1.04,blue)
 B(x+.43,1.17,baseZ-reach,.065,.23,1.07,steel)
 for(const side of [-1,1])B(x-.85,1.14,baseZ-reach+side*.58,2.65,.035,.035,cyan)
 flush()
 C(0,.59,0,.61,1.18,steel);C(0,1.22,0,.52,.2,black);C(0,1.38,0,.37,.18,yellow)
 for(let i=0;i<10;i++)C(.24*cos(i*PI/5),1.316,.24*sin(i*PI/5),.043,.044,steel)
 for(let i=0;i<4;i++)C(0,.78+i*.046,0,.624,.012,black)
 const root=part(scene,x,0,baseZ)
 function arm(parent,y,length){
  R(0,length*.5,0,.257,length,.324,yellow)
  C(0,0,0,.409,.36,yellow,PI/2);C(0,0,0,.26,.393,black,PI/2)
  C(0,0,0,.113,.403,steel,PI/2)
  for(const side of [-1,1]){
   B(0,length*.54,.162*side,.125,length*.42,.012,0xb96a0d)
   for(let j=0;j<6;j++)C(.094*cos(j*PI/3),.094*sin(j*PI/3),side*.201,.027,.016,steel,PI/2)
  }
  for(const side of [-1,1]){
   for(let i=0;i<8;i++)C(.15*cos(i*PI/4),.15*sin(i*PI/4),side*.186,.026,.031,steel,PI/2)
   B(0,length*.58,side*.169,.094,.115,.009,0xffffff,0,0,0,plates.caution)
  }
  pipe(-.108,.09,.14,-.193,length*.38,.14,.037,black)
  pipe(-.193,length*.38,.14,-.09,length*.92,.14,.037,black)
  pipe(.1,.04,-.14,.195,length*.29,-.14,.032,black)
  pipe(.195,length*.29,-.14,.195,length*.76,-.14,.032,black)
  pipe(.195,length*.76,-.14,.05,length-.04,-.14,.032,black)
  return part(parent,0,y,0)
 }
 const upper=1.04,lower=.92,shoulder=1.44
 const a=arm(root,shoulder,upper),b=arm(a,upper,lower)
 C(0,0,0,.255,.351,yellow,PI/2);C(0,0,0,.15,.37,black,PI/2)
 C(0,-.135,0,.156,.27,dark);C(0,-.217,0,.238,.065,steel)
 const wrist=part(b,0,lower,0)
 B(0,-.261,0,.88,.089,.197,dark);B(0,-.26,.101,.7,.03,.01,cyan)
 const tool=part(wrist,0,0,0)
 const jaws=[-1,1].map(side=>{
  B(0,-.362,0,.059,.202,.162,steel)
  B(-side*.031,-.437,0,.025,.105,.28,black)
  return part(tool,0,0,0)
 })
 const trays=Array.from({length:9},()=>{const tray=meal.clone();scene.add(tray);return tray})
 root.name='arm'+(station+1)
 animate.push((t,m,s)=>{
  const beat=(station===1?s.cellBeat:m/1.8)-station,u=mod(beat,3)
  const arc=smooth(u,.45,1.12)-smooth(u,1.97,2.66)
  const lift=.72*(smooth(u,.15,.45)-smooth(u,1.12,1.44)+smooth(u,1.61,1.97)-smooth(u,2.66,3))
  const open=smooth(u,0,.15)-smooth(u,1.44,1.61)
  // Solve the planar shoulder/elbow and cancel wrist pitch and tool yaw.
  const dy=deck+offset+lift-shoulder
  root.rotation.y=PI/2+PI*arc
  b.rotation.z=Math.acos((reach*reach+dy*dy-upper*upper-lower*lower)/(2*upper*lower))
  a.rotation.z=Math.atan2(reach,dy)-Math.atan2(lower*sin(b.rotation.z),upper+lower*cos(b.rotation.z))
  wrist.rotation.z=-a.rotation.z-b.rotation.z
  tool.rotation.y=-root.rotation.y
  jaws.forEach((jaw,i)=>jaw.position.x=(i?1:-1)*(.3495+.085*open))
  trays.forEach((tray,i)=>{
   let age=mod(beat-3*i+5.85,27)-5.85
   // Deposited trays keep moving during downtime, including on replay.
   if(station===1&&age>=0){
    const release=s.cellBeat-age
    for(const gap of s.stops)if(release<=gap.local+1e-8)age+=gap.duration
   }
   tray.visible=!s.idle&&(age<0||x+.9*(Math.floor(age)+smooth(age%1,.34,.94))<14.1)
   if(!tray.visible)return
   if(age< -1.39){
    tray.position.set(x-.9*(2-smooth(age,-5.6,-5)-smooth(age,-2.6,-2)),deck,baseZ-reach)
   }else if(age<0){
    tray.position.set(0,-offset,0)
    tool.localToWorld(tray.position)
   }else{
    const distance=.9*(Math.floor(age)+smooth(age%1,.34,.94))
    tray.position.set(x+distance,deck,baseZ+reach)
   }
  })
 })
}
function flow(n,x,w,z,h,kind){
 let model=group();zone=kind
 if(kind===1){for(let i=0;i<10;i++)S((rnd()-.5)*.43,.04,(rnd()-.5)*.87,.17,.23,.21,i%2?0x61b11c:0xb1d630)}
 else {C(0,0,0,.6,.12,light);S(0,.09,0,.55,.14,.55,0xfffdf0)}
 flush(model,true)
 for(let i=0;i<n;i++){let o=i?model.clone():model;if(i)scene.add(o);animate.push((t,m,s)=>{o.visible=!s.idle;o.position.set(x+((i/n+m*.84/w)%1)*w,h,z)})}
}
flow(7,-10.48,4.82,1.38,1.125,1);flow(7,4.86,5.22,-.55,1.103,3)
for(let i=0;i<3;i++){
 zone=i?4:0
 R(0,.29,0,1.55,.44,.99,dark);R(0,.46,0,1.48,.22,.96,light);B(0,.332,0,1.56,.065,1.01,cyan)
 for(let x of [-.51,.51])for(let z of [-.5,.5])C(x,.181,z,.362,.13,black,PI/2)
 crate(0,.59,0,1.16,.88,.51,orange,0x86ac24)
 let o=part(scene,0,0,6.2)
 animate.push((t,m,s)=>{o.visible=!s.idle;let u=m*.076+i*PI*.6667;o.position.x=14.73*sin(u);o.position.z=6.2+.71*cos(u);o.rotation.y=PI*(1-Math.tanh(12*cos(u)))/2})
}
zone=4
// Refrigerated box truck. Front faces +X. Keep the geometry instanced for the convoy.
const truckGlass=new T.MeshStandardMaterial({metalness:.46,roughness:.14})
for(const side of [-1,1])B(-.9,1.85,side*1.113,4.2,2.48,.084,0xe4eced)
for(const y of [.68,3.04])B(-.9,y,0,4.2,.1,2.31,0xe4eced)
B(1.1,1.85,0,.1,2.48,2.31,0x596574)
B(0,.55,0,6,.34,2.12,dark)
R(2.23,1.17,0,1.88,1.37,2.28,0xf5f6f2)
R(2.16,2.03,0,1.62,.94,2.24,0xf1f2eb)
R(2.13,2.51,0,1.81,.19,2.38,0xffffff)
R(1.99,2.69,0,1.21,.26,2.03,0xc4d2d8)
R(3.024,2.03,0,.082,.79,2.16,0x183951,0,0,.165,truckGlass)
B(3.145,1.28,0,.11,.54,1.63,0x152334)
for(let j=0;j<4;j++)B(3.208,1.09+j*.125,0,.03,.032,1.59,steel)
R(3.15,.78,0,.215,.26,2.29,0x39485a)
B(3.268,.84,0,.022,.174,.56,0x2367ac)
for(const side of [-1,1]){
 pipe(3.112,1.694,side*.07,3.057,1.902,side*.66,.026,0x1c2426)
 B(3.081,1.866,side*.542,.043,.031,.827,0x151b1a,-.145*side)
 for(let j=0;j<10;j++)B(-2.66+j*.39,2.78,side*1.158,.019,.48,.016,0xb8c4cc)
 B(1.44,1.38,side*1.151,.024,1.26,.028,0x62727f)
 B(1.85,.765,side*1.138,.77,.042,.052,0x41454b)
 B(3.177,1.14,side*.957,.055,.266,.32,0x536576)
 B(3.225,1.148,side*.952,.019,.158,.22,0xfff6dc,0,0,0,glow)
 B(3.215,.777,side*.91,.111,.087,.217,0xa8b2b9)
 B(2.54,2.03,side*1.146,.023,.66,.028,0x748592)
 for(let j=0;j<3;j++)B(1.82,.976+j*.061,side*1.148,.27,.032,.029,0x34424b)
}
C(3.235,1.296,0,.191,.042,0xa4b4c1,0,Math.PI/2)
R(1.43,2.85,0,.46,.55,1.71,0xfafaf8)
for(let j=0;j<6;j++)B(1.672,2.73+j*.049,0,.025,.024,1.36,dark)
for(let s of [-1,1]){
 B(-.9,3.12,s*1.13,4.23,.055,.06,steel)
 B(-.9,.749,s*1.17,4.23,.11,.06,dark)
 for(let x of [-2.98,1.16])B(x,1.91,s*1.162,.061,2.4,.045,steel)
 for(let j=0;j<14;j++)B(-2.84+j*.3,.844,s*1.182,.16,.08,.013,j%2?light:0xda3223)
 for(let j=0;j<7;j++)B(-2.68+j*.6,3.1,0,.028,.034,2.2,0xbccbd1)
 B(-3.065,.62,s*.86,.08,.22,.42,0xd13623)
 B(-3.025,.31,s*.94,.06,.45,.4,black)
 R(2.16,2.03,s*1.133,1.41,.73,.048,0x17384f,0,0,0,truckGlass)
 B(2.64,2.03,s*1.17,.055,.76,.043,black)
 B(1.52,1.47,s*1.15,.22,.062,.045,black)
 B(2.96,1.98,s*1.31,.174,.34,.18,black)
 B(2.96,2.05,s*1.18,.075,.072,.37,black)
 B(-.89,1.11,s*1.16,4.15,.22,.029,blue)
 B(3.184,1.15,.96*s,.05,.22,.28,0xfff9d9,0,0,0,glow)
 B(3.184,1.31,.99*s,.05,.061,.21,amber)
 pipe(3.13,1.702,.91*s,3.086,1.86,.15*s,.015,black)
 B(.08,.47,s*.96,1.45,.41,.39,0x5a6268)
}
let truck=part(scene,17.4,0,-1.18);truck.rotation.y=0
for(const s of [-1,1]){
 B(-3.03,1.89,s*.565,.045,2.31,1.08,0xc7d4d7)
 C(-3.09,1.89,s*.36,.061,2.27,steel)
 for(let y of [.88,1.64,2.85])B(-3.092,y,s*1.02,.05,.112,.24,steel)
}
const truckDoors=part(truck,0,0,0)
truckDoors.name='rearDoors'
// Real rolling wheels: every truck keeps its original body but its tyres,
// rims, lug nuts and tread blocks now live on four independent axles.
// buildWheels() is called after the district clones the bare truck body.
const wheelRubber=new T.MeshStandardMaterial({color:0x171c20,roughness:.86,metalness:.02})
const wheelRim=new T.MeshStandardMaterial({color:0x87939b,roughness:.34,metalness:.72})
const wheelDrum=new T.MeshStandardMaterial({color:0x2d3840,roughness:.46,metalness:.55})
const wheelHub=new T.MeshStandardMaterial({color:0xd2d9dd,roughness:.25,metalness:.78})
const wheelTread=new T.MeshStandardMaterial({color:0x252c31,roughness:.92,metalness:.02})
const wheelNuts=new T.MeshStandardMaterial({color:0xcbd3d8,roughness:.3,metalness:.8})
const treadGeometry=new T.BoxGeometry(.094,.05,.338)
const nutGeometry=new T.CylinderGeometry(.027,.027,.032,8)
const wheelSpin=new WeakMap()
function buildWheels(root){
 const disk=(parent,mat,dia,depth,z)=>{
  const mesh=new T.Mesh(tube,mat);mesh.scale.set(dia,depth,dia);mesh.rotation.x=PI/2;mesh.position.z=z;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 for(const x of [-2.1,2.22])for(const side of [-1,1]){
  const pivot=new T.Group();pivot.name=`wheelRig:${x}:${side}`;pivot.position.set(x,.47,side*1.11);root.add(pivot)
  disk(pivot,wheelRubber,.94,.326,0)
  disk(pivot,wheelRim,.57,.042,side*.163)
  disk(pivot,wheelDrum,.43,.024,side*.19)
  disk(pivot,wheelHub,.235,.07,side*.213)
  // Twenty-four slightly raised tread lugs around each tyre.
  const treads=new T.InstancedMesh(treadGeometry,wheelTread,24)
  const dummyWheel=new T.Object3D()
  for(let j=0;j<24;j++){
   const a=j/24*PI*2
   dummyWheel.position.set(cos(a)*.453,sin(a)*.453,0);dummyWheel.rotation.set(0,0,a);dummyWheel.updateMatrix();treads.setMatrixAt(j,dummyWheel.matrix)
  }
  treads.instanceMatrix.needsUpdate=true;pivot.add(treads)
  // Eight bright wheel nuts on the outside face make rotation readable from the camera.
  const nuts=new T.InstancedMesh(nutGeometry,wheelNuts,8)
  for(let j=0;j<8;j++){
   const a=j*PI/4
   dummyWheel.position.set(cos(a)*.178,sin(a)*.178,side*.216);dummyWheel.rotation.set(PI/2,0,0);dummyWheel.updateMatrix();nuts.setMatrixAt(j,dummyWheel.matrix)
  }
  nuts.instanceMatrix.needsUpdate=true;pivot.add(nuts)
 }
 root.userData.roll={x:root.position.x,z:root.position.z,angle:0}
}
function rollTruck(root,track=true){
 const wheels=[];root.traverse(o=>{if(o.name.startsWith('wheelRig:'))wheels.push(o)})
 const state=root.userData.roll||(root.userData.roll={x:root.position.x,z:root.position.z,angle:0})
 if(track){
  const nowAngle=root.rotation.y
  // Longitudinal displacement in the vehicle's local frame. The truck drives along local +X.
  const dx=root.position.x-state.x,dz=root.position.z-state.z
  if(Math.abs(dx)+Math.abs(dz)<1)state.angle-=(dx*cos(nowAngle)-dz*sin(nowAngle))/(.47*root.scale.x)
 }
 state.x=root.position.x;state.z=root.position.z
 for(const wheel of wheels)wheel.rotation.z=state.angle
}

const sprite=document.createElement('canvas');sprite.width=sprite.height=96
let ctx=sprite.getContext('2d'),gr=ctx.createRadialGradient(48,48,0,48,48,48);gr.addColorStop(0,'white');gr.addColorStop(1,'#ffffff00');ctx.fillStyle=gr;ctx.fillRect(0,0,96,96)
let tex=new T.CanvasTexture(sprite)
for(let [x,z] of pots)for(let i=0;i<5;i++){
 let s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,opacity:.25,depthWrite:false}));scene.add(s)
 animate.push(t=>{let u=(t*.64+i*.2+x+5)%1;s.position.set(x+.27*sin(t*1.58+i),1.61+u*1.18,z+.37*cos(i+t));s.scale.set(.51+u,.49+u,1);s.material.opacity=.65*sin(PI*u)})
}
for(let x of [5.58,7.38,9.17])for(let i=0;i<5;i++){
 let puff=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false}));scene.add(puff)
 animate.push(t=>{const u=mod(t*.56+i*.2+x,1);puff.position.set(x+.26*sin(t+3*i)*u,3+u*1.6,-2.66+u*.26*cos(i));puff.scale.setScalar(.26+u*1.03);puff.material.opacity=.49*sin(PI*u)})
}

function shade(parent,x,z,w,d,opacity=.65){
 const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:tex,transparent:true,opacity,color:0x06172b,depthWrite:false}))
 mesh.rotation.x=-PI/2;mesh.position.set(x,.029,z);parent.add(mesh)
}
workers.forEach(w=>shade(w,0,0,1.55,1.12,.8))
for(let [x,z] of pots)shade(scene,x,z,4,3.6,.86)
for(let x of [5.58,7.38,9.17])for(let z of [-5.6,-2.66])shade(scene,x,z,3.9,3.9)
for(let x=-2;x<15;x+=1)shade(scene,x,3.43,3,3.4,.63)
for(let z of [-5.75,-2.65,.45])shade(scene,-14,z,8,4,.97)
for(let x of [-10,-7.25])shade(scene,x,-3,4,11,.96)
shade(scene,-11,3.6,5.73,3.28,.98)
shade(scene,-18.72,.9,4,8,.85)
for(let x of [.35,5.75,11.15])shade(scene,x-.65,1,5.2,2.7,.87)
for(let z of [-5.75,-2.65,.45])for(let x of [-16,-14,-12])shade(scene,x,z,3.5,2.6,.76)
for(let x=-10;x< -5;x++)shade(scene,x,1.4,3,2.6)
shade(truck,0,0,9,4.5,.85)
shade(truck,0,0,7.7,3.4,.94)
let wall=document.createElement('canvas');wall.width=1024;wall.height=256
let brush=wall.getContext('2d');brush.scale(2,2);brush.fillStyle='#103655';brush.font='bold 92px sans-serif';brush.fillText('永润智配',60,94)
let sign=new T.Mesh(new T.PlaneGeometry(3.17,.8),new T.MeshBasicMaterial({map:new T.CanvasTexture(wall),transparent:true}))
sign.material.map.anisotropy=16
sign.position.set(-.91,1.96,1.16);truck.add(sign)
const opposite=sign.clone();opposite.rotation.y=PI;opposite.position.z=-1.16;truck.add(opposite)
const names=['原料仓','净菜加工','热厨区','米饭线','包装线'],points=[[-14,3.3,-2.8],[-8.45,1.79,-3],[-.6,4.1,-3],[7.6,3,-4.35],[9.93,2.88,3.41]]
const labels=names.map((n,i)=>{let el=document.createElement('button');el.className='tag';el.textContent=n;view.append(el);el.onclick=()=>inspect(i);return el})
const quality=imageQuality(renderer,sun)
let width,height,focus=null
function size(){
 width=view.clientWidth;height=view.clientHeight
 quality.resize(width,height)
 let w=Math.max(36.05,17.5*width/height)
 Object.assign(cam,{left:-w/2,right:w/2,top:w*height/width/2,bottom:-w*height/width/2});cam.updateProjectionMatrix()
}
let photo="",store,park=false,tracking=-1,flight=null
function reset(){store?.exit();focus=null;controls.target.set(-1.49,1.88,0);cam.position.set(-22.6,25.8,49).add(controls.target);cam.zoom=1;cam.updateProjectionMatrix();controls.update()}
function zoom(n){cam.zoom=T.MathUtils.clamp(cam.zoom*n,controls.minZoom,6);cam.updateProjectionMatrix()}
function look(i){
 if(i===0){store.enter();return}
 let p=new T.Vector3(...points[i]);p.y=1.25
 if(i===4){
  p.set(6.13,1.57,2.22)
  cam.position.set(-14,33,49).add(controls.target)
  focus={pos:p,zoom:Math.min(5,cam.right/3.8,cam.top/2.7)}
  return
 }
 focus={pos:p,zoom:Math.min(3.35,cam.right/6.3)}
}
window.onresize=()=>{size();if(store?.active)store.aim();else if(park&&!flight?.inside&&tracking<0&&photo==='air')overview(false);else if(!park&&!$('impact').hidden)locateFault()};size();reset()
if(location.hash==="#arm")look(4)
$('reset').onclick=$('home').onclick=$('back').onclick=reset;$('plus').onclick=()=>zoom(1.23);$('minus').onclick=()=>zoom(1/1.23)
// A mild perspective lens, shared by the render pass, picking and labels.
const lens=new T.PerspectiveCamera(20,1,.2,260)
function syncLens(){
 if(park&&photo&&!flight?.inside&&tracking<0){
  const air=photo==='air'
  const distance=air?79:cam.position.distanceTo(controls.target)
  lens.position.copy(cam.position).sub(controls.target).setLength(distance).add(controls.target)
  lens.position.y=Math.max(.75,lens.position.y)
  lens.lookAt(controls.target)
  lens.aspect=width/height
  lens.fov=air?2*Math.atan(cam.top/distance)*180/PI:Math.min(76,2*Math.atan(Math.tan(23*PI/180)*Math.max(1,1.6/lens.aspect))*180/PI)
  lens.zoom=cam.zoom
  if(photo==='load'&&followingCargo&&activeRun?.phase==='分拣装车'){
   // Narrow frames need the scanner and the door in view at opposite ends of the carry.
   const u=activeRun.cargo.u,pan=smooth(u,.28,.69)-smooth(u,.85,1)
   const narrow=T.MathUtils.clamp((1.35-lens.aspect)/.65,0,1)
   lens.lookAt(14.04,1.04,.33+narrow*(1.12-2.44*pan))
   lens.zoom*=.94-.12*narrow
  }
  lens.near=air?.18:.055;lens.far=310
  lens.updateProjectionMatrix();lens.updateMatrixWorld()
  return
 }
 lens.near=.2;lens.far=260
 const distance=69+70*Math.max(0,1-cam.zoom)
 lens.position.copy(cam.position).sub(controls.target).setLength(distance).add(controls.target)
 lens.quaternion.copy(cam.quaternion)
 lens.aspect=width/height
 lens.fov=2*Math.atan(cam.top/distance)*180/PI
 lens.zoom=cam.zoom
 lens.updateProjectionMatrix()
 lens.updateMatrixWorld()
}
function positionLabels(){
 let close=cam.zoom>1.38
 $('back').hidden=!close
 $('tip').hidden=close
 let previous=-100
 labels.forEach((el,i)=>{
 let v=new T.Vector3(...points[i]).project(lens),x=(v.x+1)*width/2,y=(1-v.y)*height/2
 el.hidden=close||x<0||x>width||y<0||y>height
 if(el.hidden)return
 let top=Math.max(width<720?146:height*.108+9,y-height*[.232,.31,.178,.157,.328][i])
 if(i===4&&width>=720&&x+el.offsetWidth/2>width-260)top=Math.max(top,115)
 if(width<720)top=height*.5-72-(i%2)*41
 x=T.MathUtils.clamp(x,el.offsetWidth/2+3,width-el.offsetWidth/2-3)
 if(width>720&&x>previous-45&&x<previous+95)top+=42
 previous=x
 el.style.left=x+'px';el.style.top=top+'px';el.style.setProperty('--h',Math.max(0,y-top)+'px')
 })
}
const ray=new T.Raycaster(),mouse=new T.Vector2()
let start
renderer.domElement.addEventListener('pointerdown',e=>{if(flight?.inside){start=null;return}flight=null;tracking=-1;focus=null;start=[e.clientX,e.clientY]})
renderer.domElement.addEventListener('wheel',()=>{if(!flight?.inside){focus=null;flight=null}})
renderer.domElement.addEventListener('pointerup',e=>{
 if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>4)return
 mouse.set(e.offsetX/width*2-1,1-e.offsetY/height*2);ray.setFromCamera(mouse,lens)
 if(park){pickCity();return}
 let hit=ray.intersectObjects(scene.children.filter(o=>o!==town.world),true).find(h=>h.object.userData.zone>=0)
 if(!hit)return
 if(store.active){
  const selected=ray.intersectObjects(rack.shelves.filter(s=>s.visible),true).find(h=>h.object.userData.lot!=null&&h.object.parent.visible)
  if(selected)store.pick(rack.lots[selected.object.userData.lot])
  return
 }
 if(hit.object.userData.lot!=null){store.enter(hit.object.userData.lot);return}
 let o=hit.object;while(o&&o.userData.worker==null)o=o.parent
 inspect(hit.object.userData.zone,o?.userData.worker)
})
let minute=30,playing=true,speed=1,events=[{at:0,mode:0,fault:false,reason:'午餐计划生效',stock:2100,extra:3000,rate:75,label:'原计划'}]
const clock=m=>String(8+Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0'),fmt=n=>n.toLocaleString('en-US')
function state(minuteNow=minute){
 const spans=[]
 let done=0,e=events[0],motion=0,finishedAt
 // Stop only cell 2. Rejoin the shared belt at the same slot in a three-cell cycle.
 const stops=[]
 function advance(d){
  const start=done/13.5
  if(d>0)spans.push({from:done,to:done+d*e.rate,rate:e.rate,at:e.at})
  done+=d*e.rate;motion+=d
  if(d>0)finishedAt=e.at+d
  if(e.fault&&d>0){
   let gap=stops.at(-1)
   if(!gap||gap.end<start){gap={start};stops.push(gap)}
   gap.end=gap.start+3*Math.ceil((done/13.5-gap.start)/3)
  }
 }
 for(let v of events){if(v.at>minuteNow)break
 let d=Math.min(v.at-e.at,Math.max(0,(Math.min(e.stock*10,vegLimit(e),15000+e.extra)-done)/e.rate));advance(d);e=v}
 const veg=vegLimit(e)
 let total=15000+e.extra,d=Math.min(minuteNow-e.at,Math.max(0,(Math.min(e.stock*10,veg,total)-done)/e.rate))
 advance(d)
 let cellBeat=done/13.5
 for(const gap of stops){gap.local=gap.start-(done/13.5-cellBeat);cellBeat-=gap.duration=Math.min(done/13.5,gap.end)-gap.start}
 let end=done>=total-1e-6&&finishedAt!=null?finishedAt:e.at+(total-(done-d*e.rate))/e.rate,short=Math.max(0,total/10-e.stock)
 return {...e,now:minuteNow,spans,total,veg,short,done:Math.min(total,Math.floor(done+.00001)),end,exact:done,cellBeat,stops,delay:Math.max(0,Math.ceil(end-215-1e-6)),motion}
}
import {modes,capacity} from './line-capacity.mjs'
function change(values,reason){
 const {extra,stock,mode,fault,refills,book,shipment,ticket}=state()
 const next={extra,stock,mode,fault,refills,book,shipment,ticket,...values,reason,at:minute}
 next.rate=capacity(next.mode,next.fault);next.label=modes[next.mode][0]
 events=events.filter(a=>a.at<=minute);events.push(next)
 modal.close();update();ops?.save()
}
function workOrder(who,note,batch){
 tasks.unshift({who,note,batch,time:clock(minute),status:0})
 if(!isolated&&!demoOrders)try{localStorage.foodFlowTasks=JSON.stringify(tasks)}catch{};ops?.save()
}
function locateFault(){
 store.exit();leaveCity();tracking=-1;flight=null
 if(document.body.classList.contains('faultTour')){
  const center=V(4.3,1.85,3.3)
  cam.position.copy(center).add(V(-8,24,53))
  controls.target.copy(center);focus=null
  cam.zoom=Math.min(cam.right/7.5,cam.top/4.5);cam.updateProjectionMatrix();controls.update()
  return
 }
 const small=width<=800
 cam.position.copy(controls.target).add(new T.Vector3(-8,29,53))
 focus={pos:new T.Vector3(small?4.1:7.65,small?-1.45:1.72,2.9),zoom:Math.min(4.2,cam.right/(small?7:10.9),cam.top/3.95)}
}
function triggerFault(){
 const s=state(),fault=!s.fault
 if(fault&&s.done===s.total)return
 const ticket=fault?'WX-'+Date.now().toString(36):s.ticket
 if(fault)workOrder('维修班组','检查 2 号封装机，恢复后通知包装班长核验产能。涉及 '+fmt(s.total-s.done)+' 份待包装订单。',ticket)
 change({fault,ticket},fault?'2 号封装机故障':'2 号封装机复机')
 impact.open()
}
function incidents(){
 const s=state(),fault=!s.fault,rate=capacity(s.mode,fault)
 let customers=[],cumulative=0
 for(const {name:customer,qty:n} of meals(s)){
  cumulative+=n
  if(!n||cumulative<=s.exact)continue
  const remaining=cumulative-s.exact
  const old=Math.ceil(minute+remaining/s.rate-1e-6),forecast=Math.ceil(minute+remaining/rate-1e-6)
  customers.push('<div class="row"><span>'+safeText(customer)+' · '+fmt(Math.min(n,Math.ceil(remaining)))+' 份</span><span>'+clock(old)+' → <strong>'+clock(forecast)+'</strong></span></div>')
 }
 const action=fault?'模拟 2 号封装机故障':'模拟维修完成'
 show('异常演练 · 包装线','<p>'+clock(minute)+'　'+s.label+'　·　'+(s.fault?'2 号机故障中':'设备运行正常')+'</p><div class="card"><b>'+action+'</b><p>有效产能 '+s.rate+' → '+rate+' 份/分钟</p><small>待包装订单　·　预计完成时间变化</small>'+customers.join('')+'</div><p>'+(s.short?'以上推演假设备料及时补齐。':'')+'常规方案损失 25 份/分钟，备用设备可补回 15 份/分钟。故障会自动生成维修交接任务。</p><button class="primary" id="toggleFault" '+(!s.fault&&!customers.length?'disabled':'')+'>'+action+'</button><button id="toPlan">对比排产方案</button> <button id="toShift">查看交接</button> <button id="log">事件回放</button> <button id="school">学校退单调拨</button><p><small>在历史时刻操作会替换之后的排程。交接任务单独保存，维修后需人工确认完成。</small></p>')
 $('toggleFault').insertAdjacentHTML('beforebegin','<a class="drillLaunch" href="?drill=1#fault" target="_blank" rel="noopener">▶ 自动演示故障与交付影响</a>')
 $('toggleFault').onclick=triggerFault
 if(s.fault){
  $('toggleFault').insertAdjacentHTML('beforebegin','<button id="findFault">定位故障并查看订单影响</button>')
  $('findFault').onclick=()=>{modal.close();impact.open()}
 }
 $('toPlan').onclick=()=>$('plan').click()
 $('toShift').onclick=()=>shift()
 $('school').onclick=()=>{modal.close();ops.show(5)}
 $('log').onclick=historyView
}
function historyView(){
 show('生产事件回放','<p>选择事件，暂停并查看当时的生产状态。同一时刻以最后一次操作为准。</p>'+events.map((e,i)=>'<div class="card"><div class="row"><strong>'+clock(e.at)+'　'+e.reason+'</strong><button data-seek="'+i+'">回看</button></div><small>'+fmt(15000+e.extra)+' 份 · '+e.rate+' 份/分钟 · '+(e.fault?'2 号机故障':'设备正常')+'</small></div>').reverse().join(''))
 document.querySelectorAll('[data-seek]').forEach(b=>b.onclick=()=>{until=0;minute=events[b.dataset.seek].at;play(false);modal.close();update()})
}
$('machineStop').onclick=$('scenario').onclick=incidents
const modal=$('modal')
function show(title,html){$('title').textContent=title;$('content').innerHTML=html;if(!modal.open)modal.showModal()}
$('close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}}
function inspect(i,w){
 if(i===0&&w==null){store.enter();return}
 let s=state(),task=['核对批次与领料数量','清洗、分拣蔬菜','巡视蒸煮锅与出餐进度','分装米饭并核对份数','检查封装与装车顺序'][i]
 show(w==null?names[i]+' · 运行详情':'员工 '+String(w+1).padStart(2,'0')+' · '+names[i],'<p>'+task+'</p><div class="card">'+['鸡腿库存 '+fmt(s.stock)+' kg<br>按每份 100 g 计算，用量 '+fmt(s.total/10)+' kg<br>缺口 '+s.short+' kg','2 条清洗线 · 合计 110 份/分钟','8 台蒸煮锅 · 合计 96 份/分钟','6 台蒸饭设备 · 合计 102 份/分钟','当前产能 '+s.rate+' 份/分钟<br>'+s.label+' · 预计 '+clock(Math.ceil(s.end))+' 完成'][i]+'</div><p>全厂已包装 '+fmt(s.done)+' / '+fmt(s.total)+' 份</p><button class="primary" id="see">进入'+names[i]+'</button>')
 $('see').onclick=()=>{modal.close();look(i)}
 if(i===4){$('content').insertAdjacentHTML('beforeend',' <button id="faultPanel">设备异常演练</button>');$('faultPanel').onclick=incidents}
}
$('order').onclick=()=>{
 let s=state()
 if(s.book)return ops.show(0)
 show('调整午餐订单','<p>基础订单 15,000 份　·　包装截止 11:35</p>临时加单数量（份）<input id="qty" type="number" min="0" max="10000" step="1" value="'+s.extra+'"><div id="need" class="card"></div><small>从当前时刻调整，之后的推演记录将被替换。</small><button id="apply" class="primary">更新生产计划</button>')
 let q=$('qty');q.oninput=()=>{let n=q.valueAsNumber
 $('apply').disabled=!q.validity.valid||!Number.isInteger(n)||15000+n<s.done
 $('need').textContent=$('apply').disabled?'请输入 0–10000 的整数，总量不能少于已完成量。':'总计 '+fmt(15000+n)+' 份 · 鸡腿需求 '+(15000+n)/10+' kg · 缺口 '+Math.max(0,(15000+n)/10-s.stock)+' kg'}
 q.oninput();$('apply').onclick=()=>change({extra:q.valueAsNumber},'临时加单调整为 '+q.value+' 份');q.select()
}
$('plan').onclick=()=>{
 let s=state()
 if(s.short>0){
 show('原料供应预警','<p>鸡腿需求 '+fmt(s.total/10)+' kg，已备料 '+fmt(s.stock)+' kg，缺口 '+s.short+' kg。</p><div class="card">当前最多可包装 '+fmt(s.stock*10)+' 份。原料用尽后生产暂停。</div><small>模拟从备用仓补齐缺口，即时到货，按当前时刻重新计算排程。</small><button class="primary" id="supply">模拟补货 '+s.short+' kg</button>')
 $('supply').onclick=()=>change({stock:s.total/10},'备用仓补货 '+s.short.toFixed(1)+' kg')
 return
 }
 if(s.veg<s.total){
  show('蔬菜供应预警','<p>蔬菜备料最多支持 '+fmt(s.veg)+' 份，距离本次计划还差 '+fmt(s.total-s.veg)+' 份。请先补齐缺口。</p><button class="primary" id="resolve">查看补货建议</button>')
  $('resolve').onclick=()=>store.buy()
  return
 }
 let options=modes.map(([label,,cost],i)=>[label,capacity(i,s.fault),cost])
 show('排产方案推演','<p>已包装 '+fmt(s.done)+' 份，剩余 '+fmt(s.total-s.done)+' 份。目标在 11:35 前完成包装。</p>'+ (s.fault?'<p style="color:orange">已计入 2 号机故障造成的产能损失。</p>':'')+options.map(([name,rate,cost],i)=>{
 let end=Math.ceil(minute+(s.total-s.exact)/rate-1e-6)
 return '<div class="card"><div class="row"><b>'+name+'</b><strong>'+clock(end)+' 完成</strong></div><small>'+rate+' 份/分钟　·　模拟增量成本 ¥'+cost+'</small><div class="row"><span>'+(end>215?'延迟 '+(end-215)+' 分钟':'可准时完成')+'</span><button id="p'+i+'" '+(s.rate===rate||s.done===s.total?'disabled':'')+'>'+(s.rate===rate?'当前方案':'采用方案')+'</button></div></div>'
 }).join('')+'<small>按剩余份数 ÷ 有效产能推演，假设即刻切换且上游供给充足。采用后覆盖当前时间之后的计划。</small>')
 options.forEach(([label,rate],i)=>$('p'+i).onclick=()=>change({mode:i},'采用'+label))
}
let tasks=[]
if(!isolated&&!demoOrders)try{tasks=JSON.parse(localStorage.foodFlowTasks||'[]')}catch{}
let redrawTasks
function shift(note=''){
 show('班组交接','<textarea id="note" rows="2" placeholder="记录异常或待办事项"></textarea><select id="who"><option>生产主管</option><option>包装班长</option><option>仓库管理员</option><option>质检员</option><option>维修班组</option></select><button id="add" class="primary">创建交接任务</button><p>交接记录 · 独立于模拟时间轴</p><div id="tasks"></div>')
 $('note').value=note
 redrawTasks=()=>draw(false)
 function draw(persist=true){
 $('tasks').replaceChildren()
 if(!tasks.length)$('tasks').textContent='暂无交接任务'
 for(let t of tasks){let box=document.createElement('div');box.className='card';box.style.overflowWrap='anywhere';box.textContent=t.note
 let sm=document.createElement('small');sm.textContent=t.who+' · '+t.time+' · '+['待接收','处理中','已完成'][t.status];box.append(sm)
 if(t.status<2){let b=document.createElement('button');b.textContent=t.status?'确认完成':'接收任务';b.onclick=async()=>{
  if(t.incoming&&location.protocol.startsWith('http')){
   b.disabled=true
   try{
    const r=await fetch('/inbox',{method:'POST',headers:{'X-Food':'1'},body:JSON.stringify({action:'task',id:t.incoming,job:t.job,status:t.status})})
    const result=await r.json()
    if(!result.ok)alert(result.error)
   }catch{alert('请检查本机连接')}finally{b.disabled=false}
  }else{t.status++;draw()}
 };box.append(b)}
 $('tasks').append(box)}
 if(!persist)return
 if(!isolated&&!demoOrders)try{localStorage.foodFlowTasks=JSON.stringify(tasks)}catch{};ops?.save()
 }
 $('add').onclick=()=>{if(!$('note').value.trim())return $('note').focus();workOrder($('who').value,$('note').value.trim());$('note').value='';draw()};draw(false)
}
$('shift').onclick=()=>shift()
let activeRun=null,orderClock=false,clockKey='',afterShift=0
function showPlay(v){$('play').textContent=v?'Ⅱ':'▶';$('play').ariaLabel=v?'暂停':'播放'}
function play(v){playing=v;if(!orderClock)showPlay(v)}
$('play').onclick=()=>{if(orderClock)return live.toggle();if(minute>=horizon){until=0;minute=0;}play(!playing)}
$('speed').onchange=e=>speed=parseInt(e.target.value)
$('range').oninput=e=>{if(orderClock)return live.seek(+e.target.value);until=0;minute=+e.target.value;play(false);update()}
function timeline(run){
 const max=run?.total??horizon,value=run?.time??minute,format=run?.timeAt??clock
 const key=(run?'order':'lunch')+max+format(0)
 if(key!==clockKey){
  clockKey=key
  $('range').max=max
  $('range').ariaLabel=run?'订单推演时间':'模拟时间'
  $('ticks').replaceChildren()
  for(let i=0;i<=8;i++){
   const span=document.createElement('span')
   span.style.left=i*12.5+'%';span.textContent=format(i*max/8)
   $('ticks').append(span)
  }
 }
 const text=run?.clock??clock(minute)
 document.querySelector('.clock small').textContent=run?run.day+' · 推演':isolated?'独立演练':'模拟'
 $('now').textContent=text
 $('range').value=value
 $('range').setAttribute('aria-valuetext',text)
 $('range').style.background='linear-gradient(90deg,#20e7f4 '+value*100/max+'%,#405570 0)'
 showPlay(run?run.playing:playing)
}
let last='',horizon=240
function update(){
 let s=state(),key=[s.fault,s.extra,s.rate,s.delay,Math.ceil(s.end),s.done===s.total,s.short,s.done>=s.stock*10,s.veg,s.done>=s.veg].join()
 const viewEnd=s.end+(s.ticket||s.fault?25:0)
 if(Math.max(viewEnd,minute)>horizon+1e-6){
  horizon=Math.ceil(Math.max(viewEnd,minute)/120)*120
 }
 if(!orderClock)timeline(null)
 if(last!==key){
 last=key;$('total').textContent=fmt(s.total);$('extra').textContent='+'+fmt(s.extra)
 let warn=s.delay>0&&s.done<s.total
 labels[4].classList.toggle('warn',warn);labels[4].classList.toggle('fault',s.fault)
 $('scenario').textContent=s.fault?'2 号机故障 · 处理':'异常演练'
 $('scenario').classList.toggle('fault',s.fault)
 beacon.color.set(s.fault?0xff1818:0x19ef86)
 labels[4].textContent=s.fault?'包装线 · 2 号机故障':warn?'包装线 · 超负荷':'包装线'
 labels[0].classList.toggle('warn',s.short>0||s.veg<s.total);labels[0].textContent=s.short>0||s.veg<s.total?'原料仓 · 缺货':'原料仓'
 $('plan').textContent=s.short>0?'处理原料缺口':'推演排产方案'
 $('alert').innerHTML=s.short>0?(s.done>=s.stock*10?'已停产 · ':'⚠ ')+'鸡腿缺口 <b>'+(s.short)+'</b> kg':s.done===s.total?'<strong>✓ 包装完成</strong> '+clock(Math.ceil(s.end)):warn?'<b>⚠</b> 包装线预计延迟 <b>'+s.delay+'</b> 分钟':'<strong>✓</strong> 预计 '+clock(Math.ceil(s.end))+' 完成包装'
 if(!s.short&&s.total>s.veg)$('alert').innerHTML=(s.done>=s.veg?'已停产':'蔬菜缺口')+' · <b>'+fmt(s.total-s.veg)+'</b> 份'
 }
 return s
}
store=warehouse(rack,{cutaway,cam,lens,controls,show,change,state,clock,workOrder,reset,fly:(pos,zoom)=>{
 leaveCity();controls.minZoom=1.5;focus={pos,zoom}
 cam.position.copy(controls.target).add(new T.Vector3(-13,20,53))
}})
const daily=dayRun()
import {listInbox} from './supply.js'
const live=orderRun()
if(!daily&&!guided&&!isolated)live.bindPicker(listInbox,()=>{
 const job=state().shipment
 if(job&&minute<job.end)return '仓间调拨进行中，请在调拨完成后开始。'
 until=0
 $('statusBar').hidden=true
 setCargoFollow(true)
})
else $('pickOrder').hidden=true
ops=supplyHub({guided,
 orders:daily?()=>{}:live.receive,
 state,change,clock,workOrder,options:s=>modes.map(([name,,cost],i)=>[name,capacity(i,s.fault),cost]),warehouse:()=>store.enter(),buy:store.buy,tasks:()=>tasks,goods:materialPlan,
 noShort:()=>show('鸡腿备料','<p>可用库存已覆盖当前计划。</p>'),
 refreshTasks:()=>{if($('tasks'))redrawTasks?.()},
 snapshot:()=>({events,minute,tasks}),
 restore:data=>{events=data.events;minute=data.minute;tasks=data.tasks;last='';update()}
})
const tourTick=guided?journey(live,ops):null
zone=-1
const town=district({scene,B,C,S,put,flush,group,truck,glow,pipe,crate})
buildWheels(truck);for(const car of town.cars)buildWheels(car)
const updateDispatchShelf=dispatchShelf(rack,{group,crate,flush,B})
const handleBoxes=handling({T,scene,group,crate,B,R,C,flush,incoming:town.cars[0],rig:handlerRig}),showScan=scanBoard()
let followingCargo=false,lastDock='',lastPlayback=0
function setCargoFollow(on){
 if(followingCargo&&!on&&tracking>=0){tracking=-1;flight=null;$('sceneView').value='air'}
 followingCargo=on;lastDock=''
 $('scanFollow').textContent=on?'退出跟拍':'跟拍收发货'
 $('scanBoard').hidden=!on
 $('scanFollow').setAttribute('aria-pressed',String(on))
}
$('scanFollow').onclick=()=>{
 setCargoFollow(!followingCargo)
 if(!followingCargo)overview(false)
 else if(activeRun?.phase==='模拟送达')live.revisit('备货')
}
town.world.visible=false
const drawScene=exteriorLens(renderer,scene,town,truckGlass)
const lightMode=daylight({kitchen:kitchenLight(pm),scene,world:town.world,surface:town.surface,renderer,grid,sun,B,C,put,group,flush})
function cameraMode(name){
 photo=name;lightMode(name)
 const movingShadows=!!name
 // Focus shadow texels on the subject of the ground camera.
 const center=({line:[4,1],load:[13,0],unload:[-17,4],dock:[-18,-20],canteen:[29,5]})[name]
 const span=name==='line'?14:center?19:name?46:22
 sun.target.position.set(center?.[0]??0,0,center?.[1]??0)
 sun.target.updateMatrixWorld()
 if(name==='line')sun.position.set(-.52,.46,.72).normalize().multiplyScalar(71)
 else if(name==='air')sun.position.set(.63,.67,.48).normalize().multiplyScalar(71)
 else if(name)sun.position.set(.759,.346,.552).multiplyScalar(71)
 else sun.position.set(-16,17,14)
 sun.position.add(sun.target.position)
 rim.intensity=name==='line'?.38:name?.115:.65
 sun.shadow.radius=name==='line'?3.2:name?2.5:1.45
 Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,far:name?120:60})
 sun.shadow.camera.updateProjectionMatrix()
 // The decorative ring-road truck otherwise passes directly through the near lens.
 town.cars[2].visible=!center
 for(const car of town.cars)car.traverse(obj=>{if(obj.isInstancedMesh)obj.castShadow=movingShadows})
 renderer.shadowMap.needsUpdate=true
 town.guidance.visible=name==='air'||name==='yard'
 $('roof').hidden=name==='line'
 controls.maxPolarAngle=name&&name!=='air'?1.57:1.39
 controls.minPolarAngle=name?.035:.22
 $('sceneView').value=name||'air'
 document.body.classList.toggle('streetView',!!name&&name!=='air')
}
const V=(...a)=>new T.Vector3(...a)
function mode(enabled){
 until=0;toggleRoof(1)
 park=enabled;cameraMode(enabled?'air':'');tracking=-1;flight=null;focus=null
 town.world.visible=enabled;epoxy.visible=!enabled
 controls.minZoom=enabled?.08:.65
 document.body.classList.toggle('park',enabled)
 if(view.clientHeight!==height)size()
 $('city').classList.toggle('active',enabled);$('home').classList.toggle('active',!enabled)
}
function leaveCity(){if(park)mode(false)}
function fly(target,offset,zoom,smooth=true){
 focus=null
 if(!smooth){
  controls.target.copy(target);cam.position.copy(target).add(offset);cam.zoom=zoom;cam.updateProjectionMatrix();controls.update();return
 }
 flight={target,offset,zoom,from:controls.target.clone(),dir:cam.position.clone().sub(controls.target),z:cam.zoom,t:0}
}
function overview(smooth=true){
 if(followingCargo)setCargoFollow(false)
 store.exit();mode(true)
 let fit=Math.min(cam.right*2/88,cam.top*2/46)
 fly(V(3.2,0,-4.2),V(-18,33.5,57),fit,smooth)
}
function viewpoint(name){
 if(name==='air')return overview(false)
 const positions={
  unload:[[-20.9,2.72,6.85],[-17.95,1.03,3.59]],
  load:[[11.98,2.2,2.34],[14.04,.93,.33]],
  dock:[[-26.4,1.64,-11.25],[-18.8,1.72,-19.45]],
  canteen:[[25.98,1.38,13.98],[29.63,2.05,6.41]],
  line:[[-2.76,2.48,6.72],[4,1.46,1.28]],
  yard:[[-20.5,5.3,13.4],[0,2,-1.5]]
 }
 const [at,look]=positions[name]
 store.exit();mode(true);cameraMode(name)
 controls.minZoom=.62
 fly(V(...look),V(...at).sub(V(...look)),1,false)
}
function takeCamera(){
 if(followingCargo)setCargoFollow(false)
 if(tracking>=0){tracking=-1;flight=null}
 if($('sceneView').value==='tracking')$('sceneView').value='air'
}
for(const id of ['reset','city','home','plus','minus'])$(id).addEventListener('click',takeCamera)
renderer.domElement.addEventListener('pointerdown',takeCamera,true)
renderer.domElement.addEventListener('wheel',takeCamera,{passive:true,capture:true})
$('sceneView').onchange=e=>{setCargoFollow(false);viewpoint(e.target.value)}
window.addEventListener('hashchange',()=>{
 const name=location.hash.slice(1)
 if(!isolated&&['dock','line','yard','canteen','air',''].includes(name))viewpoint(name||'air')
})
function factory(){
 toggleRoof(1)
 if(!park){flight=null;reset();return}
 cameraMode('');tracking=-1;store.exit()
 fly(V(-1.49,1.88,0),V(-22.6,25.8,49),1)
 flight.inside=true
}
$('city').onclick=()=>overview()
$('seeLine').onclick=()=>{
 setCargoFollow(false)
 toggleRoof(1)
 cameraMode('air');tracking=-1
 fly(V(2,1.8,3),V(-7,23,48),Math.min(1.5,cam.right/12,cam.top/6))
}
$('home').onclick=factory
$('reset').onclick=()=>park?overview():reset()
$('routes').onclick=()=>ops.show(3)
function trackVehicle(i){
 cameraMode('air');until=0;flight=null;tracking=i
 $('sceneView').value='tracking'
}
function follow(i){
 takeCamera()
 trackVehicle(i)
 fly(town.cars[i].position.clone(),V(i===0?-12:9,44,34),Math.min(1.75,cam.right/10,cam.top/5))
}
$('follow').onclick=()=>{
 const wasTracking=tracking>=0
 takeCamera()
 if(wasTracking)overview();else follow(1)
}
const pins=[
 ['二号仓',[-18,4.8,-24],()=>transfer()],
 ['中央厨房',[0,3.6,-4],()=>daily||live.enabled()?viewpoint('line'):factory()],
 ['永联学校',[9,5.6,-24],()=>destination(0)],
 ['企业食堂',[30,3.5,3],()=>destination(1)]
].map(([title,xyz,action])=>{
 const b=document.createElement('button');b.className='outdoor tag pin';b.textContent=title;b.onclick=()=>{takeCamera();action()};view.append(b)
 return {b,v:V(...xyz),action}
})
const bounds=[[-18,2,-23,16,6,9],[0,2,0,41,5,15],[16,2,-22,32,6,13],[30,2,2,9,5,15]].map(([x,y,z,w,h,d])=>new T.Box3().setFromCenterAndSize(V(x,y,z),V(w,h,d)))
function pickCity(){
 const hit=ray.intersectObjects(town.cars.filter(car=>car.visible),true)[0]
 if(hit){follow(hit.object.userData.route);return}
 let near=Infinity,id=-1
 bounds.forEach((b,i)=>{const p=ray.ray.intersectBox(b,V());if(p&&p.distanceTo(ray.ray.origin)<near){near=p.distanceTo(ray.ray.origin);id=i}})
 if(id>=0)pins[id].action()
}
function projectPark(){
 const occupied=[]
 const run=orderClock?activeRun:null
 const status=run?.phase==='净菜加工'?('加工 '+run.percent+'%'):run?.phase
 const title='中央厨房'+(status&&status!=='模拟送达'?' · '+status:'')
 if(pins[1].b.textContent!==title)pins[1].b.textContent=title
 for(let {b,v} of pins){
  const p=v.clone().project(lens)
  b.hidden=photo!=='air'||tracking>=0||Math.abs(p.x)>1||Math.abs(p.y)>1||p.z>1
  if(b.hidden)continue
  const w=b.offsetWidth/2,h=b.offsetHeight,x=T.MathUtils.clamp((1+p.x)*width/2,w+4,width-w-4),y=(1-p.y)*height/2
  let top=Math.max(h+6,y-Math.min(38,height*.041))
  if(x-w<300||x+w>width-150)top=Math.max(top,56+h)
  for(const r of occupied)if(Math.abs(x-r.x)<r.w+w+4&&Math.abs(top-r.top)<h+6)top=r.top+h+6
  occupied.push({x,top,w})
  b.style.left=x+'px';b.style.top=top+'px';b.style.setProperty('--h',Math.max(0,y-top)+'px')
 }
}
function destination(i){
 show(i?'企业食堂':'永联学校','<div class="card"><b>中央厨房 → '+(i?'企业食堂':'永联学校')+'</b><p>园区模拟线路 · '+(i?'环线配送车':'学校冷链专车')+'</p><small>'+(i?'企业食堂为示意建筑，具体站点尚未核定。':'校园参考南丰小学永联校区公开照片，布局及比例为演示。')+'</small></div>'+(i?'<button id="streetScene">查看近景</button>':'')+'<button id="ride" class="primary">跟随配送车</button><button id="dispatchList">查看分拣配送</button>')
 if(i)$('streetScene').onclick=()=>{modal.close();viewpoint('canteen')}
 $('ride').onclick=()=>{modal.close();follow(i?2:1)}
 $('dispatchList').onclick=()=>{modal.close();ops.show(3)}
}
const available=s=>80-(s.refills||[]).filter(r=>r.code.startsWith('TD-D')).reduce((a,r)=>a+r.qty,0)-(s.shipment?.qty||0)
$('transfer').onclick=()=>transfer()
function transfer(n){
 const s=state(),g=materialPlan(s)[3],left=available(s),job=s.shipment
 if(job){
  const arrived=minute>=job.end
  show('二号仓 → 中央厨房','<div class="card">土豆 · '+job.qty+' kg<p>'+job.code+'　 ·　'+(arrived?'已到达，等待验收':'在途，预计 '+clock(Math.ceil(job.end))+' 到达')+'</p>二号仓可用 '+left+' kg</div><button id="receive" class="primary">'+(arrived?'确认模拟验收入库':'跟随调拨车')+'</button>')
  $('receive').onclick=()=>{
   if(!arrived){modal.close();follow(0);play(true);return}
   change({shipment:null,refills:[...(s.refills||[]),{k:1,code:job.code,qty:job.qty}]},'二号仓土豆入库 '+job.qty+' kg')
   overview();message('已入库 '+job.qty+' kg · '+job.code,'查看库存',()=>store.buy(),9000)
  };return
 }
 show('仓间调拨 · 土豆','<div class="card"><div class="row"><b>二号仓</b><strong>可用 '+left+' kg</strong></div><p>↓　冷链调拨 · 模拟行程 1 分钟</p><div class="row"><b>中央厨房</b><strong>结存 '+g.balance.toFixed(2)+' kg</strong></div><p>午餐订单缺口 '+g.shortage+' kg</p></div><label>调拨数量（kg）<input id="amount" type="number" step="1" min="1" max="'+left+'" value="'+(n??Math.min(left,g.shortage||25))+'"></label><p id="validation"></p><small>确认后发车，验收入库后更新工厂库存。回放时发车将替换后续推演。</small><button class="primary" id="dispatch">确认模拟发车</button>')
 const input=$('amount')
 input.oninput=()=>{
  const ok=input.valueAsNumber>0&&input.validity.valid&&minute+1<=horizon
  $('validation').textContent=minute+1>horizon?'请将时间轴移至更早时刻':ok?'调出后余量 '+(left-input.valueAsNumber)+' kg':'请输入不超过可用库存的正整数'
  $('dispatch').disabled=!ok
 };input.oninput()
 $('dispatch').onclick=()=>{
  const qty=input.valueAsNumber
  change({shipment:{qty,code:'TD-D'+String(1+(s.refills||[]).length).padStart(2,'0'),start:minute,end:minute+1}},'二号仓调出土豆 '+qty+' kg')
  overview(false);play(true);until=0
 }
}
let until=0,roofOpen=1,roofTarget=1
function toggleRoof(open){
 roofTarget=open
 $('roof').textContent=open?'合上屋顶':'打开屋顶'
}
$('roof').onclick=()=>toggleRoof(1-roofTarget)
function message(txt,label,action,ms=4000){
 $('statusBar').hidden=false;$('notice').textContent=txt;$('act').textContent=label;$('act').onclick=action;until=performance.now()+ms
}
// Only the guided tour opts in automatically. Ordinary orders preserve the chosen camera.
function directOrder(run){
 if(run.playback!==lastPlayback){
  lastPlayback=run.playback
  if(guided)setCargoFollow(!!run.cargo)
  else lastDock=''
 }
 if(!followingCargo||!run.cargo)return
 const local=run.phase==='备货'&&!run.stock.bins[run.cargo.index].gap
 const shot=({'新订单':'picking','补货':'supply','备货':run.stock.release>0?'restocked':local?'local':'unload','等线':'line','净菜加工':'line',
  '分拣装车':'load','配送':'delivery','模拟送达':'arrival'})[run.phase]
 if(shot!==lastDock){
  lastDock=shot
  if(['picking','restocked','local'].includes(shot)){
   cameraMode('unload');tracking=-1;flight=null
   fly(V(-14.1,.94,1.79),V(-1,2.85,5.7),1,false)
  }else if(shot==='supply'||shot==='delivery'){
   // Start tracking after drive() places the right vehicle for this frame.
   trackVehicle(shot==='supply'?0:1)
   fly(town.cars[tracking].position.clone(),V(tracking?13:-15,30,25),tracking?Math.min(2.65,cam.right/9,cam.top/5):Math.min(2.2,cam.right/11,cam.top/7),false)
  }else if(shot==='arrival'){
   cameraMode('air');tracking=-1;flight=null
   $('sceneView').value='arrival'
   const target=town.cars[1].position.clone()
   target.y=1
   fly(target,run.school?V(-9,17,28):V(-22,17,18),Math.min(2.35,cam.right/10,cam.top/6),false)
  }else viewpoint(shot)
 }
 showScan(run.sheet,run.cargo,run.phase,run.stock,run.destination)
}
function movePark(dt,s){
 if(!park)return
 roofOpen=T.MathUtils.clamp(roofOpen+Math.sign(roofTarget-roofOpen)*dt*1.4,0,1)
 town.roofPosition(roofOpen)
 const job=daily?null:s.shipment,t=(s.now-30)*10+5
 const slow=followingCargo&&['备货','分拣装车'].includes(activeRun?.phase)
 const run=tourTick?tourTick(document.hidden?0:dt):daily?daily.tick(document.hidden?0:dt):orderClock?live.tick(document.hidden?0:dt,slow?speed/Math.max(3,activeRun.sheet.rows.length):speed):null
 if(run)timeline(run)
 activeRun=run
 town.drive(t,job&&!run?T.MathUtils.clamp(s.now-job.start,0,1):null,run)
 if(run&&!daily){directOrder(run);if(guided&&run.phase==='模拟送达')$('scanBoard').hidden=true}

 if(flight){
  const f=flight,u=Math.min(1,f.t+=dt/1.05),a=u*u*(3-2*u)
  if(tracking>=0)f.target.copy(town.cars[tracking].position)
  controls.target.lerpVectors(f.from,f.target,a)
  cam.position.lerpVectors(f.dir,f.offset,a).add(controls.target)
  cam.zoom=f.z*(f.zoom/f.z)**a;cam.updateProjectionMatrix()
  if(u===1){flight=null;if(f.inside)leaveCity()}
 }else if(tracking>=0){
  const target=town.cars[tracking].position
  cam.position.add(target.clone().sub(controls.target));controls.target.copy(target)
 }
 $('follow').textContent=tracking>=0?'返回全景':'跟随车辆'
 if(performance.now()<until)return
 if(run&&(followingCargo||tracking<0)){$('statusBar').hidden=true;return}
 $('statusBar').hidden=!job&&tracking<0
 if(job&&!run){
  const arrive=minute>=job.end
  $('notice').textContent='土豆 '+job.qty+' kg · '+(arrive?'已到仓':'调拨中 '+Math.floor((minute-job.start)*100)+'%')
  $('act').textContent=arrive?'验收入库 →':'查看调拨 →';$('act').onclick=()=>transfer()
 }else if(tracking>=0){
  $('notice').textContent=['二号仓 · '+(run?.phase==='补货'?'模拟补货':'待发车'),run&&!run.school?'企业食堂配送车':'学校冷链专车','园区环线'][tracking]
  $('act').textContent='返回全景';$('act').onclick=()=>overview()
 }
}
function command(){
 const text=$('command').value.replace(/\s|[。！]/g,'')
 const q=text.match(/^(?:从|由)?(?:二号仓|2号仓)?(?:调拨|调货|调入)(土豆|马铃薯)?(\d+|[一二两三四五六七八九]?十[一二三四五六七八九]?|[一二两三四五六七八九])(公斤|千克|kg|斤)(土豆|马铃薯)?$/i)
 const num=x=>x==='两'?2:'零一二三四五六七八九'.indexOf(x)
 if(q&&Boolean(q[1])!==Boolean(q[4])){
  const [a,b]=q[2].split('十')
  const n=Number.isFinite(Number(q[2]))?Number(q[2]):b===undefined?num(a):(a?num(a):1)*10+(b?num(b):0)
  if(n>0&&Number.isSafeInteger(n))return transfer(n/(q[3]==='斤'?2:1))
 }
 if(/调拨|调货|调入/.test(text))return message('请核对指令，例如「从二号仓调拨25公斤土豆」','关闭',()=>until=0,8000)
 if(/屋顶/.test(text))return toggleRoof(/打开|开启|展开/.test(text)?1:0)
 if(/库存/.test(text))return store.buy()
 if(/仓库|原料仓/.test(text))return store.enter(4)
 if(/工厂|厨房/.test(text))return factory()
 if(/跟随|跟车/.test(text))return follow(1)
 if(/学校/.test(text))return destination(0)
 if(/食堂/.test(text))return destination(1)
 if(/全景|园区/.test(text))return overview()
 message('试试「查看库存」「进入工厂」或「调拨25公斤土豆」','关闭',()=>until=0,8000)
}
$('voicebar').onsubmit=e=>{e.preventDefault();command()}
$('mic').onclick=()=>{
 const Voice=window.SpeechRecognition||window.webkitSpeechRecognition
 const fail=()=>message('语音不可用，请输入文字指令','确定',()=>until=0)
 if(!Voice)return fail()
 const mic=new Voice();mic.lang='zh-CN';mic.onresult=e=>{$('command').value=e.results[0][0].transcript;until=0;command()}
 mic.onerror=fail;mic.onstart=()=>message('正在聆听…','停止',()=>mic.stop(),9000);mic.start()
}

const delivery=deliveryView({state,events:()=>events,capacity,fmt})
const impact=impactPanel({delivery,clock,capacity,fmt,shift,trigger:triggerFault,locate:locateFault,history:()=>events,played:()=>playing,isolated})
const autoFault=location.hash==='#fault'&&new URLSearchParams(location.search).get('drill')==='1'
function repairCrew(tech){
 const oldZone=zone
 alarm.children[1].scale.setScalar(.5)
 const crew=[-1,1].slice(0,tech).map(side=>{
  const rig=person(0,2.18,-side*PI/2,4,0,true)
  const {root,body,arms}=rig
  root.name=side<0?'repair-driver':'repair-diagnostics'
  root.visible=false
  S(0,1.668,0,.392,.25,.39,yellow)
  C(0,1.603,.026,.432,.035,yellow)
  for(const x of [-.13,.13])B(x,1.15,-.148,.052,.36,.025,amber)
  B(0,1,-.15,.425,.054,.024,yellow)
  flush(body,true)
  // Tool axes are relative to the gloved hand, not the world.
  const tool=group(arms[side<0?0:1],0,-.478,.245)
  if(side<0){
   B(0,.015,0,.073,.18,.08,dark)
   R(0,.08,.04,.124,.113,.21,yellow)
   C(0,.08,.164,.072,.076,dark,PI/2)
   C(0,.08,.274,.037,.15,steel,PI/2)
   C(0,.08,.35,.062,.048,black,PI/2)
   B(0,-.08,0,.114,.067,.13,black)
  }else{
   B(0,.08,0,.28,.357,.033,black)
   B(0,.08,-.018,.25,.32,.005,0x134260)
   for(let j=0;j<5;j++)B(-.02,.19-j*.052,-.023,.12+.05*sin(j),.017,.004,cyan)
  }
  flush(tool,true)
  return {...rig,side,tool}
 })
 zone=oldZone
 let focused=false
 return t=>{
  const zoom=smooth(t,3,5.5)-smooth(t,17.5,19.5)
  if(zoom>0||focused){
   focused=zoom>0
   const target=V(4.3+1.45*zoom,1.85-.58*zoom,3.3-1.08*zoom)
   controls.target.copy(target)
   cam.position.copy(target).add(V(-8+35*zoom,24+22*zoom,53))
   cam.zoom=Math.min(cam.right/7.5,cam.top/4.5)*(1+zoom*1.65)
   cam.updateProjectionMatrix()
  }
  for(const {side,root,body,arms,legs,tool} of crew){
   const start=3
   root.visible=t>start&&t<18
   if(!root.visible)continue
   const arrive=smooth(t,start,start+2)-smooth(t,16.35,18)
   const work=smooth(t,9,10)-smooth(t,15.8,16.35)
   const turn=sin(t*7)*work
   const stride=sin(arrive*PI*6)*.43
   root.position.x=5.75+side*(1+1.5*(1-arrive))
   root.position.y=.025*Math.abs(stride)
   body.rotation.x=work*(.07+.02*sin(t*4))
   legs[0].rotation.x=stride
   legs[1].rotation.x=-stride
   arms[0].rotation.x=-stride-work*(side<0?1.31+.055*turn:.88+.15*sin(t*4))
   arms[1].rotation.x=stride-work*(side<0?.77+.1*sin(t*3):1.12)
   tool.rotation.x=-tool.parent.rotation.x-body.rotation.x+(side>0?.42:0)
   tool.rotation.z=side<0?.36*turn:0
  }
 }
}
const drillTick=autoFault?faultTour({repairCrew,state,clock,capacity,locate:locateFault,
 stop(at){
  minute=at
  triggerFault()
 },
 reinforce(at){
  minute=at
  change({mode:1},'模拟增派两名包装员')
 },
 restore(at){
  minute=at
  const ticket=state().ticket
  change({mode:0,fault:false},'维修试机完成，恢复常规包装')
  const task=tasks.find(t=>t.batch===ticket)
  if(task)task.status=2
 }
}):null
if(autoFault){
 document.title='食忆 · 2 号包装机故障自动演示'
 size();locateFault()
}else if(isolated){
 $('replayFault').hidden=false
 $('replayFault').onclick=()=>{
  const i=events.findLastIndex((e,i)=>e.at<=minute&&e.fault&&!events[i-1]?.fault)
  if(i<0)return
  minute=Math.max(0,events[i].at-.4)
  speed=1;$('speed').selectedIndex=0
  impact.open();play(true);update()
 }
 document.title='食忆智配 · 2 号包装机故障演练'
 document.querySelector('.clock small').textContent='独立演练'
 triggerFault()
 if(location.hash==='#delivery')delivery.open()
}
let then=performance.now(),snapshot=false,lastShadow=0
function frame(now){
 if(snapshot&&($('delivery').open||modal.open||$('hub').open)){
  if(tourTick&&$('hub').open)tourTick(document.hidden?0:Math.min(.15,(now-then)/1000))
  then=now;requestAnimationFrame(frame);return
 }
 let dt=Math.min(.15,(now-then)/1000);then=now
 const manual=park&&state().shipment
 const transferring=manual&&minute<manual.end
 orderClock=park&&(!!daily||live.enabled()&&!transferring)
 $('orderRun').classList.toggle('transferHidden',!!transferring)
 if(drillTick)minute=drillTick(document.hidden?0:dt)
 else if(!orderClock&&playing&&!$('delivery').open&&!modal.open&&!$('hub').open){minute=Math.min(horizon,minute+dt*speed/10);if(minute>=horizon)play(false)}
 const s=update();store.render(s)
 if(focus){let d=focus.pos.clone().sub(controls.target).multiplyScalar(1-Math.exp(-dt*6));cam.position.add(d);controls.target.add(d);cam.zoom+=(focus.zoom-cam.zoom)*(1-Math.exp(-dt*6));cam.updateProjectionMatrix();if(d.length()<.0001&&Math.abs(focus.zoom-cam.zoom)<.001)focus=null}
 movePark(dt,s);controls.update();cam.updateMatrixWorld();syncLens();if(park)projectPark();else if(store.active)store.project();else positionLabels()
 const run=orderClock&&park?activeRun:null
 const machine=run?.machine
 if(run){
  const {time,cellBeat}=run.motion
  const line={...s,cellBeat,stops:[],idle:run.idle}
  for(const f of animate)f(time,time*1.8,line)
 }else{
  // When the simulated lunch plan is over, keep the park preview alive
  // without changing actual production, inventory or historical playback.
  if(!park||s.done<s.total)afterShift=0
  else if(!document.hidden&&(playing||minute>=horizon))afterShift+=dt*speed
  const line=afterShift?{...s,cellBeat:s.cellBeat+(s.fault?0:afterShift*.56)}:s
  for(const f of animate)f(s.motion*10+afterShift,s.exact/7.5+afterShift*1.008,line)
 }
 if(!run&&followingCargo&&!guided)setCargoFollow(false)
 updateDispatchShelf(run)
 handleBoxes(run)
 receivingBay.visible=!run?.stock
 parkedCargo.visible=!run
 if(!daily)workers[0].visible=!run?.stock
 if(daily)workers.forEach((w,i)=>{w.visible=!run||((i*5)%(workers.length-1))<Math.round((workers.length-1)*run.staffScale)||i===1&&run.phase==='分拣装车'})
 workers[14].visible=run?.phase!=='分拣装车'&&(!daily||!run||run.staffScale===1)
 truckDoors.visible=run?.phase!=='分拣装车'
 truck.visible=!run||run.outbound===0
 town.cars[1].visible=!run||run.outbound>0
 const parkedX=park?17.4:17.4+Math.pow(Math.max(0,sin(s.motion*1.05-1)),3)*16
 rollTruck(truck,!run&&Math.abs(parkedX-truck.position.x)<1)
 truck.position.x=parkedX
 if(!drillTick)impact.draw(s,!park&&!store.active,tasks)

 alarm.visible=(run?!!machine?.fault:s.fault)&&!store.active
 const flag=$('machineStop'),anchor=new T.Vector3(3.57,3.3,4).project(lens)
 flag.hidden=!alarm.visible||Math.abs(anchor.x)>.95||anchor.y>.76||anchor.y<-.95
 if(!flag.hidden){
  flag.style.left=Math.max(92,Math.min(width-92,(1+anchor.x)*width/2))+'px'
  flag.style.top=(1-anchor.y)*height/2+'px'
  beacon.color.set(now%940<470?0xff142a:0xff6851)
 }
 if(park&&now-lastShadow>(photo==='air'?140:92)){renderer.shadowMap.needsUpdate=true;lastShadow=now}
 drawScene(park?photo:"",lens)
 if(!snapshot){
  const ctx=$('overview').getContext('2d')
  ctx.drawImage(renderer.domElement,0,0,420,172)
  ctx.strokeStyle='#21fcfa';ctx.lineWidth=3;ctx.strokeRect(17,57,86,74)
  snapshot=true
  if(document.body.classList.contains('kitchenPreview')){
   viewpoint('line')
   town.guidance.visible=false
   fly(V(5.75,1.68,2.38),V(.1,3.08,4.75),1,false)
  }else if(['#dock','#line','#yard','#canteen'].includes(location.hash))viewpoint(location.hash.slice(1));else if(location.hash==='#warehouse')store.enter();else if(!isolated&&!['#warehouse','#orders','#arm','#factory'].includes(location.hash))overview(false)
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
