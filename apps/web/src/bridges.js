import {field,form} from './forms.js'
import {esc,btn} from './ui.js'
import {walletField} from './planning.js'
import {classify} from '/packages/finance/classify.js'
import {validateEntry} from '/packages/protocol/index.js'
import {check,localDay,shift,two,daysInMonth,month,plain,money} from '/packages/shared/index.js'

export function mapping([head,...rows]){
  const col=(title,key,re,empty)=>'<label>'+title+'<select name="'+key+'" '+(empty?'':'required')+'><option value="">'+(empty||'Chọn cột')+'</option>'+
    head.map((h,i)=>'<option value="'+i+'" '+(head.findIndex(c=>re.test(plain(c)))===i?'selected':'')+'>'+esc(h.slice(0,60))+'</option>').join('')+'</select></label>'
  return form('pref-columns','<p>'+rows.length+' dòng. Kiểm tra cột và loại thu chi. Thời gian bỏ trống sẽ tính là 00:00.</p><div class="split">'+
    col('Ngày giao dịch','date',/^(ngay|date|ngay giao dich|thoi gian)$/)+col('Giờ','time',/^(gio|time)$/,'Trong cột ngày hoặc 00:00')+
    col('Số tiền','amount',/^(so tien|amount|gia tri|so tien \(vnd\))$/,'Hai cột thu và chi riêng')+col('Nội dung','note',/^(noi dung|ghi chu|description|note|dien giai)$/,'Dùng tên nguồn')+
    col('Loại thu hoặc chi','kind',/^(loai|loai giao dich|type)$/,'Dùng dấu của số tiền')+
    '<label>Khi không có cột loại<select name="sign"><option value="signed">Âm là chi, dương là thu</option><option value="out">Tất cả là chi</option><option value="in">Tất cả là thu</option></select></label></div>'+
    '<details><summary>Sao kê có cột ghi nợ và ghi có</summary><p>Chọn “Hai cột thu và chi riêng” ở Số tiền và chọn hai cột dưới đây.</p><div class="split">'+
      col('Ghi nợ (chi)','debit',/^(ghi no|debit|tien ra)$/,'Chọn cột')+col('Ghi có (thu)','credit',/^(ghi co|credit|tien vao)$/,'Chọn cột')+'</div></details>'+
    '<p>Dùng ngày dd/mm/yyyy hoặc yyyy-mm-dd. Chỉ nhập các giao dịch đã hoàn tất, không nhập dòng tổng.</p>','Xem trước giao dịch')
}
export function convert(b,{table:[head,...rows],wallet,source},d){
  const separate=d.amount===''
  if(separate)check(d.debit!==''&&d.credit!=='','Chọn cột số tiền hoặc ghép cả hai cột ghi nợ, ghi có.')
  const columns=[d.date,d.time,d.note,...(separate?[d.debit,d.credit]:[d.amount,d.kind])].filter(x=>x!=='')
  check(columns.length===new Set(columns).size,'Mỗi cột chỉ được chọn một lần.')
  return rows.map((row,i)=>{
    try{
      check(row.length<=head.length,'Sai số cột.')
      const cell=k=>(row[d[k]]||'').trim()
      const [raw,t,...rest]=cell('date').split(/[T\s]+/)
      check(!rest.length,'Ngày giờ không hợp lệ.')
      const date=raw.replace(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/,(_,day,m,y)=>y+'-'+two(+m)+'-'+two(+day))
      const time=(cell('time')||t||'00:00').replace(/^(\d):/,'0$1:').replace(/^(\d\d:\d\d):[0-5]\d$/,'$1')
      const clean=k=>cell(k).replace(/\s*(₫|VND|đ)$/i,'').trim()
      const outgoing=separate&&money(clean('debit')||'0',true)
      const incoming=separate&&money(clean('credit')||'0',true)
      if(separate)check(Boolean(outgoing)!==Boolean(incoming),'Cần đúng một giá trị ghi nợ hoặc ghi có.')
      const value=separate?String(outgoing||incoming):clean('amount')
      const negative=/^[-−]/.test(value)
      const type=plain(cell('kind'))
      const kind=separate?(outgoing?'out':'in'):d.kind!==''?(['thu','in','credit','income','nhan tien'].includes(type)?'in':
        ['chi','out','debit','expense','thanh toan'].includes(type)?'out':''):d.sign==='signed'?(negative?'out':'in'):d.sign
      check(kind&&!(negative&&kind==='in'),'Kiểm tra dấu và loại thu chi.')
      const note=cell('note')||source
      const entry={id:crypto.randomUUID(),date,time,kind,amount:money(value.replace(/^[+−-]/,'')),note,
        wallet,category:classify(b,kind,note),source:'manual',confirmed:false}
      validateEntry(entry,localDay(),b)
      return entry
    }catch(e){throw Error('Dòng '+(i+2)+' · '+e.message)}
  })
}
export const statement=b=>form('pref-file',
  '<div class="split"><label>Nguồn<select name="source"><option>MoMo</option><option>ZaloPay</option><option>Ví khác</option><option>Ngân hàng</option></select></label>'+
  walletField(b,'main','Ví nhận dữ liệu')+'</div><label>Sao kê CSV hoặc XLSX<input type="file" required accept=".csv,.xlsx" name="file"></label>'+
  '<small>Tối đa 5 MB, 1.000 dòng. Dòng đầu là tiêu đề. Tệp được đọc ngay trên máy.</small>','Ghép cột sao kê')+
  btn('wallets','Quản lý ví','budget','link')

// Fold at octet boundaries, never in the middle of a Vietnamese character.
const fold=s=>{
  const enc=new TextEncoder()
  let size=0,result=''
  for(const ch of s){
    const n=enc.encode(ch).length
    if(size+n>75){result+='\r\n ';size=1}
    result+=ch;size+=n
  }
  return result
}
const calendarText=s=>s.replace(/([\\;,])/g,'\\$1').replace(/\r\n?|\n/g,'\\n')
export function calendarFile(b,scope,names,today=localDay()){
  const events=[]
  const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z')
  function event(date,type,title){
    const uid=crypto.randomUUID()
    events.push('BEGIN:VEVENT','UID:'+uid+'@nautilus','DTSTAMP:'+stamp,'CLASS:PRIVATE',
      'DTSTART;VALUE=DATE:'+date.replaceAll('-',''),'DTEND;VALUE=DATE:'+shift(date,1).replaceAll('-',''),
      'SUMMARY:'+calendarText(type+(names?' · '+title:'')),'BEGIN:VALARM','TRIGGER:-P1D','ACTION:DISPLAY','DESCRIPTION:Nautilus','END:VALARM','END:VEVENT')
  }
  if(scope!=='goals')for(const bill of b.bills)for(let i=0;i<12;i++){
    const m=month(today,i),date=m+'-'+two(Math.min(daysInMonth(m+'-01'),bill.due))
    if(date>=today&&!b.entries.some(e=>e.bill===bill.id&&e.date.startsWith(m)))event(date,'Hóa đơn',bill.name)
  }
  if(scope!=='bills')for(const g of b.goals)if(g.saved<g.target&&g.due>=today)event(g.due,'Mục tiêu',g.name)
  check(events.length,'Chưa có lịch phù hợp để xuất.')
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Nautilus//VI',...events,'END:VCALENDAR',''].map(fold).join('\r\n')
}
export function saveCalendar(text){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([text],{type:'text/calendar;charset=utf-8'}))
  a.download='Nautilus-'+localDay()+'.ics'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
export const calendarForm=()=>form('pref-calendar',`<label>Xuất sang Google Calendar, Apple Calendar hoặc Outlook<select name="scope">
  <option value="both">Hóa đơn và mục tiêu</option><option value="bills">Hóa đơn</option><option value="goals">Mục tiêu</option></select></label>
  <label class="confirm"><input type="checkbox" name="names">Kèm tên hóa đơn và mục tiêu</label>
  <small>Không kèm số tiền. Lịch hóa đơn từ hôm nay đến hết 12 tháng tính cả tháng này. Tệp là ảnh chụp một lần, nhập lại có thể tạo lịch trùng.</small>`,'Tải lịch .ics')
export const sheetForm=()=>form('pref-sheet','<div class="split">'+field('Từ ngày','start',month(localDay())+'-01','type="date" required')+
  field('Đến ngày','end',localDay(),'type="date" required')+'</div><label>Định dạng<select name="format"><option value="xlsx">Excel (.xlsx)</option><option value="csv">Google Sheets (.csv)</option></select></label>'+
  '<label class="confirm"><input type="checkbox" required>Tệp có số tiền, ghi chú và tên ví ở dạng không mã hóa. Tôi sẽ tự nhập vào ứng dụng đích.</label>','Tải bảng tính')
