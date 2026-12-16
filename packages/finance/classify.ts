import { plain } from '../shared/index.ts'
import { choices, unknown, type Kind, type Book } from '../protocol/index.ts'

const vocabulary = {
  'Ăn uống': ['cà phê','cafe','coffee','ăn','cơm','phở','bún','bánh mì','trà sữa','đi chợ','siêu thị','đồ ăn'],
  'Đi lại': ['đổ xăng','xăng','xe buýt','gửi xe','taxi','grab','be bike','vé xe'],
  'Hóa đơn': ['tiền điện','tiền nước','internet','wifi','tiền mạng','tiền nhà','hóa đơn'],
  'Giải trí': ['xem phim','rạp phim','game','netflix','spotify','du lịch'],
  'Mua sắm': ['shopee','mua sắm','áo','quần','giày','lazada'],
  'Học tập': ['học phí','sách','học thêm','học liệu'],
  'Sức khỏe': ['thuốc','bệnh viện','khám','nha khoa'],
  'Lương': ['lương','salary'], 'Thưởng': ['thưởng'], 'Trợ cấp': ['trợ cấp','học bổng','bố mẹ gửi']
}
const key = (s:string) => plain(s).replace(/\b\d+\b/g,'').trim().replace(/\s+/g,' ')
export function learn(b: Book, kind: Kind, note: string, category: string) {
  const name = key(note)
  if (name && choices(kind,b).includes(category)) b.learned[kind+':'+name] = category
}
export function classify(b: Book, kind: Kind, note: string) {
  const name = key(note)
  if (!name) return unknown
  const match = (text:string, pattern:string) => (' '+text+' ').includes(' '+pattern+' ')
  const known = Object.entries(b.learned).filter(([k,c]) => k.startsWith(kind+':') && choices(kind,b).includes(c))
    .sort(([a],[b])=>b.length-a.length)
  for (const [k,c] of known) {
    const previous = k.split(':')[1]
    if (previous === name || (previous.length >= 3 && match(name,previous))) return c
  }
  for (const [c, words] of Object.entries(vocabulary)) {
    if (choices(kind,b).includes(c) && words.some(w => match(name,plain(w)))) return c
  }
  return unknown
}
