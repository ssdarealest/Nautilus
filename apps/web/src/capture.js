import {languages} from './language.js'
import {extract} from '/packages/finance/extract.js'

export async function receipt(file) {
  if (!languages.length) throw Error('Chưa cài bộ OCR cục bộ. Bạn có thể nhập tay.')
  if (file.size>10*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(file.type))
    throw Error('Chọn ảnh PNG, JPEG hoặc WebP tối đa 10 MB.')
  if (!window.Tesseract) await new Promise((ok,fail)=>{
    const script=document.createElement('script')
    script.src='/ocr/tesseract.min.js'
    script.onload=ok
    script.onerror=()=>fail(Error('Không tải được bộ đọc hóa đơn.'))
    document.head.append(script)
  })
  const base = location.origin+'/ocr/'
  const worker = await window.Tesseract.createWorker(languages,1,{
    workerPath:base+'worker.min.js',corePath:base+'tesseract-core-lstm.js',langPath:base,
    workerBlobURL:false,gzip:false,cacheMethod:'none',
    errorHandler:()=>{}
  })
  try {
    const {data}=await worker.recognize(file)
    return {...extract(data.text,'receipt'),transcript:data.text.slice(0,600)}
  } finally { await worker.terminate() }
}

export async function voice(signal) {
  const Engine = window.SpeechRecognition || window.webkitSpeechRecognition
  const unsupported = Error('Máy chưa hỗ trợ nhận giọng nói tiếng Việt ngoại tuyến. Hãy nhập tay, âm thanh sẽ không gửi lên đám mây.')
  if (!Engine || !Engine.available || !('processLocally' in Engine.prototype)) throw unsupported
  const status=await Engine.available({langs:['vi-VN'],processLocally:true})
  if (status!=='available') throw unsupported
  if (signal.aborted) throw Error('Đã hủy.')
  return new Promise((ok,fail)=>{
    const engine=new Engine()
    engine.lang='vi-VN'
    engine.processLocally=true
    engine.onresult=e=>{
      const transcript=e.results[0][0].transcript
      ok({...extract(transcript,'voice'),transcript})
    }
    engine.onerror=engine.onend=()=>fail(Error('Không nghe rõ hoặc chưa có quyền micrô. Hãy thử lại.'))
    signal.addEventListener('abort',()=>engine.abort(),{once:true})
    engine.start()
  })
}
