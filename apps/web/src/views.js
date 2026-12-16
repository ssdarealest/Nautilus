import {shortcuts} from './ledger.js'
import {cost} from '/packages/protocol/ledger.js'
import {outlook,pace,recurring,search,filtered} from './planning.js'
import {limitsAt,wallets} from '/packages/finance/planning.js'
import {esc,btn,small,bar,badge,color,icon,brand,donut,empty} from './ui.js'
import {available,reserved,period} from '/packages/finance/reports.js'
import {advice,billStatus,budgetPercent} from '/packages/finance/assistant.js'
import {vnd,shortDate,month,shift} from '/packages/shared/index.js'
import {unknown,choices} from '/packages/protocol/index.js'

const pages={home:'Tổng quan',entries:'Giao dịch',budget:'Ngân sách',goals:'Kế hoạch',reports:'Báo cáo'}
const line=(left,right)=>`<div class="line spread">${left}${right}</div>`
const heading=(title,action='')=>line(`<h2>${title}</h2>`,action)
const when=(s,today)=>s===today?'Hôm nay':s===shift(today,-1)?'Hôm qua':shortDate(s)
const link=(action,text)=>btn(action,text,'','link')
export const options=(kind,cat,b)=>choices(kind,b).map(c=>`<option ${c===cat?'selected':''}>${esc(c)}</option>`).join('')

function entries(rows,today,max,b) {
  const names=new Map(wallets(b).map(w=>[w.id,w.name]))
  return [...rows].reverse().sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).slice(0,max).map(e=>
    `<div class="transaction line">${badge(e.category)}
      <button class="plain detail" data-action="edit" data-id="${e.id}"><b>${esc(e.note)||e.category}</b>
        <small>${when(e.date,today)} · ${e.time} · ${esc(names.get(e.wallet??'main'))}${e.refunds?.length?' · Đã hoàn '+vnd(e.amount-cost(e)):''}${e.tags?.length?' · #'+esc(e.tags.join(' #')):''}</small></button>
      ${e.parts?`<button class="tag" data-action="edit" data-id="${e.id}">${e.parts.length} nhóm</button>`:`<select data-correct="${e.id}" class="tag ${e.category===unknown?'flag':''}" aria-label="Đổi danh mục của ${esc(e.note)}">${options(e.kind,e.category,b)}</select>`}
      <strong class="${e.kind}">${e.kind==='in'?'+':'−'}${vnd(cost(e))}</strong>
    </div>`).join('')||empty('Chưa có giao dịch. Chọn “Thêm giao dịch” để ghi khoản đầu tiên.')
}
function budgets(b,p,compact) {
  return `<section>${heading('Ngân sách tháng',compact?link('budget','Chi tiết'):btn('profile','Chỉnh sửa','edit'))}
    ${Object.entries(b.limits).map(([cat,limit])=>{
      const n=p.by[cat]||0, pct=n/limit*100
      return `<div class="budget">${line(`<b>${esc(cat)}</b>`,`<span>${vnd(n)} / ${vnd(limit)}</span>`)}
        <div class="line">${bar(pct,pct>=100?'#cc5555':color(cat))}<b>${esc(budgetPercent(n,limit))}</b></div></div>`
    }).join('')||empty('Bạn muốn thiết lập ngân sách tháng này không?')+btn('profile','Thiết lập ngân sách','budget','quiet full')}
    ${compact?'':`<p>Thu nhập dự kiến mỗi tháng <b>${vnd(b.salary)}</b>. Hạn mức đã phân bổ <b>${vnd(Object.values(b.limits).reduce((s,n)=>s+n,0))}</b>.</p>`}
    </section>`
}
export function notices(alerts) {
  return alerts.map(a=>a.type==='setup' ? `<div class="limit-prompt" role="region" aria-label="Gợi ý hạn mức">
    <div><b>${esc(a.title)}</b><small>${esc(a.text)}</small></div>
    <div class="line">${btn('later','Để sau','','link',a.category)}${btn('set-limit','Đặt hạn mức','','primary',a.category)}</div>
  </div>` : `<button class="notice" data-action="${a.action}">${icon('spark')}<span><b>${esc(a.title)}</b>
      <small>${esc(a.text)}</small></span>${icon('next')}</button>`).join('')||empty('Bạn đã xem hết các nhắc nhở.')
}
function balance(b,p) {
  const waves=Array.from({length:23},(_,i)=>`<path d="M-25 ${170+i*7} Q100 ${360-i*7} 305 ${175+i*4} T660 ${55+i*8}"/>`).join('')
  return `<section class="hero">
    <svg class="waves" viewBox="0 0 600 290" preserveAspectRatio="none" aria-hidden="true">${waves}</svg>
    <div class="line">${icon('budget')} Số dư khả dụng</div>
    <div class="amount">${vnd(available(b))}</div>
    <div class="reserve">Đã dành riêng cho mục tiêu · ${vnd(reserved(b))}</div>
    <div class="summary">${['in','out'].map((k,i)=>`<div><small>${icon(k)} ${i?'Chi':'Thu'} tháng này</small><b>${vnd(i?p.expense:p.income)}</b></div>`).join('')}</div>
    </section>`
}
function plans(b,today) {
  return `<div class="columns"><section>${heading('Mục tiêu tiết kiệm',btn('goal','Thêm','plus'))}
    ${b.goals.map(g=>`<div class="plan">${line(`<h3>${esc(g.name)}</h3>`,small('goal','Sửa mục tiêu','edit',g.id))}
      <p>${g.saved===g.target?'Đã đạt mục tiêu':(g.due<today?'Quá hạn':'Hạn')+' · '+shortDate(g.due)}</p>
      ${bar(g.saved/g.target*100,'#0c9b86')}
      ${line(`<span>${vnd(g.saved)} / ${vnd(g.target)}</span>`,`<b>${Math.floor(g.saved/g.target*100)}%</b>`)}
      ${pace(g,today)}${g.saved<g.target?btn('fund','Ghi khoản để dành','plus','quiet',g.id):''}</div>`).join('')||empty('Thêm một mục tiêu để theo dõi tiến độ mỗi tháng.')}
    <p>Tiền để dành giảm số dư khả dụng và không tính vào chi tiêu. Nautilus chỉ ghi sổ, không chuyển tiền.</p>
  </section><section>${heading('Hóa đơn định kỳ',btn('bill','Thêm','plus'))}
    ${b.bills.map(bill=>{
      const status=billStatus(b,bill,today)
      return `<div class="plan">${line(`<h3>${esc(bill.name)}</h3>`,small('bill','Sửa hóa đơn','edit',bill.id))}
      <p>Ngày ${status.due} tháng này · ${vnd(bill.amount)}</p>
      ${status.paid?'<b class="in">Đã ghi chi tháng này</b>':btn('pay','Ghi nhận đã trả','bill','quiet',bill.id)}</div>`
    }).join('')||empty('Thêm tiền điện, nước hoặc Internet để được nhắc trước 3 ngày.')}</section></div>${recurring(b)}`
}
function reports(b,today,{unit,offset}) {
  const p=period(b,today,unit,offset)
  const max=Math.max(1,...p.buckets.flatMap(a=>[a.income,a.expense]))
  return `<div class="line spread tools"><div class="seg">${['week','month'].map((u,i)=>btn(u,i?'Tháng':'Tuần','',u===unit?'active':'')).join('')}</div>
    <div class="line">${small('prev','Kỳ trước','prev')}<b>${shortDate(p.start)} – ${shortDate(p.end)}</b>${offset<0?small('next','Kỳ sau','next'):''}</div>
    ${btn('print','In / PDF','save')}</div>
    <div class="columns"><section>${heading('Dòng tiền',`<span class="in">Thu</span><span class="out">Chi</span>`)}
    <div class="chart">${p.buckets.map(a=>`<div><div class="pair">${[a.income,a.expense].map(n=>`<i style="height:${n/max*100}%" title="${vnd(n)}"></i>`).join('')}</div>${a.label}</div>`).join('')}</div>
    <div class="stats">${line('Tổng thu','<b>'+vnd(p.income)+'</b>')}${line('Tổng chi','<b>'+vnd(p.expense)+'</b>')}${line('Chênh lệch','<b>'+vnd(p.net)+'</b>')}</div>
    <p>Chi tiêu ${p.delta?(p.delta>0?'tăng ':'giảm ')+vnd(Math.abs(p.delta)):'không đổi'}${p.percent===null?'':' ('+Math.abs(p.percent).toFixed(1)+'%)'} so với cả kỳ trước (${vnd(p.prior.expense)}).</p></section>
    ${donut(p)}</div>
    ${unit==='month'?`<section>${heading('Hạn mức áp dụng trong kỳ')}<div class="stats">${Object.entries(limitsAt(b,p.start)).map(([c,n])=>line(esc(c),vnd(p.by[c]||0)+' / '+vnd(n))).join('')||empty('Chưa đặt hạn mức.')}</div></section>`:''}
    <section>${heading('Giao dịch trong kỳ')}${entries(p.rows,today,undefined,b)}</section>`
}
export function view(b,today,state) {
  const {page,demo,filter}=state
  const p=period(b,today)
  const alerts=advice(b,today)
  const visible=alerts.filter(a=>a.type!=='setup' || !state.deferred?.has(month(today)+':'+a.category))
  const setup=visible.find(a=>a.type==='setup')
  const first=alerts.find(a=>a.type!=='setup')
  const review=b.entries.filter(e=>e.category===unknown)
  const matches=page==='entries'?filtered(b,state):[]
  const now=month(today).split('-')
  const content={
    home:()=>`<div class="columns"><div class="stack">${balance(b,p)}${outlook(b,today)}
      <section>${heading('Giao dịch gần đây',link('entries','Xem tất cả'))}${entries(b.entries,today,5,b)}</section></div>
      <div class="stack">${donut(p)}${budgets(b,p,true)}</div></div>`,
    entries:()=>`<section>${heading('Sổ giao dịch',btn('filter',filter?'Xem tất cả':'Chưa phân loại ('+review.length+')','','quiet'))}
      ${shortcuts(b)}${search(b,state.search)}
      ${line('<p>'+matches.length+' giao dịch</p>',btn('exchange','Nhập / xuất','save','link'))}
      ${matches.length?entries(matches,today,state.max,b):empty('Không có giao dịch phù hợp.')}
      ${matches.length>state.max?btn('more','Xem thêm','','quiet full'):''}</section>`,
    budget:()=>`<div class="columns"><div class="stack">${budgets(b,p,false)}${btn('category','Thêm danh mục','plus')}</div><section><h2>Gợi ý ngân sách</h2>${notices(visible.filter(a=>a.action==='budget'||a.type==='setup'))}</section></div>`,
    reports:()=>reports(b,today,state),
    goals:()=>plans(b,today)
  }
  return `<aside>${brand}<nav>${Object.entries(pages).map(([id,title])=>btn(id,title,id,page===id?'active':'')).join('')}</nav>
    <div class="foot">${btn('profile','Thiết lập','settings')}${demo?btn('create','Tạo sổ riêng','lock','primary'):btn('lock','Khóa sổ','lock')}</div></aside>
    <main>${demo?`<div class="demo"><span>Dữ liệu mẫu · Thay đổi sẽ mất khi tải lại</span>${link('create','Tạo sổ riêng →')}</div>`:''}
    <header><div><div class="mobile">${brand}</div><h1>${pages[page]}</h1>
    <small>Tháng ${Number(now[1])}, ${now[0]} · ${demo?'Bản trải nghiệm V3.1':'Sổ cá nhân · V3.1'}</small></div>
    <div class="line actions"><div class="mobile">${small('profile','Thiết lập','settings')}</div><div class="notification">${small('alerts','Thông báo','bell')}${visible.length?'<i></i>':''}</div>
    ${btn('add','Thêm giao dịch','plus','primary')}</div></header>
    <div class="shortcuts">${btn('wallets','Ví của tôi','budget')}${btn('debts','Công nợ','book')}${state.undo?btn('undo','Hoàn tác','prev'):''}${btn('assistant','Trợ lý','spark')}${btn('theme',state.dark?'Sáng':'Tối',state.dark?'sun':'moon')}</div>
    ${page==='home'&&first?notices([first]):''}
    ${page!=='budget'&&setup?notices([setup]):''}
    ${content[page]()}
    </main>`
}
