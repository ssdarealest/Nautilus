import { check, localTime, plain, shift, vnd } from '../shared/index.ts'
import { categories, type Book, type Entry, type Kind } from '../protocol/index.ts'
import { available, period } from './reports.ts'
import { forecast, goalPlan } from './planning.ts'
import { classify } from './classify.ts'
import { extract } from './extract.ts'

export function drafts(b:Book,text:string,today:string,source:'manual'|'voice'='manual') {
  const parts=text.trim().split(/[,;]\s+|\s+(?:và|va|rồi|roi)\s+|\n+/iu)
  check(parts.length<=20,'Hãy nhập tối đa 20 khoản mỗi lần.')
  return parts.map(part=>{
    const yesterday=plain(part).startsWith('hom qua ')
    const cleaned=part.replace(/^(?:hôm nay|hom nay|hôm qua|hom qua)?\s*(?:tôi |toi |mình |minh )?/iu,'').replace(/[.!]$/,'')
    const parsed=extract(cleaned,'voice')
    check(parsed.amount && !/\d/.test(parsed.note) && !/\b(ngay mai|hom kia|tuan truoc|thang truoc)\b/.test(plain(cleaned)),
      'Chưa rõ số tiền hoặc ngày. Hãy ghi từng khoản như “ăn sáng 25 nghìn, đổ xăng 50 nghìn”.')
    const kind=parsed.kind as Kind
    const note=parsed.note.replace(/^(chi|thu)\s+/i,'')
    const row:Entry={note,kind,amount:Number(parsed.amount),source,confirmed:false,id:crypto.randomUUID(),
      date:yesterday?shift(today,-1):today,time:localTime(),category:classify(b,kind,note),wallet:'main'}
    return row
  })
}

export function answer(b:Book,text:string,today:string) {
  const q=plain(text)
  if (/\b(dau tu|co phieu|chung khoan|bitcoin|chuyen tien|otp|mat khau)\b/.test(q))
    return 'Mình chỉ phân tích sổ của bạn. Vui lòng không nhập thông tin đăng nhập hay mã xác thực.'
  const p=period(b,today,q.includes('tuan')?'week':'month',q.includes('truoc')&&!/(hon|vi sao|tai sao|so voi)/.test(q)?-1:0)
  const span=p.start.split('-').reverse().join('/')+' – '+p.end.split('-').reverse().join('/')
  const f=forecast(b,today)
  const goal=b.goals.find(g=>q.includes(plain(g.name)))
  if (goal || /\b(muc tieu|tiet kiem|bao lau|de danh)\b/.test(q)) {
    const g=goal||b.goals.find(g=>g.saved<g.target)
    if (!g) return 'Hãy thêm một mục tiêu ở Kế hoạch để mình tính mức cần dành mỗi ngày.'
    const plan=goalPlan(g,today)
    if (!plan.left) return 'Bạn đã đạt mục tiêu '+g.name+'.'
    return g.name+' còn thiếu '+vnd(plan.left)+'. '+(plan.days?
      'Nếu dành '+vnd(plan.daily)+'/ngày trong '+plan.days+' ngày kể cả hôm nay, bạn sẽ đạt mục tiêu đúng hạn.':'Mục tiêu đã quá hạn. Hãy cập nhật ngày dự kiến.')
  }
  if (/(tai sao|vi sao|so voi|tang|giam)/.test(q)) {
    const up=p.delta>=0
    const diffs=Object.keys({...p.by,...p.prior.by}).map(cat=>({cat,n:(p.by[cat]||0)-(p.prior.by[cat]||0)}))
      .sort((a,b)=>up?b.n-a.n:a.n-b.n)
    const top=diffs[0]
    if (!p.delta) return 'Tổng chi không đổi so với cả kỳ trước.'
    const trend=up?' tăng ':' giảm '
    return span+' · Chi'+trend+vnd(Math.abs(p.delta))+' so với cả kỳ trước. Nhóm '+top.cat+trend+'nhiều nhất, '+vnd(Math.abs(top.n))+'.'
  }
  if (q.includes('nhieu nhat')) {
    const top=Object.entries(p.by).sort((a,b)=>b[1]-a[1])[0]
    return span+' · '+(top?top[0]+' đứng đầu với '+vnd(top[1])+' ('+Math.round(top[1]/p.expense*100)+'% tổng chi).':'Chưa có khoản chi.')
  }
  if (/du bao|cuoi thang|moi ngay|con lai|con bao|so du/.test(q))
    return 'Khả dụng '+vnd(available(b))+'. Dự chi cả tháng '+vnd(f.projected)+'. '+(f.remaining?
      'Sau khi trừ khoản cố định, mức tham khảo từ ngày mai là '+vnd(f.daily)+'/ngày.':'Hôm nay là ngày cuối tháng.')
  const category=categories.find(c=>q.includes(plain(c)))
  if (category) return span+' · '+category+' đã chi '+vnd(p.by[category]||0)+'.'
  if (/\b(thu|chi|tieu|tong ket|bao cao)\b/.test(q))
    return span+' · Thu '+vnd(p.income)+', chi '+vnd(p.expense)+', chênh lệch '+vnd(p.net)+'.'
  return 'Mình có thể tổng kết thu chi, so sánh với kỳ trước hoặc tính kế hoạch tiết kiệm. Bạn cũng có thể nhập “cà phê 30k và xăng 50k”.'
}
