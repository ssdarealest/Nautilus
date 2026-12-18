import {allocated} from '/packages/protocol/ledger.js'
// Portable, values-only worksheet. Never render, resolve external references or
// evaluate expressions from a workbook. Keep data local even when offline.
import {check, money, localDay} from '/packages/shared/index.js'
import {validateEntry} from '/packages/protocol/index.js'
import {wallets} from '/packages/finance/planning.js'

const headings=['Ngày','Giờ','Loại','Số tiền','Danh mục','Ghi chú','Ví']
const encode=s=>new TextEncoder().encode(s)
const decode=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)
const xml=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const safe=s=>/^[\s]*[=+@-]/.test(s)?"'"+s:s
const unsafed=s=>s.replace(/^'(?=\s*[=+@-])/,'')
const types={csv:'text/csv;charset=utf-8',xlsx:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}

export function downloadRows(b,entries,format) {
  check(entries.length,'Không có giao dịch để xuất.')
  const names=new Map(wallets(b).map(w=>[w.id,w.name]))
  const rows=[headings,...entries.flatMap(e=>allocated(e).filter(p=>p.amount).map(p=>[e.date,e.time,e.kind==='in'?'Thu':'Chi',p.amount,
    p.category,e.note,names.get(e.wallet??'main')]))]
  const data=format==='csv'?'\uFEFF'+rows.map(row=>row.map(s=>'"'+safe(String(s)).replaceAll('"','""')+'"').join(',')).join('\r\n'):workbook(rows)
  const a=document.createElement('a')
  a.download='Nautilus-'+localDay()+'.'+format
  a.href=URL.createObjectURL(new Blob([data],{type:types[format]}))
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function csv(text) {
  const rows=[], sep=text.split(/\r?\n/,1)[0].includes(';')?';':','
  let quoted=false, value='',row=[]
  for (let i=0;i<=text.length;i++) {
    const c=text[i]
    if (c==='"') {
      if (quoted && text[i+1]==='"') {value+='"';i++}
      else quoted=!quoted
    } else if (!quoted && (c===sep||c==='\n'||c===undefined)) {
      row.push(unsafed(value.replace(/\r$/,'')))
      value=''
      if (c!==sep) {
        if (row.some(Boolean)) rows.push(row)
        row=[]
      }
    } else value+=c
  }
  check(!quoted,'Dấu nháy CSV chưa khép.')
  return rows
}
export async function readTable(file) {
  check(file.size<=5e6 && /\.(csv|xlsx)$/i.test(file.name),'Chọn CSV hoặc XLSX tối đa 5 MB.')
  const bytes=new Uint8Array(await file.arrayBuffer())
  const [head,...rows]=/\.csv$/i.test(file.name)?csv(decode(bytes)):await readWorkbook(bytes)
  check(head?.length && head.length<=60 && rows.length>0 && rows.length<=1000,'Cần dòng tiêu đề, tối đa 60 cột và 1.000 giao dịch.')
  return [Array.from(head,h=>h??''),...rows]
}
export async function readRows(b,file) {
  const [head,...rows]=await readTable(file)
  check(head?.join('|')===headings.join('|'),'Sai tiêu đề. Hãy dùng mẫu xuất từ Nautilus.')
  const names=new Map(wallets(b).filter(w=>!w.archived).map(w=>[w.name,w.id]))
  const today=localDay()
  return rows.map((r,i)=>{
    try {
      const [date,time,type,value,category,note='',name]=r
      check(r.length===7 && names.has(name),'Tên ví chưa có trong sổ hoặc sai số cột.')
      check(['Thu','Chi'].includes(type),'Loại phải là Thu hoặc Chi.')
      const row={id:crypto.randomUUID(),date,time,kind:type==='Thu'?'in':'out',amount:money(value),
        category,note,wallet:names.get(name),source:'manual',confirmed:false}
      validateEntry(row,today,b)
      return row
    } catch(e) {throw Error('Dòng '+(i+2)+' · '+e.message)}
  })
}

const crcTable=Array.from({length:256},(_,n)=>{
  for (let i=0;i<8;i++) n=n&1?0xedb88320^(n>>>1):n>>>1
  return n
})
function crc(bytes) {
  let n=-1
  for (const b of bytes) n=crcTable[(n^b)&255]^(n>>>8)
  return (n^-1)>>>0
}
function zip(files) {
  const filesData=[],directory=[]
  const u16=n=>[n&255,n>>8&255],u32=n=>[...u16(n),...u16(n>>>16)]
  let offset=0,size=0
  for (const [path,source] of Object.entries(files)) {
    const name=encode(path),data=encode(source)
    const common=[20,0,0,0,0,0,0,0,33,0,...u32(crc(data)),...u32(data.length),...u32(data.length),...u16(name.length),0,0]
    const local=new Uint8Array([80,75,3,4,...common,...name])
    const index=new Uint8Array([80,75,1,2,20,0,...common,...Array(10).fill(0),...u32(offset),...name])
    filesData.push(local,data)
    directory.push(index)
    offset+=local.length+data.length
    size+=index.length
  }
  return new Blob([...filesData,...directory,new Uint8Array([80,75,5,6,0,0,0,0,...u16(directory.length),
    ...u16(directory.length),...u32(size),...u32(offset),0,0])])
}
function workbook(rows) {
  const ns='http://schemas.openxmlformats.org/'
  const sheet=ns+'spreadsheetml/2006/main', rel=ns+'officeDocument/2006/relationships'
  const relation=(type,target)=>`<Relationships xmlns="${ns}package/2006/relationships"><Relationship Id="rId1" Type="${rel}/${type}" Target="${target}"/></Relationships>`
  const body=rows.map((r,i)=>'<row r="'+(i+1)+'">'+r.map((s,j)=>{
    const ref='ABCDEFG'[j]+(i+1)
    return typeof s==='number'?`<c r="${ref}"><v>${s}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(s)}</t></is></c>`
  }).join('')+'</row>').join('')
  return zip({
    '[Content_Types].xml':`<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    '_rels/.rels':relation('officeDocument','xl/workbook.xml'),
    'xl/workbook.xml':`<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="Nautilus" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':relation('worksheet','worksheets/sheet1.xml'),
    'xl/worksheets/sheet1.xml':`<worksheet xmlns="${sheet}"><cols><col min="1" max="7" width="22" customWidth="1"/></cols><sheetData>${body}</sheetData></worksheet>`
  })
}
async function readWorkbook(bytes) {
  const view=new DataView(bytes.buffer), u16=i=>view.getUint16(i,true),u32=i=>view.getUint32(i,true)
  const fail='Tệp Excel không hợp lệ. Dùng tệp XLSX theo mẫu và chỉ nhập giá trị.'
  let end=bytes.length-22
  while (end>=0 && u32(end)!==0x06054b50) end--
  check(end>=0 && u16(end+10)<500,fail)
  const files=new Map()
  let pos=u32(end+16)
  for(let i=0;i<u16(end+10);i++) {
    const len=u16(pos+28),path=decode(bytes.slice(pos+46,pos+46+len))
    check(u32(pos)===0x02014b50,fail)
    files.set(path,pos)
    pos+=46+len+u16(pos+30)+u16(pos+32)
  }
  async function parse(name) {
    const i=files.get(name)
    check(i!==undefined && u32(i+24)<=4e6 && [0,8].includes(u16(i+10)),fail)
    const start=u32(i+42),offset=start+30+u16(start+26)+u16(start+28)
    const packed=bytes.slice(offset,offset+u32(i+20))
    let content=packed
    if(u16(i+10)===8) {
      const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
      const reader=stream.getReader()
      content=new Uint8Array(u32(i+24))
      let n=0
      while(true) {
        const {done,value}=await reader.read()
        if(done) break
        if(n+value.length>content.length) {await reader.cancel();throw Error(fail)}
        content.set(value,n)
        n+=value.length
      }
      check(n===content.length,fail)
    }
    check(content.length===u32(i+24) && crc(content)===u32(i+16),fail)
    const text=decode(content)
    check(!/<!DOCTYPE|<!ENTITY/i.test(text),fail)
    const doc=new DOMParser().parseFromString(text,'application/xml')
    check(!doc.querySelector('parsererror,f'),fail)
    return doc
  }
  const strings=files.has('xl/sharedStrings.xml')?[...(await parse('xl/sharedStrings.xml')).querySelectorAll('si')].map(s=>s.textContent):[]
  const doc=await parse('xl/worksheets/sheet1.xml')
  return [...doc.querySelectorAll('sheetData row')].map(row=>{
    const r=[]
    for (const c of row.querySelectorAll('c')) {
      const ref=c.getAttribute('r')
      const column=/^([A-Z]{1,2})\d+$/.exec(ref)?.[1]
      check(column,fail)
      const index=[...column].reduce((n,c)=>26*n+c.charCodeAt(0)-64,0)-1
      check(index<60,fail)
      const v=c.querySelector('v')?.textContent??''
      const value=c.getAttribute('t')==='s'?strings[Number(v)]:(c.querySelector('is')?.textContent??v)
      check(typeof value==='string',fail)
      r[index]=value
    }
    return r
  }).filter(r=>r.some(Boolean))
}
