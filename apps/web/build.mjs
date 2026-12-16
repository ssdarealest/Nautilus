import {build} from 'esbuild'
import {compile} from 'tailwindcss'
import {Scanner} from '@tailwindcss/oxide'
import {createRequire} from 'node:module'
import {readFile,writeFile,copyFile} from 'node:fs/promises'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'

const here=dirname(fileURLToPath(import.meta.url))
const require=createRequire(import.meta.url)
const read=path=>readFile(path,'utf8')
await build({
  entryPoints:[join(here,'design.jsx')],outfile:'dist/design.js',bundle:true,
  format:'esm',jsx:'automatic',target:'es2022',minify:true,legalComments:'inline',
  define:{'process.env.NODE_ENV':'"production"'},
  external:['/packages/*']
})
const scanner=new Scanner({sources:[{base:here,pattern:'**/*.{jsx,tsx}',negated:false}]})
const compiler=await compile(await read(join(here,'theme.css')),{
  base:here,
  async loadStylesheet(id,base){
    const path=require.resolve(id,{paths:[base]})
    return {base:dirname(path),path,content:await read(path)}
  }
})
const fonts=dirname(require.resolve('@fontsource-variable/inter/index.css'))
const faces=(await read(join(fonts,'index.css'))).split('/* inter-vietnamese-')[1]
const localFonts=faces.slice(faces.indexOf('@font-face')).replaceAll('url(./files/','url(/')
for(const [,file] of localFonts.matchAll(/url\(\/([\w-]+\.woff2)\)/g))
  await copyFile(join(fonts,'files',file),'dist/'+file)
await copyFile(join(fonts,'LICENSE'),'dist/Inter-license.txt')
await copyFile(join(here,'components/ui/LICENSE.md'),'dist/shadcn-license.txt')
await writeFile('dist/shadcn.css',localFonts+'\n'+compiler.build(scanner.scan()))
