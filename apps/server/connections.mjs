import {createHmac,randomUUID} from 'node:crypto'

const mac=(key,text)=>createHmac('sha256',key).update(text).digest('hex')
const safeNumber=n=>Number.isSafeInteger(n)&&n>=0

// Only operator-supplied destinations. A browser cannot pass a URL, credentials or custom headers.
export function connections(env,fail,send=fetch){
  const {MOMO_PARTNER_CODE:partnerCode,MOMO_ACCESS_KEY:accessKey,MOMO_SECRET_KEY:secret,
    ZALOPAY_APP_ID:appId,ZALOPAY_KEY1:key,WEBHOOK_URL:url,WEBHOOK_TOKEN:token}=env
  const live=env.WALLET_MODE==='production'
  const mode=live?'production':'sandbox'
  const target=url?new URL(url):null
  if(target&&(target.protocol!=='https:'||target.username||target.password||target.hash||!token||token.length<16))
    throw Error('Webhook cần URL HTTPS và WEBHOOK_TOKEN từ 16 ký tự.')
  const capabilities=id=>id===env.CONNECTOR_ACCOUNT_ID?
    {momo:!!(partnerCode&&accessKey&&secret),zalopay:!!(key&&appId&&/^\d{1,10}$/.test(appId)),mode,webhook:target?.host||''}:
    {momo:false,zalopay:false,webhook:'',mode:'sandbox'}
  async function post(endpoint,data,headers={},hook=false){
    try{
      const res=await send(endpoint,{method:'POST',redirect:'error',signal:AbortSignal.timeout(hook?10000:35000),
        headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
      if(hook){await res.body?.cancel();if(res.ok)return {ok:true}}
      else if(res.ok)return await res.json()
    }catch{}
    fail(502,'Không nhận được xác nhận từ dịch vụ. Kiểm tra bên nhận trước khi thử lại.')
  }
  async function execute(id,d){
    const caps=capabilities(id)
    if(!d||d.confirm!==true)fail(400,'Cần xác nhận chia sẻ.')
    if(d.provider==='webhook'){
      if(!caps.webhook)fail(403,'Chưa cấp quyền webhook.')
      const payload={event:'nautilus.test',version:1}
      if(d.event==='monthly'){
        if(typeof d.month!=='string'||!/^\d{4}-(0[1-9]|1[012])$/.test(d.month)||!safeNumber(d.income)||!safeNumber(d.expense))
          fail(400,'Kiểm tra kỳ và số liệu.')
        Object.assign(payload,{event:'nautilus.monthly',currency:'VND',month:d.month,income:d.income,expense:d.expense})
      }else if(d.event!=='test')fail(400,'Sự kiện không hợp lệ.')
      return post(url,payload,{'X-Nautilus-Token':token},true)
    }
    const {orderId,provider}=d
    if(!['momo','zalopay'].includes(provider)||!caps[provider])fail(403,'Chưa cấp quyền tra cứu.')
    if(typeof orderId!=='string'||!/^[A-Za-z0-9_.:-]{1,64}$/.test(orderId))fail(400,'Kiểm tra mã đơn hàng.')
    let result,paid
    if(provider==='momo'){
      const requestId=randomUUID()
      const signature=mac(secret,`accessKey=${accessKey}&orderId=${orderId}&partnerCode=${partnerCode}&requestId=${requestId}`)
      result=await post('https://'+(live?'':'test-')+'payment.momo.vn/v2/gateway/api/query',
        {partnerCode,requestId,orderId,lang:'vi',signature})
      paid=result?.resultCode===0&&result.orderId===orderId&&result.partnerCode===partnerCode&&result.requestId===requestId
    }else{
      result=await post('https://'+(live?'':'sb-')+'openapi.zalopay.vn/v2/query',
        {app_id:Number(appId),app_trans_id:orderId,mac:mac(key,appId+'|'+orderId+'|'+key)})
      paid=result?.return_code===1&&result.is_processing!==true
    }
    if(!paid||!safeNumber(result.amount)||result.amount<1||result.amount>999999999999)return {mode,paid:false}
    return {mode,paid:true,amount:result.amount}
  }
  return {capabilities,execute}
}
