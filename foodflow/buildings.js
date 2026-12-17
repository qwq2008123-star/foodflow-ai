// Layout fits the simulated routes. Only the school field has a photographic reference.
// See 场景依据.md for the observed features and the unmeasured parts.
export function buildExteriors({B,C,pipe,surface,shadow,glow,school,canteen,flush,leaves}){
 const ivory=0xe8e5da,stone=0x888880,frame=0x384142,iron=0x222b2e,slate=0x495051
 const wall=(x,y,z,w,h,d,c=ivory)=>B(x,y,z,w,h,d,c,0,0,0,surface.plaster)
 const window=(x,y,z,w,h,d)=>B(x,y,z,w,h,d,0x58747b,0,0,0,surface.pane)
 // Insulated flat roofs with a recessed service deck, parapets and skylights.
 function terrace(x,z,w,d,y){
  B(x,y,z,w+.42,.19,d+.32,ivory)
  B(x,y+.105,z,w,.06,d,0x959b9d)
  for(const side of [-1,1]){
   B(x,y+.23,z+side*d/2,w+.4,.32,.14,ivory)
   B(x+side*(w/2+.1),y+.23,z,.14,.32,d,ivory)
   B(x,y+.415,z+side*d/2,w+.44,.047,.18,frame)
   B(x+side*(w/2+.1),y+.415,z,.19,.047,d,frame)
  }
  for(let a=-w/2+1.2;a<w/2-.8;a+=2.4){
   B(x+a,y+.22,z,1.94,.17,.94,frame)
   window(x+a,y+.31,z,1.84,.04,.84)
   for(const t of [-.62,0,.62])B(x+a+t,y+.35,z,.042,.045,.91,ivory)
  }
 }
 // Three storeys, an open gallery and recessed classroom entrances.
 function wing(x,z,n){
  const w=n*1.83
  wall(x,2.42,z,w,4.96,3.2)
  wall(x,.22,z,w+.08,.56,3.29,stone)
  for(let s of [-1,1]){
   wall(x+s*(w/2-.34),2.49,z+.33,.66,5.1,4.14,0x9d9e98)
   for(let i=0;i<3;i++){
    window(x+s*w*.5,.92+i*1.62,z,.07,1.13,1.82)
    for(let k=-2;k<=2;k++)B(x+s*(w*.5+.04),.92+i*1.62,z+k*.44,.08,1.14,.032,frame)
   }

  }
  for(let i=0;i<3;i++){
   const y=i*1.62
   wall(x,y+.026,z+2.015,w,.16,1.13)
   B(x,y+.111,z+2.03,w,.025,1.06,stone)
   for(let j=0;j<n;j++){
    const a=x-w/2+1.83*(j+.5)
    const door=j%3===1
    for(const s of [-1,1]){
     const front=s===1&&door
     window(a,y+(front?.745:.91),z+s*1.6,1.58,front?1.25:.898,.063)
     for(let k=-2;k<=2;k++)B(a+.387*k,y+(front?.74:.91),z+s*1.645,.033,front?1.25:.92,.054,frame)
     B(a,y+1.14,z+s*1.65,1.57,.037,.058,frame)
     if(!front)B(a,y+.44,z+s*1.645,1.63,.058,.167,stone)
    }
    if(i>0){
     for(const h of [.22,.61])B(a,y+h,z+2.453,1.83,.035,.04,frame)
     for(let k=-6;k<=6;k++)B(a+.135*k,y+.393,z+2.45,.017,.42,.021,frame)
    }
    if(door)B(a,y+1.42,z+1.667,.3,.11,.046,0x34696f)
   }
  }
  for(let j=0;j<=n;j++)wall(x-w/2+j*1.83,2.48,z+2.425,.156,5.02,.234)
  wall(x,4.96,z+2.03,w+.27,.21,1.37)
  for(let k=1;k<=2;k++){
   B(x,k*1.62,z+2.6,w+.26,.18,.23,ivory)
   B(x,k*1.62-.109,z+2.6,w+.26,.038,.21,frame)
  }
  for(const side of [-1,1])for(let i=0;i<6;i++){
   const a=x+side*(w*.5-.11-i*.135)
   B(a,2.57,z+2.71,.067,4.92,.27,0xb37744,0,side*.32)
  }
  terrace(x,z+.43,w+.24,4.38,5.06)
  shadow(x,z+2.2,w+4,5,.9)
 }
 wing(9,-26.92,9)
 wing(3.06,-22,3)
 wing(14.94,-22,3)
 // Covered link to the two front wings. Leave the delivery bay clear.
 for(let k=0;k<3;k++){
  const y=.075+k*1.62
  wall(9,y,-22,6.67,.19,1.67)
  if(k){
   for(const h of [.2,.59])B(9,y+h,-21.22,6.67,.035,.035,frame)
   for(let i=-24;i<=24;i++)B(9+i*.132,y+.395,-21.22,.018,.432,.02,frame)
  }
 }
 for(const x of [6.19,8.06,9.94,11.81])wall(x,2.44,-21.32,.165,4.96,.28)
 wall(9,4.88,-22,6.68,.23,1.98)
 // Double height shading frame and glazed bridge.
 for(let j=-6;j<=6;j++){
  window(9+j*.493,3.25,-21.082,.48,3.04,.043)
  B(9+j*.493+.24,3.25,-21.041,.045,3.12,.06,frame)
 }
 for(const y of [1.66,3.26,4.84])B(9,y,-21,6.58,.092,.24,frame)
 B(9,1.64,-20.4,6.62,.153,1.67,0x373f45)
 for(let j=-15;j<=15;j++)B(9+j*.207,1.55,-20.39,.14,.044,1.56,0xbb8456)
 for(const x of [6.05,11.95])B(x,.76,-19.85,.124,1.56,.144,frame)
 for(let k=0;k<3;k++)wall(9,-.017+k*.038,-20.44-k*.23,6.72,.132,.27,stone)
 for(const x of [7.16,12.84]){
  wall(x,.75,-15.68,.4,1.66,.53,stone)
  B(x,1.61,-15.68,.46,.066,.57,frame)
  B(x,1.41,-15.39,.24,.077,.07,0xffe4af,0,0,0,glow)
  const s=x<9?-1:1
  for(let j=0;j<9;j++){
   const a=x+s*(.65+j*1.05)
   for(let k=-4;k<=4;k++)B(a+k*.114,.56,-15.69,.025,1.14,.028,frame)
   for(const h of [.16,1.08])B(a,h,-15.69,1.06,.038,.04,frame)
   if(j%3===2)wall(a+.51*s,.58,-15.69,.21,1.28,.24,stone)
  }
 }
 for(const x of [1.58,2.39,3.3,4.2,5,5.82,6.52]){
  leaves.spray(x,.225,-14.715,.276,0x658235,22)
  leaves.spray(x+.33,.208,-14.712,.233,0x718638,25)
 }
 wall(3.92,.597,-15.21,6.02,1.35,.39,0x686660)
 wall(3.92,.091,-15.21,6.24,.32,.62,frame)
 shadow(4,-15.21,8,1.99,.92)
 // Spectator seating along the far straight, backed by a covered press box.
 for(let j=0;j<6;j++){
  const y=.19+j*.141,z=-27.05-j*.292
  wall(25.5,y/2,z,10.31,y,.302,0xbcb9b1)
  for(let k=-19;k<=19;k++){
   if(k%7===0||Math.abs(k)<3)continue
   const x=25.5+k*.26,c=(k+j)%4===0?0x53baac:0x169988
   B(x,y+.036,z,.237,.056,.197,c)
   B(x,y+.109,z-.1,.234,.19,.042,c,.13)
  }
 }
 for(let k=-1;k<=1;k++){
  const x=25.5+k*2.22
  B(x,1.42,-28.96,.093,2.84,.105,frame)
  pipe(x,2.08,-28.96,x,2.92,-26.96,.054,frame)
 }
 wall(25.5,1.05,-28.83,3.32,2.12,.32)
 window(25.5,1.73,-28.62,3.14,.53,.12)
 B(25.5,2.895,-27.97,4.97,.127,2.64,slate,-.088)
 for(let i=-9;i<=9;i++)B(25.5+i*.26,2.96,-27.97,.04,.04,2.65,stone,-.088)
 flush(school)

 // Canteen. Transparent curtain wall reveals actual tables and chairs on both floors.
 const wood=0x895d38
 for(let k=-9;k<=9;k++)B(29.7+k*.31,2.1,1.783,.067,4.21,.063,0x735335)
 for(let k=-1;k<=1;k++)for(let i=0;i<2;i++){
  const x=29.7+k*1.73,y=1.32+2.11*i
  B(x,y,1.839,1.47,.876,.086,0x272a26)
  B(x,y,1.896,1.351,.772,.029,0xffdeb2,0,0,0,glow)
  for(let j=-3;j<=3;j++)B(x,y+.076*j,1.921,1.118-(j%2)*.072,.016,.029,0x564439)
 }
 wall(29.7,2.075,.61,6.36,4.32,2.31,0x968779)
 wall(32.75,2.075,4.1,.24,4.32,4.97)
 for(let i=0;i<3;i++){
  const y=i*2.11
  wall(29.7,y,3.07,6.62,.175,7.37,0xb0a89b)
  B(29.7,y+.095,3.07,6.63,.048,7.39,frame)
  if(i===2)break
  for(let j=-2;j<=2;j++){
   const x=29.7+j*1.17
   B(x,y+1.945,4.11,.135,.053,4.07,0xffebbf,0,0,0,glow)
   if(j===0)continue
   for(const z of [2.38,3.95,5.52]){
    B(x,y+.56,z,.966,.046,.51,0xe4d0ae)
    for(const s of [-1,1]){
     B(x+s*.34,y+.32,z,.048,.48,.348,frame)
     B(x,y+.327,z+s*.435,.84,.048,.25,wood)
     B(x,y+.46,z+s*.558,.84,.259,.035,wood)
     for(const t of [-1,1])B(x+t*.28,y+.218,z+s*.435,.045,.212,.189,frame)
    }
   }
  }
  B(29.7,y+1.04,6.51,6.21,1.96,.025,0xb7ddec,0,0,0,surface.shopGlass)
  B(26.62,y+1.04,4.07,.026,1.96,4.92,0xb7ddec,0,0,0,surface.shopGlass)
  for(let j=-4;j<=4;j++)B(29.7+j*.76,y+1.06,6.57,.052,2.06,.105,iron)
  for(let j=0;j<=6;j++)B(26.56,y+1.06,6.51-j*.804,.123,2.06,.064,iron)
  for(const dy of [.27,1.62]){
   B(29.7,y+dy,6.56,6.2,.051,.091,frame)
   B(26.56,y+dy,4.13,.09,.051,4.86,frame)
  }
 }
 for(let j=-1;j<=1;j+=2){
  const x=29.7+j*3.06
  wall(x,2.07,6.53,.32,4.25,.46)
  for(let k=0;k<5;k++)B(x-j*(.2+k*.098),3.2,6.72,.049,2.04,.27,wood,0,.24)
  B(29.7+j*.102,.86,6.659,.027,.49,.035,0xbaa988)
  B(29.7+j*1.48,1,7.49,.09,2,.11,iron)
  for(let k=0;k<2;k++){
   wall(29.7+j*2.37,.229,7.13+k*.61,1.49,.63,.64,0x847e74)
   for(let a=-3;a<=3;a++){
    const x=29.7+j*2.37+a*.196
    for(let m=-1;m<=1;m++)leaves.spray(x,.586+.056*Math.cos(a*2+m),7.13+k*.61+m*.136,.184+.04*Math.sin(a*3+m),m===1?0x729245:0x4b6735,18)
   }
  }
 }
 for(let j=0;j<3;j++)wall(29.7,-.033+.065*j,7.923-.36*j,3.11,.12,.67,stone)
 B(29.7,2.053,7.16,6.76,.27,1.46,frame)
 for(let k=-3;k<=3;k++)B(29.7+k*.88,1.901,7.67,.121,.045,.123,0xffe2b3,0,0,0,glow)
 for(const k of [-1,1]){
  wall(29.7+k*3.21,4.484,3.07,.118,.419,7.33)
  wall(29.7,4.484,3.07+k*3.602,6.41,.419,.11)
  B(29.7,4.708,3.07+k*3.602,6.67,.071,.164,frame)
  B(29.7+k*3.21,4.708,3.07,.16,.071,7.31,frame)
  for(let j=0;j<5;j++)B(29.7+k*2.39,2.22+j*.125,6.87,.899,.047,.382,frame)
  for(let j=0;j<20;j++)B(29.7+k*2.39,.339+j*.074,6.83,.9,.034,.176,wood)
 }
 for(let k=-1;k<=1;k++){
  const x=29.7+k*1.36
  wall(x,4.66,.84,1.21,.74,1.1,stone)
  C(x,5.07,.84,.82,.108,frame)
  for(let i=-4;i<=4;i++)B(x,4.67+i*.062,1.403,1.04,.027,.05,frame)
 }
 // Wraparound bronze sun screen, projecting white eaves and planted terrace.
 for(const y of [2.13,4.37]){
  B(29.7,y,6.91,7.13,.146,.91,ivory)
  B(26.46,y,3.14,.65,.146,7.32,ivory)
  B(29.7,y-.094,7.33,7.12,.047,.057,iron)
  B(26.16,y-.094,3.17,.053,.047,7.36,iron)
 }
 for(let i=0;i<23;i++){
  B(26.37,3.24,1.69+i*.217,.28,2.03,.048,0xb37b4d,0,.45)
  B(29.7+(i-11)*.188,3.24,6.97,.053,2.04,.286,0xb57d50,0,-.37)
 }
 for(const x of [27.05,32.35]){
  B(x,4.57,4.2,.82,.36,3.93,stone)
  for(let j=0;j<20;j++)leaves.spray(x+.1*Math.sin(j),4.84,2.39+.188*j,.34,0x557239,22)
 }
 for(let j=0;j<6;j++)B(29.7,4.45,2.5+j*.65,3.9,.11,.633,0xb39775)
 for(let j=-1;j<=1;j++){
  C(29.7+j,4.79,4,.74,.064,ivory)
  C(29.7+j,4.64,4,.064,.31,iron)
 }
 shadow(29.7,7.11,9,3.94,.83)
 flush(canteen)
}
