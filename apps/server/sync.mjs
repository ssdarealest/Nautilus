import {families} from './families.mjs'
import {connections} from './connections.mjs'
import {createHash,randomBytes,randomUUID,scrypt,timingSafeEqual} from 'node:crypto'
import {DatabaseSync} from 'node:sqlite'
import {promisify} from 'node:util'

const derive = promisify(scrypt)
const sha256 = text=>createHash('sha256').update(text).digest('hex')
const packetLimit = 32*1024*1024
const lifetime = 30*24*60*60
const loopback = ['127.0.0.1','localhost','[::1]']

class ApiError extends Error {
  constructor(status,message) {
    super(message)
    this.status = status
  }
}
function fail(status,message) { throw new ApiError(status,message) }

function openDatabase(file) {
  const db = new DatabaseSync(file)
  db.exec(`
    PRAGMA trusted_schema=OFF;
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=FULL;
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      salt BLOB NOT NULL,
      hash BLOB NOT NULL,
      revision INTEGER NOT NULL DEFAULT 0,
      digest TEXT NOT NULL DEFAULT '',
      packet TEXT
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      account TEXT NOT NULL REFERENCES accounts(id),
      expires INTEGER NOT NULL
    ) STRICT;
    CREATE INDEX IF NOT EXISTS session_account ON sessions(account);
    CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
  `)
  return db
}

function checkOrigin(host,origin) {
  if (!origin && loopback.includes(host==='::1'?'[::1]':host)) return
  const url = origin && new URL(origin)
  if (!url || (origin!==url.origin && origin!==url.origin+'/') ||
      !(url.protocol==='https:' || (url.protocol==='http:' && loopback.includes(url.hostname)))) {
    throw Error('Cần đặt PUBLIC_ORIGIN là địa chỉ HTTPS của Nautilus hoặc địa chỉ cục bộ.')
  }
  return url.origin
}

function checkRequest(req,origin) {
  const port = req.socket.localPort
  const host = req.headers.host
  if (!origin) {
    if (!loopback.some(name=>host===name+(port===80?'':':'+port))) fail(403,'Máy chủ không hợp lệ.')
    origin = 'http://'+host
  }
  if (req.headers['x-nautilus']!=='1' ||
      ((req.method!=='GET' || req.headers.origin!==undefined) && req.headers.origin!==origin)) {
    fail(403,'Nguồn yêu cầu không hợp lệ.')
  }
}

function exact(value,fields) {
  return value && typeof value==='object' && !Array.isArray(value) &&
    Object.keys(value).length===fields.length && fields.every(field=>Object.hasOwn(value,field))
}

async function body(req,limit=4096,optional=false) {
  if (Number(req.headers['content-length'])>limit) fail(413,'Dữ liệu gửi lên quá lớn.')
  const chunks = []
  let size = 0
  for await (const chunk of req.iterator({destroyOnReturn:false})) {
    size += chunk.length
    if (size>limit) fail(413,'Dữ liệu gửi lên quá lớn.')
    chunks.push(chunk)
  }
  if (optional && !size) return {}
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json') {
    fail(415,'Chỉ nhận dữ liệu JSON.')
  }
  try {
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))
  } catch { fail(400,'Dữ liệu JSON không hợp lệ.') }
}

function base64(text,bytes) {
  if (typeof text!=='string' || text.length%4) return false
  const decoded = Buffer.from(text,'base64')
  return (bytes ? decoded.length===bytes : decoded.length>16) && decoded.toString('base64')===text
}

function encodePacket(input) {
  if (!exact(input,['revision','digest','packet']) || !Number.isSafeInteger(input.revision) ||
      input.revision<0 || typeof input.digest!=='string' ||
      (input.digest!=='' && !/^[0-9a-f]{64}$/.test(input.digest)) ||
      !exact(input.packet,['v','seed','iv','data'])) fail(400,'Phiên bản hoặc gói sổ không hợp lệ.')
  const {v,seed,iv,data} = input.packet
  if (v!==1 || !base64(seed,16) || !base64(iv,12) || !base64(data)) {
    fail(400,'Gói sổ mã hóa không hợp lệ.')
  }
  const encoded = JSON.stringify({v,seed,iv,data})
  if (encoded.length>packetLimit) fail(413,'Gói sổ vượt quá 32 MiB.')
  return encoded
}

function writeVault(db,id,input) {
  const packet = encodePacket(input)
  const {revision,digest} = input
  const next = sha256(packet)
  // Compare both base fields in the UPDATE itself. Retrying identical data never creates a revision.
  if (next===digest) {
    const current = db.prepare('SELECT revision,digest FROM accounts WHERE id=?').get(id)
    if (current.revision===revision && current.digest===digest) return current
  } else {
    const result = db.prepare(`UPDATE accounts SET revision=revision+1,digest=?,packet=?
      WHERE id=? AND revision=? AND digest=? RETURNING revision,digest`).get(next,packet,id,revision,digest)
    if (result) return result
  }
  fail(409,'Sổ trên máy chủ đã thay đổi. Hãy kiểm tra lại trước khi ghi.')
}

function rateLimiter() {
  const limits = new Map()
  const sweep = setInterval(()=>{
    for (const [key,value] of limits) if (value.until<=Date.now()) limits.delete(key)
  },60000)
  sweep.unref()
  return (key,max,window=60000)=>{
    let limit = limits.get(key)
    if (!limit || limit.until<=Date.now()) {
      limit = {count:0,until:Date.now()+window}
      limits.set(key,limit)
    }
    if (++limit.count>max) fail(429,'Quá nhiều yêu cầu. Vui lòng thử lại sau.')
  }
}

export function createSync(host,env) {
  const {PUBLIC_ORIGIN,SYNC_DB,ALLOW_SIGNUP,MAX_ACCOUNTS}=env
  const origin = checkOrigin(host,PUBLIC_ORIGIN)
  const secure = origin?.startsWith('https:')
  const cookieName = secure ? '__Host-nautilus' : 'nautilus'
  const max = Number(MAX_ACCOUNTS || 100)
  if (!Number.isSafeInteger(max) || max<1) throw Error('MAX_ACCOUNTS phải là số nguyên dương.')
  const db = SYNC_DB && openDatabase(SYNC_DB)
  const family=db&&families(db,{fail,encodePacket,exact})
  const connectors=connections(env,fail)
  const signup = ()=>Boolean(db) && ALLOW_SIGNUP!=='0' &&
    db.prepare('SELECT count(*) AS n FROM accounts').get().n<max
  const limit = rateLimiter()
  let hashing = 0, uploads = 0

  function cookie(res,token) {
    const flags = '; Path=/; HttpOnly; SameSite=Strict'+(secure?'; Secure':'')
    res.setHeader('Set-Cookie',cookieName+'='+token+flags+'; Max-Age='+(token?lifetime:0))
  }

  async function authenticate(req,res,register) {
    if (register && !signup()) fail(403,'Máy chủ đã đóng đăng ký.')
    const input = await body(req)
    if (!exact(input,['username','password']) || typeof input.username!=='string' ||
        !/^[a-z0-9_.-]{3,40}$/.test(input.username) || typeof input.password!=='string' ||
        input.password.length<12 || input.password.length>128) {
      fail(400,'Tên đăng nhập cần 3–40 ký tự a–z, 0–9, dấu chấm, gạch dưới hoặc gạch ngang. Mật khẩu cần 12–128 ký tự.')
    }
    const {username,password} = input
    const ip = req.socket.remoteAddress
    if (register) limit('signup:'+ip,10,3600000)
    else {
      limit('login:'+ip,60)
      limit('name:'+username,10)
    }
    if (hashing>=2) fail(429,'Máy chủ đang bận. Vui lòng thử lại sau.')
    const account = register ? undefined : db.prepare('SELECT id,salt,hash FROM accounts WHERE username=?').get(username)
    const salt = account?.salt ?? randomBytes(16)
    let hash
    hashing++
    try {
      hash = await derive(password,salt,32,{N:32768,r:8,p:3,maxmem:64*1024*1024})
    } finally { hashing-- }
    const id = account?.id ?? randomUUID()
    if (register) {
      // The quota may have changed during scrypt.
      if (!signup()) fail(403,'Máy chủ đã đóng đăng ký.')
      const insert = db.prepare('INSERT INTO accounts(id,username,salt,hash) VALUES(?,?,?,?) ON CONFLICT(username) DO NOTHING')
      if (!insert.run(id,username,salt,hash).changes) fail(409,'Tên đăng nhập đã được dùng.')
    } else if (!account || !timingSafeEqual(account.hash,hash) || !db.prepare('SELECT 1 FROM accounts WHERE id=? AND hash=?').get(id,hash)) {
      fail(401,'Tên đăng nhập hoặc mật khẩu không đúng.')
    }
    const token = randomBytes(32).toString('hex')
    db.prepare('DELETE FROM sessions WHERE expires<=?').run(Date.now())
    db.prepare('INSERT INTO sessions(token_hash,account,expires) VALUES(?,?,?)')
      .run(sha256(token),id,Date.now()+lifetime*1000)
    cookie(res,token)
    return {id,username}
  }

  function session(req,required) {
    const raw = req.headers.cookie?.split(/;\s*/).find(c=>c.startsWith(cookieName+'='))
    const token = raw && sha256(raw.slice(cookieName.length+1))
    const account = token && db.prepare(`SELECT id,username FROM accounts JOIN sessions ON account=id
      WHERE token_hash=? AND expires>?`).get(token,Date.now())
    if (!account) fail(401,'Vui lòng đăng nhập lại.')
    const expected = req.headers['x-account']
    if ((required || expected!==undefined) && expected!==account.id) {
      fail(409,'Tài khoản đã thay đổi. Hãy kiểm tra lại trước khi tiếp tục.')
    }
    return {account,token}
  }

  async function route(req,res,path) {
    checkRequest(req,origin)
    const action = req.method+' '+path
    if (action==='GET /api/status') return {enabled:Boolean(db),signup:signup()}
    if (!db) fail(503,'Máy chủ chưa bật đồng bộ.')
    if (action==='POST /api/register' || action==='POST /api/login') {
      return authenticate(req,res,path==='/api/register')
    }
    const write = req.method!=='GET'
    const {account,token} = session(req,write)
    switch (action) {
      case 'GET /api/session': return account
      case 'GET /api/preferences': {
        session(req,true)
        return {account,connectors:connectors.capabilities(account.id),
          sessions:db.prepare('SELECT expires,token_hash=? AS current FROM sessions WHERE account=? AND expires>? ORDER BY expires DESC').all(token,account.id,Date.now())}
      }
      case 'POST /api/password': {
        limit('password:'+account.id,5)
        const input=await body(req)
        if(!exact(input,['current','next'])||[input.current,input.next].some(v=>typeof v!=='string'||v.length<12||v.length>128)||input.current===input.next)
          fail(400,'Mật khẩu mới cần khác mật khẩu cũ và dài 12–128 ký tự.')
        if(hashing>=2)fail(429,'Máy chủ đang bận.')
        hashing++
        try {
          const options={N:32768,r:8,p:3,maxmem:64*1024*1024}
          const old=db.prepare('SELECT salt,hash FROM accounts WHERE id=?').get(account.id)
          if(!timingSafeEqual(old.hash,await derive(input.current,old.salt,32,options)))fail(403,'Mật khẩu hiện tại không đúng.')
          const salt=randomBytes(16),hash=await derive(input.next,salt,32,options)
          session(req,true)
          if(!db.prepare('UPDATE accounts SET salt=?,hash=? WHERE id=? AND hash=?').run(salt,hash,account.id,old.hash).changes)
            fail(409,'Tài khoản đã thay đổi.')
          db.prepare('DELETE FROM sessions WHERE account=? AND token_hash!=?').run(account.id,token)
          return {ok:true}
        } finally {hashing--}
      }
      case 'POST /api/close-others': {
        if(!exact(await body(req),[]))fail(400,'Yêu cầu không hợp lệ.')
        session(req,true)
        db.prepare('DELETE FROM sessions WHERE account=? AND token_hash!=?').run(account.id,token)
        return {ok:true}
      }
      case 'POST /api/family': {
        limit('family:'+account.id,90)
        if(uploads>=2)fail(429,'Máy chủ đang bận.')
        uploads++
        try {
          const d=await body(req,4*1024*1024)
          session(req,true)
          return family(account.id,d)
        } finally {uploads--}
      }
      case 'POST /api/connect': {
        limit('connection:'+account.id,10)
        const d=await body(req)
        session(req,true)
        const response=await connectors.execute(account.id,d)
        session(req,true)
        return response
      }
      case 'GET /api/head': return db.prepare('SELECT revision,digest FROM accounts WHERE id=?').get(account.id)
      case 'GET /api/vault': {
        const data = db.prepare('SELECT revision,digest,packet FROM accounts WHERE id=?').get(account.id)
        data.packet = JSON.parse(data.packet)
        return data
      }
      case 'PUT /api/vault': {
        if (uploads>=2) fail(429,'Máy chủ đang bận. Vui lòng thử lại sau.')
        uploads++
        try {
          const input = await body(req,packetLimit+1024)
          session(req,true) // A session can be revoked while the upload is in flight.
          return writeVault(db,account.id,input)
        } finally { uploads-- }
      }
      case 'POST /api/logout':
      case 'POST /api/revoke':
        if (!exact(await body(req,4096,true),[])) fail(400,'Yêu cầu không hợp lệ.')
        session(req,true)
        if (path==='/api/logout') db.prepare('DELETE FROM sessions WHERE token_hash=?').run(token)
        else db.prepare('DELETE FROM sessions WHERE account=?').run(account.id)
        cookie(res,'')
        return {ok:true}
      default: fail(404,'Không tìm thấy chức năng này.')
    }
  }

  return async (req,res,path)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Content-Type','application/json; charset=utf-8')
    try {
      res.end(JSON.stringify(await route(req,res,path)))
    } catch (error) {
      if (!req.complete) res.setHeader('Connection','close')
      const known = error instanceof ApiError
      res.statusCode = known ? error.status : 500
      res.end(JSON.stringify({error:known?error.message:'Máy chủ không thể xử lý yêu cầu.'}))
    }
  }
}
