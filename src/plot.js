import {PI,TAU,sample,originals} from './math.js'
import {OrthographicCamera, Vector3, Matrix4} from '../assets/vendor/three.module.min.js'

const coral='#ffad68', cyan='#45e8fa', pale='#b1bed7', axis='#91a2cd82', grid='#9eb6ea1b'
const colors=['#a087ff','#fa80c1','#ffbd68','#59e5bb','#83afff','#ea85fd']
const {sin,cos,abs,min,max}=Math
export function surface(canvas) {
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=min(3,window.devicePixelRatio||1)
  if(!w||!h)return
  const W=Math.round(w*dpr), H=Math.round(h*dpr)
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const c=canvas.getContext('2d')
  c.setTransform(W/w,0,0,H/h,0,0)
  c.clearRect(0,0,w,h)
  c.lineCap='round';c.lineJoin='round'
  return {c,w,h}
}
export function line(c,pts,color,width=1,dash=[],fill=null){
  if(!pts.length)return
  c.beginPath(); c.moveTo(...pts[0])
  for(let j=1;j<pts.length;j++)c.lineTo(...pts[j])
  if(fill){c.fillStyle=fill;c.fill()}
  if(color){c.setLineDash(dash);c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([])}
}
function dot(c,x,y,r,fill,edge,width=1){
  c.beginPath();c.arc(x,y,r,0,TAU)
  if(fill){c.fillStyle=fill;c.fill()}
  if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function tip(c,x,y,clr=cyan,r=5){
  c.shadowBlur=13;c.shadowColor=clr;dot(c,x,y,r*2,clr+'32')
  c.shadowBlur=0;dot(c,x,y,r,clr,'#f5fdff',1.6)
}
export function label(c,s,x,y,color=pale,align='center',size=13){
  c.textAlign=align;c.textBaseline='middle';c.fillStyle=color
  c.font='500 '+size+'px Inter, InterGreek, sans-serif';c.fillText(s,x,y)
}
export const piTick=i=>i===0?'0':(i<0?'−':'')+(abs(i)<=2?'':(i%2?abs(i):abs(i)/2))+'π'+(i%2?'/2':'')
const tick=n=>String(n).replace('-','−')
const points=(a,fn)=>a.map(([x,y])=>fn(x,y))
function strokeSum(c,pts,width=2.8){
  c.shadowColor='#27daf99c';c.shadowBlur=8
  line(c,pts,cyan,width);c.shadowBlur=0
}
function trace(c,pts,base){
  const shade=c.createLinearGradient(0,base-135,0,base+135)
  shade.addColorStop(0,'#14d8ff28');shade.addColorStop(.5,'#1cd8eb05');shade.addColorStop(1,'#14d8ff28')
  line(c,[[pts[0][0],base],...pts,[pts.at(-1)[0],base]],null,1,[],shade)
}
function epicycles(c,m,t,x,y,k){
  const chain=[]
  for (const [j,{n,re,im,amp}] of m.terms.entries()) {
    const u=x+k*(re*cos(n*t)-im*sin(n*t)),v=y-k*(re*sin(n*t)+im*cos(n*t))
    const color=colors[j%colors.length],r=k*amp
    if(r>=1.25) {
      dot(c,x,y,r,color+(j?'13':'10'),color+(j?'c9':'d6'),j?1.45:1.85)
      chain.push({x,y,u,v,r,color})
    }
    x=u;y=v
  }
  for(const p of chain){
    const {x,y,u,v,r,color}=p
    line(c,[[x,y],[u,v]],color,r>20?2.4:1.7)
    if(r>32){
      const a=Math.atan2(v-y,u-x)
      c.save();c.translate(u,v);c.rotate(a)
      line(c,[[-6,0],[-14,4],[-14,-4]],null,1,[],color)
      c.restore()
    }
    dot(c,x,y,r>20?4:2.5,'#f9faff',color,1.5)
  }
  return [x,y]
}
// Track the bounding box of all the rotating circles. At a jump many
// phasors can line up. Pan the circle origin to keep the entire chain visible.
function envelope(m,t) {
  let x=0,y=m.dc.im,low=0,high=0,vertical=0
  for(const {n,re,im,amp} of m.terms){
    low=min(low,x-amp);high=max(high,x+amp);vertical=max(vertical,abs(y)+amp)
    x+=re*cos(n*t)-im*sin(n*t);y+=re*sin(n*t)+im*cos(n*t)
  }
  return {low,high,vertical}
}
// A fixed scale avoids pulsing while the angle changes. Any two circles
// fit within the intervening vector lengths plus their two radii.
function fitChain(m){
  let width=0,length=0
  for(let j=m.terms.length-1;j>=0;j--){
    length+=m.terms[j].amp
    width=max(width,length+m.terms[j].amp)
  }
  let height=m.range
  for(let j=0;j<=360;j++)height=max(height,envelope(m,TAU*j/360).vertical)
  return {width,height}
}
function drawSignal({c,w,h},s,data){
  const {m,t,flags:f}=s
  const mobile=w<575, split=f.rings&&m.terms.length>0,stack=mobile&&split
  const top=stack?h*.45:0, maxScale=(h-top-57)/(m.range*2)
  const box=envelope(m,t)
  data.fit??=fitChain(m)
  const fit=data.fit
  const right=w-(mobile?19:33)
  const left=split&&!stack?min(w*.42,max(w*.37,55+fit.width*maxScale)):(mobile?39:50)
  const y0=(top+h)/2-3, space=right-left
  const room=stack?w-28:left-55
  const scale=min(maxScale,split&&!stack?min(room/fit.width,(h-24)/(2*fit.height)):Infinity)
  const X=t=>left+space*t/m.span,Y=y=>y0-y*scale
  const lo=y0-scale*m.range,hi=y0+scale*m.range
  const dy=m.range>2.7?1:0.5
  const xgrid=space/16, size=mobile?12:13
  const header=max(top+6,lo-9),bottom=min(h-28,hi+3)
  // The two halves use a shared vertical scale on wide displays.
  if(f.grid){
    for(let i=0;i<=16;i++)line(c,[[left+i*xgrid,header],[left+i*xgrid,bottom]],grid)
    for(let j=1;j<=m.range/dy;j++) for(const sign of [-1,1])
      line(c,[[left-4,Y(j*dy*sign)],[right,Y(j*dy*sign)]],grid)
  }
  line(c,[[left,header],[left,bottom]],axis,1.2)
  line(c,[[left-(split&&!stack?0:5),y0],[right+6,y0]],axis,1.2)
  for(let j=1;j<=m.range/dy;j++)for(const sign of [-1,1]){
    const value=sign*dy*j
    if(scale*dy<26&&j%2)continue
    label(c,tick(value),left-11,Y(value),pale,'right',size)
    line(c,[[left-3,Y(value)],[left+3,Y(value)]],axis)
  }
  for(let i=0;i<=8;i++){
    if(space<330&&i%2)continue
    const xx=X(i*PI/2)
    line(c,[[xx,y0-3],[xx,y0+3]],axis)
    // Offset phase labels from the steep transitions.
    label(c,piTick(i),xx+(i===8?-4:i===0?-9:0),bottom+14,pale,'center',size)
  }
  if(f.sum){
    const pts=points(data.sum,(x,y)=>[X(x),Y(y)])
    trace(c,pts,y0);strokeSum(c,pts,m.N>29?2.1:2.85)
  }
  if(f.source){
    for(const part of data.original){
      line(c,points(part,(x,y)=>[X(x),Y(y)]),coral,2.15,[7,6])
      for(const [u,v] of [part[0],part.at(-1)]){
        if(abs(v-m.original(u))>1e-5)dot(c,X(u),Y(v),2.75,'#13203a',coral,1.4)
      }
    }
    for(const part of data.original.slice(1)){
      const u=part[0][0]
      dot(c,X(u),Y(m.original(u)),2.2,coral)
    }
  }
  const x=X(t), y=Y(m.sum(t)[1])
  if(split){
    const cy=stack?top/2+4:y0
    const k=stack?min((top-16)/(2*fit.height),room/fit.width):scale
    const cx=max(14-box.low*k,min(stack?w/2:(left-28)/2+2,room+14-box.high*k))
    const R=k*m.terms[0].amp, center=cy-m.dc.im*k
    if(f.grid){
      const len=R+6
      line(c,[[cx-len,center],[cx+len,center]],'#a9b2df4d',1,[4,5])
      line(c,[[cx,center-len],[cx,center+len]],'#a9b2df4d',1,[4,5])
    }
    const [u,v]=epicycles(c,m,t,cx,center,k)
    if(f.sum&&!stack){
      line(c,[[u,v],[left-36,v]],'#bcd7ffb0',1.25,[4,5])
      line(c,[[left+2,y],[x,y]],'#bcd7ffb0',1.25,[4,5])
    }
    tip(c,u,v,'#c5a9ff',4)
  }
  if(f.sum){
    line(c,[[x,y],[x,y0]],'#7dd5e878',1.2,[3,4])
    tip(c,x,y)
  } else if(f.source) tip(c,x,Y(m.original(t)),coral,4)
  return {left,right}
}
function drawShape({c,w,h},s,data){
  const {m,t,flags:f}=s, d=min(h-25,w-46),k=d/(m.key==='square'?2.95:2.42)
  const X=x=>w/2+x*k,Y=y=>h/2-y*k
  const pt=(x,y)=>[X(x),Y(y)]
  const lo=Y(d/k/2),hi=Y(-d/k/2),l=max(18,w/2-2.25*k),r=w-l
  c.save();c.beginPath();c.rect(l,lo,r-l,hi-lo);c.clip()
  if(f.grid) for(let j=-10;j<=10;j++)if(j){
    line(c,[[X(j/4),lo],[X(j/4),hi]],grid)
    line(c,[[l,Y(j/4)],[r,Y(j/4)]],grid)
  }
  line(c,[[X(0),lo],[X(0),hi]],axis)
  line(c,[[l,Y(0)],[r,Y(0)]],axis)
  c.restore()
  for(let i=-4;i<=4;i++)if(i&&X(i/2)>l+12&&X(i/2)<r-12)label(c,tick(i/2),X(i/2),Y(0)+17)
  for(const y of [-1,-.5,.5,1])label(c,tick(y),X(0)-10,Y(y),pale,'right')
  label(c,'Re',r-2,Y(0)-15,pale,'right');label(c,'Im',X(0)+10,lo+9,pale,'left')
  if(f.sum)line(c,points(data.sum,pt),null,1,[],'#36eaff0b')
  if(f.rings)epicycles(c,m,t,X(m.dc.re),Y(m.dc.im),k)
  if(f.sum)strokeSum(c,points(data.sum,pt))
  if(f.source)line(c,points(data.original[0],pt),coral,2,[7,6])
  if(f.sum)tip(c,...pt(...m.sum(t)))
  else if(f.source)tip(c,...pt(...m.original(t)),coral)
}

// A Three.js orthographic camera projects real 3D curves into a high-DPI
// Canvas 2D pass. This also works on projectors with WebGL disabled.
export function projection(w,h,yaw,pitch,dimensions) {
  const camera=new OrthographicCamera(-1,1,1,-1,.01,200)
  camera.position.set(20*sin(yaw)*cos(pitch),20*sin(pitch),20*cos(yaw)*cos(pitch))
  camera.lookAt(0,0,0);camera.updateMatrixWorld(true)
  const view=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const v=new Vector3()
  let maxX=0,maxY=0
  for(const i of [-1,1])for(const j of [-1,1])for(const l of [-1,1]){
    v.set(i*dimensions[0],j*dimensions[1],l*dimensions[2]).applyMatrix4(view)
    maxX=max(maxX,abs(v.x));maxY=max(maxY,abs(v.y))
  }
  const k=min((w-84)/(2*maxX),(h-65)/(2*maxY))
  return (x,y,z)=>{
    v.set(x,y,z).applyMatrix4(view)
    return [w/2+v.x*k,h/2-10-v.y*k]
  }
}
function layers(m) {
  const indices=[...new Set(m.terms.map(a=>abs(a.n)))].sort((a,b)=>a-b)
  if(m.geometry)indices.pop()
  const keep=indices.length>8?Array.from({length:8},(_,j)=>indices[Math.round(j*(indices.length-1)/7)]):indices
  return keep.map(n=>{
    const coeff=m.coeffs[n]
    const term=t=>coeff.a*cos(n*t)+coeff.b*sin(n*t)
    const curve=m.geometry?sample(m,n,720):Array.from({length:1001},(_,j)=>[m.span*j/1000,term(m.span*j/1000)])
    return {n,curve,marker:t=>m.geometry?m.sum(t,n):[t,term(t)]}
  })
}
function spacePlot({c,w,h},s,data){
  const {m,flags:f,t}=s,g=m.geometry
  const X=g?1.4:(w<500?2.9:4.9),Y=g?1.4:1.6,Z=g?1.9:2.2
  const project=projection(w,h,s.yaw,s.pitch,[X,Y,Z])
  const pt=(x,y,z)=>project(g?x:(2*x/m.span-1)*X,g?y:y/m.range*Y,z)
  const rows=f.rings?data.layers:[]
  const front=rows.length?Z:0
  const line3=(a,b,color=grid,width=1)=>line(c,[project(...a),project(...b)],color,width)
  if(f.grid){
    for(let i=0;i<=8;i++){
      const u=i/4-1
      line3([X*u,0,-Z],[X*u,0,Z],'#9ab2e32f')
      line3([X*u,-Y,front],[X*u,Y,front])
      line3([-X,Y*u,front],[X,Y*u,front])
      line3([-X,0,Z*u],[X,0,Z*u])
    }
  }
  const v=sin(s.yaw)>=0?1:-1
  for(let j=rows.length-1;j>=0;j--){
    const l=rows[j],z=Z-(j+1)*2*Z/rows.length,col=colors[j%colors.length]
    const coords=points(l.curve,(x,y)=>pt(x,y,z))
    line3([-X,0,z],[X,0,z],'#9aabd65c')
    if(!g)line(c,[project(-X,0,z),...coords,project(X,0,z)],null,1,[],col+'14')
    line(c,coords,col,1.8)
    const [x,y]=project(-X*v,0,z)
    if(w>520||j%2===0)label(c,(g?'N':'n')+'='+l.n,x-9*v,y,col,v===1?'right':'left',12)
    if(f.sum)dot(c,...pt(...l.marker(t),z),3,col,'#ffffffca',1)
  }
  line3([-X,0,front],[X,0,front],axis,1.4)
  line3([g?0:-X,-Y,front],[g?0:-X,Y,front],axis)
  if(!g)for(let i=0;i<=4;i++){
    if(w<500&&i%2)continue
    const [x,y]=project((i/2-1)*X,-Y*.91,front)
    label(c,piTick(i*2),x,y+17)
  }
  if(rows.length){
    const [x,y]=project(-X*v,0,front)
    if(f.sum)label(c,'Sum',x-9*v,y,cyan,v===1?'right':'left',12)
  }
  if(f.sum)strokeSum(c,points(data.sum,(x,y)=>pt(x,y,front)),2.8)
  if(f.source)for(const segment of data.original)line(c,points(segment,(x,y)=>pt(x,y,front)),coral,2,[6,5])
  if(f.sum){
    tip(c,...pt(...(g?m.sum(t):[t,m.sum(t)[1]]),front))
  }else if(f.source)tip(c,...pt(...(g?m.original(t):[t,m.original(t)]),front),coral)
}
export function makePlot(canvas){
  let data,previous
  return s=>{
    const ctx=surface(canvas)
    if(!ctx)return
    if(previous!==s.m){
      previous=s.m
      data={original:originals(s.m),sum:sample(s.m,s.m.N,s.m.N>24?2880:1440)}
    }
    if(s.three){data.layers??=layers(s.m);spacePlot(ctx,s,data)}
    else if(s.m.geometry)drawShape(ctx,s,data)
    else return drawSignal(ctx,s,data)
  }
}
