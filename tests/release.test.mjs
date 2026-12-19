import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync,readdirSync} from 'node:fs'
import {dirname,resolve} from 'node:path'

const read=path=>readFileSync(path,'utf8')
const {version}=JSON.parse(read('package.json'))
const release='v'+version

test('release identifiers agree across app, distribution and documentation',()=>{
  const html=read('apps/web/src/index.html')
  assert.ok(html.includes('name="application-version" content="'+version+'"'))
  assert.ok(html.includes('<title>Nautilus '+release+' ·'))
  const manifest=JSON.parse(read('apps/web/src/manifest.webmanifest'))
  assert.ok(manifest.name.startsWith('Nautilus '+release+' ·'))
  assert.equal(manifest.id,'/')
  assert.equal(manifest.lang,'vi')
  for(const [path,fragment] of [
    ['README.md','# Nautilus '+release+'\n'],
    ['CHANGELOG.md','## '+release+' ·'],
    ['Start-Nautilus.cmd','Nautilus-'+release+'.zip'],
    ['deploy/kubernetes.yaml','nautilus:'+release+'\n'],
    ['.github/workflows/check.yml','name: Nautilus-'+release+'\n']
  ])assert.ok(read(path).includes(fragment),path)
})

test('documentation points to existing local files',()=>{
  const pages=['README.md','CHANGELOG.md','PRODUCT.md','CONTRIBUTING.md','DESIGN.md','deploy/README.md',
    ...readdirSync('docs',{recursive:true}).filter(p=>p.endsWith('.md')).map(p=>'docs/'+p)]
  for(const page of pages){
    const body=read(page)
    for(const [,target] of body.matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)){
      if(!/^[a-z]+:/i.test(target))assert.ok(existsSync(resolve(dirname(page),target)),page+' -> '+target)
    }
  }
})
