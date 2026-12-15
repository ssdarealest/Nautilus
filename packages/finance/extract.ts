import {plain, money} from '../shared/index.ts'

// Restrict spoken-number parsing to currency phrases. Never turn an arbitrary
// item count or a phone number on a receipt into an automatic transaction.
function spokenNumber(text: string) {
  const digits: Record<string,number> = {
    khong:0,mot:1,hai:2,ba:3,bon:4,tu:4,nam:5,lam:5,sau:6,bay:7,tam:8,chin:9
  }
  const words = plain(text).split(' ')
  const last = words.findLastIndex(w=>['nghin','ngan','trieu','dong'].includes(w))
  if (last<1) return
  let start=last
  while (start>0 && (Object.hasOwn(digits,words[start-1]) ||
    ['tram','muoi','linh','le','trieu','nghin','ngan'].includes(words[start-1]))) start--
  if (start===last) return
  let result=0, part=0
  for (const word of words.slice(start,last+1)) {
    if (Object.hasOwn(digits,word)) part+=digits[word]
    else if (word==='tram') part*=100
    else if (word==='muoi') part=part-part%10+(part%10||1)*10
    else if (['trieu','nghin','ngan'].includes(word)) {
      result+=part*(word==='trieu'?1e6:1e3)
      part=0
    }
  }
  return result+part
}

export function extract(text: string, source: 'voice'|'receipt') {
  const lines = text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const isTotal = (s:string) => /\b(grand total|total|tong cong|tong tien|thanh toan|phai tra|tong)\b/.test(plain(s))
    && !/\b(subtotal|tam tinh|tien thua|khach dua|tien khach|tien tra lai)\b/.test(plain(s))
  const line = source==='receipt' ? lines.filter(isTotal).at(-1) || '' : text
  const amounts = [...line.matchAll(/(?:\d{1,3}(?:[., ]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(nghìn|ngàn|nghin|ngan|triệu|trieu|k|tr(?!\p{L}))?/giu)]
  const candidate = amounts.at(-1)
  let value = ''
  const negative = /[-−]\s*\d/.test(line) || /^am /.test(plain(line))
  if (!negative && source==='voice' && !candidate) {
    const spoken = spokenNumber(text)
    if (spoken) value = String(money(spoken))
  }
  if (candidate && !negative) {
    const unit = candidate[1]
    const numeric = candidate[0].replace(unit||'','').replace(/\s/g,'')
    try {
      const n = unit ? Math.round(Number(numeric.replace(',','.'))*(plain(unit).startsWith('tr') ? 1e6 : 1e3)) :
        money(numeric.replace(/[.,]00$/,''))
      value = String(money(n))
    } catch { /* Unclear amount stays empty for manual review. */ }
  }
  const note = source==='receipt' ? (lines.find(x=>!isTotal(x)) || '') :
    text.replace(candidate?.[0] || '', '').replace(/(?:vnd|đồng)\s*$/iu,'').trim()
  return {note:note.slice(0,160), amount:value,
    kind:source==='voice' && /^(thu |nhan |luong )/.test(plain(text)) ? 'in':'out',
    source, confirmed:false}
}
