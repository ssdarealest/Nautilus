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

export async function save(book,key,seed,previous) {
  const packet = await seal(book,key,seed)
  const db = await connect()
  return new Promise((resolve,reject)=>{
    const tx = db.transaction('vault','readwrite')
    const store = tx.objectStore('vault')
    const req = store.get('book')
    req.onsuccess = ()=>{
      if (req.result?.iv !== previous?.iv) return tx.abort()
      // Keep exactly one prior authenticated snapshot in the same atomic transaction.
      if (req.result) store.put(req.result,'previous')
      store.put(packet,'book')
    }
    tx.oncomplete = ()=>resolve(packet)
    tx.onabort = ()=>reject(Error(tx.error ? 'Không thể lưu. Kiểm tra dung lượng trình duyệt.' :
      'Sổ đã thay đổi ở tab khác. Hãy tải lại trước khi ghi thêm.'))
    db.close()
  })
}
