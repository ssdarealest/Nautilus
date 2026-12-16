const text = new TextEncoder()
const aad = text.encode('nautilus/book/v1')
function encode(bytes) {
  let s = ''
  for (let i=0; i<bytes.length; i+=16384) s += String.fromCharCode(...bytes.subarray(i,i+16384))
  return btoa(s)
}
const decode = data => Uint8Array.from(atob(data), c=>c.charCodeAt(0))
export const salt = () => encode(crypto.getRandomValues(new Uint8Array(16)))

export async function derive(password, seed) {
  if (password.trim().length<10) throw Error('Dùng cụm mật khẩu riêng từ 10 ký tự.')
  const material = await crypto.subtle.importKey('raw',text.encode(password),'PBKDF2',false,['deriveKey'])
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:decode(seed),iterations:600000,hash:'SHA-256'},
    material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
}
export async function seal(book,key,seed) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad},key,text.encode(JSON.stringify(book)))
  return {v:1,seed,iv:encode(iv),data:encode(new Uint8Array(data))}
}
export async function unlock(packet,password) {
  try {
    if (packet.v!==1 || decode(packet.seed).length!==16 || decode(packet.iv).length!==12) throw Error()
    const key = await derive(password,packet.seed)
    return {key,book:await openWithKey(packet,key)}
  } catch {
    throw Error('Mật khẩu không đúng hoặc bản sao đã bị thay đổi.')
  }
}

export async function openWithKey(packet,key) {
  const data = await crypto.subtle.decrypt({name:'AES-GCM',iv:decode(packet.iv),additionalData:aad},key,decode(packet.data))
  return JSON.parse(new TextDecoder().decode(data))
}
