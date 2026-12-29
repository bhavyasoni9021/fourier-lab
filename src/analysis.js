import {sample, originals, PI, TAU, clean} from './math.js'
import {surface, line, label, piTick} from './plot.js'

const palette=['#8959e9','#d04d97','#c17716','#058a80','#4266da']
const fmt=x=>Number(x.toFixed(6)).toString()
const tex=(s,displayMode=false)=>window.katex.renderToString(s,{displayMode,throwOnError:true,output:'htmlAndMathml'})
const accent=(x,i)=>'\\textcolor{'+palette[i%palette.length]+'}{'+x+'}'
const trig=(func,n,arg='x')=>'\\'+func+'('+(n===1?'':n)+arg+')'
const part=(coeff,expr,first)=>(coeff<0?'-':first?'':'+')+(Math.abs(coeff)===1?'':fmt(Math.abs(coeff)))+expr

export function formula(m,full=false){
  const N=m.N, key=m.key
  if(m.geometry){
    return 'z_{'+N+'}(\\theta)=\\sum_{n=-'+N+'}^{'+N+'} c_n\\, e^{i n\\theta}'
  }
  const f='S_{'+N+'}(x)='
  if(key==='constant')return f+'2'
  if(key==='square'||key==='triangle'||key==='saw'){
    const sq=key==='square',tri=key==='triangle'
    const factor=sq?'\\frac{4}{\\pi}':tri?'\\frac{8}{\\pi^2}':'\\frac{2}{\\pi}'
    const chunks=m.terms.map(({n,b},j)=>{
      const term=n===1?'\\sin x':'\\frac{'+trig('sin',n)+'}{'+n+(tri?'^2':'')+'}'
      return (!j?'':b<0?'-':'+')+accent(term,j)
    })
    if(chunks.length>5&&!full)chunks.splice(3,chunks.length-4,'+\\cdots')
    return f+factor+(chunks.length>1?'\\left('+chunks.join('')+'\\right)':chunks[0])
  }
  if(key==='rectified'){
    if(N<2)return f+'\\frac{2}{\\pi}'
    return f+'\\frac{2}{\\pi}-\\frac{4}{\\pi}\\sum_{k=1}^{'+Math.floor(N/2)+'}\\frac{\\cos(2kx)}{4k^2-1}'
  }
  if(key==='complex'||key==='tangent'){
    return f+(key==='complex'?'0.35+':'')+'\\sum_{n=1}^{'+N+'}'+(key==='complex'?'\\left[a_n\\cos(nx)+b_n\\sin(nx)\\right]':'b_n\\sin(nx)')
  }
  return f+m.terms.map(({n,a,b},i)=>(i?'+':'')+accent(part(a||b,trig(a?'cos':'sin',n),true),i)).join('')
}

export function derivation(m) {
  if(m.geometry) {
    const paths={
      circle:'The point follows the unit circle once counterclockwise, starting at (1, 0).',
      square:'The point travels at constant speed around a square of side 2, starting at (−1, −1) and moving right.',
      triangle:'The point starts at the top of an equilateral triangle on the unit circle and moves counterclockwise at constant speed.',
      star:'The ten vertices alternate between radii 1 and 0.4 at intervals of π/5. The point starts at the top and follows the edges at constant speed.',
      heart:'The path uses x = 16 sin³ θ and y = 13 cos θ − 5 cos 2θ − 2 cos 3θ − cos 4θ. Both coordinates are divided by 17 to normalize the shape.'
    }
    return {description:paths[m.key],lines:[
      'z(\\theta)=x(\\theta)+i\\,y(\\theta)',
      'c_n=\\frac{1}{2\\pi}\\int_{0}^{2\\pi}z(\\theta)\\,e^{-in\\theta}\\,d\\theta',
      'z_N(\\theta)=\\sum_{n=-N}^{N}c_n\\,e^{in\\theta}'
    ],note:'The constant coefficient c₀ is the average position. Each other coefficient sets a radius |cₙ| and a starting angle arg(cₙ). The sign of n sets the direction of rotation.'}
  }
  const original={
    square:'\\operatorname{sgn}(\\sin x)',
    saw:'x/\\pi',
    triangle:'\\frac{2}{\\pi}\\arcsin(\\sin x)',
    rectified:'|\\sin x|',
    constant:'2',
    sine:'\\sin x',
    cosine:'\\cos x',
    tangent:'\\tan(0.4x)',
    composite:'1.5\\sin x+0.7\\cos(2x)+0.4\\sin(5x)+0.2\\cos(8x)',
    complex:'\\begin{cases}1.5+0.5\\sin(4x), & \\sin x>0\\\\-0.8+0.3\\cos(3x), & \\sin x\\le 0\\end{cases}'
  }
  return {description:'Define the wave on [−π, π) and repeat it every 2π. The variable x is an angle in radians.',lines:[
    'f(x)='+original[m.key],
    'a_n=\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi}f(x)\\cos(nx)\\,dx',
    'b_n=\\frac{1}{\\pi}\\int_{-\\pi}^{\\pi}f(x)\\sin(nx)\\,dx',
    'S_N(x)=\\frac{a_0}{2}+\\sum_{n=1}^{N}\\big[a_n\\cos(nx)+b_n\\sin(nx)\\big]'
  ],note:'The mean a₀/2 is '+fmt(m.dc.im)+'. With N = '+m.N+', the sum includes '+m.terms.length+' nonzero oscillating '+(m.terms.length===1?'term.':'terms.')+(m.key==='tangent'?' The sine coefficients use numerical integration.':'')}
}

export function saveFile(blob,name){
  const a=document.createElement('a')
  a.download=name;a.href=URL.createObjectURL(blob);a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
const strings=x=>clean(x).toFixed(6).replace('-0.000000','0.000000')
const fmtN=n=>String(n).replace('-','−')
function coefficients(m,el,icon){
  const headers=m.geometry?['n','Re(cₙ)','Im(cₙ)','|cₙ|']:['n','aₙ','bₙ','Amplitude']
  const rows=m.coeffs.map(c=>[c.n,...(m.geometry?[c.re,c.im,c.amp]:[c.a,c.b,c.amp])])
  el.innerHTML='<div class="detailhead"><h3>'+(m.geometry?'Complex Fourier coefficients':'Fourier coefficients')+'</h3><button id="csv">'+icon('download')+'Download CSV</button></div><div class="tablebox"><table><thead><tr>'+headers.map(s=>'<th>'+s+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(([n,...a])=>'<tr><td>'+fmtN(n)+'</td>'+a.map(x=>'<td>'+strings(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><p class="hint">'+(m.geometry?'The sign of n sets the direction of rotation. Magnitude gives the radius.':'The constant term is a₀/2 = '+fmt(m.dc.im)+'. At n = 0 the amplitude column gives |a₀/2|. For n ≥ 1 it gives √(aₙ² + bₙ²).')+' Values are shown to six decimal places.</p>'
  el.querySelector('#csv').onclick=()=>saveFile(new Blob([[m.geometry?'n,real,imaginary,magnitude':'n,a_n,b_n,amplitude',...rows.map(row=>row.join(','))].join('\r\n')],{type:'text/csv'}),m.key+'-N'+m.N+'-coefficients.csv')
}

function spectrum(m,canvas){
  const {c,w,h}=surface(canvas)
  const cs=m.coeffs, hmax=Math.max(...cs.map(d=>d.amp))||1, x0=45, y0=h-29, W=w-x0-10, H=h-50
  for(let j=0;j<=4;j++){
    const y=y0-j*H/4
    line(c,[[x0,y],[w-5,y]],j?'#e5e9f3':'#b6bfd4')
    label(c,(hmax*j/4).toFixed(2),x0-8,y,'#687490','right',12)
  }
  const skip=Math.max(1,Math.ceil(cs.length*31/W))
  cs.forEach(({amp,n},i)=>{
    const x=x0+W*(i+.5)/cs.length, y=y0-H*amp/hmax, color=n===0?'#bd6412':n<0?'#a259d5':'#5753e6'
    const r=Math.min(4,W/cs.length*.32)
    if(amp){
      line(c,[[x,y0],[x,y]],color,Math.min(3,r))
      c.beginPath();c.arc(x,y,r,0,2*PI);c.fillStyle=color;c.fill()
      if(W/cs.length>54)label(c,amp.toFixed(3),x,y-13,color,'center',12)
    }
    if(!(n%skip))label(c,fmtN(n),x,y0+17,'#56627e','center',12)
  })
}
function drawCurves(m,canvas,series,reference=false,extent=m.range){
  const {c,w,h}=surface(canvas),g=m.geometry
  const X=x=>g?w/2+x*69:42+(w-67)*(x+PI)/TAU, Y=y=>h/2-y*(g?69:(h-49)/2/extent)
  const map=arr=>arr.map(([x,y])=>[X(x),Y(y)])
  const color='#dce1ed',ink='#65718a'
  for(let i=-2;i<=2;i++){
    const v=g?i/2:i*PI/2, x=X(v)
    line(c,[[x,16],[x,h-28]],i?color:'#b7bfd0')
    label(c,g?fmt(v):piTick(i),x,h-12,ink)
    const y=Y(g?v:i*extent/2)
    line(c,[[g?X(-1.55):42,y],[g?X(1.55):w-25,y]],i?color:'#b7bfd0')
    label(c,(g?v:i*extent/2).toFixed(g?1:2),(g?X(-1.55):42)-6,y,ink,'right',12)
  }
  if(reference)for(const pts of originals(m,TAU,g?0:-PI))line(c,map(pts),'#cf7626',2,[5,4])
  for(const [pts,clr,size] of series)line(c,map(pts),clr,size)
}
export function details(m,tab,el,icon){
  el.setAttribute('aria-labelledby',tab)
  if(tab==='equation'){
    const title=m.geometry?'Complex Fourier series':'Fourier series'
    const long=m.terms.length>5&&['square','triangle','saw'].includes(m.key)&&!m.geometry
    el.innerHTML='<div class="math-layout"><div style="min-width:0"><div class="math-label">'+title+' &nbsp;·&nbsp; N = '+m.N+'</div><div class="expression" tabindex="0">'+tex(formula(m),true)+'</div>'+(long?'<button class="expand-series">Show all terms</button>':'')+'</div><div class="insight"><span class="bulb">'+icon('lightbulb')+'</span><div><h3>'+m.question+'</h3><p>'+m.note+'</p></div></div></div>'
    const working=document.createElement('details')
    working.className='working'
    working.innerHTML='<summary>How are the coefficients calculated?</summary><div></div>'
    working.ontoggle=()=>{
      if(!working.open||working.lastElementChild.childElementCount)return
      const {lines,description,note}=derivation(m)
      working.lastElementChild.innerHTML='<p>'+description+'</p>'+lines.map(expr=>'<div class="expression">'+tex(expr,true)+'</div>').join('')+'<p>'+note+'</p>'
    }
    el.append(working)
    if(long)el.querySelector('.expand-series').onclick=e=>{
      const full=e.currentTarget.textContent==='Show all terms'
      el.querySelector('.expression').innerHTML=tex(formula(m,full),true)
      e.currentTarget.textContent=full?'Collapse terms':'Show all terms'
    }
    return
  }
  if(tab==='coefficients'){coefficients(m,el,icon);return}
  const head=tab==='spectrum'?'Amplitude by harmonic number n':tab==='progress'?'Progressive reconstruction':'Individual harmonic contributions'
  el.innerHTML='<div class="detailhead"><h3>'+head+'</h3><div id="options"></div></div><canvas class="chart" role="img" aria-label="'+head+'"></canvas><div class="hint" id="caption"></div>'
  const canvas=el.querySelector('canvas'), opt=el.querySelector('#options'), hint=el.querySelector('#caption')
  if(tab==='spectrum'){
    hint.textContent=m.geometry?'Each stem shows |cₙ|. Violet denotes a negative frequency and blue a positive one.':'The amber stem at n = 0 represents |a₀/2| when nonzero. Other stems show √(aₙ² + bₙ²).'
    return ()=>spectrum(m,canvas)
  }
  if(tab==='progress'){
    const orders=[...new Set([1,3,5,m.N].filter(n=>n<=m.N))]
    const series=orders.map((n,i)=>[sample(m,n,1200,TAU,m.geometry?0:-PI),n===m.N?'#4842e2':['#a262d8','#099885','#cf468e'][i],n===m.N?2.8:1.8])
    opt.innerHTML='<div class="tags"><span style="color:#b3611a">Original</span>'+orders.map((n,i)=>'<span style="color:'+series[i][1]+'">N = '+n+'</span>').join('')+'</div>'
    hint.textContent='Each curve includes every frequency up to its stated order. When two sums are identical, the higher order is drawn on top.'
    return ()=>drawCurves(m,canvas,series,true)
  }
  opt.innerHTML='<select aria-label="Isolate harmonic"><option value="all">All active terms</option>'+m.coeffs.map(({n})=>'<option value="'+n+'">'+(n?'Harmonic n = '+fmtN(n):'Constant term (DC)')+'</option>').join('')+'</select>'
  const choice=opt.querySelector('select')
  function redraw(){
    const all=choice.value==='all', selected=m.coeffs.filter(v=>all?v.amp>0:v.n===Number(choice.value))
    const series=selected.map(({n,re,im},j)=>{
      const pts=Array.from({length:1001},(_,i)=>{
        const t=(m.geometry?0:-PI)+TAU*i/1000,x=re*Math.cos(n*t)-im*Math.sin(n*t),y=re*Math.sin(n*t)+im*Math.cos(n*t)
        return m.geometry?[x,y]:[t,y]
      })
      return [pts,palette[j%5],all?1.8:2.5]
    })
    const c=selected[0]
    hint.textContent=all?(selected.length+' nonzero '+(selected.length===1?'term':'terms')+'. '+(m.geometry?'Each term traces a circle centered at the origin. Isolate a frequency to see its radius.':'The contributions add vertically to give the Fourier sum. Choose a harmonic to isolate it.')):
      (m.geometry?'Real part = '+fmt(c.re)+', imaginary part = '+fmt(c.im):c.n?'aₙ = '+fmt(c.a)+', bₙ = '+fmt(c.b):'Mean = '+fmt(c.im))+'  ·  Amplitude = '+fmt(c.amp)
    drawCurves(m,canvas,series,false,Math.max(0.05,...selected.map(v=>v.amp))*1.15)
  }
  choice.onchange=redraw
  return redraw
}

