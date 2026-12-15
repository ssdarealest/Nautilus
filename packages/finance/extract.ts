import {plain, money} from '../shared/index.ts'

export function extract(text: string, source: 'voice'|'receipt') {
  const lines = text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
  const isTotal = (s:string) => /\b(grand total|total|tong cong|tong tien|thanh toan|phai tra|tong)\b/.test(plain(s))
    && !/\b(subtotal|tam tinh|tien thua|khach dua|tien khach|tien tra lai)\b/.test(plain(s))
  const line = source==='receipt' ? lines.filter(isTotal).at(-1) || '' : text
  const amounts = [...line.matchAll(/(?:\d{1,3}(?:[., ]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*(nghìn|ngàn|nghin|ngan|triệu|trieu|k|tr(?!\p{L}))?/giu)]
  const candidate = amounts.at(-1)
  let value = ''
  if (candidate) {
    const unit = candidate[1]
    const numeric = candidate[0].replace(unit||'','').replace(/\s/g,'')
    try {
      const n = unit ? Math.round(Number(numeric.replace(',','.'))*(plain(unit).startsWith('tr') ? 1e6 : 1e3)) :
        money(numeric.replace(/[.,]00$/,''))
      value = String(money(n))
    } catch { /* Unclear amount stays empty for manual review. */ }
  }
  const note = source==='receipt' ? (lines.find(x=>!isTotal(x)) || '') :
    text.replace(candidate?.[0] || '', '').replace(/\b(vnd|đồng)\s*$/iu,'').trim()
  return {note:note.slice(0,160), amount:value,
    kind:source==='voice' && /^(thu |nhan |luong )/.test(plain(text)) ? 'in':'out',
    source, confirmed:false}
}
