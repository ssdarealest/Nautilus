import {month,two,shift} from '/packages/shared/index.js'
import {newBook} from '/packages/protocol/index.js'

export function sample(today) {
  const b=newBook('3520000','12500000',{'Ăn uống':3000000,'Đi lại':1000000,'Hóa đơn':2000000,'Mua sắm':1500000,'Giải trí':800000})
  const add=(n,note,category,amount,time,kind='out')=>b.entries.push({
    id:crypto.randomUUID(),kind,note,category,amount,time,source:'manual',confirmed:true,
    date:month(today)+'-'+two(Math.max(1,Number(today.slice(-2))-n))
  })
  add(0,'Cà phê sáng','Ăn uống',45000,'08:30')
  add(1,'Đổ xăng','Đi lại',80000,'17:40')
  add(2,'Vé xem phim','Giải trí',180000,'19:00')
  add(3,'Giày chạy bộ','Mua sắm',720000,'16:15')
  add(4,'Siêu thị cuối tuần','Ăn uống',635000,'10:25')
  add(5,'Tiền điện và nước','Hóa đơn',1250000,'09:10')
  add(6,'Vé xe về nhà','Đi lại',370000,'15:20')
  add(7,'Đi chợ đầu tháng','Ăn uống',970000,'07:35')
  add(30,'Lương tháng này','Lương',12500000,'07:00','in')
  b.entries.push({...b.entries[0],id:crypto.randomUUID(),date:month(today,-1)+'-08',amount:1840000,note:'Ăn uống tháng trước'})
  b.goals.push({id:'trip',name:'Du lịch Đà Lạt',target:5000000,saved:1500000,due:shift(today,75)})
  b.bills.push({id:'wifi',name:'Internet',amount:220000,due:Math.min(31,Number(today.slice(-2))+2)})
  b.wallets=[{id:'bank',name:'Ngân hàng',opening:0}]
  b.entries.find(e=>e.kind==='in').wallet='bank'
  b.moves=[{id:'move',date:today,from:'bank',to:'main',amount:4000000}]
  return b
}
