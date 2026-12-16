import { seal } from '../crypto/vault.js'

function connect() {
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open('nautilus',1)
    req.onupgradeneeded = () => req.result.createObjectStore('vault')
    req.onerror = () => reject(req.error)
    req.onsuccess = () => resolve(req.result)
  })
}

export async function read(slot='book') {
  const db = await connect()
  return new Promise((resolve,reject)=>{
    const tx = db.transaction('vault')
    const req = tx.objectStore('vault').get(slot)
    tx.oncomplete = ()=>resolve(req.result)
    tx.onabort = ()=>reject(tx.error)
    db.close()
  })
}

export async function save(book,key,seed,previous,detach=false,pin) {
  const packet=await seal(book,key,seed)
  await changeVault(previous,{packet,pin,...(detach?{link:null,archive:previous,source:'máy'}:{})})
  return packet
}

// A stale tab cannot replace a newer book, reconnect a removed account,
// or acknowledge a different sync. Keep conflict backups outside undo history.
export async function changeVault(previous,changes) {
  const db=await connect()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('vault','readwrite')
    const store=tx.objectStore('vault')
    const current=store.get('book')
    const binding=store.get('link')
    binding.onsuccess=()=>{
      const old=current.result
      const acknowledged=changes.ack && changes.expected && !changes.packet && changes.link?.id===changes.expected.id
      if ((!acknowledged && old?.iv!==previous?.iv) ||
        ('pin' in changes && binding.result?.generation!==changes.pin) ||
        ('expected' in changes &&
        changes.expected?.token!==binding.result?.token)) return tx.abort()
      if (changes.archive) {
        const name='archive/'+Date.now()+'/'+changes.source+'/'+crypto.randomUUID()
        store.add(changes.archive,name)
      }
      if ('link' in changes) {
        if (changes.link) store.put(changes.link,'link')
        else store.delete('link')
      }
      if (changes.packet) {
        if (old) store.put(old,'previous')
        store.put(changes.packet,'book')
      }
    }
    tx.oncomplete=()=>resolve()
    tx.onabort=()=>reject(Error(tx.error ? 'Không thể lưu. Kiểm tra dung lượng trình duyệt.' :
      'Sổ đã thay đổi ở tab khác. Hãy tải lại trước khi ghi thêm.'))
    db.close()
  })
}

export async function archiveKeys(remove) {
  const db=await connect()
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('vault',remove?'readwrite':'readonly')
    const store=tx.objectStore('vault')
    if (remove?.startsWith('archive/')) store.delete(remove)
    const keys=store.getAllKeys(IDBKeyRange.bound('archive/','archive0'))
    tx.oncomplete=()=>resolve(keys.result.reverse())
    tx.onabort=()=>reject(tx.error)
    db.close()
  })
}
