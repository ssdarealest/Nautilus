import {spendingSeries} from '/packages/finance/charts.js'
import {trend} from '/packages/finance/insights.js'
import {widgetGrid,heatmap,defaultLayout} from './experience.js'
import {shortcuts} from './ledger.js'
import {cost} from '/packages/protocol/ledger.js'
import {outlook,pace,recurring,search,filtered} from './planning.js'
import {limitsAt,wallets} from '/packages/finance/planning.js'
import {esc,btn,small,bar,badge,color,icon,brand,empty} from './ui.js'
import {available,reserved,period} from '/packages/finance/reports.js'
import {advice,billStatus,budgetPercent} from '/packages/finance/assistant.js'
import {vnd,shortDate,month,shift} from '/packages/shared/index.js'
import {unknown,choices} from '/packages/protocol/index.js'

const pages={home:'Tổng quan',entries:'Giao dịch',budget:'Ngân sách',goals:'Kế hoạch',reports:'Báo cáo'}
const line=(left,right)=>`<div class="line spread">${left}${right}</div>`
const heading=(title,action='')=>line(`<h2>${title}</h2>`,action)
function when(s,today) {
  const date=s.slice(0,4)===today.slice(0,4)?shortDate(s).slice(0,5):shortDate(s)
  const relative=s===today?'Hôm nay':s===shift(today,-1)?'Hôm qua':''
  return relative?`<span class="relative-date">${relative}</span><span class="compact-date">${date}</span>`:date
}
const link=(action,text)=>btn(action,text,'','link')
export const options=(kind,cat,b)=>choices(kind,b).map(c=>`<option ${c===cat?'selected':''}>${esc(c)}</option>`).join('')

function entries(rows,today,max,b) {
  const names=new Map(wallets(b).map(w=>[w.id,w.name]))
  const latest=(a,b)=>b.date.localeCompare(a.date)||b.time.localeCompare(a.time)
  // Only retain the five most recent records when rendering the dashboard.
  let ordered=[]
  if (max===5) {
    for(let i=rows.length-1;i>=0;i--) {
      const row=rows[i]
      if (ordered.length===5 && latest(row,ordered[4])>=0) continue
      ordered.push(row)
      ordered.sort(latest)
      if (ordered.length>5)ordered.pop()
    }
  } else ordered=[...rows].reverse().sort(latest).slice(0,max)
  return ordered.map(e=>
    `<div class="transaction line${cost(e)>=100000000?' large':''}">${badge(e.category)}
      <button class="plain detail" data-action="edit" data-id="${esc(e.id)}"><b>${esc(e.note||e.category)}</b>
        <small><time datetime="${e.date}T${e.time}" title="${shortDate(e.date)}">${when(e.date,today)} · ${e.time}</time><span class="row-wallet">${esc(names.get(e.wallet??'main'))}</span>${e.refunds?.length?' · Đã hoàn '+vnd(e.amount-cost(e)):''}${e.tags?.length?' · #'+esc(e.tags.join(' #')):''}</small></button>
      ${e.parts?`<button class="tag" data-action="edit" data-id="${esc(e.id)}">${e.parts.length} nhóm</button>`:`<select data-correct="${esc(e.id)}" class="tag ${e.category===unknown?'flag':''}" aria-label="Đổi danh mục của ${esc(e.note||e.category)}">${options(e.kind,e.category,b)}</select>`}
      <strong class="${e.kind}">${e.kind==='in'?'+':'−'}${vnd(cost(e))}</strong>
    </div>`).join('')||empty('Chưa có giao dịch. Chọn “Thêm giao dịch” để ghi khoản đầu tiên.')
}
function budgets(b,p,compact) {
  return `<section class="limits">${heading('Ngân sách tháng',compact?link('budget','Chi tiết'):btn('profile','Chỉnh sửa','edit'))}
    ${Object.entries(b.limits).map(([cat,limit])=>{
      const n=p.by[cat]||0, pct=n/limit*100
      return `<div class="budget">${line(`<b>${esc(cat)}</b>`,`<span>${vnd(n)} / ${vnd(limit)}</span>`)}
        <div class="line">${bar(pct,pct>=100?'var(--expense)':color(cat))}<b>${esc(budgetPercent(n,limit))}</b></div></div>`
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
const maskButton=state=>small('mask',state.masked?'Hiện số tiền':'Ẩn số tiền',state.masked?'hide':'eye')
const shortcutsHome=`<div class="shortcuts" role="group" aria-label="Thao tác thường dùng">
  ${btn('quick','<span>Ghi nhanh</span>','bolt','quiet')}
  ${btn('add','<span class="wide-label">Thêm giao dịch</span><span class="short-label">Thu / chi</span>','plus','primary')}
  ${btn('wallets','<span>Ví của tôi</span>','budget')}
  ${btn('find-entry','<span class="wide-label">Tìm giao dịch</span><span class="short-label">Tìm kiếm</span>','find')}
</div>`
function monthlyFlow(p,kind) {
  const incoming=kind==='in'
  const label=incoming?'Thu tháng này':'Chi tháng này'
  const count=p.rows.filter(row=>row.kind===kind).length
  return `<button class="plain flow-total" type="button" data-action="month-${kind}">
    <small>${icon(kind)}${label}</small>
    <b>${incoming?'+':'−'}${vnd(incoming?p.income:p.expense)}</b>
    <span class="flow-link">${count} giao dịch${icon('next')}</span>
  </button>`
}
function balance(b,p,state) {
  const amount=vnd(available(b))
  return `<section class="hero">
    <div class="balance">
      <div class="available"><div class="line"><span>Số dư khả dụng</span>${maskButton(state)}</div>
      <div class="amount${amount.length>12?' long':''}">${amount}</div>
      <div class="reserve">${icon('goals')}Đã dành cho mục tiêu <b>${vnd(reserved(b))}</b></div></div>
      <div class="summary${Math.max(p.income,p.expense)>=1000000000?' large':''}">
        ${monthlyFlow(p,'in')}${monthlyFlow(p,'out')}
      </div>
    </div>${shortcutsHome}
  </section>`
}
function plans(b,today) {
  return `<div class="columns"><section>${heading('Mục tiêu tiết kiệm',btn('goal','Thêm','plus'))}
    ${b.goals.map(g=>`<div class="plan">${line(`<h3>${esc(g.name)}</h3>`,small('goal','Sửa mục tiêu','edit',g.id))}
      <p>${g.saved===g.target?'Đã đạt mục tiêu':(g.due<today?'Quá hạn':'Hạn')+' · '+shortDate(g.due)}</p>
      ${bar(g.saved/g.target*100,'var(--sea)')}
      ${line(`<span>${vnd(g.saved)} / ${vnd(g.target)}</span>`,`<b>${Math.floor(g.saved/g.target*100)}%</b>`)}
      ${pace(g,today)}${g.saved<g.target?btn('fund','Ghi khoản để dành','plus','quiet',g.id):''}</div>`).join('')||empty('Thêm một mục tiêu để theo dõi tiến độ mỗi tháng.')}
    <p>Tiền để dành giảm số dư khả dụng và không tính vào chi tiêu. Nautilus chỉ ghi sổ, không chuyển tiền.</p>
  </section><div class="stack"><section>${heading('Hóa đơn định kỳ',btn('bill','Thêm','plus'))}
    ${b.bills.map(bill=>{
      const status=billStatus(b,bill,today)
      return `<div class="plan">${line(`<h3>${esc(bill.name)}</h3>`,small('bill','Sửa hóa đơn','edit',bill.id))}
      <p>Ngày ${status.due} tháng này · ${vnd(bill.amount)}</p>
      ${status.paid?'<b class="in">Đã ghi chi tháng này</b>':btn('pay','Ghi nhận đã trả','bill','quiet',bill.id)}</div>`
    }).join('')||empty('Thêm tiền điện, nước hoặc Internet để được nhắc trước 3 ngày.')}</section><section class="plan-tools">${heading('Dịch vụ và công nợ')}<div class="line tools">${btn('subscriptions','Dịch vụ đăng ký','calendar','quiet')}${btn('debts','Theo dõi công nợ','book','quiet')}</div></section></div></div>${recurring(b)}`
}
// Only the plot name enters the HTML. Values stay in memory and out of DOM attributes.
function plot(charts,kind,title,model) {
  charts[kind]={kind,title,...model}
  return `<div data-plot="${kind}"></div>`
}
function breakdown(charts,p) {
  const items=Object.entries(p.by).sort((a,b)=>b[1]-a[1])
    .map(([label,amount])=>({label,amount,color:color(label)}))
  return `<section class="breakdown">${plot(charts,'mix','Cơ cấu chi tiêu',{items,total:p.expense})}</section>`
}
function sixMonths(charts,b,p) {
  const rows=trend(b,p.start).map(({key,income,expense})=>({label:key.slice(5)+'/'+key.slice(2,4),income,expense}))
  return `<section class="trend">${plot(charts,'trend','Thu chi 6 tháng',{rows})}</section>`
}
function reports(b,today,{unit,offset},charts) {
  const p=period(b,today,unit,offset)
  return `<div class="report-toolbar"><div class="seg" role="group" aria-label="Kỳ báo cáo">${['week','month'].map((u,i)=>`<button type="button" data-action="${u}" aria-pressed="${u===unit}">${i?'Tháng':'Tuần'}</button>`).join('')}</div>
    <div class="period-nav">${small('prev','Kỳ trước','prev')}<b>${shortDate(p.start)} – ${shortDate(p.end)}</b>${offset<0?small('next','Kỳ sau','next'):''}</div>
    ${btn('print','In / PDF','save')}</div>
    <div class="columns report-grid"><section>${plot(charts,'flow','Dòng tiền',{rows:p.buckets})}
    <div class="stats">${line('Tổng thu','<b>'+vnd(p.income)+'</b>')}${line('Tổng chi','<b>'+vnd(p.expense)+'</b>')}${line('Chênh lệch','<b>'+vnd(p.net)+'</b>')}</div>
    <p>Chi tiêu ${p.delta?(p.delta>0?'tăng ':'giảm ')+vnd(Math.abs(p.delta)):'không đổi'}${p.percent===null?'':' ('+Math.abs(p.percent).toFixed(1)+'%)'} so với cả kỳ trước (${vnd(p.prior.expense)}).</p></section>
    ${breakdown(charts,p)}</div>
    ${unit==='month'?`<div class="columns insight">${heatmap(p,today)}${sixMonths(charts,b,p)}</div>`:''}
    ${unit==='month'?`<section>${heading('Hạn mức áp dụng trong kỳ')}<div class="stats">${Object.entries(limitsAt(b,p.start)).map(([c,n])=>line('<span>'+esc(c)+'</span>','<b>'+vnd(p.by[c]||0)+' / '+vnd(n)+'</b>')).join('')||empty('Chưa đặt hạn mức.')}</div></section>`:''}
    <section>${heading('Giao dịch trong kỳ')}${entries(p.rows,today,200,b)}${p.rows.length>200?btn("show-period","Xem tất cả trong sổ","","quiet full",p.start+"|"+p.end):""}</section>`
}
export function utilitiesPanel({demo,dark}) {
  const items=[
    ['wallets','Ví của tôi','budget'],['assistant','Trợ lý','spark'],['commands','Tìm thao tác','find'],
    ['debts','Công nợ','book'],['subscriptions','Dịch vụ','calendar'],['install','Cài ứng dụng','phone'],
    ['theme',dark?'Nền sáng':'Nền tối',dark?'sun':'moon'],['customize','Tùy chỉnh','sliders'],['profile','Thiết lập','settings']
  ]
  return `<div class="utility-grid">${items.map(([key,label,glyph])=>btn(key,label,glyph)).join('')}</div>
    ${demo?'':btn('lock','Khóa sổ','lock','full')}`
}

export function view(b,today,state,charts={}) {
  const {page,demo,filter}=state
  const p=period(b,today)
  const alerts=advice(b,today)
  const visible=alerts.filter(a=>a.type!=='setup' || !state.deferred?.has(month(today)+':'+a.category))
  const setup=visible.find(a=>a.type==='setup')
  const first=alerts.find(a=>a.type!=='setup')
  const review=b.entries.filter(e=>e.category===unknown)
  const matches=page==='entries'?filtered(b,state):[]
  const hasFilters=filter||Object.values(state.search||{}).some(Boolean)
  const reminders=page==='home'?(first?notices([first]):'')+(setup?notices([setup]):''):''
  const now=month(today).split('-')
  const content={
    home:()=>widgetGrid(state,b,p,today,{
      balance:()=>balance(b,p,state),forecast:()=>outlook(b,today),mix:()=>breakdown(charts,p),budget:()=>budgets(b,p,true),
      pace:()=>`<section class="pace">${plot(charts,'pace','Chi lũy kế theo ngày',{rows:spendingSeries(b.entries,today)})}</section>`,
      recent:()=>`<section class="recent">${heading('Giao dịch gần đây',`<div class="recent-tools">${small('find-entry','Tìm giao dịch','find')}${link('entries','Xem tất cả')}</div>`)}${entries(b.entries,today,5,b)}</section>`
    },reminders),
    entries:()=>`<section class="journal">${heading('Sổ giao dịch',btn('filter',filter?'Xem tất cả':'Chưa phân loại ('+review.length+')','','quiet'))}
      ${shortcuts(b)}${search(b,state.search)}
      ${line('<p>'+matches.length+' giao dịch</p>',btn('exchange','Nhập / xuất','save','link'))}
      ${matches.length?entries(matches,today,state.max,b):(hasFilters?empty('Không có giao dịch phù hợp.')+link('reset','Xóa bộ lọc'):empty('Chưa có giao dịch nào.')+link('add','Thêm giao dịch đầu tiên'))}
      ${matches.length>state.max?btn('more','Xem thêm','','quiet full'):''}</section>`,
    budget:()=>`<div class="columns"><div class="stack">${budgets(b,p,false)}${btn('category','Thêm danh mục','plus')}</div><div class="stack">${outlook(b,today)}<section><h2>Gợi ý ngân sách</h2>${notices(visible.filter(a=>a.action==='budget'||a.type==='setup'))}</section></div></div>`,
    reports:()=>reports(b,today,state,charts),
    goals:()=>plans(b,today)
  }
  const home=page==='home'
  const hasBalance=home&&(state.layout||defaultLayout).includes('balance')
  const utilities=`${small('commands','Tìm thao tác · Ctrl K','find')}
    ${small('theme',state.dark?'Giao diện sáng':'Giao diện tối',state.dark?'sun':'moon')}
    ${small('customize','Tùy chỉnh tổng quan','sliders')}`
  const menuItem=(id,title,glyph=id)=>
    `<button type="button" data-action="${id}" aria-label="${title}" title="${title}" ${page===id?'class="active" aria-current="page"':''}>${icon(glyph)}<span>${title}</span></button>`
  const navigation=Object.entries(pages).map(([id,title])=>menuItem(id,title)).join('')
  return `<aside id="sidebar">
    <div class="identity">${brand}</div>
    <nav aria-label="Điều hướng chính">${navigation}</nav>
    <div class="desk-tools"><small>Tiện ích</small>
      ${menuItem('wallets','Ví của tôi','budget')}${menuItem('debts','Công nợ','book')}
      ${menuItem('subscriptions','Dịch vụ','calendar')}${menuItem('assistant','Trợ lý','spark')}
    </div>
    <div class="foot">
      ${demo?`<div class="demo-note"><strong>Sổ mẫu</strong><small>Tải lại sẽ mất thay đổi</small>${menuItem('create','Tạo sổ riêng','plus')}</div>`:''}
      ${menuItem('install','Cài ứng dụng','phone')}${menuItem('profile','Thiết lập','settings')}${demo?'':menuItem('lock','Khóa sổ')}
    </div>
    </aside>
    <main>${demo?`<div class="demo"><span><img src="/shell.svg" width="20" height="20" alt="Nautilus">Sổ mẫu · Tải lại sẽ mất thay đổi</span>${btn('create','Tạo sổ riêng'+icon('next'),'','link')}</div>`:''}
    <header>
      <div class="page-title">
        <button type="button" class="square rail-toggle" data-action="rail" aria-controls="sidebar" aria-expanded="${!state.compactRail}" title="${state.compactRail?'Mở rộng menu':'Thu gọn menu'}" aria-label="${state.compactRail?'Mở rộng menu':'Thu gọn menu'}">${icon('panel')}</button>
        <div class="mobile">${small('utilities','Mở tiện ích','menu')}</div>
        <div><h1>${pages[page]}</h1><small>Tháng ${Number(now[1])} năm ${now[0]}</small></div>
      </div>
      <div class="actions">
        ${btn('cloud','<span data-sync-label aria-live="polite">'+esc(state.syncLabel||'Đồng bộ')+'</span>','cloud','sync')}
        <div class="desktop">${utilities}</div>
        <div class="notification">${small('alerts',visible.length?'Thông báo mới':'Thông báo','bell')}${visible.length?'<i></i>':''}</div>
        <div class="mobile">${small('profile','Thiết lập','settings')}</div>
      </div>
      <div class="toolbar">
        ${hasBalance?'':maskButton(state)}
        <button type="button" class="quiet" data-action="quick" title="Ghi nhanh" aria-label="Ghi nhanh">${icon('bolt')}<span>Ghi nhanh</span></button>
        ${btn('add','Thêm giao dịch','plus','primary')}
      </div>
    </header>
    <div class="offline" role="status" hidden>Đang ngoại tuyến · Sổ vẫn lưu trên thiết bị</div>
    ${state.undo?btn('undo','Hoàn tác','prev','undo'):''}
    ${hasBalance?'':`<div class="entry-actions">${btn('quick','Ghi nhanh','bolt','quiet')}${btn('add','<span class="wide-label">Thêm giao dịch</span><span class="short-label">Thu / chi</span>','plus','primary')}${maskButton(state)}</div>`}
    ${!home&&page!=='budget'&&setup?notices([setup]):''}
    ${content[page]()}
    </main>`
}
