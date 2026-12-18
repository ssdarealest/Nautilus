import {api} from './cloud.js'
import {btn,esc,empty} from './ui.js'
import {field,form} from './forms.js'
import {day,check,localDay,vnd,shortDate,money} from '/packages/shared/index.js'
import {derive,salt,seal,unlock,openWithKey} from '/packages/crypto/vault.js'
import {verifySnapshot} from '/packages/client-schema/sync.js'

const label={owner:'Chủ sổ',editor:'Được sửa',viewer:'Chỉ xem'}
const phrase=()=>field('Cụm mở sổ gia đình','phrase','','type="password" minlength="12" required autocomplete="off"')
const pair=()=>phrase()+field('Nhập lại cụm mở sổ','repeat','','type="password" required autocomplete="off"')
const notice='<p>Chọn cụm riêng từ 12 ký tự. Gửi cho người được mời qua kênh riêng. Máy chủ không lưu và không thể khôi phục cụm này.</p>'
const access=(id,action,details={})=>api('family',{id,body:{action,...details}})
const back=()=>btn('pref-tab','Danh sách gia đình','prev','link','family')
const row=(title,subtitle,actions)=>`<div class="setting-row"><div><b>${esc(title)}</b><small>${esc(subtitle)}</small></div><div class="row-tools">${actions}</div></div>`
const roleSelect='<label>Quyền truy cập<select name="role"><option value="viewer">Chỉ xem</option><option value="editor">Thêm, sửa và xóa khoản chung</option></select></label>'
const clean=text=>typeof text==='string'&&text.trim().length>0&&text.length<=80
function validate(data,family){
  check(data?.type==='household-1'&&clean(data.name)&&Array.isArray(data.entries)&&data.entries.length<=5000,'Sổ gia đình không hợp lệ.')
  if(family)check(data.family===family,'Dữ liệu thuộc sổ khác.')
  const ids=new Set()
  for(const e of data.entries){
    check(typeof e.id==='string'&&!ids.has(e.id)&&clean(e.note)&&['in','out'].includes(e.kind)&&
      typeof e.date==='string'&&e.date<=localDay()&&/^\d{4}-\d\d-\d\d$/.test(e.date)&&day(e.date)&&
      e.amount===money(e.amount),'Kiểm tra khoản thu chi gia đình.')
    ids.add(e.id)
  }
}
export async function familyList(id){
  const {groups}=await access(id,'list')
  return '<p>Chỉ các khoản ghi tại đây được chia sẻ. Thu chi cá nhân vẫn nằm trong sổ riêng.</p>'+
    (groups.map(g=>row('Sổ của '+g.owner+' · '+g.id.slice(0,6),label[g.role]+(g.accepted?' · Bản '+g.revision:' · Lời mời'),
      g.accepted?btn('fam-open','Mở sổ','lock','',g.id):
        btn('fam-accept','Tham gia','','quiet',g.id)+btn('fam-decline','Từ chối','','danger',g.id))).join('')||empty('Bạn chưa tham gia gia đình nào.'))+
    btn('fam-new','Tạo sổ gia đình','plus','primary')
}
function familyView(ctx){
  const {data,snapshot,group}=ctx
  const {role,members,revision}=snapshot
  const total=data.entries.reduce((n,e)=>n+(e.kind==='in'?1:-1)*e.amount,0)
  let body=back()+`<div class="house-title"><small>${label[role]} · ${esc(group.slice(0,6))} · Bản ${revision}</small><h3>${esc(data.name)}</h3>
    <strong>${vnd(total)}</strong><small>Chênh lệch thu chi của cả nhà</small></div>`+
    '<div class="row-tools">'+(role!=='viewer'?btn('fam-entry','Thêm khoản chung','plus','primary'):'')+
    btn('fam-refresh','Tải lại')+btn('fam-lock','Khóa sổ chung','lock')+'</div>'
  if(role==='owner'){
    body+='<details class="house-members"><summary>Thành viên và phân quyền ('+members.length+')</summary>'+
      members.map(m=>row(m.username,label[m.role]+(m.accepted?'':' · Chờ phản hồi'),
        btn('fam-role',m.role==='editor'?'Chỉ cho xem':'Cho sửa','','quiet',m.username)+
        btn('fam-remove','Thu hồi','','danger',m.username))).join('')+
      form('fam-invite',field('Tên đăng nhập Nautilus','username','','required minlength="3" maxlength="40" autocapitalize="none"')+roleSelect,'Gửi lời mời')+
      '<p>Thu hồi chặn lần truy cập tiếp theo. Bản đã xem hoặc sao chép không thể thu hồi. Hãy đổi cụm mở sổ khi cần.</p>'+btn('fam-rotate','Đổi cụm mở sổ','lock')+'</details>'
  }else body+=btn('fam-exit','Rời gia đình','','danger')
  body+='<h3>Giao dịch chung</h3>'+([...data.entries].sort((a,b)=>b.date.localeCompare(a.date)).map(e=>
    row(e.note,shortDate(e.date),(e.kind==='in'?'+':'−')+vnd(e.amount)+(role==='viewer'?'':btn('fam-edit','Sửa','edit','link',e.id)))).join('')||empty('Chưa có giao dịch chung.'))
  return body
}

// Context, key and plaintext live only in the open dialog's draft.
export async function familyAction({action,ref,d,ctx,display,reload,personal}){
  const {id,group,snapshot,key,data}=ctx
  const screen=(body,more={})=>display('family',body,{...ctx,...more})
  const call=(a,params={})=>access(id,a,{family:group,...params})
  const refresh=async(k=key)=>{
    const newer=await call('read')
    await verifySnapshot(newer)
    const value=await openWithKey(newer.packet,k).catch(()=>{throw Error('Cụm mở sổ đã đổi. Hãy mở lại từ danh sách.')})
    validate(value,group)
    const next={id,group,snapshot:newer,key:k,data:value}
    display('family',familyView(next),next)
  }
  async function save(value,k=key,seed=snapshot.packet.seed){
    validate(value,group)
    const {revision,digest}=snapshot
    await call('write',{payload:{revision,digest,packet:await seal(value,k,seed)}})
    return refresh(k)
  }
  async function newKey(){
    check(d.phrase===d.repeat&&d.phrase.trim().length>=12,'Kiểm tra lại hai cụm mở sổ.')
    if(personal)check(!await unlock(personal,d.phrase).catch(()=>null),'Hãy dùng cụm khác sổ cá nhân.')
    const seed=salt()
    return {seed,k:await derive(d.phrase,seed)}
  }
  switch(action){
    case 'fam-new':return screen(back()+form('fam-create',field('Tên gia đình','name','','required maxlength="80"')+pair()+notice,'Tạo sổ chung'))
    case 'fam-create':{
      const {seed,k}=await newKey()
      const value={type:'household-1',family:crypto.randomUUID(),name:d.name.trim(),entries:[]}
      validate(value)
      await access(id,'create',{family:value.family,payload:{revision:0,digest:'',packet:await seal(value,k,seed)}})
      return reload('family')
    }
    case 'fam-accept':case 'fam-decline':
      await access(id,action==='fam-accept'?'accept':'leave',{family:ref})
      return reload('family')
    case 'fam-open':return screen(back()+form('fam-unlock',phrase(),'Mở sổ chung'),{group:ref})
    case 'fam-unlock':{
      const snap=await call('read')
      await verifySnapshot(snap)
      const {book:value,key:k}=await unlock(snap.packet,d.phrase)
      validate(value,group)
      const next={id,group,snapshot:snap,key:k,data:value}
      return display('family',familyView(next),next)
    }
    case 'fam-lock':return reload('family')
    case 'fam-refresh':return refresh()
    case 'fam-return':return screen(familyView(ctx))
    case 'fam-rotate':return screen(btn('fam-return','Quay lại','prev','link')+form('fam-rekey',pair()+notice,'Mã hóa lại sổ chung'))
    case 'fam-rekey':{
      const {seed,k}=await newKey()
      return save(data,k,seed)
    }
    case 'fam-invite':
      await call('invite',{username:d.username.trim().toLowerCase(),role:d.role})
      return refresh()
    case 'fam-role':case 'fam-remove':case 'fam-exit':{
      const target=snapshot.members.find(m=>m.username===ref)
      const role=target?.role==='editor'?'viewer':'editor'
      const message=action==='fam-exit'?'Rời gia đình':action==='fam-remove'?'Thu hồi quyền của '+ref:'Đổi quyền của '+ref+' thành '+label[role]
      return screen(btn('fam-return','Quay lại','prev','link')+form('fam-permission','<p>'+esc(message)+'?</p>','Xác nhận'),{operation:action,username:ref,role})
    }
    case 'fam-permission':{
      if(ctx.operation==='fam-exit'){await call('leave');return reload('family')}
      const {username,role}=ctx
      if(ctx.operation==='fam-role')await call('role',{username,role})
      else await call('remove',{username})
      return refresh()
    }
    case 'fam-entry':case 'fam-edit':{
      const e=data.entries.find(x=>x.id===ref)
      return screen(btn('fam-return','Quay lại','prev','link')+form('fam-save',
        '<div class="split"><label>Loại<select name="kind"><option value="out">Chi</option><option value="in" '+(e?.kind==='in'?'selected':'')+'>Thu</option></select></label>'+
        field('Số tiền (₫)','amount',e?.amount,'required inputmode="numeric"')+'</div>'+
        field('Nội dung chung','note',e?.note,'required maxlength="80"')+field('Ngày','date',e?.date||localDay(),'type="date" max="'+localDay()+'" required'),'Lưu vào sổ chung')+
        (e?btn('fam-delete','Xóa khoản này','','danger'):''),{entry:e?.id})
    }
    case 'fam-delete':return screen(btn('fam-return','Quay lại','prev','link')+form('fam-destroy','<p>Xóa khoản này khỏi sổ của cả nhà?</p>','Xác nhận xóa'))
    case 'fam-destroy':return save({...data,entries:data.entries.filter(e=>e.id!==ctx.entry)})
    case 'fam-save':{
      const e={id:ctx.entry||crypto.randomUUID(),amount:money(d.amount),date:d.date,note:d.note.trim(),kind:d.kind}
      return save({...data,entries:ctx.entry?data.entries.map(x=>x.id===ctx.entry?e:x):[e,...data.entries]})
    }
  }
}
