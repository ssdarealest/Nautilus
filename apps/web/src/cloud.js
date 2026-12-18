import {btn,esc} from './ui.js'
import {field,form} from './forms.js'
import {read,changeVault,archiveKeys} from '/packages/client-schema/storage.js'
import {direction,fingerprint,verifySnapshot} from '/packages/client-schema/sync.js'
import {unlock,openWithKey} from '/packages/crypto/vault.js'
import {validate} from '/packages/protocol/index.js'
import {balances} from '/packages/finance/planning.js'
import {available} from '/packages/finance/reports.js'
import {check} from '/packages/shared/index.js'

const button=(action,label,primary=false,ref='')=>btn('cloud-'+action,label,'',primary?'primary full':'full',ref)
const conflict='Có xung đột'
const local='Chỉ trên máy'
const synced='Đã đồng bộ'
const offline='Chờ kết nối'
const stamp=({id,username},{revision,digest},base)=>({
  id,username,revision,digest,generation:base?.generation??crypto.randomUUID(),token:crypto.randomUUID(),at:Date.now()
})
const when=n=>new Date(+n).toLocaleString('vi-VN')
const notice='<p>Không dùng mật khẩu ngân hàng hoặc mã OTP. Hãy giữ riêng cụm mở sổ. Máy chủ không thể lấy lại cụm này cho bạn.</p>'
function credentials(create,signup) {
  const fields=field('Tên đăng nhập','username','','required minlength="3" maxlength="40" pattern="[a-zA-Z0-9_.\\-]{3,40}" autocomplete="username" autocapitalize="none"')+
    field('Mật khẩu Nautilus','password','',`required type="password" minlength="12" maxlength="128" autocomplete="${create?'new':'current'}-password"`)+
    (create?field('Nhập lại mật khẩu Nautilus','repeat','','type="password" required autocomplete="new-password"'):'')
  return form('account',fields+'<small>Dùng 3–40 chữ cái không dấu, số hoặc dấu . _ - cho tên đăng nhập. Mật khẩu từ 12 ký tự và khác cụm mở sổ.</small>',create?'Tạo tài khoản':'Đăng nhập')+
    (create?button('login','Đã có tài khoản'):signup?button('register','Tạo tài khoản Nautilus'):'')+notice
}

export async function api(path,{id,body,signal}={}) {
  const headers={'X-Nautilus':'1'}
  if(id) headers['X-Account']=id
  if(body) headers['Content-Type']='application/json'
  const timer=AbortSignal.timeout(45000)
  const res=await fetch('/api/'+path,{headers,credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error',
    signal:signal?AbortSignal.any([timer,signal]):timer,method:!body?'GET':path==='vault'?'PUT':'POST',
    body:body?JSON.stringify(body):undefined})
  const result=await res.json().catch(()=>null)
  if (!res.ok || !result) throw Object.assign(Error(result?.error||'Chưa kết nối được máy chủ Nautilus.'),{status:res.status})
  return result
}
async function snapshot(opts) {
  const data=await api('vault',opts)
  await verifySnapshot(data)
  return data
}
function verified(book) {
  validate(book)
  balances(book)
  available(book)
  return book
}

export function cloud({current,show,hide,lock,adopt,status,backup,exclusive,toast}) {
  let timer,request,account,selection,signup,pin,register=false,label=local
  async function linked() {
    const base=await read('link')
    check(base?.generation===pin,'Liên kết đã thay đổi ở tab khác. Hãy tải lại trang.')
    return base
  }
  async function attach(packet,expected,user,head,changes={}) {
    const link=stamp(user,head,expected)
    await changeVault(packet,{expected,link,...changes})
    pin=link.generation
  }
  function mark(value) {
    label=value
    status(value)
  }
  function stop() {
    clearTimeout(timer)
    request?.abort()
    request=null
    selection=null
    account=null
    pin=undefined
    mark(local)
  }
  function changed() {
    if (label!==local && label!==conflict && label!=='Cần đăng nhập') mark(navigator.onLine?'Chờ gửi':offline)
    queue()
  }
  function queue(delay=450) {
    clearTimeout(timer)
    if (!current().key) return
    timer=setTimeout(async()=>{
      if (request || current().editing) return queue(1000)
      if(!current().key)return
      const ctl=new AbortController()
      request=ctl
      try {
        const base=await linked()
        if (ctl.signal.aborted || !base) return
        if (!navigator.onLine) return mark(offline)
        mark('Đang đồng bộ')
        await sync(base,ctl.signal)
      } catch(e) {
        if(ctl.signal.aborted)return
        if (e.status===401) mark('Cần đăng nhập')
        else if(e.status===409) mark(conflict)
        else if(!navigator.onLine || e instanceof TypeError || e.name==='TimeoutError') {
          mark(offline)
          if(navigator.onLine) queue(15000)
        } else {
          mark('Cần kiểm tra')
          toast(e.message)
        }
      } finally {
        if (request===ctl) request=null
      }
    },delay)
  }

  async function send(packet,base,head,user,signal) {
    const digest=await fingerprint(packet)
    await changeVault(packet,{expected:base})
    signal?.throwIfAborted()
    const saved=await api('vault',{id:user.id,signal,body:{revision:head.revision,digest:head.digest,packet}})
    check(saved.digest===digest && (saved.revision===head.revision+1 || (digest===head.digest && saved.revision===head.revision)),'Chưa xác nhận được phiên bản đã lưu.')
    signal?.throwIfAborted()
    await attach(packet,base,user,saved,{ack:!!base})
  }
  async function sync(base,signal) {
    const {packet,key}=current()
    const opts={id:base.id,signal}
    const head=await api('head',opts)
    const digest=await fingerprint(packet)
    const decision=direction(base,digest,head,base.id)
    signal.throwIfAborted()
    if (decision==='conflict') return mark(conflict)
    if (decision==='pull') {
      const remote=await snapshot(opts)
      if (head.digest!==remote.digest || head.revision!==remote.revision) return queue()
      if (remote.packet.seed!==packet.seed) return mark(conflict)
      let book
      try {book=verified(await openWithKey(remote.packet,key))}
      catch {return mark(conflict)}
      signal.throwIfAborted()
      const done=await exclusive(async()=>{
        signal.throwIfAborted()
        if (packet!==current().packet) return false
        await attach(packet,base,base,remote,{packet:remote.packet})
        await adopt(book,key,remote.packet)
        return true
      })
      if(!done) return queue()
    } else if (decision==='push') {
      await send(packet,base,head,base,signal)
    } else if (head.revision!==base.revision) {
      await attach(packet,base,base,head,{ack:true})
    }
    if(!signal.aborted) mark(current().packet===packet || decision==='pull'?synced:'Đang đồng bộ')
  }

  async function archives() {
    const list=await archiveKeys()
    if(!list.length)return ''
    return '<h3>Bản giữ lại trên thiết bị</h3>'+list.map(ref=>{
      const [,time,source]=ref.split('/')
      return `<div class="ledger-row"><small>${esc(when(time))} · ${esc(source)}</small>
        <div class="line tools">${btn('cloud-archive','Tải bản sao','save','link',ref)}${btn('cloud-remove','Xóa','','danger',ref)}</div></div>`
    }).join('')
  }
  function present(body) {
    show('Tài khoản và đồng bộ','<div class="cloud-panel"><small>'+esc(location.host)+'</small>'+body+'<div class="error" role="alert"></div></div>')
  }
  const sessions=()=>button('logout','Đăng xuất thiết bị này')+button('revoke','Đăng xuất mọi thiết bị')
  const detach=()=>button('detach','Ngắt liên kết sổ trên máy')
  function pullForm() {
    const replace=current().packet
    return form('cloud-pull','<p>Nhập cụm mở sổ của bản trên máy chủ. Cụm này chỉ dùng trên thiết bị.</p>'+
      field('Cụm mở sổ','pass','','type="password" minlength="10" required autocomplete="off"')+
      (replace?'<label class="confirm"><input type="checkbox" name="accept" required>Tôi muốn thay sổ trên máy. Bản hiện tại sẽ được giữ riêng để khôi phục.</label>':''),
      replace?'Dùng bản trên máy chủ':'Mở trên thiết bị này')
  }
  async function panel(user) {
    const {packet,key}=current()
    const authenticatedNow=!!user
    const base=await linked()
    const saved=key?await archives():''
    if (!user) {
      let config
      try {config=await api('status')}
      catch(e) {
        if (e.status===404 || e.status===200) config={enabled:false}
        else return present('<p>Máy chủ chưa phản hồi. Bạn vẫn có thể ghi sổ trên máy.</p>'+button('retry','Thử lại')+(base?detach():'')+saved)
      }
      if (!config.enabled) return present('<p>Địa chỉ này chỉ lưu trên thiết bị. Để đồng bộ, mở địa chỉ máy chủ Nautilus có bật đồng bộ và nhập bản sao mã hóa của bạn.</p>'+(key?btn('backup','Tải bản sao','save','full'):'')+(base?detach():'')+saved)
      signup=config.signup && !!key
      try {user=await api('session')}
      catch(e) {
        if(e.status!==401)throw e
        register=false
        return present((key?'':'<p>Đăng nhập để mở sổ đã có. Để đăng ký mới, hãy tạo sổ riêng trước.</p>')+credentials(false,signup)+(base?detach():'')+saved)
      }
    }
    account=user
    const intro='<p>Tài khoản <b>'+esc(user.username)+'</b></p>'
    if(base && base.id!==user.id) return present(intro+'<p>Sổ trên máy đang liên kết với tài khoản khác. Hãy đăng xuất hoặc ngắt liên kết trước khi đổi.</p>'+detach()+sessions()+saved)
    // An existing session could predate the local vault. Verify credentials
    // against the open vault before allowing a new link to this account.
    if (!base && key && !authenticatedNow) {
      register=false
      return present(intro+'<p>Đăng nhập lại để liên kết sổ trên máy.</p>'+credentials(false,signup)+sessions()+saved)
    }
    const head=await api('head',{id:user.id})
    const decision=direction(base,packet?await fingerprint(packet):null,head,user.id)
    selection={base,head,packet}
    let body=''
    if (!base && packet && head.revision && head.digest===await fingerprint(packet)) {
      body='<p>Hai bản giống nhau. Bật tự động đồng bộ cho thiết bị này?</p>'+button('upload','Liên kết sổ',true)
    } else if (decision==='conflict' || (decision==='pull' && label===conflict) || (!base && packet && head.revision)) {
      mark(conflict)
      body='<h3>Có hai bản khác nhau</h3><p>Đồng bộ đã dừng. Bạn có thể tải từng bản để kiểm tra rồi chọn bản sẽ dùng. Bản bị thay sẽ được giữ riêng trên máy này.</p>'+
        btn('backup','Tải bản trên máy','save','full')+
        (head.revision?button('remote','Tải bản trên máy chủ')+button('resolve','Dùng bản trên máy chủ'):'<p>Máy chủ đang trống.</p>')+
        button('keep','Giữ bản trên máy này')+button('later','Để sau')
    } else if (!base) {
      if (head.revision) body=pullForm()
      else body=key?'<p>Tài khoản trống. Khi liên kết, Nautilus sẽ tự đồng bộ sổ đã mã hóa sau mỗi lần lưu. Giữ một bản sao riêng trước khi đổi thiết bị.</p>'+button('upload','Liên kết và tải bản mã hóa lên',true):
        '<p>Hãy tạo sổ riêng hoặc khôi phục bản sao rồi quay lại đây. Sổ mẫu không được tải lên.</p>'+btn('create','Tạo sổ riêng','plus','full')
    } else {
      body='<p>'+esc(label)+' · Bản '+base.revision+'<br><small>Lần lưu chung gần nhất · '+esc(when(base.at))+'</small></p>'+button('now','Đồng bộ ngay',true)
    }
    present(intro+body+(base?detach():'')+sessions()+saved)
  }
  async function selectedRemote() {
    const remote=await snapshot({id:account.id})
    check(remote.revision===selection.head.revision && remote.digest===selection.head.digest,'Máy chủ đã thay đổi. Hãy mở lại Đồng bộ.')
    return remote
  }
  async function action(name,ref) {
    if(name==='cloud'||name==='cloud-retry') {
      request?.abort()
      clearTimeout(timer)
      selection=null
      return panel()
    }
    if(name==='cloud-register'||name==='cloud-login') {
      register=name==='cloud-register'
      return present(credentials(register,signup))
    }
    if(name==='cloud-archive'||name==='cloud-remove') {
      check(current().key && ref?.startsWith('archive/'),'Bản sao không hợp lệ.')
      if(name==='cloud-archive')return backup(await read(ref),'phuc-hoi')
      if(confirm('Xóa vĩnh viễn bản giữ lại trên máy này?')) {
        await archiveKeys(ref)
        return panel()
      }
      return
    }
    if(name==='cloud-detach') {
      const base=await linked()
      const {packet}=current()
      if(!base || !confirm('Ngừng tự đồng bộ? Có thể còn thay đổi chưa gửi. Một bản sao sẽ được giữ trên máy.'))return
      await changeVault(packet,{expected:base,archive:packet,source:'ngắt liên kết',link:null})
      stop()
      hide()
      return
    }
    if (name==='cloud-logout'||name==='cloud-revoke') {
      await api(name.slice(6),{id:account.id,body:{}})
      stop()
      if(current().key)lock()
      else hide()
      return
    }
    if(name==='cloud-later')return hide()
    if(name==='cloud-now') {hide();queue(0);return}
    if(name==='cloud-resolve')return present(pullForm())
    if(name==='cloud-remote')return backup((await selectedRemote()).packet,'may-chu')
    if(name==='cloud-upload'||name==='cloud-keep') {
      const {packet,base,head}=selection
      check(current().key && current().packet===packet,'Hãy mở lại sổ.')
      if (name==='cloud-keep') {
        if(!confirm('Dùng sổ trên máy này cho các thiết bị đã liên kết?'))return
        if(head.revision) {
          const remote=await selectedRemote()
          await changeVault(packet,{expected:base,archive:remote.packet,source:'máy chủ'})
        }
      }
      await send(packet,base,head,account)
      mark(synced)
      hide()
    }
  }
  async function submit(type,d) {
    if (type==='account') {
      if(register)check(signup && current().key,'Hãy tạo sổ riêng trước khi đăng ký.')
      if(register)check(d.repeat===d.password,'Hai mật khẩu tài khoản chưa khớp.')
      if(current().packet) {
        const same=await unlock(current().packet,d.password).catch(()=>null)
        check(!same,'Hãy dùng mật khẩu tài khoản khác cụm mở sổ.')
      }
      const user=await api(register?'register':'login',{body:{username:d.username.trim().toLowerCase(),password:d.password}})
      return panel(user)
    }
    const {packet,base}=selection
    check(!packet || d.accept==='on','Vui lòng xác nhận thay sổ.')
    const remote=await selectedRemote()
    const {book,key}=await unlock(remote.packet,d.pass)
    verified(book)
    await attach(packet,base,account,remote,{archive:packet,source:'máy',packet:remote.packet})
    await adopt(book,key,remote.packet)
    mark(synced)
  }
  window.addEventListener('online',()=>queue(0))
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) queue()})
  setInterval(()=>{if(!document.hidden && current().key && !current().editing && !request && label!==conflict)queue()},60000)
  return {action,submit,stop,queue,changed,get pin(){return pin},bind:base=>{pin=base?.generation}}
}
