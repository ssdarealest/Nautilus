// A common ancestor is required even if only one endpoint has data.
export function direction(base,local,remote,id) {
  if (!base || base.id!==id) return 'unlinked'
  if (remote.revision<base.revision ||
    (remote.revision===base.revision && remote.digest!==base.digest)) return 'conflict'
  if (remote.digest===local) return 'equal'
  if (remote.digest===base.digest) return 'push'
  if (local===base.digest) return 'pull'
  return 'conflict'
}

export async function fingerprint({v,seed,iv,data}) {
  const bytes=new TextEncoder().encode(JSON.stringify({v,seed,iv,data}))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')
}

export async function verifySnapshot({revision,digest,packet}) {
  if (!Number.isSafeInteger(revision) || revision<1 || !packet || packet.v!==1 ||
    Object.keys(packet).sort().join()!=='data,iv,seed,v' ||
    typeof packet.seed!=='string' || typeof packet.iv!=='string' ||
    typeof packet.data!=='string' || packet.data.length>33554432 ||
    atob(packet.seed).length!==16 || atob(packet.iv).length!==12 ||
    digest!==await fingerprint(packet)) throw Error('Bản trên máy chủ không hợp lệ. Đã giữ nguyên sổ trên máy.')
}
