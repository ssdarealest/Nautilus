import {btn,esc,icon} from './ui.js'
import {form,field,profile} from './forms.js'
import {familyList,familyAction} from './family.js'
import {api} from './cloud.js'
import {read} from '/packages/client-schema/storage.js'
import {unlock} from '/packages/crypto/vault.js'
import {check,localDay,vnd,month,day} from '/packages/shared/index.js'
import {period} from '/packages/finance/reports.js'
import {incomes} from '/packages/protocol/index.js'
import {walletField} from './planning.js'
import {statement,mapping,convert,sheetForm,calendarForm,calendarFile,saveCalendar} from './bridges.js'
import {downloadRows,readTable} from './exchange.js'

const sections=[
  ['book','Sổ và ngân sách','book'],['account','Tài khoản','cloud'],['family','Gia đình','people'],
  ['wallet','Ví điện tử','budget'],['apps','Ứng dụng','plug'],['device','Thiết bị','sliders'],['security','Bảo mật','lock']
]
const names={momo:'MoMo',zalopay:'ZaloPay'}
const title={book:'Sổ cá nhân',account:'Tài khoản và phiên đăng nhập',family:'Gia đình và chia sẻ',wallet:'Ví điện tử và sao kê',
  apps:'Ứng dụng bên thứ ba',device:'Giao diện và nhập liệu',security:'Bảo mật và dữ liệu'}
const path=(a,text,desc,glyph,ref='')=>btn(a,icon(glyph)+'<span>'+text+'<small>'+desc+'</small></span>'+icon('next'),'','pref-path',ref)
const confirm=text=>'<label class="confirm"><input type="checkbox" required name="confirm">'+text+'</label>'
const password=(label,name)=>field(label,name,'','required minlength="12" maxlength="128" type="password" autocomplete="'+(name==='current'?'current':'new')+'-password"')
const error='<div class="error" role="alert"></div>'
function frame(tab,body){
  return `<div class="preferences"><button type="button" class="mobile-settings" data-action="settings-menu" aria-controls="settings-items" aria-expanded="false">${icon('menu')}Các mục cài đặt${icon('down')}</button><div id="settings-items" class="pref-nav" role="group" aria-label="Các mục cài đặt">${sections.map(([id,name,glyph])=>
    `<button type="button" data-action="pref-tab" data-id="${id}" aria-pressed="${tab===id}">${icon(glyph)}<span>${name}</span></button>`).join('')}</div>
    <div class="pref-body"><h3>${title[tab]}</h3>${body}${body.includes('class="error"')?'':error}</div></div>`
}
const localOnly=demo=>(demo?path('create','Tạo sổ riêng','Dữ liệu mẫu chỉ dùng để thử.','plus'):'')+
  path('cloud','Tài khoản và đồng bộ','Đăng nhập hoặc kiểm tra máy chủ.','cloud')
const roles=(id,sessions)=>'<details><summary>Phiên đăng nhập ('+sessions.length+')</summary>'+
  sessions.map(s=>'<p>'+(s.current?'Máy này':'Phiên khác')+' · hết hạn '+esc(new Date(s.expires).toLocaleString('vi-VN'))+'</p>').join('')+
  (sessions.length>1?btn('pref-others','Đăng xuất các phiên khác','','danger'):'')+'</details><details><summary>Mã tài khoản để cấu hình kết nối</summary><code>'+esc(id)+'</code></details>'
const accountPanel=({account,sessions})=>'<div class="setting-row"><b>@'+esc(account.username)+'</b>'+btn('cloud','Đồng bộ','cloud','quiet')+'</div>'+
  roles(account.id,sessions)+'<details><summary>Đổi mật khẩu tài khoản</summary>'+form('pref-password',password('Mật khẩu hiện tại','current')+
  password('Mật khẩu mới','next')+password('Nhập lại mật khẩu mới','repeat')+'<small>Tối thiểu 12 ký tự. Các phiên khác sẽ đăng xuất. Cụm mở sổ cá nhân không thay đổi.</small>','Đổi mật khẩu')+'</details>'+
  btn('pref-logout','Đăng xuất tài khoản','','danger')
export const idleMinutes=()=>[1,5,10,15,30].includes(+localStorage.getItem('nautilus-timeout'))?+localStorage.getItem('nautilus-timeout'):10
const security=demo=>form('pref-idle','<label>Tự khóa sổ khi không hoạt động<select name="minutes">'+[1,5,10,15,30].map(n=>
  '<option '+(idleMinutes()===n?'selected':'')+' value="'+n+'">'+n+' phút</option>').join('')+'</select></label><small>Áp dụng trên thiết bị này khi bạn dùng sổ riêng.</small>','Lưu thời gian khóa')+
  (demo?localOnly(true):path('lock','Khóa ngay','Đóng sổ trên máy này.','lock')+path('backup','Tải bản sao mã hóa','Giữ tại nơi an toàn.','save')+
    path('previous','Khôi phục bản trước','Xem lại phiên bản đã lưu.','prev')+path('restore','Nhập bản sao','Mở tệp .nautilus.','book'))
const device=()=>path('customize','Giao diện và tổng quan','Nền, màu nhấn và thứ tự các phần.','sliders')+
  path('install','Cài đặt và nhắc nhở','Cài ứng dụng, thông báo và cập nhật.','bell')+
  form('pref-device','<label>Loại giao dịch mặc định<select name="kind"><option value="out">Chi</option><option value="in" '+
    (localStorage.getItem('nautilus-kind')==='in'?'selected':'')+'>Thu</option></select></label><small>Chỉ áp dụng khi mở giao dịch trống trên máy này.</small>','Lưu tùy chọn')

function wallets(b,caps){
  return statement(b)+'<h3>Đối soát đơn hàng</h3><p>Dành cho tài khoản đối tác. Không yêu cầu OTP hoặc mật khẩu ví. Chỉ truy vấn theo mã đơn hàng.</p>'+
    Object.entries(names).map(([provider,label])=>caps?.[provider]?path('pref-query',label,caps.mode==='production'?'Đối soát chính thức':'Môi trường thử nghiệm','find',provider):
      '<div class="setting-row"><b>'+label+'</b><small>Chưa cấu hình cho tài khoản này</small></div>').join('')+
    '<details><summary>Cách bật đối soát</summary><p>Quản trị viên cấu hình khóa đối tác và mã tài khoản trên máy chủ Nautilus. Mặc định dùng môi trường thử nghiệm. Không gửi khóa qua biểu mẫu.</p></details>'
}
function apps(caps){
  return path('pref-calendar-view','Google Calendar, Apple Calendar','Tải lịch hóa đơn và mục tiêu dạng ICS.','calendar')+
    path('pref-sheet-view','Excel và Google Sheets','Xuất giao dịch theo khoảng ngày.','reports')+
    path('exchange','Nhập và xuất dữ liệu','Mẫu CSV và Excel của Nautilus.','entries')+
    '<h3>Webhook cho n8n và Make</h3>'+(caps?.webhook?
      '<p>Đích gửi · '+esc(caps.webhook)+'</p>'+btn('pref-ping','Gửi thử, không kèm dữ liệu','','quiet')+
      form('pref-preview',field('Tháng cần gửi','month',month(localDay()),'type="month" required max="'+month(localDay())+'"'),'Xem trước'):
      '<p>Chưa kết nối. Quản trị viên cần thiết lập địa chỉ HTTPS, mã tài khoản và khóa webhook trên máy chủ. Mỗi lần gửi báo cáo cần bạn xác nhận.</p>')
}

export async function preferences({action,ref,d={},ctx={},book,state,show,personal,showRows,active,lock}){
  const display=(tab,body,context={})=>show('Cài đặt',frame(tab,body),{pref:{...context,tab}})
  let notice=''
  const success=message=>{notice='<p class="saved-note" role="status">'+esc(message)+'</p>'}
  async function reload(tab){
    const {demo}=state
    if(tab==='book')return display(tab,profile(book,demo,false))
    if(tab==='device')return display(tab,notice+device())
    if(tab==='security')return display(tab,notice+security(demo))
    let info,unavailable='Chưa đăng nhập. Tạo sổ riêng rồi đăng nhập trên cùng máy chủ Nautilus.'
    if(!demo)try{
      const status=await api('status')
      if(status.enabled){
        const account=await api('session')
        const linked=await read('link')
        if(linked&&linked.id!==account.id)unavailable='Sổ đang liên kết với một tài khoản khác. Mở Đồng bộ để kiểm tra trước khi tiếp tục.'
        else info=await api('preferences',{id:account.id})
      }else unavailable='Địa chỉ này chỉ lưu trên thiết bị. Tính năng tài khoản và chia sẻ cần máy chủ đồng bộ.'
    }catch(e){
      if(e.status!==401)unavailable='Chưa kết nối được dịch vụ tài khoản. Kiểm tra máy chủ và mạng.'
    }
    const id=info?.account.id,caps=info?.connectors
    if(tab==='wallet')return display(tab,wallets(book,caps),{id,caps})
    if(tab==='apps')return display(tab,apps(caps),{id,caps})
    if(!info)return display(tab,(tab==='family'?'<p>Sổ riêng cho gia đình có ba quyền gồm chủ sổ, được sửa và chỉ xem. Mỗi thành viên cần tài khoản trên cùng máy chủ.</p>':'')+
      '<p>'+unavailable+'</p>'+localOnly(demo))
    if(tab==='family')return display(tab,await familyList(id),{id})
    display('account',notice+accountPanel(info),{id})
  }
  const {id,caps,provider}=ctx
  const go=(tab,body,more={})=>display(tab,btn('pref-tab','Quay lại','prev','link',tab)+body,{...ctx,...more})
  const send=body=>api('connect',{id,body:{...body,confirm:true}})
  if(action.startsWith('fam-')){
    try{return await familyAction({action,ref,d,ctx,display,reload,personal})}
    catch(e){
      if(e.status!==401&&e.status!==403)throw e
      return display('family','<p role="alert">'+esc(e.message)+'</p>'+btn('pref-tab','Kiểm tra lại','prev','link','family'))
    }
  }
  switch(action){
    case 'profile':return reload('book')
    case 'pref-tab':return reload(ref)
    case 'pref-device':
      localStorage.setItem('nautilus-kind',d.kind)
      success('Đã lưu loại giao dịch mặc định.')
      return reload('device')
    case 'pref-idle':
      localStorage.setItem('nautilus-timeout',d.minutes)
      active()
      success('Đã lưu thời gian khóa sổ.')
      return reload('security')
    case 'pref-password':
      check(d.next===d.repeat,'Mật khẩu mới không khớp.')
      check(!await unlock(personal,d.next).catch(()=>null),'Chọn mật khẩu khác cụm mở sổ cá nhân.')
      await api('password',{id,body:{current:d.current,next:d.next}})
      success('Đã đổi mật khẩu và đăng xuất các phiên khác.')
      return reload('account')
    case 'pref-logout':
      await api('logout',{id,body:{}})
      return lock()
    case 'pref-others':
      await api('close-others',{id,body:{}})
      success('Đã đăng xuất các phiên khác.')
      return reload('account')
    case 'pref-calendar-view':return go('apps',calendarForm())
    case 'pref-calendar':return saveCalendar(calendarFile(book,d.scope,!!d.names))
    case 'pref-sheet-view':return go('apps',sheetForm())
    case 'pref-sheet':
      check(day(d.start)<=day(d.end),'Ngày bắt đầu phải trước hoặc cùng ngày kết thúc.')
      return downloadRows(book,book.entries.filter(e=>e.date>=d.start&&e.date<=d.end),d.format)
    case 'pref-file':{
      const table=await readTable(d.file)
      return go('wallet',mapping(table),{table,wallet:d.wallet,source:d.source})
    }
    case 'pref-columns':return showRows(convert(book,ctx,d),true)
    case 'pref-ping':
      await send({provider:'webhook',event:'test'})
      return go('apps','<p role="status">Đích webhook đã nhận yêu cầu thử.</p>')
    case 'pref-preview':{
      check(/^\d{4}-\d\d$/.test(d.month)&&d.month<=month(localDay()),'Kiểm tra tháng báo cáo.')
      day(d.month+'-01')
      const {income,expense}=period(book,d.month+'-01')
      const payload={event:'monthly',month:d.month,income,expense,provider:'webhook'}
      return go('apps',form('pref-send','<p>Tháng '+esc(d.month)+' · Thu '+vnd(income)+' · Chi '+vnd(expense)+'</p>'+
        '<small>Chỉ chia sẻ tháng và hai tổng số bằng VND. Không kèm giao dịch hay tên tài khoản.</small>'+
        confirm('Cho phép gửi một lần tới '+esc(caps.webhook)),'Gửi báo cáo'),{payload})
    }
    case 'pref-send':
      check(d.confirm&&ctx.payload,'Hãy xác nhận trước khi gửi.')
      await send(ctx.payload)
      return go('apps','<p role="status">Webhook đã nhận báo cáo tháng '+esc(ctx.payload.month)+'.</p>')
    case 'pref-query':
      return go('wallet',form('pref-order',field('Mã đơn hàng '+names[ref],'orderId','','required maxlength="64"')+
        walletField(book,'main','Ví ghi nhận')+confirm('Cho phép gửi mã đơn hàng tới '+names[ref]+' để kiểm tra trạng thái.'),'Tra cứu'),{provider:ref})
    case 'pref-order':{
      check(d.confirm,'Chưa xác nhận tra cứu.')
      const result=await send({provider,orderId:d.orderId})
      if(!result.paid)return go('wallet','<p>Chưa xác nhận được thanh toán. Không ghi vào sổ.</p>')
      if(result.mode!=='production')return go('wallet','<p>Giao dịch thử · '+vnd(result.amount)+'. Không ghi vào sổ.</p>')
      const note=names[provider]+' · '+d.orderId
      check(!book.entries.some(e=>e.note===note),'Đã có giao dịch mang mã đơn này.')
      return go('wallet',form('pref-date','<p>Đã thanh toán '+vnd(result.amount)+'. Nhập thời điểm thực nhận theo sao kê.</p>'+
        '<div class="split">'+field('Ngày','date','','type="date" required max="'+localDay()+'"')+field('Giờ','time','','type="time" required')+'</div>','Kiểm tra khoản thu'),
        {order:{note,wallet:d.wallet,amount:result.amount}})
    }
    case 'pref-date':
      return showRows([{...ctx.order,id:crypto.randomUUID(),date:d.date,time:d.time,source:'manual',confirmed:false,kind:'in',category:incomes.at(-1)}],true)
  }
}
