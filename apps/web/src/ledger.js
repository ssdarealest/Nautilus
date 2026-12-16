import {btn,esc,empty} from './ui.js'
import {field,form} from './forms.js'
import {walletField} from './planning.js'
import {vnd,shortDate,localDay} from '/packages/shared/index.js'
import {groups} from '/packages/protocol/index.js'
import {allocated,cost,outstanding} from '/packages/protocol/ledger.js'
import {balances,wallets} from '/packages/finance/planning.js'
import {netWorth} from '/packages/finance/reports.js'

const wrap=s=>s.startsWith('<')?s:'<span>'+s+'</span>'
const line=(a,b)=>`<div class="line spread">${wrap(a)}${wrap(b)}</div>`
const amount=(label='Số tiền',value='',name='amount')=>field(label,name,value,'inputmode="numeric" required')
const date=(label='Ngày ghi nhận',min='1900-01-01')=>field(label,'date',localDay(),`type="date" min="${min}" max="${localDay()}" required`)
const one=(v,current)=>`<option ${v===current?'selected':''}>${esc(v)}</option>`
const confirmation=label=>`<label class="confirm"><input required type="checkbox">${label}</label>`
const actions=(body)=>'<div class="line tools">'+body+'</div>'
const action=(key,title,id)=>btn(key,title,'','link',id)
export const shortcuts=b=>actions(action('trash','Thùng rác ('+(b.trash?.length||0)+')')+action('bulk','Sửa nhiều khoản')+action('category','Thêm danh mục'))
export const addCategory=()=>form('category',field('Danh mục chi mới','label','','maxlength="36" required placeholder="Ví dụ, Thú cưng"')+'<p>Sau khi tạo, bạn có thể đặt hạn mức trong Thiết lập.</p>','Thêm danh mục')
export function partField(b,i,p={}) {
  return `<div class="split item"><label>Danh mục ${i+1}<select name="partCategory${i}">${groups(b).map(c=>one(c,p.category||groups(b)[i])).join('')}</select></label>
  ${field('Số tiền','partAmount'+i,p.amount,'inputmode="numeric" placeholder="0"')}</div>`
}
export function extraFields(b,t) {
  return field('Thẻ','tags',t.tags?.join(', '),'placeholder="Du lịch, Đà Lạt" maxlength="255"')+
    `<details class="parts" ${t.parts?'open':''} ${t.kind==='in'?'hidden':''}><summary>Chia theo danh mục</summary>
    <p>Nhập ít nhất hai phần bằng tổng giao dịch. Xóa hết số tiền để bỏ chia.</p>
    <div id="parts">${(t.parts||[{},{}]).map((p,i)=>partField(b,i,p)).join('')}</div>
    ${action('part','+ Thêm phần')}</details>`
}
export function refunds(t) {
  if (!t.id || t.kind!=='out') return ''
  return (t.refunds||[]).map(r=>`<p>Đã hoàn ${vnd(r.amount)} · ${esc(r.category)} · ${shortDate(r.date)}</p>`).join('')+
    (cost(t)?btn('refund','Ghi khoản hoàn tiền','','quiet full',t.id):'<p>Đã hoàn toàn bộ.</p>')
}
export function refundForm(t) {
  return form('refund',`<p>Hoàn vào ví gốc, trừ chi phí của ngày mua. Bạn có thể xem từng lần hoàn khi mở giao dịch.</p>
    <label>Danh mục và số tiền còn lại<select name="category">${allocated(t).filter(p=>p.amount).map(p=>
    `<option value="${esc(p.category)}">${esc(p.category)} · ${vnd(p.amount)}</option>`).join('')}</select></label>`+
    amount('Số tiền hoàn')+date('Ngày nhận lại',t.date),'Xác nhận hoàn tiền')
}
export function trash(b) {
  const items=b.trash||[]
  return items.length?items.map(e=>`<div class="plan">${line('<b>'+esc(e.note||e.category)+'</b>',vnd(cost(e)))}
    ${line(shortDate(e.date),action('restore-entry','Khôi phục',e.id))}</div>`).join('')+btn('empty-trash','Dọn thùng rác','','danger full'):empty('Thùng rác đang trống.')
}
export function bulk(b,rows) {
  if (!rows.length) return empty('Không có giao dịch trong bộ lọc.')
  return form('bulk',`<p>Hiển thị tối đa 100 kết quả mới nhất. Dùng bộ lọc để thu hẹp danh sách.</p>
    <label>Thao tác<select name="operation"><option value="tag">Gắn thẻ</option><option value="category">Đổi nhóm chi đơn</option><option value="remove">Đưa vào thùng rác</option></select></label>
    ${field('Thẻ muốn gắn','tag','','maxlength="30"')}<label>Nhóm chi mới<select name="category">${groups(b).map(c=>one(c)).join('')}</select></label>
    ${[...rows].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,100).map(e=>
    `<label class="pick"><input type="checkbox" name="row-${e.id}">${esc(e.note||e.category)} · ${shortDate(e.date)} · ${vnd(cost(e))}</label>`).join('')}`+confirmation('Tôi đã kiểm tra các khoản đã chọn.'),'Áp dụng')
}
export function walletRows(b) {
  const values=balances(b)
  return `<p>Tài sản ròng, gồm cả tiền dành riêng và công nợ</p><h2>${vnd(netWorth(b))}</h2>`+wallets(b).map(w=>
    `<div class="ledger-row">${line('<b>'+esc(w.name)+(w.archived?' · Đã lưu trữ':'')+'</b>','<b>'+vnd(values.get(w.id))+'</b>')}
    ${actions((w.archived?'':action('reconcile','Đối soát',w.id))+(w.id==='main'?'':(w.archived?'':action('edit-wallet','Sửa ví',w.id))+action('archive',w.archived?'Mở lại':'Lưu trữ',w.id)))}</div>`).join('')+
    (b.adjustments?.length?`<details><summary>Lịch sử đối soát</summary>${[...b.adjustments].reverse().map(a=>
      `<p>${shortDate(a.date)} · ${esc(wallets(b).find(w=>w.id===a.wallet).name)} · ${vnd(a.before)} → ${vnd(a.actual)} · ${esc(a.note)}</p>`).join('')}</details>`:'')
}
export const editWallet=w=>form('edit-wallet',field('Tên ví','name',w.name,'required maxlength="40"')+amount('Số dư ban đầu',w.opening,'opening')+
  '<p>Thay đổi số dư đầu kỳ sẽ tính lại số dư hiện tại. Dùng Đối soát để ghi chênh lệch hôm nay.</p>','Lưu ví')
export const reconcile=(b,ref)=>form('reconcile','<p>Số dư sổ hiện tại <b>'+vnd(balances(b).get(ref))+'</b>. Chênh lệch chỉ điều chỉnh ví và tài sản ròng.</p>'+
  amount('Số dư thực tế','','actual')+field('Lý do','reason','','maxlength="100" required')+confirmation('Tôi đã đối chiếu với số dư thực tế.'),'Ghi điều chỉnh')
export const debtForm=b=>form('debt',`<label>Loại công nợ<select name="direction"><option value="borrow">Tôi đi vay</option><option value="lend">Tôi cho vay</option></select></label>`+
  field('Người hoặc khoản vay','name','','maxlength="70" required')+walletField(b)+amount('Tiền gốc')+date()+field('Hạn thanh toán','due','','type="date" required')+
  '<p>Ghi nhận gốc đã giao hoặc nhận. Chỉ số dư ví thay đổi, thu chi giữ nguyên.</p>','Ghi công nợ')
export const repayment=(b,d)=>form('repay','<p>'+esc(d.name)+' · Còn '+vnd(outstanding(d))+'</p>'+walletField(b)+amount('Gốc thanh toán',outstanding(d))+date('Ngày thực hiện',d.date),d.direction==='borrow'?'Ghi đã trả':'Ghi đã thu')
export function debts(b) {
  const rows=b.debts||[]
  const sum=dir=>rows.filter(d=>d.direction===dir).reduce((n,d)=>n+outstanding(d),0)
  const name=id=>esc(wallets(b).find(w=>w.id===id).name)
  return `<div class="stats">${line('Phải trả',vnd(sum('borrow')))}${line('Phải thu',vnd(sum('lend')))}${line('Tài sản ròng','<b>'+vnd(netWorth(b))+'</b>')}</div>
    ${btn('debt','Thêm công nợ','plus','quiet full')}
    ${rows.map(d=>`<div class="plan">${line('<h3>'+esc(d.name)+'</h3>',d.direction==='borrow'?'Đi vay':'Cho vay')}
      <p>${shortDate(d.date)} · ${name(d.wallet)} · Gốc ${vnd(d.amount)}</p>
      ${d.payments.map(p=>`<p>${shortDate(p.date)} · ${name(p.wallet)} · Đã ${d.direction==='borrow'?'trả':'thu'} ${vnd(p.amount)}</p>`).join('')}
      ${outstanding(d)?line('<b>Còn '+vnd(outstanding(d))+'</b>',action('repay',d.direction==='borrow'?'Ghi trả nợ':'Ghi thu nợ',d.id))+'<p>Hạn '+shortDate(d.due)+'</p>':'<b class="in">Đã tất toán</b>'}
      ${action('delete-debt','Xóa bản ghi và các lần thanh toán',d.id)}</div>`).join('')}`
}
export const previousForm=()=>form('previous',field('Mật khẩu của bản trước','pass','','type="password" required autocomplete="off"')+
  '<p>Khôi phục về ngay trước lần ghi gần nhất. Bản hiện tại sẽ trở thành bản dự phòng.</p>'+confirmation('Tôi muốn thay thế sổ hiện tại.'),'Khôi phục bản trước')
