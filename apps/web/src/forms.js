import {extraFields,refunds} from './ledger.js'
import {walletField} from './planning.js'
import {esc,btn,small,brand,icon} from './ui.js'
import {options} from './views.js'
import {groups} from '/packages/protocol/index.js'
import {classify} from '/packages/finance/classify.js'
import {localTime,localDay} from '/packages/shared/index.js'

export const field=(label,name,value='',attrs='required')=>`<label>${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
const amount=(label,key,n='',required=true)=>field(label,key,n,'inputmode="numeric" placeholder="VND" '+(required?'required':''))
const pass=()=>field('Mật khẩu riêng của sổ','pass','','type="password" minlength="10" required autocomplete="off"')
const goalFields=(g={},optional=false)=>`${field('Tên mục tiêu','goalName',g.name,'maxlength="70" '+(optional?'':'required'))}
  <div class="split">${amount('Số tiền mục tiêu','target',g.target,!optional)}
  ${field('Thời hạn','due',g.due,'type="date" '+(optional?'':'required'))}</div>`
export function form(type,body,submit) {
  const fields=body+'<div role="alert" class="error"></div>'
  const scrollable=['entry','customize','review','service','schedule'].includes(type)
  return `<form data-type="${type}" autocomplete="off">
    ${scrollable?`<div class="form-fields">${fields}</div>`:fields}
    <div class="form-actions"><button class="primary full" type="submit">${submit}</button></div></form>`
}
export const modal=(title,body)=>`<div class="line spread"><h2 id="modalTitle">${title}</h2>${small('close','Đóng','close')}</div>${body}`
export const locked=()=>`<div class="locked"><section>${brand}<h1>Mở sổ cá nhân</h1>
  ${form('unlock',pass(),'Mở khóa')}<p>Dữ liệu sổ được mã hóa trên trình duyệt này. Không nhập mật khẩu ngân hàng hay OTP.</p></section></div>`

export function profile(b,demo,creating) {
  const limits=groups(b).map((cat,i)=>amount(esc(cat),'limit'+i,b?.limits[cat],false)).join('')
  return form(creating?'create':'profile',`
    <div class="split">${amount('Tiền mặt ban đầu','opening',b?.opening)}${amount('Thu nhập mỗi tháng','salary',b?.salary)}</div>
    <p>Nhập 0 nếu chưa có thu nhập. Chỉ khoản thu đã ghi sổ mới làm tăng số dư.</p>
    <h3>Hạn mức mỗi tháng</h3><div class="split">${limits}</div><p>Để trống nhóm bạn không muốn giới hạn.</p>
    ${creating?`<details><summary>Thêm mục tiêu đầu tiên</summary>${goalFields({},true)}</details>
    ${pass()}${field('Nhập lại mật khẩu','repeat','','type="password" required autocomplete="off"')}
    <p>Dùng ít nhất 10 ký tự. Không thể khôi phục nếu quên mật khẩu. Sổ được lưu trên thiết bị cho tới khi bạn chủ động bật đồng bộ. Không dùng mật khẩu ngân hàng.</p>`:''}`,creating?'Tạo sổ và mở':'Lưu thiết lập')+
    (creating?btn('restore','Khôi phục bản sao','lock','full'):demo?'':'<div class="row-tools">'+btn('backup','Tải bản sao','save','link')+btn('previous','Bản trước','','link')+btn('restore','Khôi phục','','link')+btn('lock','Khóa sổ','lock','link')+'</div>')
}
export function limitForm(category,spent) {
  return form('set-limit',`
    <p>Bạn đã chi <b>${esc(spent)}</b> cho ${esc(category)} trong tháng này. Đặt hạn mức để theo dõi và nhận cảnh báo.</p>
    ${amount('Hạn mức mỗi tháng (₫)','limit')}`,'Lưu hạn mức')
}
export function transaction(b,t,editing) {
  const kind=t.kind||(!t.bill&&!t.source&&!editing&&localStorage.getItem('nautilus-kind')==='in'?'in':'out')
  const capture=!editing&&!t.bill
  const review=t.source==='voice'||t.source==='receipt'
  const category=t.category||classify(b,kind,t.note||'')
  return form('entry',`
    ${t.transcript?`<details><summary>Xem nội dung nhận diện</summary><pre>${esc(t.transcript)}</pre></details>`:''}
    <input type="hidden" name="kind" value="${kind}">
    ${t.bill?'':`<div class="entry-tools"><div class="entry-kind" role="group" aria-label="Loại giao dịch">${['out','in'].map(k=>
      `<button type="button" data-action="entry-kind" data-id="${k}" aria-pressed="${k===kind}">${icon(k)}<span><span class="kind-prefix">Khoản </span>${k==='out'?'chi':'thu'}</span></button>`).join('')}</div>
      ${capture?small('voice','Giọng nói','mic')+small('scan','Quét hóa đơn','camera'):''}</div>`}
    ${capture?'<input type="file" accept="image/png,image/jpeg,image/webp" id="image" hidden><small role="status" id="capture"></small>':''}
    <div class="entry-money">
      <label><span class="money-caption">Số tiền<small class="money-preview" aria-live="polite"></small></span><span class="currency-input"><input name="amount" inputmode="numeric" placeholder="0" value="${esc(t.amount)}" required><span>₫</span></span></label>
      ${editing||review||t.bill?'':`<div class="presets">${[20000,50000,100000,500000].map(n=>btn('entry-price',n.toLocaleString('vi-VN'),'','quiet',n)).join('')}</div>`}
    </div>
    <div class="entry-notes">
      ${field('Ghi chú','note',t.note,'maxlength="160" placeholder="Ví dụ, cà phê sáng"')}
      ${field('Thẻ','tags',t.tags?.join(', '),'placeholder="Du lịch, Đà Lạt" maxlength="255"')}
    </div>
    <div class="split">${walletField(b,t.wallet)}<label>Danh mục<select name="category">${options(kind,category,b)}</select></label></div>
    <div class="split">${field('Ngày','date',t.date||localDay(),`type="date" max="${localDay()}" required`)}
    ${field('Giờ','time',t.time||localTime(),'type="time" required')}</div>
    ${extraFields(b,t)}
    ${review?'<label class="confirm"><input name="confirm" type="checkbox" required>Tôi đã kiểm tra số tiền, nội dung và ngày giờ.</label>':''}
    ${editing?`<div class="entry-options">${refunds(t)}${btn('remove','Xóa giao dịch','','danger full')}</div>`:''}
    ${t.bill?'<p>Chỉ ghi nhận khoản đã thanh toán. Không gửi lệnh chuyển tiền.</p>':''}`,
    review?'Xác nhận và lưu':'Lưu giao dịch')
}
export function plan(type,t={}) {
  const fields={
    goal:()=>goalFields(t)+amount('Đã dành riêng','saved',t.saved??0),
    fund:()=>`<p>${esc(t.name)} · Khoản này chỉ được đánh dấu trong sổ.</p>${amount('Số tiền để dành','amount')}`,
    bill:()=>field('Tên hóa đơn','name',t.name,'required maxlength="70" placeholder="Ví dụ, tiền điện"')+
      amount('Số tiền dự kiến','amount',t.amount)+field('Ngày hằng tháng','due',t.due,'type="number" min="1" max="31" required')
  }
  return form(type,fields[type](),'Lưu')+(t.id && type!=='fund'?btn('remove','Xóa','','danger full'):'')
}
export const restore=(replace=false)=>form('restore',(replace?'<label class="confirm"><input name="replace" type="checkbox" required>Thay sổ hiện tại bằng bản sao. Hãy tải bản sao của sổ hiện tại trước.</label>':'')+'<label>Bản sao Nautilus<input type="file" required name="backup" accept=".nautilus"></label>'+pass(),'Khôi phục sổ')
