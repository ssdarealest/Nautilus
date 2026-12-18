import {useId,useState} from "react"
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart,
  Pie, PieChart, XAxis, YAxis
} from "recharts"
import {ChartContainer,ChartTooltip} from "@/components/ui/chart"
import {Tabs,TabsList,TabsTrigger,TabsContent} from "@/components/ui/tabs"
import {Button} from "@/components/ui/button"
import {Badge} from "@/components/ui/badge"
import {EyeOff,ChartNoAxesColumn,ChartSpline,ChartArea,ChartPie,ChartBar} from "lucide-react"
import {vnd} from "/packages/shared/index.js"

const modes={
  bar:['Cột',ChartNoAxesColumn],line:['Đường',ChartSpline],area:['Vùng',ChartArea],
  pie:['Tròn',ChartPie],rank:['Thanh',ChartBar]
}
const flow={
  income:{label:'Thu',color:'var(--chart-1)'},
  expense:{label:'Chi',color:'var(--chart-2)'}
}
const pace={
  current:{label:'Tháng này',color:'var(--chart-1)'},
  previous:{label:'Tháng trước',color:'var(--chart-3)'}
}

function Switch({options,title}) {
  return <TabsList aria-label={'Kiểu biểu đồ '+title}>
    {options.map(key=>{
      const [label,Icon]=modes[key]
      return <TabsTrigger key={key} value={key} aria-label={label} title={label}>
        <Icon size={16} aria-hidden="true"/>
      </TabsTrigger>
    })}
  </TabsList>
}
function SeriesTip({active,payload,label,config,daily}) {
  if(!active || !payload?.length)return null
  return <div className="plot-tip">
    <strong>{daily?'Ngày ':''}{label}</strong>
    {payload.filter(item=>item.value!=null).map(item=>
      <div key={item.dataKey}><i style={{background:config[item.dataKey].color}}/>
        {config[item.dataKey].label}<b>{vnd(item.value)}</b>
      </div>)}
  </div>
}
const compact=new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:1})
const graphs={bar:BarChart,line:LineChart,area:AreaChart}
function Timeline({rows,mode,config,daily,title}) {
  const id=useId().replace(/[^a-z0-9]/gi,'')
  const stripeId='stripe-'+id
  const Graph=graphs[mode]
  const keys=Object.keys(config)
  const singleDay=daily && rows[1]?.current==null
  return <ChartContainer className="plot" config={config} role="group" aria-label={title}>
    <Graph data={rows} accessibilityLayer margin={{left:2,right:12,top:8,bottom:0}} barGap={3}>
      <defs>
        {mode==='bar'&&<pattern id={stripeId} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={config[keys[1]].color}/>
          <path d="M-1 1L1 -1M0 6L6 0M5 7L7 5" stroke="var(--surface)" strokeWidth="1.4"/>
        </pattern>}
        {keys.map(k=><linearGradient key={k} id={id+k} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={config[k].color} stopOpacity={.26}/>
        <stop offset="100%" stopColor={config[k].color} stopOpacity={.02}/>
      </linearGradient>)}</defs>
      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4"/>
      <XAxis dataKey="label" axisLine={false} tickLine={false} tickMargin={10} minTickGap={daily?22:6}
        interval="preserveStartEnd" tick={{fill:'var(--muted)',fontSize:12}}/>
      <YAxis width={48} axisLine={false} tickLine={false} tickCount={5} domain={[0,'auto']} allowDecimals={false}
        tick={{fill:'var(--muted)',fontSize:12}} tickFormatter={n=>compact.format(n)}/>
      <ChartTooltip isAnimationActive={false} cursor={mode==='bar'?{fill:'var(--hover)'}:{stroke:'var(--outline)'}}
        content={<SeriesTip config={config} daily={daily}/>}/>
      {keys.map(k=>{
        const base={dataKey:k,isAnimationActive:false,name:config[k].label}
        const color=config[k].color
        if(mode==='bar')return <Bar key={k} {...base} fill={k===keys[1]?`url(#${stripeId})`:color} radius={[4,4,0,0]} maxBarSize={34}/>
        const path={...base,stroke:color,strokeWidth:2.4,type:'linear',connectNulls:false,
          dot:daily&&!(k==='current'&&singleDay)?false:{r:3,fill:color,stroke:'var(--surface)',strokeWidth:1.5},
          activeDot:{r:4},strokeDasharray:k===keys[1]?'5 4':undefined}
        return mode==='line'?<Line key={k} {...path}/>:<Area key={k} {...path} fill={`url(#${id+k})`}/>
      })}
    </Graph>
  </ChartContainer>
}
function TimelineCard({kind,rows,title}) {
  const daily=kind==='pace'
  const [mode,setMode]=useState(daily?'area':kind==='trend'?'line':'bar')
  const config=daily?pace:flow
  const keys=Object.keys(config)
  const empty=!rows.some(row=>keys.some(k=>row[k]>0))
  return <Tabs value={mode} onValueChange={setMode} className="visual" data-visual={kind}>
    <div className="plot-head"><h2>{title}</h2>
      <Switch title={title} options={['bar','line','area']}/>
    </div>
    <div className="plot-legend" data-mode={mode}>{keys.map(k=><span key={k}>
      <i style={{background:config[k].color}}/>{config[k].label}
    </span>)}</div>
    <TabsContent value={mode} key={mode} className="plot-body">
      {empty?<p className="empty">Chưa có dữ liệu trong kỳ này.</p>:
        <Timeline rows={rows} config={config} title={title} daily={daily} mode={mode}/>}
    </TabsContent>
    <details className="numbers">
      <summary>Xem bảng số liệu</summary>
      <div className="table-scroll" tabIndex={0} role="region" aria-label={title}>
      <table><thead><tr><th scope="col">{daily?'Ngày':kind==='trend'?'Tháng':'Kỳ'}</th>
        {keys.map(k=><th scope="col" key={k}>{config[k].label}</th>)}</tr></thead>
        <tbody>{rows.map(row=><tr key={row.label} className={kind==='trend'?'trend-row':undefined}>
          <th scope="row">{row.label}</th>
          {keys.map(k=><td key={k}>{row[k]==null?'—':vnd(row[k])}</td>)}
        </tr>)}</tbody>
      </table>
      </div>
    </details>
  </Tabs>
}
function Categories({items,total,title}) {
  const [mode,setMode]=useState('pie')
  const inside=mode==='pie'&&vnd(total).length<=12
  return <Tabs value={mode} onValueChange={setMode} className="visual" data-visual="mix">
    <div className="plot-head"><h2>{title}</h2><Switch options={['pie','rank']} title={title}/></div>
    <TabsContent value={mode} className="plot-body">
      {!total?<p className="empty">Chưa có khoản chi trong kỳ này.</p>:<>
        {!inside&&<div className="rank-total"><small>Tổng chi</small><b>{vnd(total)}</b></div>}
        {mode==='pie'&&<div className="donut-frame">
          <ChartContainer className="plot donut" config={{amount:{label:'Chi'}}} aria-label={title}>
            <PieChart accessibilityLayer>
              <Pie data={items} dataKey="amount" nameKey="label" innerRadius="75%" outerRadius="98%"
                startAngle={90} endAngle={-270} stroke="var(--surface)" strokeWidth={2} isAnimationActive={false}>
                {items.map(row=><Cell key={row.label} fill={row.color}/>)}
              </Pie>
              <ChartTooltip isAnimationActive={false} content={({active,payload})=>active && payload?.length?
                <div className="plot-tip">{payload[0].name}<strong>{vnd(payload[0].value)}</strong></div>:null}/>
            </PieChart>
          </ChartContainer>
          {inside&&<div className="donut-center"><small>Tổng chi</small><strong>{vnd(total)}</strong></div>}
        </div>}
        <div className={'categories '+mode}>{items.map(item=><div key={item.label}>
          <Button type="button" variant="ghost" data-action="category-entries" data-id={item.label}
            aria-label={`Xem giao dịch ${item.label}, ${vnd(item.amount)}, ${Math.round(item.amount/total*100)}%`}
            className={vnd(item.amount).length+item.label.length>25?'category-row large':'category-row'}>
            <i style={{background:item.color}}/><span>{item.label}</span>
            <b>{vnd(item.amount)}</b><Badge variant="secondary">{Math.round(item.amount/total*100)}%</Badge>
          </Button>
          {mode==='rank'&&<div className="rank-track"><i style={{width:item.amount/total*100+'%',background:item.color}}/></div>}
        </div>)}</div>
      </>}
    </TabsContent>
  </Tabs>
}

export function FinanceChart({model,masked}) {
  if(masked)return <div className="private-plot"><h2>{model.title}</h2>
    <p><EyeOff size={18}/>Bật hiển thị số tiền để xem biểu đồ.</p></div>
  return model.kind==='mix'?<Categories {...model}/>:<TimelineCard {...model}/>
}
