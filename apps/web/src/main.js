import {read,save} from '/packages/client-schema/storage.js'
import {derive,salt,unlock} from '/packages/crypto/vault.js'
import {categories,unknown,validate,newBook} from '/packages/protocol/index.js'
import {check,localDay,money,month,vnd} from '/packages/shared/index.js'
import {available} from '/packages/finance/reports.js'
import {classify,learn} from '/packages/finance/classify.js'
import {advice} from '/packages/finance/assistant.js'
import {sample} from './demo.js'
import {view,notices,options} from './views.js'
import {locked,transaction,modal,profile,plan,form,restore,limitForm} from './forms.js'
import {receipt,voice} from './capture.js'
import {esc} from './ui.js'

const app=document.querySelector('#app'), dialog=document.querySelector('#modal')
const status=document.querySelector('#toast')
const state={page:'home',unit:'month',offset:0,filter:false,demo:false,deferred:new Set()}
let book, packet, key, draft, controller, idle, toastTimer, busy=false, today=localDay()
const id=()=>crypto.randomUUID()
function toast(message) {
  clearTimeout(toastTimer)
  status.textContent=message
  toastTimer=setTimeout(()=>status.textContent='',4000)
}
function render() {
  today=localDay()
  app.innerHTML=book?view(book,today,state):locked()
}
function hide() {
  controller?.abort()
  dialog.close()
  dialog.replaceChildren()
  draft=null
}
function show(title,body,info={}) {
  controller?.abort()
  controller=new AbortController()
  draft=info
  dialog.innerHTML=modal(title,body)
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function lock() {
  hide()
  clearTimeout(idle)
  status.textContent=''
  state.deferred.clear()
  key=null
  book=null
  state.page='home'
  render()
}
function active() {
  if (!key) return
  clearTimeout(idle)
  idle=setTimeout(()=>{ if (busy) active(); else lock() },600000)
}
for (const event of ['pointerdown','keydown','scroll']) window.addEventListener(event,active,{passive:true})
setInterval(()=>{ if (book && today!==localDay()) render() },30000)
document.addEventListener('visibilitychange',()=>{if (!document.hidden && book && today!==localDay()) render()})
dialog.addEventListener('cancel',e=>{e.preventDefault(); if (!busy) hide()})

async function commit(next,sessionKey=key,seed=packet?.seed) {
  validate(next)
  available(next)
  if (sessionKey) {
    packet=await save(next,sessionKey,seed,packet)
    key=sessionKey
    if (state.demo) state.deferred.clear()
    state.demo=false
    active()
  }
  book=next
  hide()
  render()
}
async function run(job) {
  if (busy) return
  busy=true
  try { await job() } catch (err) {
    const target=(dialog.open?dialog:app).querySelector('.error')
    if (target) {
      target.textContent=err.message
      const input=target.closest('form')?.querySelector('input[name="amount"], input[name="limit"]')
      if (input && err.message.startsWith('Số tiền')) {
        input.setAttribute('aria-invalid','true')
        input.focus()
      }
    } else toast(err.message)
  } finally { busy=false }
}
function openEntry(row={}) {
  const edit=!!row.id
  show(edit?'Sửa giao dịch':row.transcript!==undefined?'Kiểm tra giao dịch':'Thêm giao dịch',
    transaction(book,row,edit),{...row,group:'entries'})
}
async function capture(file) {
  const signal=controller.signal
  const form=dialog.querySelector('form')
  const submit=form.querySelector('.primary')
  const message=form.querySelector('#capture')
  form.querySelector('.error').textContent=''
  message.textContent=file?'Đang đọc ảnh trên máy…':'Đang nghe… Ví dụ “Cà phê 35 nghìn”.'
  submit.disabled=true
  try {
    const row=await (file?receipt(file):voice(signal))
    if (!signal.aborted) openEntry(row)
  } catch (err) {
    if (!signal.aborted) message.textContent=err.message
  } finally { submit.disabled=false }
}
function backup() {
  const url=URL.createObjectURL(new Blob([JSON.stringify(packet)],{type:'application/octet-stream'}))
  const a=document.createElement('a')
  a.href=url
  a.download='Nautilus-'+localDay()+'.nautilus'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]')
  if (!button || busy) return
  const {action:a,id:ref}=button.dataset
  if (a==='close') return hide()
  if (!book) return
  if (['home','entries','budget','goals','reports'].includes(a)) {
    state.filter=a==='entries' && !!button.closest('.notice')
    state.page=a
    state.offset=0
    hide()
    render()
    window.scrollTo(0,0)
    return
  }
  switch(a) {
    case 'create': return show('Tạo sổ cá nhân',profile(null,false,true))
    case 'restore': return show('Khôi phục từ bản sao',restore())
    case 'backup': return backup()
    case 'lock': return lock()
    case 'profile': return show('Thiết lập sổ',profile(book,state.demo,false))
    case 'alerts': return show('Nhắc nhở',notices(advice(book,localDay())))
    case 'later':
      state.deferred.add(month(localDay())+':'+ref)
      hide()
      render()
      return toast('Bạn có thể đặt hạn mức sau trong mục Ngân sách.')
    case 'set-limit': {
      const suggestion=advice(book,localDay()).find(a=>a.type==='setup' && a.category===ref)
      if (!suggestion) { hide(); render(); return }
      show('Hạn mức '+ref,limitForm(ref,vnd(suggestion.value)),{category:ref})
      dialog.querySelector('input').focus()
      return
    }
    case 'add': return openEntry()
    case 'edit': return openEntry(book.entries.find(t=>t.id===ref))
    case 'scan': return dialog.querySelector('#image').click()
    case 'voice': return capture()
    case 'filter': state.filter=!state.filter; break
    case 'prev': state.offset--; break
    case 'next': state.offset=Math.min(0,state.offset+1); break
    case 'week': case 'month': state.unit=a;state.offset=0; break
    case 'print': return window.print()
    case 'goal': case 'bill': case 'fund': {
      const group=a==='bill'?'bills':'goals'
      const t=book[group].find(r=>r.id===ref)
      return show({goal:'Mục tiêu tiết kiệm',bill:'Hóa đơn định kỳ',fund:'Ghi khoản để dành'}[a],plan(a,t),{group,id:ref})
    }
    case 'pay': {
      const bill=book.bills.find(q=>q.id===ref)
      return openEntry({bill:ref,note:bill.name,category:'Hóa đơn',amount:bill.amount})
    }
    case 'remove': return show('Xóa bản ghi?',form('delete','<p>Thao tác này không thể hoàn tác. Các giao dịch đã ghi cho hóa đơn vẫn được giữ lại khi xóa lịch nhắc.</p>','Xác nhận xóa'),draft)
    default: return
  }
  render()
})
document.addEventListener('input',e=>{
  const f=e.target.form
  if (e.target.hasAttribute('aria-invalid')) {
    e.target.removeAttribute('aria-invalid')
    f.querySelector('.error').textContent=''
  }
  if (f?.dataset.type!=='entry') return
  const el=f.elements
  if (e.target.name!=='confirm' && el.confirm) el.confirm.checked=false
  if (e.target.name==='category') f.dataset.custom='1'
  if (e.target.name==='kind') f.dataset.custom=''
  if (!f.dataset.custom && ['note','kind'].includes(e.target.name) && !draft.bill) {
    el.category.innerHTML=options(el.kind.value,classify(book,el.kind.value,el.note.value))
  }
})
document.addEventListener('change',e=>{
  if (e.target.id==='image' && e.target.files[0]) return capture(e.target.files[0])
  const ref=e.target.dataset.correct
  if (!ref || busy) return
  run(async()=>{
    const next=structuredClone(book)
    const row=next.entries.find(t=>t.id===ref)
    row.category=e.target.value
    learn(next,row.kind,row.note,row.category)
    try { await commit(next) } finally { render() }
    toast(row.note?'Đã ghi nhớ danh mục cho lần sau.':'Đã đổi danh mục.')
  })
})
function limits(data) {
  const result={}
  categories.forEach((c,i)=>{if (data['limit'+i]?.trim()) result[c]=money(data['limit'+i])})
  return result
}
function goal(data,ref) {
  check(data.due>=localDay() || !!ref,'Thời hạn mục tiêu phải từ hôm nay.')
  return {id:ref||id(),name:data.goalName.trim(),target:money(data.target),due:data.due,saved:money(data.saved??0,true)}
}

document.addEventListener('submit',e=>{
  e.preventDefault()
  const f=e.target, type=f.dataset.type
  if (f.querySelector('button.primary')?.disabled) return
  run(async()=>{
    const d=Object.fromEntries(new FormData(f))
    if (type==='unlock' || type==='restore') {
      if (type==='restore') check(d.backup.size<25000000,'Bản sao quá lớn.')
      const source=type==='restore'?JSON.parse(await d.backup.text()):await read()
      const session=await unlock(source,d.pass)
      validate(session.book)
      available(session.book)
      if (type==='restore') {
        state.page='home'
        await commit(session.book,session.key,source.seed)
      } else {
        key=session.key
        packet=source
        book=session.book
        active()
        render()
      }
      return
    }
    if (type==='create') {
      check(d.pass===d.repeat,'Hai mật khẩu chưa khớp.')
      const b=newBook(d.opening,d.salary,limits(d))
      if (d.goalName || d.target || d.due) b.goals.push(goal(d))
      const seed=salt(), k=await derive(d.pass,seed)
      state.page='home'
      await commit(b,k,seed)
      return
    }
    const next=structuredClone(book)
    const ref=draft.id
    let message='Đã cập nhật sổ.'
    if (type==='set-limit') {
      check(categories.includes(draft.category),'Danh mục không hợp lệ.')
      next.limits[draft.category]=money(d.limit)
      message='Đã đặt hạn mức cho '+draft.category+'.'
    } else if (type==='profile') {
      Object.assign(next,{opening:money(d.opening,true),salary:money(d.salary,true),limits:limits(d)})
    } else if (type==='delete') {
      next[draft.group]=next[draft.group].filter(t=>t.id!==ref)
    } else if (type==='entry') {
      const row={id:ref||id(),note:d.note.trim(),date:d.date,time:d.time,kind:d.kind||'out',
        category:d.category,amount:money(d.amount),source:draft.source||'manual',
        confirmed:d.confirm==='on',bill:draft.bill}
      if (row.bill) check(!next.entries.some(t=>t.id!==ref && t.bill===row.bill && t.date.startsWith(month(row.date))),
        'Hóa đơn này đã được ghi chi trong tháng.')
      if (f.dataset.custom) learn(next,row.kind,row.note,row.category)
      if (ref) next.entries[next.entries.findIndex(t=>t.id===ref)]=row
      else next.entries.push(row)
      if (row.category===unknown) message='Đã lưu. Hãy chọn lại danh mục cho giao dịch này.'
      else message=advice(next,localDay()).find(a=>['pace','limit','unusual'].includes(a.type))?.title||'Đã lưu giao dịch.'
    } else if (type==='fund') {
      const g=next.goals.find(t=>t.id===ref)
      g.saved+=money(d.amount)
      check(available(next)>=0,'Số dư khả dụng không đủ.')
    } else if (type==='goal' || type==='bill') {
      const row=type==='goal'?goal(d,ref):{id:ref||id(),name:d.name.trim(),due:Number(d.due),amount:money(d.amount)}
      const group=next[draft.group]
      if (ref) group[group.findIndex(t=>t.id===ref)]=row
      else group.push(row)
      if (type==='goal') check(available(next)>=Math.min(0,available(book)),'Số dư khả dụng không đủ.')
    } else return
    await commit(next)
    toast(message)
  })
})
try {
  check(window.isSecureContext && crypto.subtle,'Cần mở qua HTTPS hoặc localhost.')
  packet=await read()
  if (!packet) {
    book=sample(today)
    state.demo=true
  }
  render()
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>toast('Chưa lưu được ứng dụng ngoại tuyến.'))
} catch (error) { app.innerHTML='<p>'+esc(error.message)+'</p>' }
