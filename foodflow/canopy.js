import * as T from 'three'

// Each card is a small branching spray, not a billboard of a whole tree.
export function canopy(parent){
 let seed=19321
 const random=()=>((seed=seed*16807%2147483647)/2147483647)
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=256
 const g=canvas.getContext('2d')
 function sprig(x,y,a,l,n){
  const xx=x+l*Math.cos(a),yy=y+l*Math.sin(a)
  g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy)
  g.lineWidth=.7+n*.86;g.strokeStyle='#7a6853';g.stroke()
  if(n>0){
   for(let i=-1;i<=1;i++)sprig(xx,yy,a+i*(.46+random()*.46),l*(.55+random()*.23),n-1)
  }
  if(n<=2)for(let i=0;i<5;i++){
   const t=.1+.95*random(),b=a+(i%2?1:-1)*(.44+random()*.8)
   const d=3+random()*7,c=Math.round(118+random()*134)
   g.fillStyle='rgb('+c+','+c+','+Math.round(c*.8)+')'
   g.beginPath();g.ellipse(x+(l*t)*Math.cos(a)+d*.56*Math.cos(b),y+l*t*Math.sin(a)+d*.56*Math.sin(b),d,d*.44,b,0,Math.PI*2);g.fill()
  }
 }
 sprig(128,256,-Math.PI/2,69,4)
 const tex=new T.CanvasTexture(canvas)
 const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.42,side:T.DoubleSide})
 const points=[],colors=[],uv=[],normals=[]
 function spray(x,y,z,r,tint,amount=17){
  const base=new T.Color(tint)
  for(let i=0;i<amount;i++){
   const a=i*2.4+random(),v=random()*1.66-.76,u=Math.sqrt(1-v*v),w=r*(.8+random()*.64)
   const normal=new T.Vector3(Math.sin(a)*u,v,Math.cos(a)*u)
   const right=new T.Vector3(Math.cos(a),0,-Math.sin(a))
   const up=new T.Vector3().crossVectors(normal,right)
   const center=new T.Vector3(x,y,z).addScaledVector(normal,r*.77)
   const color=base.clone().multiplyScalar((.72+random()*.42)*(1+v*.4))
   const tilt=random()*2-1
   for(const [s,t] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]]){
    const vertex=center.clone().addScaledVector(right,(s-.5+(t-.5)*tilt)*w).addScaledVector(up,(t-.5)*w).addScaledVector(normal,(t-.5)*w*.42)
    points.push(...vertex.toArray());uv.push(s,t);normals.push(normal.x,normal.y+.3,normal.z)
    colors.push(color.r,color.g,color.b)
   }
  }
 }
 function finish(){
  const geom=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:points,color:colors,normal:normals,uv}))geom.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
  mat.vertexColors=true
  const mesh=new T.Mesh(geom,mat)
  mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh)
 }
 return {spray,finish}
}
