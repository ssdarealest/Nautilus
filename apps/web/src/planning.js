import {walletRows} from './ledger.js'
import {esc,btn,small,empty,icon} from './ui.js'
import {form,field} from './forms.js'
import {localDay,vnd,shortDate,plain} from '/packages/shared/index.js'
import {groups,incomes,unknown,choices} from '/packages/protocol/index.js'
import {balances,forecast,goalPlan,signature,wallets} from '/packages/finance/planning.js'

const option=(value,label,current)=>`<option value="${esc(value)}" ${current===value?'selected':''}>${esc(label)}</option>`
const selector=(label,key,body)=>`<label>${label}<select name="${key}">${body}</select></label>`
const walletOptions=(b,current,all=false)=>wallets(b).filter(w=>all||!w.archived||current===w.id).map(w=>option(w.id,w.name,current)).join('')
export const walletField=(b,current='main',label='Ví',key='wallet')=>selector(label,key,walletOptions(b,current))
const line=(a,c)=>`<div class="line spread">${a}${c}</div>`
const numeric='required inputmode="numeric"'
export function walletPanel(b) {
  const list=wallets(b)
  const name=id=>esc(list.find(w=>w.id===id).name)
  return `${walletRows(b)}
    <p>Số dư từng ví gồm cả tiền dành cho mục tiêu. Sửa số dư ban đầu của Tiền mặt trong Thiết lập.</p>
    <div class="line tools">${btn('wallet','Thêm ví','plus','quiet')}${list.some(w=>w.id!=="main"&&!w.archived)?btn('move','Chuyển ví','entries','primary'):''}</div>
    <h3>Lịch sử chuyển ví</h3>${[...b.moves||[]].reverse().map(m=>`<div class="plan">${line('<span>'+name(m.from)+' → '+name(m.to)+'</span>','<b>'+vnd(m.amount)+'</b>')}
    ${line(shortDate(m.date),btn('undo-move','Xóa bản ghi','','danger',m.id))}</div>`).join('')||empty('Chưa chuyển giữa các ví.') }`
}
export const walletForm=()=>form('wallet',field('Tên ví','name','','required maxlength="40" placeholder="Ví dụ, Ngân hàng"')+
  field('Số dư ban đầu','opening',0,numeric)+'<p>Chỉ nhập tiền chưa có trong sổ. Để chia số dư hiện tại, hãy tạo ví với 0 ₫ rồi chọn Chuyển ví.</p>','Thêm ví')
export const moveForm=b=>form('move',walletField(b,'main','Từ ví','from')+walletField(b,b.wallets.find(w=>!w.archived).id,'Đến ví','to')+
  field('Số tiền','amount','',numeric)+'<p>Chỉ ghi nhận trong sổ hôm nay. Tổng thu và chi giữ nguyên. Nautilus không thực hiện giao dịch ngân hàng.</p>','Ghi chuyển ví')

export function outlook(b,today) {
  const f=forecast(b,today),over=f.projected-f.budget
  return `<section class="outlook">${line('<h2>Ước tính cuối tháng</h2>',btn('assistant','Hỏi trợ lý','spark','link'))}
    <div class="metrics"><div><small>Dự chi</small><b>${vnd(f.projected)}</b></div>
    <div><small>Số dư dự kiến</small><b class="${f.closing<0?'out':'in'}">${vnd(f.closing)}</b></div>
    <div><small>${f.remaining?'Mỗi ngày từ mai':'Cuối kỳ'}</small><b>${f.remaining?vnd(f.daily):'Hết tháng'}</b></div></div>
    <p>${f.closing<0?'Có nguy cơ thiếu '+vnd(-f.closing)+' vào cuối tháng. ':''}${!f.budget?'Chưa đặt hạn mức.':over>0?'Dự chi vượt tổng hạn mức '+vnd(over)+'.':'Dự chi thấp hơn hoặc bằng tổng hạn mức '+vnd(f.budget)+'.'}</p>
    <details><summary>Cách tính dự báo</summary><p>Dự chi dựa trên mức chi trung bình mỗi ngày đã qua. Số dư dự kiến cộng thu theo lịch ${vnd(f.expected)}, trừ phần lớn hơn giữa chi theo đà hiện tại còn lại và các khoản cố định chưa ghi (${vnd(f.fixed)}).</p>
    <p>Mức mỗi ngày chia phần còn lại sau khoản cố định cho ${f.remaining} ngày tới, giới hạn theo tiền khả dụng và tổng ngân sách đã đặt. Ước tính có thể thay đổi, nhất là đầu tháng.</p></details></section>`
}
export function pace(g,today) {
  const p=goalPlan(g,today)
  return !p.left?'':p.days?`<p>Còn ${p.days} ngày kể cả hôm nay. Dành <b>${vnd(p.daily)}/ngày</b> hoặc ${vnd(p.monthly)}/tháng trong ${p.months} tháng.</p>`:'<p>Chọn thời hạn mới để tính lại mức cần dành.</p>'
}
export function recurring(b) {
  return `<section>${line('<h2>Ghi sổ tự động</h2>',btn('schedule','Tạo lịch','calendar','quiet'))}
    ${(b.schedules||[]).map(r=>`<div class="plan">${line('<h3>'+esc(r.note)+'</h3>',(r.kind==='in'?'+':'−')+vnd(r.amount))}
      <p>${r.cycle==='week'?'Hằng tuần':'Hằng tháng'} · ${esc(wallets(b).find(w=>w.id===r.wallet).name)} · ${r.end && r.next>r.end?'Đã kết thúc':r.paused?'Đã tạm dừng':'Lần tới '+shortDate(r.next)}</p>
      ${line(btn('toggle-schedule',r.paused?'Tiếp tục từ hôm nay':'Tạm dừng','','link',r.id),btn('stop-schedule','Xóa lịch','','danger',r.id))}</div>`).join('')}
    <p>Khi sổ mở, Nautilus ghi các kỳ đến hạn và bù kỳ bị lỡ. Không tạo lịch trùng với hóa đơn đang nhắc. Chỉ ghi sổ, không tự thanh toán.</p></section>`
}
export const kindField=(kind='out',key='kind')=>selector('Loại',key,option('out','Chi',kind)+option('in','Thu',kind))
export const categoryField=(kind,cat,key='category',b)=>selector('Danh mục',key,choices(kind,b).map(c=>option(c,c,cat)).join(''))
export const scheduleForm=b=>form('schedule',field('Nội dung','note','','required maxlength="160"')+
  '<div class="split">'+kindField()+field('Số tiền','amount','',numeric)+'</div>'+categoryField('out',unknown,'category',b)+walletField(b)+
  selector('Lặp lại','cycle',option('month','Hằng tháng')+option('week','Hằng tuần'))+
  field('Ngày bắt đầu','start',localDay(),'type="date" min="'+localDay()+'" required')+
  field('Ngày kết thúc (tùy chọn)','end','','type="date"')+
  '<label class="confirm"><input type="checkbox" required>Tôi đồng ý tự động ghi sổ theo lịch này. Kỳ bắt đầu hôm nay được ghi ngay.</label>','Bật lịch')
export function chat(messages=[]) {
  return `<div class="chat"><p>${icon('spark')} Trợ lý xử lý trên thiết bị. Mọi khoản bạn nhập tại đây đều cần xác nhận.</p>
    ${messages.map(([q,a])=>`<div>${esc(q)}</div><p>${esc(a)}</p>`).join('')}</div>
    <div class="chips">${['Tháng này chi bao nhiêu?','Chi nhiều nhất vào việc gì?','Mỗi ngày còn bao nhiêu?','So với tháng trước','Ăn sáng 25k và xăng 50k'].map(q=>btn('ask',q,'','quiet',q)).join('')}</div>`+
    form('chat',field('Hỏi hoặc nhập giao dịch','query','','required maxlength="900" placeholder="Ví dụ, trà sữa 30 nghìn"'),'Gửi')
}
export function search(b,filter={}) {
  const list=['in','out'],labels=['Thu','Chi']
  const all='<option value="">Tất cả</option>'
  const advanced=['wallet','kind','category','from','to'].filter(k=>filter[k]).length
  return `<form data-type="search" class="search" role="search">
    <label class="query"><span>Ghi chú hoặc thẻ</span><input name="query" type="search" placeholder="Ghi chú hoặc thẻ" value="${esc(filter.query)}"></label>
    <button type="button" class="filter-switch" data-action="filters" aria-label="Bộ lọc nâng cao" aria-expanded="${advanced>0}" aria-controls="filters">${icon('sliders')}${advanced||''}</button>
    <div class="advanced" id="filters">
      ${selector('Ví','wallet',all+walletOptions(b,filter.wallet,true))}
      ${selector('Loại','kind',all+list.map((k,i)=>option(k,labels[i],filter.kind)).join(''))}
      ${selector('Danh mục','category',all+[...groups(b),...incomes,unknown].map(c=>option(c,c,filter.category)).join(''))}
      ${field('Từ ngày','from',filter.from,'type="date"')}${field('Đến ngày','to',filter.to,'type="date"')}
    </div>
    <button type="submit" aria-label="Tìm giao dịch">${icon('find')}<span>Lọc</span></button>
    ${btn('reset','Đặt lại','','link'+(advanced||filter.query?' applied':''))}</form>`
}
export function filtered(b,state) {
  const f=state.search||{},q=plain(f.query||'')
  return b.entries.filter(e=>(!state.filter||e.category===unknown)&&(!q||plain([e.note,...e.tags||[]].join(' ')).includes(q))&&
    (!f.wallet||f.wallet===(e.wallet??'main'))&&(!f.kind||f.kind===e.kind)&&(!f.category||f.category===e.category||e.parts?.some(p=>p.category===f.category))&&
    (!f.from||e.date>=f.from)&&(!f.to||e.date<=f.to))
}
export function exchange(count) {
  return form('import','<p>Đọc mẫu Nautilus, trang tính đầu tiên, ngày dạng YYYY-MM-DD và giờ HH:mm dưới dạng văn bản. Tạo ví cùng tên trước khi nhập.</p><label>CSV hoặc Excel<input name="file" required type="file" accept=".csv,.xlsx"></label>','Xem trước')+
    `<div class="plan"><h3>Xuất ${count} giao dịch đang lọc</h3><p>Mỗi phần của khoản chi được xuất thành một dòng sau khi trừ hoàn tiền. Tệp xuất chưa mã hóa. Hãy giữ riêng và dùng bản sao mã hóa trong Thiết lập để khôi phục toàn bộ sổ.</p>
    <div class="split export-actions">${btn('export','CSV','save','quiet','csv')}${btn('export','Excel','save','quiet','xlsx')}</div></div>`
}
export function review(b,rows,editable) {
  const seen=new Set(b.entries.map(signature))
  const names=new Map(wallets(b).map(w=>[w.id,w.name]))
  return form('review',`<p>${rows.length} giao dịch. Khoản trùng ngày, ví, loại, ghi chú và số tiền được bỏ chọn. Chỉ đánh dấu những khoản cần lưu.</p>`+
    rows.map((r,i)=>{
      const sig=signature(r),duplicate=seen.has(sig)
      seen.add(sig)
      return `<div class="plan"><label class="pick"><input type="checkbox" name="pick${i}" ${duplicate?'':'checked'}>${duplicate?'Có thể trùng · ':''}${shortDate(r.date)} · ${r.time} · ${r.kind==='in'?'Thu':'Chi'} ${vnd(r.amount)}</label>
      ${editable?field('Ghi chú','note'+i,r.note,'maxlength="160"')+'<div class="split">'+kindField(r.kind,'kind'+i)+field('Số tiền','amount'+i,r.amount,numeric)+'</div>'+
        categoryField(r.kind,r.category,'category'+i,b)+walletField(b,r.wallet,'Ví','wallet'+i):
        '<p>'+esc(r.note)+' · '+esc(r.category)+' · '+esc(names.get(r.wallet))+'</p>'}</div>`
    }).join('')+'<label class="confirm"><input type="checkbox" name="confirm" required>Tôi đã kiểm tra các giao dịch được chọn.</label>','Xác nhận và lưu')
}
