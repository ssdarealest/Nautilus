import {createServer} from 'node:http'
import {createSync} from './sync.mjs'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,resolve,sep} from 'node:path'

const root = fileURLToPath(new URL('../../dist/',import.meta.url))
const types = {'.woff2':'font/woff2','.webmanifest':'application/manifest+json','.png':'image/png','.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript',
  '.svg':'image/svg+xml','.wasm':'application/wasm','.traineddata':'application/octet-stream'}
const policy = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
const host = process.env.HOST || '127.0.0.1'
if (process.env.SYNC_DB) process.umask(0o077)
const sync = createSync(host,process.env)
const server = createServer(async(req,res)=>{
  res.setHeader('Content-Security-Policy',policy)
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Cache-Control','no-cache')
  res.setHeader('X-Content-Type-Options','nosniff')
  try {
    const path = new URL(req.url,'http://localhost').pathname
    if (path.startsWith('/api/')) return sync(req,res,path)
    if (!['GET','HEAD'].includes(req.method)) return res.writeHead(405).end()
    if (path==='/healthz') return res.writeHead(200,{'Content-Type':'text/plain','Cache-Control':'no-store'}).end('ok')
    const file = resolve(root,'.'+(path==='/'?'/index.html':path))
    if (!file.startsWith(resolve(root)+sep) || !types[extname(file)]) return res.writeHead(404).end()
    const bytes = await readFile(file)
    res.writeHead(200,{'Content-Type':types[extname(file)]}).end(bytes)
  } catch { res.writeHead(404).end() }
})
const port = Number(process.env.PORT || 4173)
server.listen(port,host,()=>console.log('Nautilus http://'+(host.includes(':')?'['+host+']':host)+':'+server.address().port))
