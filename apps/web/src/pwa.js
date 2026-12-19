import {btn} from './ui.js'

let promptEvent,registration,requested=false
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault()
  promptEvent=event
})
window.addEventListener('appinstalled',()=>{promptEvent=null})
export function register(notify) {
  if(!('serviceWorker' in navigator))return
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(requested) location.reload()
  })
  navigator.serviceWorker.register('/sw.js').then(sw=>{
    registration=sw
    const tell=()=>notify('Có bản mới. Chọn Cài ứng dụng để cập nhật sau khi lưu.')
    if(sw.waiting)tell()
    sw.addEventListener('updatefound',()=>{
      const worker=sw.installing
      worker?.addEventListener('statechange',()=>{
        if(worker.state==='installed' && navigator.serviceWorker.controller) tell()
      })
    })
  }).catch(()=>notify('Chưa lưu được ứng dụng ngoại tuyến.'))
}
export function installPanel() {
  const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone
  const offline=!!registration?.active
  const version=document.querySelector('meta[name="application-version"]').content
  return `<div class="stack"><strong>Nautilus v${version}</strong><p>${offline?'Đã có bộ nhớ đệm ngoại tuyến.':'Cần kết nối mạng để lưu ứng dụng lần đầu.'} ${navigator.onLine?'Đang trực tuyến.':'Đang ngoại tuyến.'}</p>
    ${installed?'<b>Đã mở ở chế độ ứng dụng.</b>':promptEvent?btn('install-now','Cài Nautilus','save','primary'):'<p>Trên iPhone, mở bằng Safari, chọn Chia sẻ → Thêm vào Màn hình chính. Trên Chrome hoặc Edge, chọn Cài đặt ứng dụng trong trình đơn nếu có.</p>'}
    <p>Dữ liệu nằm trong trình duyệt trên thiết bị này. Hãy tạo bản sao mã hóa trước khi đổi trình duyệt hoặc xóa ứng dụng.</p>
    ${registration?.waiting?btn('update-now','Tải lại bằng phiên bản mới','next','quiet'):btn('check-update','Kiểm tra cập nhật','next','quiet')}
    <h3>Lời nhắc riêng tư</h3><p>Khi bạn mở sổ, ứng dụng có thể gửi một thông báo chung mỗi ngày nếu có khoản cần xem. Màn hình khóa không hiển thị số tiền hoặc tên.</p>
    ${canNotify()?btn('notifications',localStorage.getItem('notices')==='yes'?'Tắt thông báo':'Bật thông báo','bell'):'<p>Thiết bị chưa hỗ trợ thông báo trình duyệt.</p>'}</div>`
}
function canNotify() {
  return 'Notification' in window && 'serviceWorker' in navigator && 'showNotification' in ServiceWorkerRegistration.prototype
}
export async function pwaAction(action) {
  if(action==='install-now' && promptEvent) {
    const event=promptEvent
    promptEvent=null
    await event.prompt()
  }
  if(action==='notifications' && canNotify()) {
    if(localStorage.getItem('notices')==='yes') localStorage.removeItem('notices')
    else if(await Notification.requestPermission()==='granted') localStorage.setItem('notices','yes')
    else throw Error('Thông báo chưa được cấp quyền. Bạn vẫn có thể mở chuông trong sổ.')
  }
  if(action==='check-update') {
    if(!registration || !navigator.onLine) throw Error('Cần kết nối để kiểm tra cập nhật.')
    await registration.update()
    if(!registration.installing && !registration.waiting)return 'Đang dùng phiên bản mới nhất.'
    return 'Đang tải bản cập nhật.'
  }
  if(action==='update-now' && registration?.waiting) {
    requested=true
    registration.waiting.postMessage('activate-update')
  }
}
export async function remind(today) {
  if(!canNotify() || localStorage.getItem('notices')!=='yes' || Notification.permission!=='granted' ||
    localStorage.getItem('reminded')===today) return
  const sw=await navigator.serviceWorker.ready
  if(!document.querySelector('main') || localStorage.getItem('reminded')===today)return
  await sw.showNotification('Nautilus',{body:'Bạn có lời nhắc trong sổ. Mở ứng dụng để xem.',tag:'ledger',icon:'/icon-192.png'})
  localStorage.setItem('reminded',today)
}
