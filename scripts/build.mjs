import {fileURLToPath} from 'node:url'
import {createRequire,stripTypeScriptTypes} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync,cpSync,rmSync,readdirSync,existsSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {createHash} from 'node:crypto'

process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const require = createRequire(new URL('../apps/web/package.json',import.meta.url))
rmSync('dist',{recursive:true,force:true})
cpSync('apps/web/src','dist',{recursive:true})
await import('./icons.mjs')
await import('../apps/web/build.mjs')
for (const file of readdirSync('packages',{recursive:true})) {
  if (!/^[\w-]+\/[\w-]+\.(ts|js)$/.test(file)) continue
  const dest = 'dist/packages/'+file.replace(/\.ts$/,'.js')
  mkdirSync(dirname(dest),{recursive:true})
  const source = readFileSync('packages/'+file,'utf8')
  const code = file.endsWith('.ts') ? stripTypeScriptTypes(source) : source
  writeFileSync(dest,code.replaceAll(".ts'",".js'"))
}
const data = process.env.TESSDATA_PREFIX || '/usr/share/tesseract-ocr/5/tessdata'
const lang = ['vie','eng'].filter(l=>existsSync(join(data,l+'.traineddata')))
let ready = false
if (lang.length) {
  try {
    const js = dirname(require.resolve('tesseract.js/package.json'))
    const core = dirname(require.resolve('tesseract.js-core/package.json'))
    mkdirSync('dist/ocr',{recursive:true})
    for (const name of ['tesseract.min.js','worker.min.js']) cpSync(join(js,'dist',name),'dist/ocr/'+name)
    for (const name of ['tesseract-core-lstm.js','tesseract-core-lstm.wasm']) cpSync(join(core,name),'dist/ocr/'+name)
    for (const name of lang) cpSync(join(data,name+'.traineddata'),'dist/ocr/'+name+'.traineddata')
    for (const file of ['tesseract.min.js.LICENSE.txt','worker.min.js.LICENSE.txt']) {
      cpSync(join(js,'dist',file),'dist/ocr/'+file)
    }
    cpSync(join(js,'LICENSE.md'),'dist/ocr/tesseract-js.txt')
    cpSync(join(core,'LICENSE'),'dist/ocr/tesseract-core.txt')
    for (const code of lang) {
      const notice='/usr/share/doc/tesseract-ocr-'+code+'/copyright'
      if (existsSync(notice)) cpSync(notice,'dist/ocr/'+code+'-copyright.txt')
    }
    ready = true
  } catch (err) { console.warn(err.message) }
}
if (!ready && process.env.REQUIRE_OCR==='1') throw Error('Missing Tesseract.js or language data')
console.log('OCR:', ready ? lang : 'disabled (install dependencies and set TESSDATA_PREFIX)')
writeFileSync('dist/language.js','export const languages = '+JSON.stringify(ready ? lang : []))
const files = readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile() && !f.name.endsWith('.txt'))
  .map(f=>join(f.parentPath,f.name).replaceAll('\\','/').split('dist/').pop()).sort()
const digest = createHash('sha256')
for (const file of files) digest.update(file).update(readFileSync('dist/'+file))
const worker = readFileSync('apps/web/offline.js','utf8')
  .replace('__VERSION__',digest.digest('hex').slice(0,16))
  .replace('__ASSETS__',JSON.stringify(['/',...files.map(name=>'/'+name)]))
writeFileSync('dist/sw.js',worker)
