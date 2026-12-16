import {btn,esc,icon,small,bar} from './ui.js'
import {field,form} from './forms.js'
import {walletField,categoryField} from './planning.js'
import {vnd,localDay,shortDate,shift,plain} from '/packages/shared/index.js'
import {calendar,trend,subscriptions,recurringHints,isLive} from '/packages/finance/insights.js'
import {balances,wallets} from '/packages/finance/planning.js'
import {netWorth} from '/packages/finance/reports.js'

const row=(a,b)=>`<div class="line spread">${a}${b}</div>`
const metric=(label,value)=>row('<span>'+esc(label)+'</span>','<b>'+vnd(value)+'</b>')
const names={balance:'Số dư',mix:'Cơ cấu chi tiêu',forecast:'Ước tính cuối tháng',budget:'Ngân sách',
  recent:'Giao dịch gần đây',goals:'Mục tiêu',assets:'Tài sản và ví',services:'Dịch vụ',calendar:'Lịch chi tiêu'}
export const defaultLayout=['balance','recent','forecast','mix','budget','goals']
const preferences='nautilus-workspace'
export function settings() {
  let prefs={}
  try {prefs=JSON.parse(localStorage.getItem(preferences)||'{}')||{}} catch {}
  const list=Array.isArray(prefs.layout)?[...new Set(prefs.layout.filter(k=>Object.hasOwn(names,k)))]:[]
  return {layout:list.length?list:defaultLayout,accent:['ocean','iris','forest'].includes(prefs.accent)?prefs.accent:'ocean',
    masked:!!prefs.masked,mode:localStorage.getItem('theme')||'system'}
}
export function persist(state) {
  const {layout,accent,masked,mode}=state
  localStorage.setItem(preferences,JSON.stringify({layout,accent,masked}))
  localStorage.setItem('theme',mode)
}
export function customize(state) {
  const order=[...state.layout,...Object.keys(names).filter(k=>!state.layout.includes(k))]
  return form('customize',`<p>Chọn thẻ muốn xem. Kéo thả hoặc dùng mũi tên để đổi thứ tự trên thiết bị này.</p>
    <div class="arrange">${order.map(k=>`<div class="line" draggable="true" data-widget="${k}">
      <label class="pick"><input type="checkbox" name="widget" value="${k}" ${state.layout.includes(k)?'checked':''}>${names[k]}</label>
      ${small('up','Đưa lên · '+names[k],'up')}${small('down','Đưa xuống · '+names[k],'down')}</div>`).join('')}</div>
    <div class="split">${select('Giao diện','mode',state.mode,{system:'Hệ thống',light:'Sáng',dark:'Tối'})}
      ${select('Màu chính','accent',state.accent,{ocean:'Biển sâu',iris:'Tím',forest:'Rừng xanh'})}</div>
    ${btn('default-layout','Bố cục mặc định','','link')}`,'Lưu giao diện')
}
function select(label,name,selected,items) {
  return `<label>${label}<select name="${name}">${Object.entries(items).map(([k,v])=>`<option value="${k}" ${selected===k?'selected':''}>${v}</option>`).join('')}</select></label>`
}
export function widgetGrid(state,b,p,today,cards,reminders='') {
  const widgets={...cards,
    assets:()=>{
      const values=balances(b)
      return `<section>${row('<h2>Tài sản ròng</h2>',btn('wallets','Quản lý ví','','link'))}<h2>${vnd(netWorth(b))}</h2>
        <div class="stats">${wallets(b).filter(w=>!w.archived).map(w=>metric(w.name,values.get(w.id))).join('')}</div></section>`
    },
    goals:()=>`<section>${row('<h2>Mục tiêu tiết kiệm</h2>',btn('goals','Kế hoạch','','link'))}
      ${b.goals.slice(0,3).map(g=>`<div class="mini-goal">${row('<b>'+esc(g.name)+'</b>',Math.floor(g.saved/g.target*100)+'%')}
      ${bar(g.saved/g.target*100,'var(--sea)')}<small>${vnd(g.saved)} / ${vnd(g.target)}</small></div>`).join('')||
      '<p>Đặt số tiền và thời hạn để theo dõi tiến độ mỗi ngày.</p>'+btn('goal','Tạo mục tiêu','plus','quiet')} </section>`,
    services:()=>`<section>${row('<h2>Dịch vụ định kỳ</h2>',btn('subscriptions','Quản lý','','link'))}
      <small>Đến hạn trong 7 ngày tới</small><h2>${vnd(subscriptions(b,today).upcoming)}</h2></section>`,
    calendar:()=>heatmap(p,today)}
  const layout=state.layout||defaultLayout
  const standard=layout.join()===defaultLayout.join()
  const render=keys=>keys.map(k=>widgets[k]()).join('')
  if (!standard) return `<div class="dashboard">${render(layout)}</div>${reminders}`
  // Keep one reading order on mobile. Each desktop column sizes its own cards.
  return `<div class="dashboard standard">
    <div class="stack">${render(layout.slice(0,3))}</div>
    <div class="stack">${render(layout.slice(3))}${reminders}</div>
  </div>`
}

export function heatmap(p,today) {
  const {offset,highest,days}=calendar(p.rows,p.start)
  const day=days.find(d=>d.expense===highest)
  return `<section class="heat"><h2>Lịch chi tiêu</h2><div class="calendar-grid">
    ${['T2','T3','T4','T5','T6','T7','CN'].map(d=>'<span>'+d+'</span>').join('')}
    ${'<i></i>'.repeat(offset)}
    ${days.map(({date,count,expense,income})=>{
      const level=expense?Math.ceil(expense/highest*4):0
      const label=shortDate(date)+' · Chi '+vnd(expense)+' · Thu '+vnd(income)
      return `<button type="button" data-action="day" data-id="${date}" data-level="${level}" aria-label="${label}" title="${label}" ${date===today?'aria-current="date"':''} ${!count?'disabled':''}>${+date.slice(-2)}${income?'<i></i>':''}</button>`
    }).join('')}</div>
    <div class="line intensity">Ít ${[0,1,2,3,4].map(i=>' <i data-level="'+i+'"></i>').join('')} Nhiều</div>
    <p>${highest?'Chi cao nhất ngày '+shortDate(day.date)+' · '+vnd(highest)+'. ':''}Chọn ngày có giao dịch để xem chi tiết. Dấu chấm biểu thị khoản thu.</p></section>`
}
export function sixMonths(b,p) {
  const data=trend(b,p.start)
  const max=Math.max(1,...data.flatMap(r=>[r.income,r.expense]))
  return `<section class="trend"><h2>Thu chi 6 tháng</h2><div class="line"><small class="in">● Thu</small><small class="out">● Chi</small></div>
    ${data.map(r=>`<div class="trend-row"><b>${r.key.slice(5)}/${r.key.slice(2,4)}</b><div>${['income','expense'].map(k=>
      `<div class="line">${bar(r[k]/max*100,k==='income'?'#0e9682':'#e67c65')}<span>${vnd(r[k])}</span></div>`).join('')}</div></div>`).join('')}</section>`
}

export const quick=b=>form('quick',field('Ghi khoản thu hoặc chi','query','','required autofocus maxlength="700" placeholder="Cà phê 30k và đổ xăng 50k"')+walletField(b)+
  '<p>Ví dụ “nhận lương 8 triệu” hoặc “ăn sáng 25k”. Bạn sẽ kiểm tra lại trước khi lưu.</p>','Xem trước')
const commands={quick:'Ghi nhanh',add:'Thêm giao dịch','find-entry':'Tìm giao dịch',wallets:'Ví và đối soát',debts:'Công nợ',subscriptions:'Dịch vụ đăng ký',
  budget:'Ngân sách',goals:'Mục tiêu và hóa đơn',reports:'Báo cáo và lịch chi tiêu',assistant:'Trợ lý',category:'Thêm danh mục',trash:'Thùng rác',
  customize:'Tùy chỉnh tổng quan',install:'Cài đặt ứng dụng',profile:'Thiết lập sổ'}
export const palette=()=>field('Tìm thao tác','command','','type="search" autofocus placeholder="Ví dụ, đối soát"')+
  `<div class="commands">${Object.entries(commands).map(([key,label])=>btn(key,label,'next','')).join('')}</div><p id="no-result" hidden>Chưa tìm thấy thao tác.</p>`
export function commandInput(input) {
  const list=[...document.querySelectorAll('.commands button')]
  for (const button of list) button.hidden=!plain(button.textContent).includes(plain(input.value))
  document.querySelector('#no-result').hidden=list.some(b=>!b.hidden)
}
export function maskAmounts(root) {
  const hide=s=>s.replace(/[+−-]?\d[\d.,]*\s*₫/gu,'•••• ₫')
  const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()) {
    const t=walker.currentNode
    if(t.data.includes('₫')) t.data=hide(t.data)
  }
  for(const node of root.querySelectorAll('[title],[aria-label]')) for(const attr of ['title','aria-label'])
    if(node.hasAttribute(attr))node.setAttribute(attr,hide(node.getAttribute(attr)))
}
export function services(b,today) {
  const {list,year,upcoming}=subscriptions(b,today)
  const hints=recurringHints(b,today)
  return `<div class="stats">${metric('7 ngày tới',upcoming)}${metric('Đến hết tháng thứ 12',year)}</div>
    <p>Ước tính từ hôm nay, gồm tháng hiện tại và 11 tháng tiếp theo. Chỉ tính lịch đang bật.</p>
    ${btn('service','Thêm dịch vụ','plus','quiet full')}
    ${list.map(r=>`<div class="plan">${row('<h3>'+esc(r.note)+'</h3>',vnd(r.amount)+'/tháng')}
    <p>${isLive(r)?'Lần tới '+shortDate(r.next):r.paused?'Tạm dừng':'Kết thúc'}</p>
    ${row(btn('toggle-schedule',r.paused?'Tiếp tục':'Tạm dừng','','link',r.id),btn('stop-schedule','Xóa lịch','','danger',r.id))}</div>`).join('')}
    ${hints.length?'<h3>Các khoản có thể lặp lại</h3><p>Dựa trên tên, ví và ngày chi gần nhau trong hai tháng liên tiếp. Kiểm tra trước khi tạo lịch.</p>':''}
    ${hints.map(({row:e,delta})=>`<div class="plan">${row('<b>'+esc(e.note)+'</b>',vnd(e.amount))}
      <small>${delta?'Phí '+(delta>0?'tăng ':'giảm ')+vnd(Math.abs(delta)):'Cùng mức phí'}</small>
      ${btn('service','Xem và tạo lịch','','link',e.id)}</div>`).join('')}`
}
export function serviceForm(b,ref) {
  const e=b.entries.find(e=>e.id===ref)
  return form('service',field('Tên dịch vụ','note',e?.note,'maxlength="160" required')+
    field('Phí mỗi tháng','amount',e?.amount,'required inputmode="numeric"')+walletField(b,e?.wallet)+
    categoryField('out',e?.category||'Giải trí','category',b)+
    field('Lần tính phí tiếp theo','start',shift(localDay(),1),'type="date" min="'+localDay()+'" required')+
    field('Ngày kết thúc (tùy chọn)','end','','type="date"')+
    '<p>Nếu đang dùng thử, chọn ngày bắt đầu thu phí. Kiểm tra ngày gia hạn với nhà cung cấp.</p>'+
    '<label class="confirm"><input type="checkbox" required>Tôi đồng ý tự ghi sổ mỗi tháng, bao gồm hôm nay nếu đến hạn. Nautilus không thanh toán dịch vụ.</label>','Lưu dịch vụ')
}
