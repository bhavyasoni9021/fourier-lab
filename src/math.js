// All functions use angle in radians and a 2π reference interval.
export const PI = Math.PI, TAU = 2 * PI, MAX_N = 50
const { cos, sin, sqrt, abs, tan, asin, hypot } = Math
export const clean = v => abs(v) < 1e-12 ? 0 : v
export const wrap = x => x - TAU * Math.floor((x + PI) / TAU)
export const waves = {
  square:    ['Square wave', x => Math.sign(clean(sin(x))), 'Why only odd harmonics?', 'The second half of the wave is the negative of the first. Even harmonics cancel, so increasing N from an odd number to the next even number leaves the curve unchanged.'],
  saw:       ['Ramp / sawtooth', x => wrap(x) / PI, 'Why does the ramp ripple?', 'The ramp jumps from 1 to −1 at the period boundary. Higher harmonics narrow the ripples near the jump, but the peak overshoot persists.'],
  triangle:  ['Triangle wave', x => 2 / PI * asin(sin(x)), 'Why does it converge quickly?', 'The triangle is continuous. Its odd harmonics alternate in sign and shrink as 1/n². A few terms already capture most of its shape.'],
  sine:      ['Sine wave', sin, 'One term is enough', 'The first sine coefficient is 1. All other coefficients are zero, so moving the harmonic slider leaves the reconstruction unchanged.'],
  cosine:    ['Cosine wave', cos, 'A quarter turn ahead', 'Cosine leads sine by π/2. Only the first cosine coefficient is nonzero. At an angle of zero the vector points straight up.'],
  rectified: ['Rectified sine', x => abs(sin(x)), 'Why are the odd terms missing?', 'Rectification repeats the same arch every π radians. On the 2π interval only even harmonics survive, and the mean is 2/π.'],
  constant:  ['Constant', () => 2, 'A nonzero mean', 'The function stays at 2. Its entire value comes from the constant term a₀/2, so there are no rotating vectors.'],
  tangent:   ['Tangent-like', x => tan(0.4 * wrap(x)), 'A bounded tangent segment', 'The segment tan(0.4x) on [−π, π) repeats every 2π. The endpoints form a jump, so high frequencies are needed near the join.'],
  composite: ['Composite wave', x => 1.5*sin(x)+0.7*cos(2*x)+0.4*sin(5*x)+0.2*cos(8*x), 'Four frequencies', 'Only harmonics 1, 2, 5 and 8 contribute. Increase N past each one and watch the corresponding feature appear. At N = 8 the sum is exact.'],
  complex:   ['Complex wave', x => clean(sin(x)) > 0 ? 1.5+0.5*sin(4*x) : -0.8+0.3*cos(3*x), 'What happens at a jump?', 'Two different half-waves meet at multiples of π. As N grows, the series converges to the average of the two one-sided limits at each jump.']
}
export const shapes = {
  star: ['Star', null, 'How do the points appear?', 'A fivefold rotation repeats the shape. Only frequencies of the form 1 + 5k contribute. Compare N = 1, 4, 6 and 16 to see the tips sharpen.'],
  circle: ['Circle', t => [cos(t),sin(t)], 'A single rotating vector', 'The coefficient at n = 1 is 1. One counterclockwise rotation traces the entire unit circle, so extra terms have no effect.'],
  square: ['Square', null, 'Four identical sides', 'A quarter turn maps the square onto itself. Only frequencies of the form 1 + 4k survive. The higher terms sharpen the corners.'],
  triangle: ['Triangle', null, 'Threefold symmetry', 'One third of a turn maps the triangle onto itself. Frequencies of the form 1 + 3k combine to straighten the edges.'],
  heart: ['Heart', t => [16*sin(t)**3/17, (13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/17], 'A finite series', 'The horizontal coordinate uses sin³ θ, which splits into first and third harmonics. The vertical coordinate stops at the fourth harmonic. N = 4 draws the exact heart.']
}
// A closed polygon is parameterized at constant speed along its perimeter.
// The jumps in its velocity give exact complex coefficients by two integrations by parts.
const polygons = {}
function polygon(key, vertices) {
  const sizes = vertices.map(([x,y],j) => {
    const [u,v] = vertices[(j+1)%vertices.length]
    return hypot(x-u,y-v)
  })
  const length = sizes.reduce((x,y)=>x+y)
  let t = 0
  const segments = vertices.map(([x,y],i)=>{
    const [u,v] = vertices[(i+1)%vertices.length]
    const dt = sizes[i]*TAU/length
    const segment = {t,x,y,dx:(u-x)/dt,dy:(v-y)/dt,dt}
    t += dt
    return segment
  })
  shapes[key][1] = theta => {
    const a = theta - TAU*Math.floor(theta/TAU)
    const s = segments.findLast(seg => seg.t <= a) ?? segments[0]
    return [s.x+s.dx*(a-s.t),s.y+s.dy*(a-s.t)]
  }
  polygons[key] = segments
}
polygon('square',[[-1,-1],[1,-1],[1,1],[-1,1]])
polygon('triangle',[[0,1],[-sqrt(3)/2,-0.5],[sqrt(3)/2,-0.5]])
polygon('star',Array.from({length:10},(_,j)=>{
  const a=PI/2+TAU*j/10, r=j%2?0.4:1
  return [r*cos(a), r*sin(a)]
}))
export function shapeCoeff(key,n) {
  let re=0, im=0
  if(key==='circle') re=Number(n===1)
  else if(key==='heart') im=([0,13,-5,-2,-1][abs(n)]||0)/34 - Math.sign(n)*([0,12,0,-4][abs(n)]||0)/34
  else {
    const seg=polygons[key]
    seg.forEach(({t,x,y,dx,dy,dt},i)=>{
      if(!n) {
        re+=(x+dx*dt/2)*dt/TAU
        im+=(y+dy*dt/2)*dt/TAU
      } else {
        const prev=seg.at(i-1), vx=dx-prev.dx, vy=dy-prev.dy
        re-=(vx*cos(n*t)+vy*sin(n*t))/(TAU*n*n)
        im-=(vy*cos(n*t)-vx*sin(n*t))/(TAU*n*n)
      }
    })
  }
  return {n,re:clean(re),im:clean(im),amp:clean(hypot(re,im))}
}
const tangentValues = new Map()
function tangentB(n) {
  if (!tangentValues.has(n)) {
    // Composite Simpson integration over the smooth positive half-period.
    const steps=16384, h=PI/steps
    let s=0
    for(let i=1;i<steps;i++) s+=(i%2?4:2)*tan(0.4*i*h)*sin(n*i*h)
    tangentValues.set(n,2*s/(3*steps))
  }
  return tangentValues.get(n)
}
const integralSin = k => k%2 ? 2/k : 0
export function waveCoeff(key,n) {
  let a=0,b=0
  if (!n) a=({constant:4, rectified:4/PI, complex:0.7})[key] || 0
  else switch(key) {
    case 'square': if(n%2)b=4/(PI*n); break
    case 'saw': b=(n%2?2:-2)/(PI*n); break
    case 'sine': b=Number(n===1); break
    case 'cosine': a=Number(n===1); break
    case 'triangle': if(n%2)b=8*(-1)**((n-1)/2)/(PI*PI*n*n); break
    case 'rectified': if(!(n%2))a=-4/(PI*(n*n-1)); break
    case 'composite': a=({2:0.7,8:0.2})[n]||0; b=({1:1.5,5:0.4})[n]||0; break
    case 'tangent': b=tangentB(n); break
    case 'complex':
      a=(n===3?0.15:0)+0.25/PI*(integralSin(4+n)+integralSin(4-n))
      b=2.3/PI*integralSin(n)+(n===4?0.25:0)-0.15/PI*(integralSin(n+3)+integralSin(n-3))
      break
  }
  // Use Im[(b + i a) exp(i n θ)] for the epicycle projection.
  return {n,a,b,re:b,im:n?a:a/2,amp:n?hypot(a,b):abs(a/2)}
}
export function model(geometry, key, N) {
  const [name,original,question,note] = (geometry?shapes:waves)[key]
  const coeffs = geometry ? Array.from({length:2*N+1},(_,j)=>shapeCoeff(key,j-N)) :
    Array.from({length:N+1},(_,j)=>waveCoeff(key,j))
  const dc=coeffs[geometry?N:0]
  const terms=coeffs.filter(c=>c.n&&c.amp)
  if(geometry) terms.sort((a,b)=>b.amp-a.amp)
  const sum=(t,limit=N)=>{
    let x=dc.re, y=dc.im
    for(const {n,re,im} of terms) if(abs(n)<=limit){
      const c=cos(n*t),s=sin(n*t)
      x+=re*c-im*s; y+=re*s+im*c
    }
    return [x,y]
  }
  const range=geometry?1.35:({tangent:4.1,complex:2.55,constant:2.6,composite:3.05})[key]||1.65
  return {geometry,key,N,name,question,note,original,coeffs,dc,terms,sum,range,span:geometry?TAU:TAU*2}
}
// Each path ends at a one-sided limit. Do not connect the sides of a jump.
export function originals(m, span=m.span, start=0) {
  const cuts=[start]
  if(!m.geometry) for(let i=Math.floor(start/PI)+1;i*PI<start+span;i++)
    if(['square','complex'].includes(m.key)||(i%2&&['saw','tangent'].includes(m.key)))cuts.push(i*PI)
  cuts.push(start+span)
  return cuts.slice(1).map((hi,j)=>{
    const lo=cuts[j], count=m.geometry?600:Math.ceil(600*(hi-lo)/span)
    return Array.from({length:count+1},(_,i)=>{
      const t=lo+(hi-lo)*i/count
      return m.geometry?m.original(t):[t,m.original(t+(i===0?1e-9:i===count?-1e-9:0))]
    })
  })
}
export function sample(m,limit=m.N,count=1440,span=m.span,start=0){
  return Array.from({length:count+1},(_,i)=>{
    const t=start+span*i/count, p=m.sum(t,limit)
    return m.geometry?p:[t,p[1]]
  })
}
