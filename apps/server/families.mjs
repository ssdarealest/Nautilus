import {createHash} from 'node:crypto'

// Only membership and version metadata are visible to the server.
export function families(db,{fail,encodePacket,exact}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS households (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id),
      revision INTEGER NOT NULL, digest TEXT NOT NULL, packet TEXT NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS members (
      family TEXT NOT NULL REFERENCES households(id) ON DELETE CASCADE,
      account TEXT NOT NULL REFERENCES accounts(id),
      role TEXT NOT NULL CHECK(role IN ('viewer','editor')),
      accepted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(family,account)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS household_account ON members(account);
  `)
  const run=(sql,...params)=>db.prepare(sql).run(...params)
  const get=(sql,...params)=>db.prepare(sql).get(...params)
  const all=(sql,...params)=>db.prepare(sql).all(...params)
  const hash=s=>createHash('sha256').update(s).digest('hex')
  const memberName=/^[a-z0-9_.-]{3,40}$/
  const fields=(data,keys)=>{if(!exact(data,keys))fail(400,'Sai dữ liệu gia đình.')}
  function operation(id,d){
    if(d?.action==='list'){
      fields(d,['action'])
      return {groups:all(`SELECT h.id,a.username AS owner,h.revision,
        CASE WHEN h.owner=? THEN 'owner' ELSE m.role END AS role,
        CASE WHEN h.owner=? THEN 1 ELSE m.accepted END AS accepted
        FROM households h JOIN accounts a ON h.owner=a.id
        LEFT JOIN members m ON h.id=m.family AND m.account=?
        WHERE h.owner=? OR m.account IS NOT NULL ORDER BY h.rowid`,id,id,id,id)}
    }
    if(d?.action==='create'){
      fields(d,['action','payload','family'])
      const packet=encodePacket(d.payload)
      if(d.payload.revision!==0||d.payload.digest!=='')fail(400,'Sổ mới cần bắt đầu từ bản trống.')
      if(get('SELECT count(*) AS n FROM households WHERE owner=?',id).n>=5)fail(409,'Mỗi tài khoản tạo tối đa 5 gia đình.')
      const family=d.family
      if(typeof family!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(family)||get('SELECT 1 FROM households WHERE id=?',family))fail(400,'Mã sổ không hợp lệ.')
      run('INSERT INTO households VALUES(?,?,1,?,?)',family,id,hash(packet),packet)
      return {family}
    }
    const f=d?.family
    if(typeof f!=='string'||f.length!==36)fail(400,'Mã gia đình không hợp lệ.')
    const access=get(`SELECT h.owner,h.revision,h.digest,m.role,m.accepted FROM households h
      LEFT JOIN members m ON m.family=h.id AND m.account=? WHERE h.id=?`,id,f)
    const owner=access?.owner===id
    if(!owner&&!access?.role)fail(403,'Bạn không có quyền mở sổ này.')
    if(!owner&&['accept','leave'].includes(d.action)){
      fields(d,['action','family'])
      if(d.action==='leave')run('DELETE FROM members WHERE family=? AND account=?',f,id)
      else run('UPDATE members SET accepted=1 WHERE family=? AND account=?',f,id)
      return {ok:true}
    }
    if(!owner&&!access.accepted)fail(403,'Hãy chấp nhận lời mời trước khi mở sổ.')
    if(d.action==='read'){
      fields(d,['action','family'])
      return {role:owner?'owner':access.role,revision:access.revision,digest:access.digest,
        packet:JSON.parse(get('SELECT packet FROM households WHERE id=?',f).packet),
        members:owner?all(`SELECT username,role,accepted FROM members JOIN accounts ON accounts.id=members.account WHERE family=? ORDER BY username`,f):[]}
    }
    if(d.action==='write'){
      if(!owner&&access.role!=='editor')fail(403,'Bạn chỉ có quyền xem.')
      fields(d,['action','family','payload'])
      const packet=encodePacket(d.payload)
      if(!owner && d.payload.packet.seed!==JSON.parse(get('SELECT packet FROM households WHERE id=?',f).packet).seed)fail(403,'Chỉ chủ sổ được đổi cụm mở sổ.')
      const {revision,digest}=d.payload
      if(!run('UPDATE households SET packet=?,digest=?,revision=revision+1 WHERE id=? AND revision=? AND digest=?',packet,hash(packet),f,revision,digest).changes)
        fail(409,'Sổ chung đã thay đổi. Tải lại trước khi sửa.')
      return {ok:true}
    }
    if(!owner)fail(403,'Chỉ chủ sổ quản lý thành viên.')
    const remove=d.action==='remove'
    fields(d,remove?['action','family','username']:['action','family','username','role'])
    if(!['invite','remove','role'].includes(d.action)||typeof d.username!=='string'||!memberName.test(d.username)||
      (!remove&&!['editor','viewer'].includes(d.role)))fail(400,'Thành viên hoặc quyền không hợp lệ.')
    const user=get('SELECT id FROM accounts WHERE username=?',d.username)
    if(!user||user.id===id)fail(400,'Kiểm tra lại tài khoản được mời.')
    if(d.action==='invite'){
      if(get('SELECT count(*) AS n FROM members WHERE family=?',f).n>=20)fail(409,'Sổ đã đủ 20 thành viên.')
      if(!run('INSERT OR IGNORE INTO members(family,account,role) VALUES(?,?,?)',f,user.id,d.role).changes)
        fail(409,'Đã mời người này.')
    }else{
      const result=remove?run('DELETE FROM members WHERE family=? AND account=?',f,user.id):
        run('UPDATE members SET role=? WHERE family=? AND account=?',d.role,f,user.id)
      if(!result.changes)fail(409,'Thành viên đã rời sổ.')
    }
    return {ok:true}
  }
  return (id,data)=>{
    db.exec('BEGIN IMMEDIATE')
    try {
      const result=operation(id,data)
      db.exec('COMMIT')
      return result
    } catch(e){db.exec('ROLLBACK');throw e}
  }
}
