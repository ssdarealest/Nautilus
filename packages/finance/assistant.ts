import {outstanding,cost} from '../protocol/ledger.ts'
import { limitsAt } from './planning.ts'
import { daysInMonth, month, shift, vnd } from '../shared/index.ts'
import { groups, unknown, type Book, type Bill } from '../protocol/index.ts'
import { available, period } from './reports.ts'

// Show the same percentage in both the budget card and its warning.
// A tiny difference must never render as exactly 80% or 100%.
const percent = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 })
export function budgetPercent(spent: number, limit: number) {
  const label = percent.format(spent / limit * 100)
  if (label === '0' && spent > 0) return '<0,001%'
  for (const threshold of [80, 100]) {
    if (label !== String(threshold)) continue
    const delta = spent * 100 - threshold * limit
    if (delta !== 0) return (delta > 0 ? 'trên ' : 'dưới ') + label + '%'
  }
  return label + '%'
}

export function billStatus(b: Book, bill: Bill, today: string) {
  const due = Math.min(bill.due,daysInMonth(today))
  const paid = b.entries.some(e=>e.kind==='out' && e.bill===bill.id && e.date.startsWith(month(today)))
  return {due,paid,days:due-Number(today.slice(-2))}
}
export function advice(b: Book, today: string) {
  const date = Number(today.slice(-2)), length = daysInMonth(today)
  const current = period(b,today)
  const history = [-1,-2,-3].map(i=>period(b,today,'month',i))
  const prompts: {type:string,title:string,text:string,action:string,value?:number,category?:string}[] = []
  function push(type:string,title:string,text:string,action:string,value?:number) {
    prompts.push({type,title,text,action,value})
  }
  for (const [cat,limit] of Object.entries(b.limits)) {
    const spent = current.by[cat] || 0
    if (spent*5 > limit*4 && date*3 < length*2) {
      const daily = Math.max(0, Math.floor((limit-spent)/(length-date)))
      push('pace',cat+' đã dùng '+budgetPercent(spent,limit)+' ngân sách',
        'Từ ngày mai, tối đa '+vnd(daily)+'/ngày trong '+(length-date)+' ngày còn lại.', 'budget',daily)
    } else if (spent >= limit) {
      push('limit',cat+' đã chạm hạn mức','Đã chi '+vnd(spent)+' trên '+vnd(limit)+'.','budget')
    }
    const streak: number[] = []
    for (const h of history) {
      if (!(h.by[cat] > limitsAt(b,h.start)[cat])) break
      streak.push(h.by[cat])
    }
    if (streak.length >= 2) {
      const mean = Math.round(streak.reduce((s,v)=>s+v,0)/streak.length)
      push('replan','Xem lại hạn mức '+cat.toLowerCase(),
        'Đã vượt trong '+streak.length+' tháng liên tiếp. Có thể điều chỉnh theo mức trung bình '+vnd(mean)+'/tháng.', 'budget',mean)
    }
  }
  const budget = Object.values(b.limits).reduce((sum,n)=>sum+n,0)
  const surplus = Math.min(current.net,budget-current.expense,available(b))
  if (date===length && surplus>0) {
    const goal = b.goals.find(g=>g.saved<g.target)
    const value = goal ? Math.min(surplus,goal.target-goal.saved) : surplus
    push('saving','Cuối tháng còn dư ngân sách','Bạn có thể dành '+vnd(value)+' cho '+
      (goal ? goal.name : 'một mục tiêu mới')+'. Bạn tự quyết định khoản để dành.','goals',value)
  }
  const missing = b.entries.filter(e=>e.category===unknown).length
  if (missing) push('missing',missing+' giao dịch chưa phân loại','Chọn lại danh mục để làm đúng báo cáo.','entries')
  for(const r of b.schedules||[]) {
    if(r.subscription && !r.paused && r.next<=shift(today,3) && (!r.end || r.next<=r.end))
      push('subscription',r.note+' · '+vnd(r.amount),'Sắp gia hạn ngày '+r.next.split('-').reverse().join('/'),'subscriptions')
  }
  for(const d of b.debts||[]) {
    const left=outstanding(d)
    if(left && d.due<=shift(today,3)) push('debt',d.name+' · '+vnd(left),
      (d.direction==='borrow'?'Cần trả':'Cần thu')+' · '+(d.due<today?'đã quá hạn':d.due.split('-').reverse().join('/')),'debts')
  }
  for (const bill of b.bills) {
    const {days,paid,due} = billStatus(b,bill,today)
    if (!paid && days<=3) push('bill',bill.name+' · '+vnd(bill.amount),
      (days<0 ? 'Đã quá hạn' : days===0 ? 'Đến hạn hôm nay' : 'Sắp đến hạn')+' · ngày '+due+' hằng tháng.','goals')
  }
  for (const g of b.goals) {
    if (g.saved<g.target && g.due<=shift(today,14)) push('goal',g.name+' · '+Math.floor(g.saved/g.target*100)+'%',
      (g.due<today ? 'Đã quá hạn. ' : 'Sắp đến hạn. ')+'Còn thiếu '+vnd(g.target-g.saved)+'.','goals')
  }
  const medians = new Map<string,number>()
  const weekStart = shift(today,-6)
  for (const e of current.rows) {
    if (e.parts || e.kind!=='out' || e.date<weekStart || e.category===unknown) continue
    const key=e.category+e.date
    if (!medians.has(key)) {
      const since=shift(e.date,-90)
      const past = b.entries.filter(x=>!x.parts && x.kind==='out' && x.category===e.category &&
        x.date>=since && x.date<e.date).map(x=>cost(x)).sort((a,b)=>a-b)
      medians.set(key,past.length>=5?past[Math.floor(past.length/2)]:Infinity)
    }
    if (cost(e)>3*medians.get(key)!) {
      push('unusual','Khoản chi cao khác thường',e.category+' · '+vnd(cost(e))+' cao hơn 3 lần trung vị 90 ngày trước.','entries')
      break
    }
  }
  // Offer limits only for classified spending this month. Unclassified
  // transactions already have a separate action to correct their category.
  for (const [category,spent] of Object.entries(current.by).reverse()) {
    if (!groups(b).includes(category) || b.limits[category] !== undefined) continue
    prompts.push({
      type:'setup', action:'set-limit', category, value:spent,
      title:'Bạn muốn đặt hạn mức cho '+category+'?',
      text:'Tháng này bạn đã chi '+vnd(spent)+' cho nhóm này.'
    })
  }
  return prompts
}
