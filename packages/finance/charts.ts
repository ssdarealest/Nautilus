import type {Entry} from '../protocol/index.ts'
import {month} from '../shared/index.ts'
import {calendar} from './insights.ts'

// Compare the same day numbers without turning unknown future spending into zero.
export function spendingSeries(entries:Entry[],today:string) {
  function cumulative(start:string,through:number) {
    let total=0
    return calendar(entries,start).days.slice(0,through).map(day=>total+=day.expense)
  }
  const current=cumulative(today,Number(today.slice(-2)))
  const previous=cumulative(month(today,-1)+'-01',31)
  return Array.from({length:Math.max(current.length,previous.length)},(_,i)=>({
    label:String(i+1),current:current[i]??null,previous:previous[i]??null
  }))
}
