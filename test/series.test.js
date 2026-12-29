import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {runInNewContext} from 'node:vm'
import { waves, shapes, PI, TAU, model, originals, waveCoeff, shapeCoeff, sample } from '../src/math.js'
import { projection, makePlot } from '../src/plot.js'
import { formula,derivation } from '../src/analysis.js'
import { icons } from '../src/icons.js'

function near(a,b,tol=1e-11){
  assert.ok(Number.isFinite(a)&&Math.abs(a-b)<=tol,a+' differs from '+b+' by more than '+tol)
}
test('Square wave has zero even terms and the proper value at every jump',()=>{
  const square=model(false,'square',50)
  for(let n=1;n<=50;n++)near(square.coeffs[n].b,n%2?4/(PI*n):0)
  for(let i=0;i<=4;i++)near(square.sum(i*PI)[1],0)
  assert.equal(originals(square).length,4)
  assert.equal(originals(model(false,'saw',9)).length,3)
  near(square.sum(PI/50)[1],1.17911310188859,1e-9)
})
test('All 510 real coefficient pairs agree with an independent midpoint integral',()=>{
  const M=65536
  for(const key of Object.keys(waves)) {
    const ys=Float64Array.from({length:M},(_,j)=>waves[key][1]((j+.5)*TAU/M-PI))
    for(let n=0;n<=50;n++){
      let a=0,b=0
      for(let j=0;j<M;j++){
        const t=((j+.5)*TAU/M-PI)*n
        a+=ys[j]*Math.cos(t);b+=ys[j]*Math.sin(t)
      }
      const v=waveCoeff(key,n)
      near(v.a,2*a/M,1e-7);near(v.b,2*b/M,1e-7)
    }
  }
})
test('All 505 complex coefficients match a direct discrete Fourier transform',()=>{
  const M=30000
  for(const key of Object.keys(shapes)){
    const xy=Array.from({length:M},(_,j)=>shapes[key][1](j*TAU/M))
    for(let n=-50;n<=50;n++){
      let re=0,im=0
      for(let j=0;j<M;j++){
        const t=j*n*TAU/M,c=Math.cos(t),s=Math.sin(t),[x,y]=xy[j]
        re+=x*c+y*s;im+=y*c-x*s
      }
      const v=shapeCoeff(key,n)
      near(v.re,re/M,1e-7);near(v.im,im/M,1e-7)
    }
  }
})
test('Finite series reconstruct exactly at their highest nonzero order',()=>{
  for(const [g,k,n] of [[false,'sine',1],[false,'constant',1],[false,'cosine',1],[false,'composite',8],[true,'heart',4],[true,'circle',1]]){
    const m=model(g,k,n)
    for(let j=0;j<=500;j++){
      const t=TAU*j/500, v=m.sum(t), ref=m.original(t)
      if(g){near(v[0],ref[0]);near(v[1],ref[1])}
      else near(v[1],ref)
    }
  }
})
test('Epicycle height is the same as the trigonometric series',()=>{
  for(const key of Object.keys(waves)){
    const m=model(false,key,50)
    for(let j=0;j<100;j++){
      const x=TAU*j/99
      const y=m.coeffs.reduce((sum,{a,b,n})=>sum+(n?a*Math.cos(n*x)+b*Math.sin(n*x):a/2),0)
      near(m.sum(x)[1],y)
    }
  }
})
test('Curves close after a period and order 50 reduces the integrated squared error',()=>{
  for(const g of [false,true]) for(const key of Object.keys(g?shapes:waves)){
    const m=model(g,key,50),n=6000
    const errors=[1,5,20,50].map(order=>sample(m,order,n,TAU).slice(0,n).reduce((e,[x,y],j)=>{
      const v=m.original(j*TAU/n)
      return e+(g?(v[0]-x)**2+(v[1]-y)**2:(v-y)**2)
    },0)/n)
    for(let j=1;j<errors.length;j++)assert.ok(errors[j]<=errors[j-1]+1e-9,key+' error grew')
    const a=m.sum(0),b=m.sum(TAU)
    near(a[0],b[0]);near(a[1],b[1])
  }
})
test('KaTeX renders formulas at every order in both compact and full modes',()=>{
  const context={}
  runInNewContext(readFileSync(new URL('../assets/vendor/katex.min.js',import.meta.url),'utf8'),context)
  for(const g of [false,true])for(const key of Object.keys(g?shapes:waves)){
    for(let n=1;n<=50;n++){
      const m=model(g,key,n)
      if(n===1)for(const line of derivation(m).lines)context.katex.renderToString(line,{throwOnError:true})
      for(const full of [true,false]){
        const markup=context.katex.renderToString(formula(m,full),{throwOnError:true})
        assert.ok(markup.includes('katex-html'))
      }
    }
  }
})
test('Three.js projection responds to rotation and preserves the center',()=>{
  const a=projection(800,400,-.4,.5,[4,2,2]), b=projection(800,400,.4,.5,[4,2,2])
  near(a(0,0,0)[0],400);near(a(0,0,0)[1],190)
  assert.ok(a(1,1,1)[0]!==b(1,1,1)[0])
})
test('Graph commands have finite coordinates in both views at phone and desktop sizes',()=>{
  const finite=(...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v))}
  const ctx=new Proxy({createLinearGradient:()=>({addColorStop:finite})},{get:(o,k)=>o[k]??finite})
  globalThis.window={devicePixelRatio:2}
  try{
    for(const [clientWidth,clientHeight] of [[340,390],[900,370]]){
      const plot=makePlot({clientWidth,clientHeight,getContext:()=>ctx})
      for(const g of [false,true])for(const key of Object.keys(g?shapes:waves)){
        for(const n of [1,9,50])for(const three of [true,false]){
          plot({m:model(g,key,n),flags:{sum:true,source:true,grid:true,rings:true},t:PI*.14,three,yaw:-.44,pitch:.46})
        }
      }
    }
  }finally{delete globalThis.window}
})
test('Controls, icons and local resources exist',()=>{
  const html=readFileSync('index.html','utf8')
  const ids=[...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])
  assert.equal(ids.length,new Set(ids).size)
  for(const [,id] of readFileSync('src/main.js','utf8').matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(id),id)
  for(const [,name] of html.matchAll(/data-icon="([^"]+)"/g))assert.ok(icons[name],name)
  for(const [,name] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(readFileSync(name).length>0,name)
})

