import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
import {mkdtemp,rm} from 'node:fs/promises'
import {request} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {backup,DatabaseSync} from 'node:sqlite'
import {createSync} from '../apps/server/sync.mjs'
import {derive,salt,seal} from '../packages/crypto/vault.js'

const credentials = {username:'test.account-1',password:'synthetic password'}
const empty = {revision:0,digest:''}
const digest = packet=>createHash('sha256').update(JSON.stringify(packet)).digest('hex')
const seed = salt()
const key = await derive('synthetic vault phrase',seed)
const packet = await seal({note:'coffee'},key,seed)
const other = await seal({note:'tea'},key,seed)

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(),'nautilus-'))
  const file = join(dir,'db.sqlite')
  let child
  async function stop() {
    if (child?.exitCode===null && !child.signalCode) {
      const closed = once(child,'close')
      child.kill()
      await closed
    }
  }
  t.after(async()=>{ await stop(); await rm(dir,{recursive:true,force:true}) })

  async function start(options={}) {
    await stop()
    const env = {...process.env,HOST:'127.0.0.1',PORT:'0',SYNC_DB:file,PUBLIC_ORIGIN:'',
      ALLOW_SIGNUP:'1',MAX_ACCOUNTS:'100',...options}
    child = spawn(process.execPath,['apps/server/index.mjs'],{env})
    const url = await Promise.race([
      once(child.stdout,'data').then(([line])=>line.toString().trim().split(' ')[1]),
      once(child,'close').then(()=>null)
    ])
    assert.ok(url,'server failed to start')
    async function api(path,session,body,headers={}) {
      const method = body===undefined ? 'GET' : path==='vault' ? 'PUT' : 'POST'
      const response = await fetch(url+'/api/'+path,{
        method,body:typeof body==='string' ? body : JSON.stringify(body),
        headers:{'X-Nautilus':'1','Content-Type':'application/json',Origin:env.PUBLIC_ORIGIN || url,
          ...(session && {Cookie:session.cookie}),...(session?.id && {'X-Account':session.id}),...headers}
      })
      const {status} = response
      assert.equal(response.headers.get('cache-control'),'no-store')
      const data = await response.json()
      if (status>=400) assert.equal(typeof data.error,'string')
      const setCookie = response.headers.get('set-cookie')
      return {status,data,setCookie,cookie:setCookie?.split(';')[0],id:data.id}
    }
    return {api,url}
  }
  return {start,file,dir}
}

test('local-only default, public health and API origin checks',async t=>{
  for (const PUBLIC_ORIGIN of ['','http://example.org','https://example.org/path']) {
    assert.throws(()=>createSync('0.0.0.0',{PUBLIC_ORIGIN}),/PUBLIC_ORIGIN/)
  }
  const {start} = await fixture(t)
  const local = await start({SYNC_DB:''})
  assert.equal(await (await fetch(local.url+'/healthz')).text(),'ok')
  assert.deepEqual((await local.api('status')).data,{enabled:false,signup:false})
  assert.equal((await local.api('register',null,credentials)).status,503)
  const {api,url} = await start()
  assert.deepEqual((await api('status')).data,{enabled:true,signup:true})
  assert.equal((await fetch(url+'/api/status')).status,403)
  assert.equal((await fetch(url+'/api/register',{method:'POST',headers:{'X-Nautilus':'1'}})).status,403)
  for (const path of ['session','vault','head']) {
    assert.equal((await api(path)).status,401)
    assert.equal((await api(path,null,undefined,{Origin:'https://example.org'})).status,403)
  }
  assert.equal((await api('register',null,credentials,{Origin:'null'})).status,403)
  assert.equal((await api('register',null,credentials,{'Content-Type':'text/plain'})).status,415)
  const stream = request(url+'/api/register',{method:'POST',headers:{
    Origin:url,'X-Nautilus':'1','Content-Type':'application/json','Transfer-Encoding':'chunked'}})
  stream.write(' '.repeat(3000))
  stream.end(' '.repeat(3000))
  const [response] = await once(stream,'response')
  assert.equal(response.statusCode,413)
  response.resume()
})

test('separate accounts, pinned writes, logout and revocation of all sessions',async t=>{
  const {start,file} = await fixture(t)
  const {api} = await start({PUBLIC_ORIGIN:'https://example.org'})
  const a = await api('register',null,credentials)
  assert.equal(a.status,200)
  assert.equal(typeof a.id,'string')
  assert.deepEqual(a.data,{id:a.id,username:credentials.username})
  for (const attribute of ['Secure','HttpOnly','SameSite=Strict','Max-Age=']) assert.ok(a.setCookie.includes(attribute))
  assert.equal((await api('register',null,credentials)).status,409)
  assert.equal((await api('login',null,{...credentials,password:'wrong password'})).status,401)
  const device = await api('login',null,credentials)
  assert.deepEqual(device.data,a.data)
  assert.notEqual(device.cookie,a.cookie)
  const b = await api('register',null,{...credentials,username:'other_user'})
  assert.notEqual(b.id,a.id)
  const mixed = {...b,id:a.id}
  for (const session of [mixed,{...b,id:''}]) {
    for (const op of ['logout','revoke','vault']) {
      assert.equal((await api(op,session,op==='vault'?{...empty,packet}:{})).status,409)
    }
  }
  for (const path of ['head','vault']) assert.equal((await api(path,mixed)).status,409)
  assert.equal((await api('vault',a,{...empty,packet})).status,200)
  assert.deepEqual((await api('vault',b)).data,{...empty,packet:null})
  const db = new DatabaseSync(file,{readOnly:true})
  const accounts = db.prepare('SELECT * FROM accounts').all()
  const sessions = db.prepare('SELECT * FROM sessions').all()
  db.close()
  assert.notDeepEqual(accounts[0].salt,accounts[1].salt)
  assert.ok(!JSON.stringify(accounts).includes(credentials.password))
  assert.ok(!JSON.stringify(accounts).includes('coffee'))
  assert.ok(!JSON.stringify(sessions).includes(a.cookie.split('=')[1]))
  const tokenHash = createHash('sha256').update(a.cookie.split('=')[1]).digest('hex')
  assert.ok(sessions.some(row=>row.token_hash===tokenHash && row.expires>Date.now()))
  assert.match((await api('logout',a,{})).setCookie,/Max-Age=0/)
  assert.equal((await api('session',a)).status,401)
  assert.deepEqual((await api('session',device)).data,a.data)
  const third = await api('login',null,credentials)
  assert.equal((await api('revoke',device,{})).status,200)
  for (const session of [third,device]) assert.equal((await api('session',session)).status,401)
  assert.deepEqual((await api('session',b)).data,b.data)
  const admin = new DatabaseSync(file)
  admin.prepare('UPDATE sessions SET expires=0 WHERE account=?').run(b.id)
  admin.close()
  assert.equal((await api('session',b)).status,401)
})

test('one winner per base, canonical digest, lost response and restored fork',async t=>{
  const {start,file,dir} = await fixture(t)
  const {api} = await start()
  const a = await api('register',null,credentials)
  const b = await api('login',null,credentials)
  const copy = join(dir,'copy.sqlite')
  const live = new DatabaseSync(file,{readOnly:true})
  await backup(live,copy)
  live.close()
  const shuffled = {iv:packet.iv,data:packet.data,seed:packet.seed,v:1}
  const writes = await Promise.all([api('vault',a,{...empty,packet:shuffled}),api('vault',b,{...empty,packet:other})])
  assert.deepEqual(writes.map(r=>r.status).sort(),[200,409])
  const winner = writes[0].status===200 ? packet : other
  const loser = winner===packet ? other : packet
  const head = {revision:1,digest:digest(winner)}
  assert.deepEqual(writes.find(r=>r.status===200).data,head)
  assert.deepEqual((await api('head',b)).data,head)
  assert.equal((await api('vault',b,{...empty,packet:winner})).status,409)
  assert.deepEqual((await api('vault',b,{...head,packet:winner})).data,head)
  const restarted = await start({ALLOW_SIGNUP:'0'})
  assert.deepEqual((await restarted.api('status')).data,{enabled:true,signup:false})
  assert.equal((await restarted.api('register',null,credentials)).status,403)
  assert.deepEqual((await restarted.api('login',null,credentials)).data,a.data)
  assert.deepEqual((await restarted.api('vault',a)).data,{...head,packet:winner})
  const restored = await start({SYNC_DB:copy})
  assert.deepEqual((await restored.api('head',b)).data,empty)
  assert.deepEqual((await restored.api('vault',b,{...empty,packet:loser})).data,{revision:1,digest:digest(loser)})
  assert.equal((await restored.api('vault',a,{...head,packet:winner})).status,409)
  assert.deepEqual((await restored.api('vault',a)).data.packet,loser)
})

test('bound credentials, JSON bodies, account count and authentication attempts',async t=>{
  const {start} = await fixture(t)
  const {api} = await start({MAX_ACCOUNTS:'1'})
  for (const bad of [{username:'a'},{username:'not valid'},{username:'u'.repeat(41)},{password:'short'},
    {password:'p'.repeat(129)},{book:'extra'}]) {
    assert.equal((await api('register',null,{...credentials,...bad})).status,400)
  }
  assert.equal((await api('register',null,'{')).status,400)
  assert.equal((await api('register',null,'a'.repeat(20000))).status,413)
  assert.equal((await api('register',null,credentials)).status,200)
  assert.equal((await api('register',null,{...credentials,username:'second'})).status,403)
  for (let i=0;i<11;i++) {
    const login = await api('login',null,{...credentials,password:'invalid password'})
    assert.equal(login.status,i<10?401:429)
  }
})

test('only bounded, strictly shaped encrypted packets can advance a revision',async t=>{
  const {start} = await fixture(t)
  const {api,url} = await start()
  const a = await api('register',null,credentials)
  for (const bad of [{v:2},{seed:'AA=='},{iv:'1234'},{data:'a'.repeat(23)+'!'},{data:'AAAA'},{note:'extra'}]) {
    assert.equal((await api('vault',a,{...empty,packet:{...packet,...bad}})).status,400)
  }
  for (const bad of [{revision:-1},{digest:1},{packet:null},{account:a.id}]) {
    assert.equal((await api('vault',a,{...empty,packet,...bad})).status,400)
  }
  const req = request(url+'/api/vault',{method:'PUT',headers:{Origin:url,'X-Nautilus':'1',
    Cookie:a.cookie,'X-Account':a.id,'Content-Type':'application/json','Content-Length':34*1024*1024}})
  req.flushHeaders()
  const [response] = await once(req,'response')
  assert.equal(response.statusCode,413)
  req.destroy()
  assert.deepEqual((await api('head',a)).data,empty)
})

test('a session revoked during a slow upload cannot write at completion',async t=>{
  const {start} = await fixture(t)
  const {api,url} = await start()
  const a = await api('register',null,credentials)
  const device = await api('login',null,credentials)
  const req = request(url+'/api/vault',{method:'PUT',headers:{Origin:url,'X-Nautilus':'1',
    Cookie:a.cookie,'X-Account':a.id,'Content-Type':'application/json'}})
  const pending = once(req,'response')
  req.write(' ')
  assert.equal((await api('logout',a,{})).status,200)
  req.end(JSON.stringify({...empty,packet}))
  const [response] = await pending
  assert.equal(response.statusCode,401)
  response.resume()
  assert.deepEqual((await api('head',device)).data,empty)
})

test('family invitations, roles, independent ciphertext, concurrent edits and revocation',async t=>{
  const {api}=await (await fixture(t)).start()
  const create=name=>api('register',null,{...credentials,username:name})
  const owner=await create('owner'),guest=await create('guest')
  const created=await api('family',owner,{action:'create',family:crypto.randomUUID(),payload:{...empty,packet}})
  assert.equal(created.status,200)
  const {family}=created.data
  assert.equal((await api('family',owner,{action:'list'})).data.groups[0].id,family)
  const act=(user,action,params={})=>api('family',user,{action,family,...params})
  const target={username:'guest'}
  assert.equal((await act(guest,'read')).status,403)
  assert.equal((await act(owner,'invite',{...target,role:'owner'})).status,400)
  assert.equal((await act(owner,'invite',{...target,role:'viewer'})).status,200)
  assert.equal((await act(guest,'read')).status,403)
  assert.equal((await act(guest,'accept')).status,200)
  const snap=(await act(guest,'read')).data
  assert.deepEqual(snap.packet,packet)
  assert.equal(snap.role,'viewer')
  assert.deepEqual(snap.members,[])
  assert.equal((await api('vault',guest)).data.packet,null)
  const payload={revision:1,digest:snap.digest,packet:other}
  assert.equal((await act(guest,'write',{payload})).status,403)
  assert.equal((await act(guest,'role',{...target,role:'editor'})).status,403)
  assert.equal((await act(owner,'role',{...target,role:'editor'})).status,200)
  assert.equal((await act(guest,'write',{payload:{...payload,packet:{...other,seed:salt()}}})).status,403)
  assert.equal((await act(guest,'write',{payload})).status,200)
  assert.equal((await act(owner,'write',{payload})).status,409)
  assert.equal((await act(owner,'remove',target)).status,200)
  assert.equal((await act(guest,'read')).status,403)
  assert.equal((await act(guest,'write',{payload})).status,403)
  assert.equal((await api('connect',guest,{provider:'momo',orderId:'A',confirm:true})).status,403)
})

test('password renewal and remote session termination require the intended account',async t=>{
  const {api}=await (await fixture(t)).start()
  const user=await api('register',null,credentials)
  const login=()=>api('login',null,credentials)
  const remote=await login()
  assert.equal((await api('preferences',user)).data.sessions.length,2)
  assert.equal((await api('close-others',user,{})).status,200)
  assert.equal((await api('session',remote)).status,401)
  const old=await login()
  const next='updated-synthetic-password'
  assert.equal((await api('password',user,{current:'wrong-long-password',next})).status,403)
  assert.equal((await api('password',user,{current:credentials.password,next})).status,200)
  assert.equal((await api('session',old)).status,401)
  assert.equal((await login()).status,401)
  assert.equal((await api('login',null,{...credentials,password:next})).status,200)
})
