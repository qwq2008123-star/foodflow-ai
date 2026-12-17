import {buildExteriors} from './buildings.js'
import {canopy} from './canopy.js'
import {campusMaterials,contacts} from './surfaces.js'
import * as T from 'three'
export function district({scene,B,C,S,put,flush,group,truck,glow,pipe,crate}){
 const world=group(scene),school=group(world),depot=group(world),canteen=group(world)
 const white=0xeff5fa, wall=0xc2d2df,roof=0x6386a8,glass=0x4e6063,road=0x3c4c64, yellow=0xe2a647
 const surface=campusMaterials(),shadow=contacts(world)
 const tile=(x,z,w,d,c,y=-.1)=>B(x,y-.05,z,w,.1,d,c===road?0xffffff:c,0,0,0,
  c===0x518658||c===0x459257||c===0x347f45?surface.grass:c===road?surface.asphalt:[0x98acbc,0x879cae,0x9cafbd,0xabbac9].includes(c)?surface.concrete:undefined)
 // Rounded base and stone lip
 for(let [y,h,inset,color] of [[-1.55,1.1,0,0x28425e],[-.48,.23,0,0x93abc1],[-.26,.17,.12,road]]){
  const s=new T.Shape(),r=2,x=-30+inset,z=-17+inset,w=66-inset*2,d=47-inset*2
  s.moveTo(x+r,z);s.lineTo(x+w-r,z);s.quadraticCurveTo(x+w,z,x+w,z+r);s.lineTo(x+w,z+d-r);s.quadraticCurveTo(x+w,z+d,x+w-r,z+d);s.lineTo(x+r,z+d);s.quadraticCurveTo(x,z+d,x,z+d-r);s.lineTo(x,z+r);s.quadraticCurveTo(x,z,x+r,z)
  const mesh=new T.Mesh(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}),color===road?surface.asphalt:new T.MeshStandardMaterial({color}))
  mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.receiveShadow=true;world.add(mesh)
 }
 tile(0,0,43,16,0x98acbc,-.065);tile(-18,-22,22,14,0x879cae);tile(16,-22,37,14,0x9cafbd)
 tile(30,2,9,24,0xabbac9)
 for(let z of [-12,11])for(let x=-28;x<35;x+=1.8)tile(x,z,.95,.06,white,-.084)
 for(let x of [-25,23.5])for(let z=-11;z<12;z+=1.8)tile(x,z,.06,.9,white,-.084)
 for(let [x,z] of [[-21,-12],[20,-12],[20,11],[-21,11],[29,11]])for(let j=-5;j<=5;j++)tile(x,z+j*.36,1.3,.17,white,-.07)
 let seed=780
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const leaves=canopy(world)
 const foliage=new T.IcosahedronGeometry(.5,1)
 function tree(x,z){
  const h=1.14+rand()*.95,r=.46+rand()*.28
  const tint=[0x546936,0x7d863b,0x527245,0x435d35,0x748337,0x435c3b][Math.floor(rand()*6)]
  C(x,h*.41,z,.102,h*.86,0x644838)
  for(let i=0;i<5;i++){
   const a=i*2.4+rand()*.65,dx=Math.cos(a)*r*.61,dz=Math.sin(a)*r*.61
   const y=h*(.74+.08*i),w=r*(.67+rand()*.28)
   pipe(x,h*.43,z,x+dx,y,z+dz,.037,0x694b37)
   put(foliage,x+dx,y,z+dz,w*.51,w*.62,w*.53,new T.Color(tint).multiplyScalar(.64+i*.09))
   leaves.spray(x+dx,y,z+dz,w*.95,tint,32)
  }
  shadow(x,z,2.9,2.4,.93)
  for(let i=0;i<5;i++)leaves.spray(x+rand()*1.08-.54,.176,z+rand()*1.08-.54,.238+rand()*.04,i%2?0x728645:0x547444,10)
 }
 function row(x,z,n,dx,dz){
  tile(x+(n-1)*dx/2,z+(n-1)*dz/2,1.6+(n-1)*dx,1.6+(n-1)*dz,0x518658,.01)
  for(let k of [-1,1]){
   const mx=x+(n-1)*dx/2,mz=z+(n-1)*dz/2
   B(mx+(dz?k*.83:0),.025,mz+(dx?k*.83:0),dx?(n-1)*dx+1.7:.12,.18,dz?(n-1)*dz+1.7:.12,0x9da6a5)
  }
  for(let i=0;i<n;i++){
   let a=x+i*dx,b=z+i*dz
   tree(a,b)
   if(i%3===1){C(a+.7,1.28,b+.4,.065,2.6,0x384150);B(a+.7,2.6,b+.55,.19,.13,.45,0xfff0bc,0,0,0,glow)}
  }
 }
 row(-28.5,-26,17,0,2.35);row(-26,15.3,12,2.32,0);row(9,15.3,11,2.32,0);row(-19,-8.7,17,2.4,0)
 row(34,-26,8,0,2.1);row(34,-8,9,0,2.25);row(-8.8,-27,6,0,2.05);row(-1,-27,6,0,2.15)
 row(.5,-16,3,2.3,0);row(14,-16,3,2.3,0);row(-16,8.65,7,2.25,0);row(10,8.65,5,2.25,0)

 // Water and bridge parapets
 function canal(x,z,w,d){
  B(x,-.079,z,w,.1,d,0xffffff,0,0,0,surface.basin)
  for(let side of [-1,1]){
   for(let i=-d/2+.3;i<d/2;i+=.36){
    const dx=x+side*(w*.5-.26-rand()*.24)
    put(foliage,dx,.01,z+i,.28,.13+rand()*.15,.37,0x737768)
    if(rand()>.38)for(let j=0;j<5;j++)B(dx+rand()*.2,.13,z+i,.029,.25+rand()*.35,.03,0x638645,0,0,rand()-.5)
   }
  }
  for(let k of [-1,1])B(x+k*w*.5,.09,z,.24,.32,d,wall)
 }
 canal(-5,-22.3,4.7,14.9);canal(5,15,5,3.8)
 for(let [x,z] of [[-5,-14.6],[5,13.3]]){
  B(x,.24,z,5.3,.11,.13,white)
  for(let i=-5;i<=5;i++)B(x+i*.51,.1,z,.09,.45,.1,white)
 }
 for(let x of [-25,23.5]){
  for(let j of [-1,1])for(let i=0;i<5;i++)tile(x+j*1.45,-5+i*2,.09,1,0x9cacbc,-.072)
 }
 // Reflective road edges, drains and tactile curbs.
 for(let z of [-10.18,9.82,13.6]){
  for(const [a,b] of [[-27,-26.5],[-23,-8],[-2,3],[7,21],[26,32]])tile((a+b)/2,z,b-a,.065,0xd5d2bd,-.058)
 }
 for(let x of [-26.97,21.85,25.32])tile(x,.14,.06,15,0xe0dbcb,-.06)
 for(let x=-22;x<22;x+=6){
  for(let z of [-10.34,9.58]){
   tile(x,z,.66,.32,0x222a31,-.045)
   for(let j=-3;j<=3;j++)tile(x+j*.082,z,.031,.316,0x869093,-.034)
  }
 }
 for(let x of [-26.1,-20.3,16.1,26.6,32.8]){
  C(x,-.064,12,.65,.06,0x252e36);C(x,-.027,12,.51,.019,0x444d52)
 }
 // Dock paving, driveway and isolated planting
 tile(10,-16.9,4.9,4.8,road,-.065)
 for(let x of [7.45,12.55]){
  B(x,.058,-16.9,.186,.262,4.8,0x8f9293,0,0,0,surface.plaster)
  for(let j=0;j<6;j++)B(x,.19,-18.9+j*.8,.205,.051,.783,0xb8b8ae)
 }
 for(let i=0;i<8;i++)tile(8.28+i*.48,-15.2,.21,.84,white,-.03)
 for(let x of [-7.6,-2.4])for(let j=0;j<12;j++)B(x,.28,-28+j*1.1,.11,.55,.11,white)
 for(let x of [-7.6,-2.4])B(x,.52,-22,.09,.09,12.4,wall)
 for(let i=0;i<5;i++){
  const x=3.1+i*.93
  B(x,.29,13.6,.1,.67,.1,white)
  B(x,.12,13.3,.13,.23,.16,wall)
 }
 B(5,.6,13.6,4.1,.08,.09,white)
 flush(world)
 // Opening roof split at the ridge
 const covers=[]
 for(const side of [-1,1]){
  const hinge=group(world,0,4.15,side*7.5)
  B(0,0,-side*3.75,34.45,.23,7.55,0x467fae)
  for(let x=-17;x<=17;x+=.46)B(x,.14,-side*3.75,.06,.09,7.56,0x92bbd6)
  for(let x of [-12,-4,4,12]){
   B(x,.2,-side*3.75,5,.13,1.8,0xb5ecff)
   for(let j=-2;j<=2;j++)B(x+j,.28,-side*3.75,.055,.06,1.8,roof)
  }
  B(0,0,0,34.7,.4,.2,white)
  flush(hinge,true);covers.push(hinge)
 }
 function roofPosition(open){
  covers.forEach((hinge,i)=>{
   hinge.visible=open<.999
   hinge.rotation.x=(i?1:-1)*open*1.54
   hinge.scale.z=1-open
   hinge.position.y=4.55+Math.sin(open*Math.PI)*.65
  })
 }
 // Distribution depot
 // Split the shell around the middle loading bay so it has real depth.
 for(const k of [-1,1]){
  B(-18+k*4.61,2.24,-23.5,5.78,4.6,8,0xd6d8d5,0,0,0,surface.cladding)
  B(-18+k*1.752,1.395,-19.327,.194,2.914,.482,0x223243)
  B(-18+k*1.605,1.395,-19.526,.112,2.914,.12,0x606971)
 }
 B(-18,3.648,-23.5,3.46,1.782,8,0xd6d8d5,0,0,0,surface.cladding)
 B(-18,1.37,-26.94,3.48,2.88,1.04,0x425159)
 B(-18,-.09,-22.87,3.44,.13,7.5,0x777877,0,0,0,surface.concrete)
 for(const z of [-20.3,-22.1,-23.9,-25.7]){
  B(-18,2.68,z,2.85,.092,.186,0xe5f5ff,0,0,0,glow)
  for(const k of [-1,1]){
   const x=-18+k*1.284
   for(const side of [-1,1])B(x+side*.346,1.21,z,.063,2.5,.081,0x206582)
   for(let level=0;level<3;level++){
    const y=.07+level*.796
    B(x,y,z-.022,.814,.083,1.8,0xe0863e)
    for(let j=-1;j<=1;j+=2){
     B(x,y+.364,z+j*.419,.64,.58,.742,level%2?0xbd945e:0x927951)
     B(x,y+.364,z+j*.419,.65,.58,.071,0xc6ab7e)
     B(x,y+.43,z+j*.419,.66,.089,.163,white)
    }
   }
  }
 }
 B(-18,2.599,-19.272,3.31,.371,.262,0x808a8e,0,0,0,surface.plaster)
 for(let i=0;i<5;i++)B(-18,2.439+i*.076,-19.132,3.32,.011,.04,0x344452)
 B(-18,2.392,-19.199,3.36,.064,.23,0x1e282b)

 B(-25.54,.17,-23.5,.125,.54,8.05,0x656d75)
 for(const x of [-25.31,-20.5,-15.5,-10.65]){
  C(x,2.24,-19.25,.095,4.45,0x687a87)
  for(const y of [.26,1.62,2.9,4.2])C(x,y,-19.25,.14,.035,0x344052)
  B(x,1.13,-19.19,.236,.34,.089,0x46515c)
  B(x,1.18,-19.13,.126,.105,.035,0xfcc032)
 }
 B(-18,4.6,-23.5,15.6,.32,8.55,0x374b56)
 B(-18,4.22,-19.345,15.5,.32,.26,0x263846)
 B(-18,4.04,-19.18,15.5,.053,.085,0xe39a44)
 for(const side of [-1,1]){
  B(-18+side*7.54,2.23,-23.45,.145,4.62,8.1,0x344955)
  for(let j=0;j<16;j++){
   const z=-27.16+j*.49
   B(-18+side*7.63,3.62,z,.055,.77,.46,glass,0,0,0,surface.pane)
   B(-18+side*7.66,1.56,z,.08,3.16,.042,0x778287)
  }
  for(let j=0;j<5;j++)B(-18+side*(7.66-j*.097),2.17,-19.11,.048,4.44,.21,0xbe7934,0,.33)
 }
 for(const x of [-20.5,-15.5]){
  B(x,2.09,-19.406,.89,4.11,.18,0x344652)
  for(let j=0;j<4;j++)B(x-.31+j*.21,2.09,-19.286,.07,4.15,.12,0x78878d)
 }
 for(let i=-25.5;i<=-10.5;i+=.36)B(i,4.8,-23.5,.055,.07,8.4,0x677c89)
 for(let x of [-23,-18,-13]){
  B(x,4.84,-23.5,3,.08,1,0x85d8f2)
  B(x,3.63,-19.47,4.6,.63,.11,glass,0,0,0,surface.pane)
  for(let j=-3;j<=3;j++)B(x+j*.62,3.63,-19.4,.047,.64,.09,white)
  if(x!==-18){
  B(x,1.44,-19.35,3.72,2.99,.27,0x354359)
  B(x,1.38,-19.18,3.36,2.737,.16,0xe3e4dd,0,0,0,surface.shutter)
  for(const k of [-1,1]){
   B(x+1.648*k,1.376,-19.08,.061,2.723,.127,0x47515b)
   for(let i=0;i<8;i++)C(x+1.651*k,.143+i*.328,-19.008,.024,.021,0xbac6c8,Math.PI/2)
  }
  B(x+.01,.09,-19.082,3.28,.041,.059,0x798286)
  B(x-1.406,1.37,-19.087,.218,.287,.022,0xb3b1a3)
  for(let j=0;j<5;j++)B(x-1.406,1.414-j*.025,-19.071,.151,.009,.005,0x404748)
  B(x-1.406,1.464,-19.071,.172,.057,.005,0xbb531e)
  B(x,.036,-19.066,3.41,.075,.068,0x15202a)
  }
  B(x,3,-19,4,.105,1.3,0x6d7b81)
  for(let j=-7;j<=7;j++)B(x+j*.274,2.931,-19,.032,.045,1.3,0x313f49)
  B(x,2.95,-18.351,4,.123,.066,0x52616a)
  B(x,2.89,-18.71,3.6,.099,.187,0x364348)
  B(x,2.831,-18.68,3.5,.049,.115,0xffecbe,0,0,0,glow)
  for(let k of [-1,1]){
   pipe(x+k*1.67,3.41,-19.4,x+k*1.67,3.06,-18.43,.039,0x445567)
   for(let j=0;j<3;j++)C(x+k*1.82,.19+j*.209,-18.55,.137,.098,0x242422)
   C(x+k*1.82,-.013,-18.55,.246,.10,0x434644)
   C(x+k*1.82,.742,-18.55,.127,.036,0x232927)
   B(x+k*1.52,.68,-19,.14,1.3,.19,0x202a34)
  }
  for(let i=0;i<6;i++)tile(x-1.28+i*.52,-18.18,.3,.16,yellow,-.081)
  shadow(x,-19.2,5,3,.88)
  for(let k of [-1,1]){C(x+k*1.82,.337,-18.55,.132,.79,yellow);tile(x+k*1.94,-17.3,.072,3.8,yellow,-.081)}
 }
 // Palletised vented totes and a compact counterbalance forklift.
 for(let k of [-1,1]){
  const x=-12.86+k*.66
  for(let j=-1;j<=1;j++)B(x+j*.43,.046,-17.12,.185,.19,1.12,0x785335)
  for(let j=-3;j<=3;j++)B(x,.158,-17.12+j*.174,1.23,.066,.151,0xb1885e)
  for(let j=0;j<3;j++)crate(x,.19+j*.581,-17.12,1.15,.98,.565,j%2?0xb7551a:0xd66821,j===2?0x638427:false)
 }
 const lift=0xe99810,iron=0x202831,rubber=0x12181a
 B(-18,.2,-16.8,1.75,.37,1.03,iron)
 B(-17.46,.64,-16.8,.71,.71,1.03,lift)
 B(-18,.48,-16.8,1.64,.24,1.08,lift)
 B(-17.88,.76,-16.8,.43,.14,.64,rubber)
 B(-17.66,.96,-16.8,.14,.48,.52,rubber,0,0,-.16)
 pipe(-18.47,.53,-16.8,-18.23,.99,-16.8,.038,iron)
 C(-18.22,.99,-16.8,.34,.056,iron)
 B(-17.98,1.7,-16.8,1.27,.078,1.14,iron)
 B(-17.57,1.82,-16.8,.13,.19,.13,yellow)
 for(let k of [-1,1]){
  const z=-16.8+k*.482
  for(let x of [-18.44,-17.46])B(x,1.13,z,.069,1.095,.066,iron)
  for(let j of [-1,1]){
   const x=-18+j*.566
   C(x,.245,z,.587,.209,rubber,Math.PI/2)
   C(x,.245,z+k*.108,.339,.034,0x889098,Math.PI/2)
   C(x,.245,z+k*.13,.185,.051,iron,Math.PI/2)
  }
  B(-18.864,1.02,z,.11,2.1,.105,iron)
  B(-18.927,1.016,z,.024,1.978,.051,0x91969d)
  B(-19.04,.482,-16.8+k*.32,.07,.796,.116,iron)
  B(-19.56,.101,-16.8+k*.32,1.102,.052,.116,iron)
  B(-17.096,.87,z,.038,.087,.081,0xcd3625)
 }
 for(const y of [.4,.8,1.97])B(-18.86,y,-16.8,.112,.098,1.02,iron)
 // Insulated wall cladding and industrial roof PV with rails and gaps

 for(let side of [-1,1])for(let i=0;i<10;i++){
  const x=-24.62+1.47*i,z=-23.5+side*2.41
  B(x,4.99,z,1.41,.08,2.36,0x18324f,.11)
  for(let j=-1;j<=1;j++)B(x+j*.67,5.03,z,.027,.026,2.39,0x7890a2,.11)
  for(let j=-2;j<=2;j++)B(x,5.044-j*.052,z+j*.47,1.4,.022,.025,0x627e96)
 }
 for(let x of [-24.4,-19.4,-14.4])B(x,3.67,-19.3,.63,.48,.07,0x155976)
 shadow(-18,-16.8,3.8,2.5,.96);shadow(-12,-17,5,2.6,.94)
 flush(depot)
 buildExteriors({B,C,pipe,surface,shadow,glow,school,canteen,flush,leaves})
 leaves.finish()
 tile(25.5,-22.2,14.6,12.6,0x459257,.02)
 const trackCircle=new T.CylinderGeometry(.5,.5,1,80)
 function stadium(r,c,y){
  const mat=c===0x388951?surface.grass:c===0xc35446?surface.track:undefined
  B(25.5,y,-22,4.6,.022,r*2,c,0,0,0,mat)
  for(let x of [23.2,27.8])put(trackCircle,x,y,-22,2*r,.022,2*r,c,0,0,0,mat)
 }
 for(let j=0;j<5;j++){stadium(4.88-j*.35,white,.045+j*.05);stadium(4.82-j*.35,0xc35446,.07+j*.05)}
 stadium(3.14,0x388951,.31)
 for(let x of [21.6,25.5,29.4])tile(x,-22,.055,4.6,white,.34)
 for(let k of [-1,1]){tile(25.5,-22+k*2.3,7.85,.056,white,.34);B(25.5+k*3.95,.74,-22,.08,.08,1.64,white);for(let j of [-1,1])B(25.5+k*3.95,.53,-22+j*.82,.07,.44,.07,white)}
 // Sport field fence and alternating turf strips
 for(let s of [-1,1]){
  for(let j=0;j<=8;j++)C(25.5-6.8+j*1.7,.66,-22+s*5.65,.055,1.3,0x44575d)
  for(let y of [.44,1.27])B(25.5,y,-22+s*5.65,13.65,.045,.045,0x68787c)
 }
 for(let i=-3;i<=3;i+=2)tile(25.5+i*.95,-22,.945,4.54,0x347f45,.326)
 // Goal nets and the rear support struts.
 for(const s of [-1,1]){
  const x=25.5+s*3.95
  for(let j=-10;j<=10;j++)pipe(x,.768,-22+j*.082,x+s*.33,.349,-22+j*.082,.008,0xc4cdbe)
  for(let j=0;j<7;j++)B(x+s*.055*j,.768-.069*j,-22,.009,.009,1.64,0xd0dad2)
  for(const k of [-1,1])pipe(x,.765,-22+k*.82,x+s*.33,.343,-22+k*.82,.028,white)
 }
 for(let j=0;j<32;j++){
  const a=j*Math.PI/16
  B(25.5+.846*Math.cos(a),.344,-22+.846*Math.sin(a),.04,.014,.174,white,0,-a)
 }
 flush(school)
 // Radius-limited rounded turns, arc-length travel
 function curve(nodes){
  const path=new T.CurvePath(),p=nodes.map(([x,z])=>new T.Vector3(x,.018,z))
  let a=p[0]
  for(let i=1;i<p.length-1;i++){
   const b=p[i],r=Math.min(1.65,p[i-1].distanceTo(b)*.46,p[i+1].distanceTo(b)*.46)
   const near=v=>b.clone().lerp(v,r/v.distanceTo(b)),u=near(p[i-1]),v=near(p[i+1])
   path.add(new T.LineCurve3(a,u));path.add(new T.QuadraticBezierCurve3(u,b,v));a=v
  }
  path.add(new T.LineCurve3(a,p.at(-1)));return path
 }
 // Approach down the west road, turn around in the apron and reverse straight to the dock.
 const approach=curve([[-23,-16.8],[-25,-11],[-25,-2]])
 const dockX=-18.76,turnRadius=(dockX+25)/2
 approach.add(new T.CubicBezierCurve3(...[[-25,-2],[-25,-2+turnRadius*4/3],[dockX,-2+turnRadius*4/3],[dockX,-2]].map(([x,z])=>new T.Vector3(x,.018,z))))
 const paths=[curve([[-23,-16.8],[-23,-12],[-25,-12],[-25,4],[-22.2,4]]),curve([[17.4,-1.18],[22.8,-1],[22.8,-12.9],[10,-12.9],[10,-17]]),curve([[1,11],[-24,11],[-24,-11],[24.8,-11],[24.8,11],[1,11]])]
 const cars=paths.map((p,i)=>{
  const car=truck.clone();car.scale.setScalar(.49);world.add(car)
  car.traverse(o=>{o.userData={route:i}});return car
 })
 const incoming=cars[0],doors=incoming.getObjectByName('rearDoors')
 B(-3.24,.69,0,.55,.08,1.9,0x42515d)
 const platform=group(incoming);flush(platform,true)
 const company=curve([[17.4,-1.18],[23,-1],[23,6],[25.8,6]])
 const arrows=[],routes=[]
 ;[paths[0],paths[1],company].forEach((p,i)=>{
  const tint=i?0x22ffdc:0xffa128
  for(let j=0;j<160;j++){
   if(!i&&j%8>4)continue
   const a=p.getPoint(j/160),b=p.getPoint((j+1)/160)
   B((a.x+b.x)/2,.012,(a.z+b.z)/2,.24,.034,a.distanceTo(b)+.03,tint,0,Math.atan2(b.x-a.x,b.z-a.z),0,glow)
  }
  const route=group(world);routes.push(route);flush(route,true)
  const glowPath=new T.TubeGeometry(p,128,.27,6,false)
  const aura=new T.Mesh(glowPath,new T.MeshBasicMaterial({color:tint,transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending}))
  route.add(aura)
  const g=group(route)
  for(let k of [-1,1])B(0,0,k*.16,.5,.055,.11,0xfffced,0,k*.78,0,glow)
  flush(g,true)
  arrows.push(Array.from({length:7},(_,j)=>{if(!j)return g;const copy=g.clone();route.add(copy);return copy}))
 })
 function place(o,path,t){
  const a=path.getPoint(t),b=path.getTangent(t)
  o.position.copy(a);o.position.y=-.065;o.rotation.y=-Math.atan2(b.z,b.x)
 }
 const cart=group(world)
 B(0,.29,0,1.65,.5,1.05,0x14868b)
 crate(0,.55,0,1.5,1,.7,0xf99534,0x90ce44)
 flush(cart,true)
 const marker=group(world)
 const guidance=group(world)
 guidance.add(...routes,marker)
 const light=new T.MeshBasicMaterial({color:0x39ffe6})
 const ring=new T.Mesh(new T.RingGeometry(1.6,1.74,52),light)
 ring.rotation.x=-Math.PI/2;ring.position.y=.1;marker.add(ring)
 const arrow=new T.Mesh(new T.ConeGeometry(.48,.85,4),light)
 arrow.rotation.z=Math.PI;marker.add(arrow)
 // Roll each wheel from the truck's real longitudinal displacement.
 // Positive motion along local +X rotates the wheel backwards around local Z.
 function rollWheels(car,routeDistance){
  const wheels=car.userData.wheels||(car.userData.wheels=[]); 
  if(!wheels.length)car.traverse(o=>{if(o.name.startsWith('wheelRig:'))wheels.push(o)})
  const state=car.userData.roll||(car.userData.roll={x:car.position.x,z:car.position.z,angle:0})
  const dx=car.position.x-state.x,dz=car.position.z-state.z
  const heading=car.rotation.y
  // Order trucks can move more than a metre per rendered frame during fast playback.
  // Use their route distance so seeking and pausing reproduce the same wheel angle.
  if(routeDistance!=null)state.angle=-routeDistance/.47
  else if(Math.abs(dx)+Math.abs(dz)<1)state.angle-=(dx*Math.cos(heading)-dz*Math.sin(heading))/(.47*car.scale.x)
  state.x=car.position.x;state.z=car.position.z
  for(const wheel of wheels)wheel.rotation.z=state.angle
 }
 function drive(t,progress,run){
  surface.wave.value=(run?.time??t)*.65
  const business=run&&!run.school
  routes[1].visible=!business;routes[2].visible=!!business
  const trip=progress??run?.inbound??0
  const order=!!run?.stock
  const ease=x=>{const v=T.MathUtils.clamp(x,0,1);return v*v*(3-2*v)}
  const driveIn=order?ease(trip/.8):trip
  place(incoming,order?approach:paths[0],driveIn)
  incoming.scale.setScalar(order?1:.49)
  if(order){
   incoming.position.y=0
   if(trip>=.8){
    incoming.rotation.y=Math.PI/2
    incoming.position.set(dockX,0,-2+2*ease((trip-.8)/.13))
   }
  }
  const open=order?ease((trip-.93)/.07):0
  doors.visible=open<1
  doors.scale.y=Math.max(.001,1-open)
  doors.position.y=3*open
  platform.visible=open>.99
  routes[0].visible=!order
  rollWheels(incoming,order?approach.getLength()*driveIn-2*ease((trip-.8)/.13):null)

  const u=((t%28)+28)%28
  const f=T.MathUtils.clamp(u/11,0,1)-T.MathUtils.clamp((u-14)/11,0,1)
  cars[1].scale.setScalar(run?1-.51*Math.min(1,run.outbound*6):.49)
  place(cars[1],business?company:paths[1],run?run.outbound:f)
  if(!run)cars[1].rotation.y+=Math.PI*(T.MathUtils.clamp((u-11)/3,0,1)+T.MathUtils.clamp((u-25)/3,0,1))
  rollWheels(cars[1],run?(business?company:paths[1]).getLength()*run.outbound:null)
  const now=run?.time??t
  place(cars[2],paths[2],((now*.021+.36)%1+1)%1)
  rollWheels(cars[2])
  for(let i of [0,business?2:1])arrows[i].forEach((a,j)=>{place(a,i===2?company:paths[i],((j+now*.6)%7+7)%7/7);a.position.y=.066})
  marker.visible=!!run
  cart.visible=['备货','等线','分拣装车'].includes(run?.phase)
  if(run){
   const inbound=run.phase==='补货'
   cart.position.set(-14+14*(run.prep+run.sort),0,6.2)
   if(inbound)marker.position.copy(incoming.position)
   else if(run.phase==='净菜加工')marker.position.set(3.15,1.4,3.41)
   else if(cart.visible)marker.position.copy(cart.position)
   else if(run.phase==='新订单')marker.position.set(-14,0,6.2)
   else marker.position.copy(cars[1].position)
   light.color.setHex(run.machine?.fault&&run.phase==='净菜加工'?0xff5346:inbound?0xffb635:0x2bffe2)
   arrow.position.y=3.3+.25*Math.sin(now*4)
   ring.scale.setScalar(inbound&&order?2.15:1+.12*Math.sin(now*4))
  }
 }
 return {world,school,depot,canteen,cars,drive,roofPosition,surface,routes,guidance}
}
