import { createServer } from 'node:http'
import { cpSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
const files=['index.html','style.css','assets','src']
if(process.argv[2]==='build') {
  mkdirSync(root+'dist',{recursive:true})
  for(const file of files)cpSync(root+file,root+'dist/'+file,{recursive:true})
  console.log('Built dist/index.html')
} else {
  const types={'.css':'text/css','.js':'text/javascript','.html':'text/html','.svg':'image/svg+xml','.woff2':'font/woff2','.txt':'text/plain'}
  const local=process.argv.includes('--dist')?root+'dist/':root
  const server=createServer((req,res)=>{
    try {
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
      const file=resolve(local,pathname==='/'?'index.html':'.'+pathname)
      if(!files.some(f=>file===local+f||file.startsWith(local+f+sep))||!statSync(file).isFile())throw Error()
      const bytes=readFileSync(file)
      res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
      res.end(bytes)
    } catch {res.writeHead(404);res.end('File not found')}
  })
  server.listen(Number(process.env.PORT||4173),'127.0.0.1',()=>console.log('Local: http://127.0.0.1:'+server.address().port+'/'))
}
