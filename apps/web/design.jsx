import {createElement,Fragment} from "react"
import {createRoot} from "react-dom/client"
import {flushSync} from "react-dom"
import {Alert} from "@/components/ui/alert"
import {Checkbox, FilePicker} from "@/components/ui/form-controls"
import {Card} from "@/components/ui/card"
import {Button} from "@/components/ui/button"
import {Label} from "@/components/ui/label"
import {Input} from "@/components/ui/input"
import {NativeSelect} from "@/components/ui/native-select"
import {Progress} from "@/components/ui/progress"
import {FinanceChart} from "@/components/finance-charts"

// Each ledger render is a snapshot. Keep fields uncontrolled so native validation,
// FormData, keyboard shortcuts and the existing delegated actions share one DOM.
const roots=new WeakMap()
let sequence=0
const names={class:'className',for:'htmlFor',autofocus:'autoFocus',autocomplete:'autoComplete',
  tabindex:'tabIndex',datetime:'dateTime',inputmode:'inputMode',maxlength:'maxLength',
  minlength:'minLength',readonly:'readOnly',checked:'defaultChecked',viewbox:'viewBox'}
const boolean=new Set(['required','disabled','autofocus','hidden','open','checked','readonly','multiple'])
const components={section:Card,label:Label,button:Button,select:NativeSelect,input:Input}
function propsOf(el,key){
  const props={key}
  for(const {name,value} of el.attributes){
    if(name==='style'){
      props.style={}
      for(const prop of el.style){
        const k=prop.startsWith('--')?prop:prop.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase())
        props.style[k]=el.style.getPropertyValue(prop)
      }
    }else if(name==='value' && el.localName==='input')props.defaultValue=value
    else if(name!=='selected' && !name.startsWith('on'))props[names[name]||name]=boolean.has(name)?true:value
  }
  if(el.localName==='select')props.defaultValue=el.value
  if(el.localName==='button'){
    props.variant=el.matches('.primary,.search button[type=submit]')?'default':
      el.matches('.quiet,.notice,.filter-switch')?'secondary':el.matches('.link,.danger')?'link':
      el.matches('.square,.plain,.tag,aside button,header button,.shortcuts button,.more-tools button,.calendar-grid button,.commands button,.utility-grid button,.seg button')?'ghost':'outline'
    if(el.classList.contains('square'))props.size='icon'
  }
  return props
}
function tree(parent,charts,masked) {
  return Array.from(parent.childNodes,(node,key)=>{
    if(node.nodeType===3)return node.nodeValue
    if(node.nodeType!==1)return null
    const plot=node.dataset.plot
    if(plot)return <FinanceChart key={key} model={charts[plot]} masked={masked}/>
    if(node.classList.contains('track')){
      const bar=node.firstElementChild
      return <Progress key={key} className="track" aria-label={node.parentElement.parentElement.querySelector('b,h3')?.textContent || 'Tiến độ'}
        value={parseFloat(bar.style.width)} style={{'--fill':bar.style.background}}/>
    }
    const tag=node.localName
    const props=propsOf(node,key)
    if(tag==='input' && node.type==='checkbox')return createElement(Checkbox,props)
    if(tag==='input' && node.type==='file' && !node.hidden)return createElement(FilePicker,props)
    const alert=node.matches('.error,.offline,.limit-prompt')
    if(node.classList.contains('error'))props.variant='destructive'
    return createElement(alert?Alert:components[tag]||tag,props,...tree(node,charts,masked))
  })
}
export function mount(target,markup,charts={},masked=false) {
  if(!roots.has(target))roots.set(target,createRoot(target))
  const template=document.createElement('template')
  template.innerHTML=markup
  const children=tree(template.content,charts,masked)
  flushSync(()=>roots.get(target).render(<Fragment key={++sequence}>{children}</Fragment>))
}
export function clear(target) {
  if(roots.has(target))flushSync(()=>roots.get(target).render(null))
}
