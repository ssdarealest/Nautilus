import {categories,unknown,incomes} from '/packages/protocol/index.js'
import {vnd} from '/packages/shared/index.js'

export const esc = value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const paths={
  cloud:'M7 19a5 5 0 1 1 .3-10 6.5 6.5 0 0 1 12.4 1.2 4.5 4.5 0 0 1-1.2 8.8Z',
  up:'M12 20V4m-7 7 7-7 7 7',down:'M12 4v16m-7-7 7 7 7-7',
  eye:'M2 12Q12 -3 22 12Q12 27 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  hide:'M3 3l18 18M2 12q3-5 6-6M11 5q6 0 11 7l-3 4M5 16q5 6 11 2',
  bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
  find:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',
  sliders:'M4 6h4m4 0h8M8 4h4v4H8zM4 17h10m4 0h2m-6-2h4v4h-4z',
  phone:'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2m4 17h2',
  moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
  home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  entries:'M3 7h17m-5-5 5 5-5 5M21 17H4m5 5-5-5 5-5',
  budget:'M20 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0 0 4h16v12H5a2 2 0 0 1-2-2V6m18 6h-5a2 2 0 0 0 0 4h5',
  goals:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-4 1v3h3',
  reports:'M3 3v18h18M8 16v-5m5 5V5m5 11V8',
  plus:'M12 5v14M5 12h14',next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',
  lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  bell:'M5 10a7 7 0 0 1 14 0q0 5 2 7H3q2-2 2-7M10 20q2 2 4 0',
  close:'m6 6 12 12M18 6 6 18',in:'M18 6 6 18M6 7v11h11',out:'M6 18 18 6M7 6h11v11',
  food:'M4 3v6q3 5 6 0V3M7 3v18M19 3q-6 2-5 11h5M19 3v18',
  ride:'M3 16v-4l3-7h12l3 7v5H3zM3 12h18M6 17v3m12-3v3M7 14.5h1m8 0h1',
  bill:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 5h5',
  shop:'M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4',
  play:'M4 4h16v16H4zM10 9l5 3-5 3z',
  heart:'M12 21 3 12C-2 4 8 1 12 7c4-6 14-3 9 5z',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  other:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M8 12h.1M12 12h.1M16 12h.1',
  mic:'M9 6a3 3 0 0 1 6 0v6a3 3 0 1 1-6 0zM5 11a7 7 0 1 0 14 0M12 18v3',
  camera:'M3 7h5l2-3h4l2 3h5v13H3zM8 13a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
  calendar:'M3 6h18v15H3zM7 3v5m10-5v5M3 11h18',
  settings:'M10 2h4l.6 2.7 2.1 1.2 2.7-.8 2 3.5-2.1 2v2.8l2.1 2-2 3.5-2.7-.8-2.1 1.2L14 22h-4l-.6-2.7-2.1-1.2-2.7.8-2-3.5 2.1-2v-2.8l-2.1-2 2-3.5 2.7.8 2.1-1.2ZM15.5 12a3.5 3.5 0 1 0-7 0 3.5 3.5 0 0 0 7 0',
  spark:'M11 3q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9M19 2v5m-2.5-2.5h5',
  edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',
  save:'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5'
}
export const icon = name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]||paths.other}"/></svg>`
export const brand = '<div class="brand"><img src="/shell.svg" width="38" height="38" alt="">Nautilus</div>'
export const btn=(action,label,glyph='',cls='',id='')=>`<button type="button" class="${cls}" data-action="${action}" data-id="${esc(id)}">${glyph?icon(glyph):''}${label}</button>`
export const small=(action,label,glyph,id='')=>`<button type="button" aria-label="${label}" title="${label}" data-action="${action}" data-id="${esc(id)}" class="square">${icon(glyph)}</button>`
export const color=cat=>incomes.includes(cat)?'#07876b':
  ['#0c9b86','#6687ef','#ffad55','#b68add','#ee7782','#56b9d4','#a4ba62','#617383','#a7b0bd'][[...categories,unknown].indexOf(cat)]||'#617383'
export function badge(cat) {
  const c=color(cat)
  const glyph=incomes.includes(cat)?'in':['food','ride','bill','shop','play','heart','book'][categories.indexOf(cat)]
  return `<span class="badge" style="--category:${c}">${icon(glyph)}</span>`
}
export const bar=(pct,c)=>`<div class="track"><i style="width:${Math.min(100,pct)}%;background:${c}"></i></div>`
export const empty=text=>`<p class="empty">${text}</p>`
export function donut(summary) {
  const items=Object.entries(summary.by).sort((a,b)=>b[1]-a[1])
  let angle=0
  const stops=items.map(([cat,n])=>{
    const start=angle
    angle+=n/summary.expense*360
    return `${color(cat)} ${start}deg ${angle-.9>start?angle-.9:angle}deg, var(--surface) ${angle}deg`
  })
  return `<section class="breakdown"><h2>Cơ cấu chi tiêu</h2><div class="donut-wrap">
    <div class="ring" style="background:${items.length?'conic-gradient('+stops.join(',')+')':'var(--track)'}">
      <div><small>Tổng chi</small><strong>${vnd(summary.expense)}</strong></div></div>
    <div class="legend">${items.map(([cat,n])=>`<div class="slice"><i style="background:${color(cat)}"></i><span>${esc(cat)}<small>${vnd(n)}</small></span><b>${Math.round(n/summary.expense*100)}%</b></div>`).join('')||empty('Chưa có khoản chi.')}</div>
  </div></section>`
}
