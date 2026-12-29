import {waves,shapes,model,TAU,PI,MAX_N} from './math.js'
import {makePlot} from './plot.js'
import {icons} from './icons.js'
import {details,saveFile} from './analysis.js'
const $=id=>document.getElementById(id)
const icon=name=>'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24">'+icons[name]+'</svg>'
document.querySelectorAll('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon))
const stage=document.querySelector('.stage'),canvas=$('canvas'),render=makePlot(canvas)
const defaults=geo=>({key:geo?'star':'square',N:geo?5:9})
const modes=[defaults(false),defaults(true)]
const state={m:null,t:0,three:false,yaw:-.44,pitch:.46,playing:false,flags:{source:true,sum:true,rings:true,grid:true}}
let geo=false, tab='equation',drawDetail, bounds,last=0,frame,drag
const current=()=>modes[Number(geo)]
const experiments=()=>geo?shapes:waves
const pressed=(id,b)=>$(id).setAttribute('aria-pressed',String(b))
const fillSlider=(elem,value)=>{
  elem.value=String(value)
  elem.style.setProperty('--pct',((Number(elem.value)-Number(elem.min))/(Number(elem.max)-Number(elem.min))*100)+'%')
}
function draw(){
  bounds=render(state)
  const p=state.t/PI
  $('angle').textContent='θ = '+p.toFixed(2)+'π'
  fillSlider($('time'),state.t/state.m.span*10000)
  $('time').setAttribute('aria-valuetext',p.toFixed(2)+' pi radians')
}
function animate(now){
  if(!state.playing)return
  if(last)state.t=(state.t+Math.min(100,now-last)*Number($('speed').value)*TAU/10000)%state.m.span
  last=now;draw()
  frame=requestAnimationFrame(animate)
}
function play(yes){
  cancelAnimationFrame(frame)
  state.playing=yes;last=0
  $('play').innerHTML=icon(yes?'pause':'play')
  $('play').setAttribute('aria-label',yes?'Pause':'Play')
  if(yes)frame=requestAnimationFrame(animate)
}
function jump(t){play(false);state.t=Math.max(0,Math.min(state.m.span,t));draw()}
function mini(key){
  const func=experiments()[key][1]
  const count=120,pts=[]
  for(let i=0;i<=count;i++){
    const t=i*TAU/count
    if(geo){
      const [x,y]=func(t);pts.push([16+10*x,12-10*y])
    } else if(key==='square'){
      pts.push([2,19],[2,5],[12,5],[12,19],[22,19],[22,5],[30,5]);break
    } else if(key==='constant'){pts.push([1,8],[31,8]);break}
    else pts.push([2+28*i/count,12-8*func(t*1.6)/({composite:2.4,complex:2,tangent:3.1}[key]||1)])
  }
  return '<svg class="mini" aria-hidden="true" viewBox="0 0 32 24"><polyline points="'+pts.map(p=>p.map(n=>n.toFixed(2)).join(',')).join(' ')+'"/></svg>'
}
function menuContent(){
  const {key}=current()
  $('picker').innerHTML=mini(key)+state.m.name+icon('chevron-down')
  $('menu').innerHTML=Object.entries(experiments()).map(([k,[name]])=>'<button type="button" tabindex="-1" role="option" aria-selected="'+(k===key)+'" data-key="'+k+'">'+mini(k)+name+(k===key?icon('check'):'')+'</button>').join('')
}
function menu(show,focus=false){
  $('menu').hidden=!show
  $('picker').setAttribute('aria-expanded',String(show))
  if(show)$('menu').querySelector('[aria-selected=true]').focus({preventScroll:true})
  else if(focus)$('picker').focus({preventScroll:true})
}
$('picker').onclick=()=>menu($('menu').hidden)
$('picker').onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();menu(true)}}
$('menu').onclick=e=>{
  const item=e.target.closest('[data-key]')
  if(!item)return
  menu(false,true);current().key=item.dataset.key;refresh()
}
$('menu').onkeydown=e=>{
  const items=Array.from($('menu').children)
  let j=items.indexOf(document.activeElement)
  if(e.key==='Tab'){menu(false,true);return}
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();menu(false,true);return}
  if(e.key==='ArrowDown')j++
  else if(e.key==='ArrowUp')j--
  else if(e.key==='Home')j=0
  else if(e.key==='End')j=items.length-1
  else if(/^[a-z]$/i.test(e.key))j=items.findIndex(v=>v.textContent.toLowerCase().startsWith(e.key.toLowerCase()))
  else return
  e.preventDefault();items[(j+items.length)%items.length].focus()
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.chooser'))menu(false)})
function setTab(id){
  tab=id
  document.querySelectorAll('[role=tab]').forEach(el=>{
    el.setAttribute('aria-selected',String(el.id===tab));el.tabIndex=el.id===tab?0:-1
  })
  drawDetail=details(state.m,tab,$('detail'),icon)
  if($('detail').clientWidth)drawDetail?.()
}
const tabs=Array.from(document.querySelectorAll('[role=tab]'))
tabs.forEach((el,i)=>{
  el.setAttribute('aria-controls','detail')
  el.onclick=()=>setTab(el.id)
  el.onkeydown=e=>{
    if(['ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault()
      const index=e.key==='Home'?0:e.key==='End'?tabs.length-1:(i+(e.key==='ArrowLeft'?-1:1)+tabs.length)%tabs.length
      tabs[index].focus();setTab(tabs[index].id)
    }
  }
})
function syncStage(){
  const f=state.flags
  $('legend').innerHTML=(f.source?'<span><b class="swatch original"></b>Original</span>':'')+(f.sum?'<span><b class="swatch sum"></b>Fourier sum</span>':'')
  $('sourceName').textContent=geo?'Original shape':'Original wave'
  const inactive=state.m.terms.length===(state.three&&geo?1:0)
  $('rings').disabled=inactive
  $('rings').parentElement.title=inactive?'No additional rotating terms at this order':''
  $('ringLabel').textContent=state.three?(geo?'Partial sums':'Harmonic layers'):'Epicycles'
  $('ringIcon').innerHTML=icon(state.three?'waves':'orbit')
  stage.classList.toggle('compact',state.three||geo||!f.rings||!state.m.terms.length)
  canvas.classList.toggle('orbit',state.three)
  canvas.setAttribute('aria-label',state.m.name+' in '+(state.three?'3D':'2D')+', N = '+state.m.N+'. '+(state.three?'Drag or use arrow keys to rotate.':'Use arrow keys to change the angle.'))
  $('orbit').hidden=!state.three
  pressed('two',!state.three);pressed('three',state.three)
  for(const id in f)$(id).checked=f[id]
  draw()
}
function refresh(){
  const {key,N}=current()
  state.m=model(geo,key,N)
  $('plotName').textContent=state.m.name
  $('choiceLabel').textContent=geo?'Shape':'Waveform'
  pressed('waves',!geo);pressed('shapes',geo)
  fillSlider($('order'),N)
  $('nVal').textContent=N
  $('dec').disabled=N<=1;$('inc').disabled=N>=MAX_N
  menuContent();syncStage();setTab(tab)
}
function order(n){current().N=Math.min(MAX_N,Math.max(1,n));refresh()}
function mode(isGeo){
  if(geo===isGeo)return
  geo=isGeo;state.t=geo?PI*.32:PI*2.12
  refresh()
}
function camera(){state.yaw=-.44;state.pitch=.46}
function reset(){
  play(false);modes[Number(geo)]=defaults(geo)
  state.t=geo?PI*.32:PI*2.12;state.three=false;camera()
  for(const id in state.flags)state.flags[id]=true
  $('speed').value=1;tab='equation'
  refresh()
}
$('waves').onclick=()=>mode(false)
$('shapes').onclick=()=>mode(true)
$('reset').onclick=reset
$('dec').onclick=()=>order(current().N-1)
$('inc').onclick=()=>order(current().N+1)
$('order').oninput=e=>order(+e.target.value)
$('time').oninput=e=>jump(+e.target.value/10000*state.m.span)
$('play').onclick=()=>play(!state.playing)
$('rewind').onclick=()=>jump(0)
for(const id in state.flags)$(id).onchange=e=>{
  state.flags[id]=e.target.checked
  if(!state.flags.sum&&!state.flags.source)state.flags[id==='sum'?'source':'sum']=true
  syncStage()
}
$('two').onclick=()=>{state.three=false;syncStage()}
$('three').onclick=()=>{state.three=true;syncStage()}
$('camera').onclick=()=>{camera();draw()}
function rotate(y,p){
  state.yaw=Math.max(-1.22,Math.min(1.22,y))
  state.pitch=Math.max(-1.15,Math.min(1.15,p));draw()
}
canvas.onpointerdown=e=>{
  if(e.button!==0)return
  const x=e.clientX-canvas.getBoundingClientRect().left
  if(!state.three&&(!bounds||x<bounds.left||x>bounds.right))return
  drag={x:e.clientX,y:e.clientY,yaw:state.yaw,pitch:state.pitch}
  canvas.setPointerCapture(e.pointerId)
  if(!state.three)jump((x-bounds.left)/(bounds.right-bounds.left)*state.m.span)
}
canvas.onpointermove=e=>{
  if(!drag)return
  if(state.three)rotate(drag.yaw-(e.clientX-drag.x)*.007,drag.pitch+(e.clientY-drag.y)*.007)
  else if(bounds)jump((e.clientX-canvas.getBoundingClientRect().left-bounds.left)/(bounds.right-bounds.left)*state.m.span)
}
canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=()=>{drag=null}
canvas.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  const d=e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1
  const hori=['ArrowRight','ArrowLeft'].includes(e.key)
  if(state.three)rotate(state.yaw+(hori?d*.08:0),state.pitch+(hori?0:d*.08))
  else jump(state.t+d*PI/50)
}
function presented(isOn){
  document.body.classList.toggle('presenting',isOn)
  $('present').innerHTML=icon(isOn?'minimize':'maximize')+(isOn?'Exit':'Present')
  window.scrollTo(0,0)
}
async function present(){
  if(document.body.classList.contains('presenting')){
    presented(false)
    if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{})
  } else {
    presented(true)
    try{await document.documentElement.requestFullscreen?.()}catch{/* The in-page layout remains available. */}
  }
}
$('present').onclick=present
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)presented(false)})
$('guide').onclick=()=>{play(false);$('help').showModal()}
$('close').onclick=()=>$('help').close()
$('help').onclick=e=>{if(e.target===$('help')){
  const b=e.target.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('help').close()
}}
function lesson(g,n){
  $('help').close();geo=g;reset();order(n);jump(0)
}
$('lesson1').onclick=()=>lesson(false,1)
$('lesson2').onclick=()=>lesson(true,4)
document.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||$('help').open||!$('menu').hidden)return
  if(e.key==='Escape'&&document.body.classList.contains('presenting')){present();return}
  if(e.target.matches('select,input:not([type=range])'))return
  if(e.code==='Space'&&!e.target.matches('button')){e.preventDefault();play(!state.playing)}
  if(['-','=','+'].includes(e.key)){e.preventDefault();order(current().N+(e.key==='-'?-1:1))}
})
$('save').onclick=()=>{
  const out=document.createElement('canvas')
  const scale=Math.max(2,canvas.width/canvas.clientWidth),w=canvas.clientWidth,h=canvas.clientHeight
  out.width=w*scale;out.height=(h+108)*scale
  const c=out.getContext('2d')
  c.scale(scale,scale)
  c.fillStyle='#0e162b';c.fillRect(0,0,w,h+108)
  for(const [x,y,col] of [[.8,.45,'#0d243c'],[.18,.46,'#22234b']]){
    const grd=c.createRadialGradient(x*w,y*h,0,x*w,y*h,w*.45)
    grd.addColorStop(0,col);grd.addColorStop(1,col+'00')
    c.fillStyle=grd;c.fillRect(0,0,w,h+108)
  }
  c.fillStyle='#fff';c.textBaseline='middle'
  c.font='bold '+(w<520?17:23)+'px Manrope, sans-serif'
  c.fillText(state.m.name,23,34)
  c.font='500 '+(w<520?13:16)+'px Inter, sans-serif'
  c.fillStyle='#b4b5ff';c.textAlign='right'
  c.fillText((state.three?'3D':'2D')+'   ·   N = '+state.m.N,w-23,34)
  c.drawImage(canvas,0,60,w,h)
  c.font='500 '+(w<520?12:15)+'px Inter, InterGreek, sans-serif'
  c.textAlign='left'
  let x=w<520?12:24
  const y=h+83
  for(const [key,label,color,dash] of [['source','Original','#ffad68',[6,4]],['sum','Fourier sum','#45e8fa',[]]]){
    if(!state.flags[key])continue
    c.strokeStyle=color;c.lineWidth=2.6;c.setLineDash(dash)
    c.beginPath();c.moveTo(x,y);c.lineTo(x+(w<520?15:26),y);c.stroke()
    x+=w<520?21:36;c.fillStyle='#d9e0f4';c.fillText(label,x,y)
    x+=c.measureText(label).width+(w<520?13:26)
  }
  c.fillStyle='#e4efff';c.textAlign='right';c.fillText($('angle').textContent,w-(w<520?12:23),y)
  const name=(geo?'shape-':'wave-')+state.m.key+'-N'+state.m.N+(state.three?'-3D':'-2D')+'.png'
  out.toBlob(blob=>{if(blob)saveFile(blob,name)})
}

reset()
new ResizeObserver(()=>{draw();if($('detail').clientWidth)drawDetail?.()}).observe(stage)
new ResizeObserver(()=>draw()).observe(canvas.parentElement)
document.fonts.ready.then(()=>{draw();if($('detail').clientWidth)drawDetail?.()})

