import test from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {connections} from '../apps/server/connections.mjs'
const env={CONNECTOR_ACCOUNT_ID:'a',MOMO_PARTNER_CODE:'code',MOMO_ACCESS_KEY:'access',MOMO_SECRET_KEY:'secret',
  ZALOPAY_APP_ID:'12',ZALOPAY_KEY1:'fixture',WEBHOOK_URL:'https://example.org/hook',WEBHOOK_TOKEN:'test-token-only-1234'}
const fail=(code,msg)=>{throw Error(code+' '+msg)}
const sign=(key,input)=>createHmac('sha256',key).update(input).digest('hex')
test('signed queries never charge or forward secrets, webhook strictly limits fields',async()=>{
  const calls=[]
  const service=connections(env,fail,async (url,options)=>{
    const data=JSON.parse(options.body)
    calls.push({url,data,options})
    return Response.json({...data,resultCode:0,return_code:1,amount:5000,password:'private'})
  })
  for(const provider of ['momo','zalopay']){
    const query={provider,confirm:true,orderId:'A1'}
    await assert.rejects(service.execute('b',query),/403/)
    await assert.rejects(service.execute('a',{...query,confirm:false}),/400/)
    assert.deepEqual(await service.execute('a',query),{mode:'sandbox',paid:true,amount:5000})
  }
  const [m,z]=calls
  assert.equal(m.url,'https://test-payment.momo.vn/v2/gateway/api/query')
  assert.equal(m.data.signature,sign('secret','accessKey=access&orderId=A1&partnerCode=code&requestId='+m.data.requestId))
  assert.equal(z.url,'https://sb-openapi.zalopay.vn/v2/query')
  assert.equal(z.data.mac,sign('fixture','12|A1|fixture'))
  await service.execute('a',{provider:'webhook',event:'monthly',month:'2026-12',income:2,expense:1,
    confirm:true,note:'private',url:'https://other.example.org'})
  assert.equal(calls[2].url,env.WEBHOOK_URL)
  assert.equal(calls[2].options.redirect,'error')
  assert.deepEqual(calls[2].data,{event:'nautilus.monthly',version:1,currency:'VND',month:'2026-12',income:2,expense:1})
  assert.throws(()=>connections({...env,WEBHOOK_URL:'http://example.org'},fail),/HTTPS/)
})
test('pending and mismatched orders are never returned as paid',async()=>{
  const service=connections(env,fail,async()=>Response.json({resultCode:0,return_code:3,amount:2000}))
  for(const provider of ['momo','zalopay'])
    assert.equal((await service.execute('a',{provider,orderId:'A2',confirm:true})).paid,false)
})
