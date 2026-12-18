import {preferences,idleMinutes} from './preferences.js'
import {mount,clear} from './design.js'
import {cloud} from './cloud.js'
import {defaultLayout,settings,persist,customize,quick,palette,commandInput,maskAmounts,services,serviceForm} from './experience.js'
import {register,installPanel,pwaAction,remind} from './pwa.js'
import * as ledger from './ledger.js'
import {ledgerAction,splitEntry,removeEntries,activeWallet} from '/packages/finance/ledger.js'
import {accrue,balances,changeLimits,signature,nextDate,transfer} from '/packages/finance/planning.js'
import {answer,drafts} from '/packages/finance/conversation.js'
import {walletPanel,walletForm,moveForm,chat,exchange,filtered,review,scheduleForm} from './planning.js'
import {downloadRows,readRows} from './exchange.js'
import {read,save} from '/packages/client-schema/storage.js'
import {derive,salt,unlock} from '/packages/crypto/vault.js'
import {groups,unknown,validate,newBook} from '/packages/protocol/index.js'
import {check,localDay,money,month,vnd} from '/packages/shared/index.js'
import {available,period} from '/packages/finance/reports.js'
import {classify,learn} from '/packages/finance/classify.js'
import {advice} from '/packages/finance/assistant.js'
import {sample} from './demo.js'
import {view,notices,options,utilitiesPanel} from './views.js'
import {locked,transaction,modal,profile,plan,form,restore,limitForm} from './forms.js'
import {receipt,voice} from './capture.js'
import {esc} from './ui.js'

const app=document.querySelector('#app'), dialog=document.querySelector('#modal')
const status=document.querySelector('#toast')
const railKey='nautilus-compact-rail'
const state={...settings(),compactRail:localStorage.getItem(railKey)==='1',max:50,search:{},dark:localStorage.getItem('theme')==='dark',page:'home',unit:'month',offset:0,filter:false,demo:false,deferred:new Set()}
let previous, book, packet, key, draft, controller, idle, toastTimer, busy=false, today=localDay()
const colorScheme=matchMedia('(prefers-color-scheme: dark)')
const launch=new URLSearchParams(location.search)
let launchPending=true
const sync=cloud({
  current:()=>({key,packet,editing:busy || dialog.open || document.activeElement?.matches('input,select,textarea')}),
  show,hide,lock,backup,toast,
  status:label=>{
    state.syncLabel=label
    for(const span of app.querySelectorAll('[data-sync-label]')) span.textContent=label
  },
  exclusive:async apply=>{
    if (busy || dialog.open || document.activeElement?.matches('input,select,textarea')) return false
    busy=true
    try {return await apply()} finally {busy=false}
  },
  adopt:async (data,sessionKey,cipher)=>{
    const first=!key
    previous=null
    state.undo=false
    state.deferred.clear()
    state.demo=false
    if(first) resetLedgerView()
    key=sessionKey
    packet=cipher
    book=data
    hide()
    if(first)active()
    render()
    if(due(book)) await commit(structuredClone(book),key,packet.seed,false)
  }
})
function connection() {
  const banner=app.querySelector('.offline')
  if(banner) banner.hidden=navigator.onLine
}
for(const event of ['online','offline']) window.addEventListener(event,connection)
function applyTheme(){
  const html=document.documentElement
  html.classList.toggle('dark',state.dark)
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(html).getPropertyValue('--bg').trim()
}
colorScheme.addEventListener('change',()=>{
  if(state.mode!=='system')return
  state.dark=colorScheme.matches
  applyTheme()
  if(book && !document.activeElement?.matches('main input, main select'))render()
})
const id=()=>crypto.randomUUID()
function toast(message) {
  clearTimeout(toastTimer)
  status.textContent=message
  if(state.masked) maskAmounts(status)
  toastTimer=setTimeout(()=>status.textContent='',4000)
}
function render() {
  today=localDay()
  state.dark=state.mode==='system'?colorScheme.matches:state.mode==='dark'
  document.documentElement.dataset.accent=state.accent
  app.classList.toggle('compact-rail',state.compactRail)
  if(book && launchPending && ['entries','reports','goals'].includes(launch.get('page'))) state.page=launch.get('page')
  applyTheme()
  const charts={}
  mount(app,book?view(book,today,state,charts):locked(),charts,state.masked)
  connection()
  if(book && state.masked)maskAmounts(app)
  if(book && launchPending) {
    launchPending=false
    if(launch.get('quick')==='1') show('Ghi nhanh',quick(book))
    if(location.search) history.replaceState(null,'',location.pathname)
  }
  if(key && app.querySelector('.notification i'))remind(today).catch(()=>{})
}
function hide() {
  controller?.abort()
  dialog.close()
  clear(dialog)
  draft=null
}
function show(title,body,info={}) {
  controller?.abort()
  controller=new AbortController()
  draft=info
  mount(dialog,modal(title,body))
  if (!dialog.open) dialog.showModal()
  else if(!dialog.contains(document.activeElement))dialog.querySelector('[data-action=close]')?.focus({preventScroll:true})
  dialog.scrollTop=0
  for(const pane of dialog.querySelectorAll('.pref-body,.form-fields'))pane.scrollTop=0
  const entry=dialog.querySelector('[data-type=entry]')
  if(entry)previewAmount(entry)
  for(const input of dialog.querySelectorAll('form[data-type=profile] input[inputmode=numeric]'))formatMoney(input)
}
function resetLedgerView(){
  Object.assign(state,{search:{},filter:false,offset:0,max:50,page:'home'})
}
function lock() {
  sync.stop()
  hide()
  clearTimeout(idle)
  status.textContent=''
  state.deferred.clear()
  resetLedgerView()
  state.undo=false
  previous=null
  key=null
  book=null
  render()
}
function active() {
  if (!key) return
  clearTimeout(idle)
  idle=setTimeout(()=>{ if (busy) active(); else lock() },idleMinutes()*60000)
}
for (const event of ['pointerdown','keydown','scroll']) window.addEventListener(event,active,{passive:true})
function due(b) {
  return b.schedules?.some(r=>!r.paused && (!r.end || r.next<=r.end) && r.next<=localDay())
}
function rollover() {
  if (book && !busy && !dialog.open && today!==localDay()) {
    if (due(book)) run(()=>commit(structuredClone(book)))
    else render()
  }
}
setInterval(rollover,30000)
document.addEventListener('visibilitychange',()=>{if (!document.hidden) rollover()})
dialog.addEventListener('cancel',e=>{e.preventDefault(); if (!busy) hide()})

async function commit(next,sessionKey=key,seed=packet?.seed,remember=true,detach=false) {
  const undo=remember && sessionKey===key ? book : null
  validate(next)
  const posted=due(next)?accrue(next,localDay()):null
  if (posted) validate(next)
  balances(next)
  available(next)
  if (sessionKey) {
    const first=!key
    packet=await save(next,sessionKey,seed,packet,detach,sync.pin)
    if(detach)sync.stop()
    key=sessionKey
    if (state.demo) state.deferred.clear()
    state.demo=false
    if(first)active()
    sync.changed()
  }
  previous=undo
  state.undo=!!previous
  book=next
  hide()
  render()
  if (posted) toast('Theo lịch · Đã ghi '+posted.added+' khoản, bỏ qua '+posted.skipped+' khoản trùng.')
}
async function run(job) {
  if (busy) return
  busy=true
  try { await job() } catch (err) {
    const target=(dialog.open?dialog:app).querySelector('form:focus-within .error')||(dialog.open?dialog:app).querySelector('.error')
    if (target) {
      const input=target.closest('form')?.querySelector('input[name="amount"], input[name="limit"]')
      if (input && err.message.startsWith('Số tiền')) {
        const label=input.closest('label')
        if(label){
          const help=label.querySelector('.field-error')||document.createElement('span')
          help.className='field-error'
          help.id='amount-error'
          help.setAttribute('role','alert')
          help.textContent=err.message
          label.append(help)
          input.setAttribute('aria-describedby',help.id)
          target.textContent=''
        } else target.textContent=err.message
        input.setAttribute('aria-invalid','true')
        input.focus()
      } else {
        target.textContent=err.message
        target.scrollIntoView({block:'nearest'})
      }
    } else toast(err.message)
  } finally { busy=false }
}
function formatMoney(input){
  const raw=input.value.trim()
  if(/^\d{4,12}$/.test(raw))input.value=Number(raw).toLocaleString('vi-VN')
}
dialog.addEventListener('focusout',e=>{
  if(e.target.matches('input[inputmode=numeric]')&&e.target.form?.dataset.type==='profile')formatMoney(e.target)
})
function previewAmount(f){
  const el=f.elements.amount
  let display=''
  try{if(el.value)display=vnd(money(el.value))}catch{}
  f.querySelector('.money-preview').textContent=display
  for(const chip of f.querySelectorAll('.presets button'))
    chip.setAttribute('aria-pressed',String(display===vnd(Number(chip.dataset.id))))
}
function preferenceAction(action,ref,d){
  return preferences({action,ref,d,ctx:draft?.pref,book,state,show,personal:packet,showRows,active,lock})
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
    if (!signal.aborted) {
      if (!file && /[,;]\s+|\s+(và|va|rồi|roi)\s+/iu.test(row.transcript)) {
        return showRows(drafts(book,row.transcript,localDay(),'voice'),true)
      }
      openEntry(row)
    }
  } catch (err) {
    if (!signal.aborted) message.textContent=err.message
  } finally { submit.disabled=false }
}
function showRows(rows,editable) {
  show('Kiểm tra trước khi lưu',review(book,rows,editable),{rows,editable})
}
function ask(text) {
  const q=text.trim()
  check(q,'Hãy nhập câu hỏi hoặc giao dịch.')
  if (/\d/.test(q) && !/%|\?|bao nhiêu|tại sao|tháng trước|đầu tư|otp|mật khẩu|chuyển tiền/i.test(q))
    return showRows(drafts(book,q,localDay()),true)
  const messages=[...(draft.messages||[]),[q,answer(book,q,localDay(),(draft.messages||[]).map(pair=>pair[0]))]].slice(-8)
  show('Trợ lý Nautilus',chat(messages),{messages})
  const log=dialog.querySelector('.chat')
  log.scrollTop=log.scrollHeight
  dialog.querySelector('input').focus()
}
function backup(data=packet,source="so") {
  const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/octet-stream'}))
  const a=document.createElement('a')
  a.href=url
  a.download='Nautilus-'+source+'-'+localDay()+'.nautilus'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
}
document.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]')
  if (!button || busy) return
  const {action:a,id:ref}=button.dataset
  if (a==='close') return hide()
  if (a==='cloud' || a.startsWith('cloud-')) return run(()=>sync.action(a,ref))
  if (button.closest('.commands,.utility-grid'))hide()
  if (!book) return
  if (a==='settings-menu'){
    button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true'))
    return
  }
  if (a==='profile'||a.startsWith('pref-')||a.startsWith('fam-'))return run(()=>preferenceAction(a,ref))
  if (a==='entry-kind'||a==='entry-price'){
    const f=button.form,kind=a==='entry-kind'
    const input=kind?f.elements.kind:f.elements.amount
    if(kind&&input.value===ref)return
    input.value=ref
    if(kind)for(const item of f.querySelectorAll('.entry-kind button'))item.setAttribute('aria-pressed',String(item===button))
    input.dispatchEvent(new Event('input',{bubbles:true}))
    return
  }
  if (['home','entries','budget','goals','reports'].includes(a)) {
    // Tabs resume the journal. Explicit shortcuts start a fresh view.
    if(a==='entries'&&!button.closest('nav')){
      state.filter=!!button.closest('.notice')
      state.search={}
      state.max=50
    }
    state.page=a
    hide()
    render()
    window.scrollTo(0,0)
    if(e.detail===0)app.querySelector('nav [aria-current=page]')?.focus({preventScroll:true})
    return
  }
  switch(a) {
    case 'rail': {
      // Keep the existing DOM so filters, tab choices and focus survive resizing.
      state.compactRail=!state.compactRail
      app.classList.toggle('compact-rail',state.compactRail)
      button.setAttribute('aria-expanded',String(!state.compactRail))
      button.title=state.compactRail?'Mở rộng menu':'Thu gọn menu'
      button.setAttribute('aria-label',button.title)
      localStorage.setItem(railKey,state.compactRail?'1':'0')
      return
    }
    case 'month-in': case 'month-out': case 'category-entries': {
      const range=state.page==='reports'?period(book,today,state.unit,state.offset):period(book,today)
      const search={from:range.start,to:range.end,kind:a==='month-in'?'in':'out'}
      if(a==='category-entries')search.category=ref
      Object.assign(state,{page:'entries',search,filter:false,max:50})
      render()
      window.scrollTo(0,0)
      if(e.detail===0)app.querySelector('.search input[name=query]')?.focus({preventScroll:true})
      return
    }
    case 'utilities': return show('Tiện ích',utilitiesPanel(state))
    case 'filters': {
      const open=button.getAttribute('aria-expanded')==='true'
      button.setAttribute('aria-expanded',String(!open))
      return
    }
    case 'find-entry':
      state.page='entries'
      state.search={}
      state.filter=false
      state.max=50
      hide()
      render()
      return app.querySelector('.search input[name=query]')?.focus()
    case 'statement': {
      const [wallet,period]=ref.split('|')
      show('Sao kê ví',ledger.statementPanel(book,wallet,period,button.dataset.page))
      if(state.masked)maskAmounts(dialog)
      return
    }
    case 'install': return show('Cài ứng dụng',installPanel())
    case 'check-update': case 'update-now': case 'install-now': case 'notifications':
      return run(async()=>{
        const note=await pwaAction(a)
        show('Cài ứng dụng',installPanel()+(note?'<p>'+esc(note)+'</p>':''))
      })
    case 'quick': return show('Ghi nhanh',quick(book))
    case 'commands': return show('Tìm thao tác',palette())
    case 'subscriptions': return show('Dịch vụ đăng ký',services(book,localDay()))
    case 'service': return show('Dịch vụ hằng tháng',serviceForm(book,ref))
    case 'customize': return show('Tùy chỉnh tổng quan',customize(state))
    case 'default-layout': return show('Tùy chỉnh tổng quan',customize({...state,layout:defaultLayout}))
    case 'up': case 'down': {
      const item=button.closest('[data-widget]')
      if(a==='up') item.previousElementSibling?.before(item)
      else item.nextElementSibling?.after(item)
      button.focus()
      return
    }
    case 'mask': state.masked=!state.masked;status.textContent='';persist(state);break
    case 'day': case 'show-period': {
      const [from,to]=ref.split('|')
      state.page='entries'
      state.search={from,to:to||from}
      state.filter=false
      state.max=50
      window.scrollTo(0,0)
      break
    }
    case 'undo': return run(async()=>{
      check(previous,'Chưa có thay đổi để hoàn tác.')
      await commit(structuredClone(previous),key,packet?.seed,false)
      toast('Đã hoàn tác thay đổi gần nhất.')
    })
    case 'debts': return show('Công nợ',ledger.debts(book))
    case 'debt': return show('Ghi công nợ',ledger.debtForm(book))
    case 'repay': return show('Thanh toán tiền gốc',ledger.repayment(book,book.debts.find(d=>d.id===ref)),{id:ref})
    case 'delete-debt': return show('Xóa công nợ?',form('delete','<p>Hủy cả phần tiền gốc và các lần trả trong sổ. Số dư ví được tính lại.</p>','Xác nhận xóa'),{group:'debts',id:ref})
    case 'category': return show('Thêm danh mục',ledger.addCategory())
    case 'reconcile': return show('Đối soát ví',ledger.reconcile(book,ref),{id:ref})
    case 'edit-wallet': return show('Chỉnh sửa ví',ledger.editWallet(book.wallets.find(w=>w.id===ref)),{id:ref})
    case 'archive': case 'restore-entry': return run(async()=>{
      const next=structuredClone(book)
      ledgerAction(next,a,ref,{},localDay())
      await commit(next)
      if(a==='archive') show('Ví của tôi',walletPanel(book))
      else toast('Đã khôi phục giao dịch.')
    })
    case 'part': {
      const root=dialog.querySelector('#parts')
      if(root.children.length<20) {
        const part=document.createElement('div')
        mount(part,ledger.partField(book,root.children.length))
        root.append(part)
      }
      if(dialog.querySelector('[name=confirm]')) dialog.querySelector('[name=confirm]').checked=false
      return
    }
    case 'refund': return show('Ghi khoản hoàn tiền',ledger.refundForm(book.entries.find(e=>e.id===ref)),{id:ref})
    case 'trash': return show('Thùng rác',ledger.trash(book))
    case 'empty-trash': return show('Dọn thùng rác?',form('clear-trash','<p>Xóa các giao dịch trong thùng rác khỏi sổ hiện tại. Các bản sao vẫn có thể chứa chúng.</p>','Dọn thùng rác'))
    case 'bulk': return show('Sửa nhiều giao dịch',ledger.bulk(book,filtered(book,state)))
    case 'previous': return show('Phục hồi bản tự động',ledger.previousForm())
    case 'theme':
      state.dark=!state.dark
      state.mode=state.dark?'dark':'light'
      persist(state)
      break
    case 'assistant': return show('Trợ lý Nautilus',chat())
    case 'ask': return run(()=>ask(ref))
    case 'wallets': return show('Ví của tôi',walletPanel(book))
    case 'wallet': return show('Thêm ví',walletForm())
    case 'move': return show('Chuyển giữa các ví',moveForm(book))
    case 'schedule': return show('Giao dịch định kỳ',scheduleForm(book))
    case 'stop-schedule': case 'undo-move':
      return show('Xác nhận xóa',form('delete',a==='stop-schedule'?'<p>Chỉ xóa lịch, giữ các giao dịch đã ghi.</p>':'<p>Hoàn lại số dư giữa hai ví trong sổ.</p>','Xóa'),{group:a==='stop-schedule'?'schedules':'moves',id:ref})
    case 'toggle-schedule': return run(async()=>{
      const next=structuredClone(book)
      const r=next.schedules.find(s=>s.id===ref)
      if (r.paused) activeWallet(next,r.wallet)
      r.paused=!r.paused
      if (!r.paused) while (r.next<localDay()) r.next=nextDate(r)
      await commit(next)
    })
    case 'exchange': return show('CSV và Excel',exchange(filtered(book,state).length))
    case 'export': return run(()=>downloadRows(book,filtered(book,state),ref))
    case 'reset': state.search={};state.filter=false;state.max=50;break
    case 'more': state.max+=50;break
    case 'create': return show('Tạo sổ cá nhân',profile(null,false,true))
    case 'restore': return show('Khôi phục từ bản sao',restore(!!key))
    case 'backup': return backup()
    case 'lock': return lock()

    case 'alerts': return show('Nhắc nhở',notices(advice(book,localDay())))
    case 'later':
      state.deferred.add(month(localDay())+':'+ref)
      hide()
      render()
      return toast('Bạn có thể đặt hạn mức sau trong mục Ngân sách.')
    case 'set-limit': {
      const suggestion=advice(book,localDay()).find(a=>a.type==='setup' && a.category===ref)
      if (!suggestion) { hide(); render(); return }
      show('Hạn mức '+esc(ref),limitForm(ref,vnd(suggestion.value)),{category:ref})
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
    case 'remove': return show('Xóa bản ghi?',form('delete','<p>Giao dịch bị xóa sẽ được đưa vào thùng rác. Các giao dịch đã ghi cho hóa đơn vẫn được giữ lại khi xóa lịch nhắc.</p>','Xác nhận xóa'),draft)
    default: return
  }
  render()
})
document.addEventListener('input',e=>{
  if(e.target.name==='command')return commandInput(e.target)
  const f=e.target.form
  if (e.target.hasAttribute('aria-invalid')) {
    e.target.removeAttribute('aria-invalid')
    if(e.target.getAttribute('aria-describedby')==='amount-error'){
      e.target.removeAttribute('aria-describedby')
      f.querySelector('.field-error')?.remove()
    }
    f.querySelector('.error').textContent=''
  }
  if (f?.dataset.type==='entry'&&e.target.name==='amount')previewAmount(f)
  if (f?.dataset.type==='review') {
    if (e.target.name!=='confirm') f.elements.confirm.checked=false
    if (e.target.name.startsWith('kind')) {
      const i=e.target.name.slice(4)
      f.elements['category'+i].innerHTML=options(e.target.value,classify(book,e.target.value,f.elements['note'+i].value),book)
    }
    return
  }
  if (!['entry','schedule'].includes(f?.dataset.type)) return
  if (!['duplicate','confirm'].includes(e.target.name)) f.querySelector('[data-duplicate]')?.remove()
  const el=f.elements
  if (!['duplicate','confirm'].includes(e.target.name) && el.confirm) el.confirm.checked=false
  if (e.target.name==='category') f.dataset.custom='1'
  if (e.target.name==='kind') {
    f.dataset.custom=''
    const parts=f.querySelector('.parts')
    if(parts) parts.hidden=el.kind.value==='in'
  }
  if (!f.dataset.custom && ['note','kind'].includes(e.target.name) && !draft.bill) {
    el.category.innerHTML=options(el.kind.value,classify(book,el.kind.value,el.note.value),book)
  }
})
document.addEventListener('change',e=>{
  if (e.target.id==='image' && e.target.files[0]) return capture(e.target.files[0])
  const ref=e.target.dataset.correct
  if (!ref || busy) return
  run(async()=>{
    const next=structuredClone(book)
    const row=next.entries.find(t=>t.id===ref)
    if(row.refunds?.length) for(const r of row.refunds) r.category=e.target.value
    row.category=e.target.value
    learn(next,row.kind,row.note,row.category)
    try { await commit(next) } finally { render() }
    toast(row.note?'Đã ghi nhớ danh mục cho lần sau.':'Đã đổi danh mục.')
  })
})
function limits(data,b) {
  const result={}
  groups(b).forEach((c,i)=>{if (data['limit'+i]?.trim()) result[c]=money(data['limit'+i])})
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
    if(type.startsWith('pref-')||type.startsWith('fam-'))return preferenceAction(type,null,d)
    if(type==='account' || type==='cloud-pull') return sync.submit(type,d)
    if(type==='customize') {
      const layout=new FormData(f).getAll('widget')
      check(layout.length,'Chọn ít nhất một thẻ.')
      Object.assign(state,{layout,mode:d.mode,accent:d.accent,page:'home'})
      persist(state)
      hide()
      render()
      return
    }
    if(type==='quick') {
      const rows=drafts(book,d.query,localDay())
      for(const r of rows) r.wallet=d.wallet
      return showRows(rows,true)
    }
    if (type==='search') {
      check(!d.from || !d.to || d.from<=d.to,'Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.')
      state.search=d
      state.max=50
      render()
      if(matchMedia('(max-width:679px)').matches){
        app.querySelector('.filter-switch').setAttribute('aria-expanded','false')
        app.querySelector('.search').scrollIntoView({block:'nearest'})
      }
      return
    }
    if (type==='chat') return ask(d.query)
    if (type==='import') return showRows(await readRows(book,d.file),false)
    if (type==='unlock' || type==='restore' || type==='previous') {
      if (type==='restore') check(d.backup.size<100000000,'Bản sao quá lớn.')
      let source
      const base=await read("link")
      if(type==='restore') {
        check(!key || d.replace==='on','Vui lòng xác nhận thay thế sổ.')
        try {source=JSON.parse(await d.backup.text())} catch {throw Error('Không đọc được bản sao. Sổ hiện tại vẫn được giữ lại.')}
      } else source=await read(type==='previous'?'previous':'book')
      check(source,'Chưa có bản sao tự động.')
      const session=await unlock(source,d.pass)
      validate(session.book)
      available(session.book)
      if (type!=='unlock') {
        const linked=await read('link')
        if(linked && !confirm('Khôi phục sẽ ngắt liên kết đồng bộ. Sổ hiện tại sẽ được giữ riêng trên máy. Tiếp tục?'))return
        resetLedgerView()
        await commit(session.book,session.key,source.seed,false,true)
      } else {
        sync.bind(base)
        packet=source
        if (due(session.book)) return commit(session.book,session.key,source.seed)
        key=session.key
        book=session.book
        sync.queue(0)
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
      resetLedgerView()
      await commit(b,k,seed)
      return
    }
    const next=structuredClone(book)
    const ref=draft.id
    let message='Đã cập nhật sổ.'
    if (['debt','repay','category','reconcile','edit-wallet','refund','clear-trash'].includes(type)) {
      ledgerAction(next,type,ref,d,localDay())
      await commit(next)
      if (['debt','repay'].includes(type)) return show('Công nợ',ledger.debts(book))
      if (['reconcile','edit-wallet'].includes(type)) return show('Ví của tôi',walletPanel(book))
      return toast('Đã cập nhật sổ.')
    } else if (type==='bulk') {
      const rows=next.entries.filter(e=>d['row-'+e.id])
      check(rows.length,'Chọn ít nhất một giao dịch.')
      if (d.operation==='remove') removeEntries(next,new Set(rows.map(e=>e.id)))
      else for (const e of rows) {
        if(d.operation==='tag') {
          check(d.tag.trim(),'Nhập thẻ muốn gắn.')
          e.tags=[...new Set([...e.tags||[],d.tag.trim()])]
        } else {
          check(e.kind==='out' && !e.parts && !e.refunds?.length,'Chỉ đổi nhóm hàng loạt cho các khoản chi đơn chưa hoàn.')
          e.category=d.category
        }
      }
    } else if (type==='wallet') {
      next.wallets??=[]
      next.wallets.push({id:id(),name:d.name.trim(),opening:money(d.opening,true)})
      await commit(next)
      return show('Ví của tôi',walletPanel(book))
    } else if (type==='move') {
      transfer(next,d.from,d.to,money(d.amount),localDay())
      await commit(next)
      return show('Ví của tôi',walletPanel(book))
    } else if (type==='schedule' || type==='service') {
      if(type==='service') {
        d.kind='out'
        d.cycle='month'
        check(!next.schedules?.some(r=>!r.paused && (!r.end||r.end>=d.start) && r.wallet===d.wallet &&
          r.note.toLowerCase()===d.note.trim().toLowerCase()),'Dịch vụ đã có lịch đang chạy trong ví này.')
      }
      check(d.start>=localDay(),'Chọn ngày bắt đầu từ hôm nay.')
      next.schedules??=[]
      next.schedules.push({id:id(),note:d.note.trim(),amount:money(d.amount),wallet:d.wallet,kind:d.kind,
        category:d.category,cycle:d.cycle,subscription:type==='service',end:d.end||undefined,start:d.start,next:d.start,paused:false})
      return commit(next)
    } else if (type==='review') {
      check(d.confirm==='on','Vui lòng xác nhận trước khi lưu.')
      const chosen=draft.rows.flatMap((r,i)=>{
        if (!d['pick'+i]) return []
        return [{...r,confirmed:true,...(draft.editable?{amount:money(d['amount'+i]),note:d['note'+i].trim(),
          wallet:d['wallet'+i],category:d['category'+i],kind:d['kind'+i]}:{})}]
      })
      check(chosen.length,'Chọn ít nhất một giao dịch để ghi.')
      next.entries.push(...chosen)
      message='Đã lưu '+chosen.length+' giao dịch.'
    } else if (type==='set-limit') {
      check(groups(book).includes(draft.category),'Danh mục không hợp lệ.')
      changeLimits(next,{...next.limits,[draft.category]:money(d.limit)},localDay())
      message='Đã đặt hạn mức cho '+draft.category+'.'
    } else if (type==='profile') {
      Object.assign(next,{opening:money(d.opening,true),salary:money(d.salary,true)})
      changeLimits(next,limits(d,book),localDay())
    } else if (type==='delete') {
      if(draft.group==='entries') removeEntries(next,new Set([ref]))
      else next[draft.group]=next[draft.group].filter(t=>t.id!==ref)
    } else if (type==='entry') {
      const row={id:ref||id(),note:d.note.trim(),date:d.date,time:d.time,kind:d.kind||'out',
        wallet:d.wallet,category:d.category,amount:money(d.amount),source:draft.source||'manual',
        confirmed:d.confirm==='on',bill:draft.bill,refunds:draft.refunds,
        tags:d.tags.split(',').map(t=>t.trim()).filter(Boolean)}
      if(!ref || row.wallet!==draft.wallet) activeWallet(next,row.wallet)
      if(row.kind==='out') splitEntry(row,d)
      if(row.refunds?.length) check(row.wallet===draft.wallet || (!draft.wallet && row.wallet==='main'),'Không thể đổi ví khi đã hoàn tiền.')
      if (row.bill) check(!next.entries.some(t=>t.id!==ref && t.bill===row.bill && t.date.startsWith(month(row.date))),
        'Hóa đơn này đã được ghi chi trong tháng.')
      const sig=signature(row)
      if (!ref && d.duplicate!=='on' && next.entries.some(t=>signature(t)===sig)) {
        const duplicate=document.createElement('div')
        duplicate.dataset.duplicate=''
        mount(duplicate,'<label class="confirm"><input type="checkbox" required name="duplicate">Đã có khoản tương tự trong ngày. Đây là giao dịch khác, vẫn ghi thêm.</label>')
        f.querySelector('.error').before(duplicate)
        duplicate.scrollIntoView({block:'nearest'})
        return
      }
      if (f.dataset.custom && !row.parts) learn(next,row.kind,row.note,row.category)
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
    if (available(next)<0 && available(next)<available(book)) message='Số dư khả dụng đang âm '+vnd(-available(next))+'. Hãy kiểm tra lại sổ.'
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
  register(toast)
} catch (error) { mount(app,'<p>'+esc(error.message)+'</p>') }

document.addEventListener('keydown',e=>{
  if(!book || busy)return
  if(e.target.name==='command' && e.key==='Enter') {
    e.preventDefault()
    return dialog.querySelector('.commands button:not([hidden])')?.click()
  }
  if(dialog.open || e.target.closest('input,textarea,select,[contenteditable]'))return
  if((e.ctrlKey||e.metaKey) && e.key.toLowerCase()==='k') {
    e.preventDefault()
    show('Tìm thao tác',palette())
  } else if(!e.ctrlKey && !e.metaKey && !e.altKey && (e.key==='+' || e.key==='=')) {
    e.preventDefault()
    show('Ghi nhanh',quick(book))
  }
})
let dragging,swipe
dialog.addEventListener('dragstart',e=>{
  dragging=e.target.closest('[data-widget]')
  if(dragging)e.dataTransfer.setData('text/plain',dragging.dataset.widget)
})
dialog.addEventListener('dragover',e=>{
  const target=e.target.closest('[data-widget]')
  if(!dragging || !target || dragging===target)return
  e.preventDefault()
  const r=target.getBoundingClientRect()
  if(e.clientY<r.top+r.height/2)target.before(dragging)
  else target.after(dragging)
})
dialog.addEventListener('dragend',()=>{dragging=null})
app.addEventListener('touchstart',e=>{
  const item=e.target.closest('.transaction')
  swipe=item && e.touches.length===1 && !e.target.closest('select') ? {item,x:e.touches[0].clientX,y:e.touches[0].clientY}:null
},{passive:true})
app.addEventListener('touchend',e=>{
  const t=e.changedTouches[0]
  if(swipe && swipe.x-t.clientX>75 && Math.abs(swipe.y-t.clientY)<32)swipe.item.querySelector('[data-action=edit]')?.click()
  swipe=null
},{passive:true})
