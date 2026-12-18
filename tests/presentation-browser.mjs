import assert from 'node:assert/strict'

// Sample rendered control colors, including inherited backgrounds and CSS color-mix.
async function contrast(page){
  return page.evaluate(()=>{
    const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true})
    const luminance=color=>{
      ctx.fillStyle=color
      ctx.fillRect(0,0,1,1)
      return [0.2126,0.7152,0.0722].reduce((total,weight,i)=>{
        const c=ctx.getImageData(0,0,1,1).data[i]/255
        return total+weight*(c<=0.04045?c/12.92:((c+0.055)/1.055)**2.4)
      },0)
    }
    function ratio(fg,bg){
      const [a,b]=[luminance(fg),luminance(bg)].sort((x,y)=>x-y)
      return (b+0.05)/(a+0.05)
    }
    const samples={}
    for(const selector of ['nav .active','.available>.line','.amount','.shortcuts .primary svg','.shortcuts .primary','.reserve','.plot-legend','.page-title small','dialog input[name=amount]','dialog .primary']){
      const el=document.querySelector(selector)
      if(!el?.getBoundingClientRect().width)continue
      let node=el
      while(getComputedStyle(node).backgroundColor==='rgba(0, 0, 0, 0)')node=node.parentElement
      const bg=getComputedStyle(node).backgroundColor,style=getComputedStyle(el)
      samples[selector]=ratio(style.color,bg)
      if(el.matches('input'))samples.border=ratio(style.borderColor,bg)
      if(el.matches(':focus-visible'))samples.focus=ratio(style.outlineColor,bg)
    }
    return samples
  })
}

export async function checkPresentation(browser,url){
  const page=await browser.newPage({viewport:{width:768,height:900},reducedMotion:'reduce',timezoneId:'Asia/Ho_Chi_Minh'})
  page.setDefaultTimeout(7000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const act=a=>page.locator('[data-action="'+a+'"]:visible').first()
  const key=k=>page.keyboard.press(k)
  const dlg=page.locator('dialog')
  const results=[]
  try{
    await page.clock.setFixedTime(new Date('2026-12-16T03:00:00Z'))
    for(const mode of ['light','dark']){
      for(const accent of ['ocean','forest','iris']){
        await page.goto(url)
        await page.evaluate(({mode,accent})=>{
          localStorage.setItem('theme',mode)
          localStorage.setItem('nautilus-workspace',JSON.stringify({accent}))
        },{mode,accent})
        await page.reload()
        await page.locator('.amount').waitFor()
        await page.evaluate(()=>document.fonts.ready)
        assert.equal(await page.locator('html').getAttribute('data-accent'),accent)
        assert.equal(await page.locator('html.dark').count(),Number(mode==='dark'))
        await act('add').focus()
        await key('Enter')
        await dlg.waitFor()
        await key('Tab')
        await key('Shift+Tab')
        assert.ok(await dlg.locator(':focus-visible').count())
        assert.equal(await dlg.evaluate(d=>getComputedStyle(d).animationName),'none')
        const input=dlg.locator('[name=amount]')
        await input.focus()
        const values=await contrast(page)
        for(const [selector,value] of Object.entries(values)){
          const edge=['border','focus'].includes(selector)
          assert.ok(value>=(edge?3:4.5),[mode,accent,selector,value].join(' '))
          if(!edge)results.push(value)
        }
        assert.ok(values.border&&values.focus)
        await key('Escape')
        assert.ok(await act('add').evaluate(el=>el===document.activeElement))
      }
    }
    for(const shortcut of ['Control+=','Meta+=','Control+Shift+=','Alt+=']){
      await key(shortcut)
      assert.equal(await dlg.isVisible(),false,'reserved shortcut '+shortcut)
    }
    await key('=')
    await dlg.getByText('Ghi nhanh',{exact:true}).first().waitFor()
    await key('Escape')
    await act('entries').click()
    const query=page.locator('.search [name=query]')
    await query.focus()
    await key('Tab')
    assert.ok(await page.locator('.search [name=wallet]:focus').count())
    await query.fill('không có kết quả 1234')
    await key('Enter')
    await page.getByText('Không có giao dịch phù hợp.').waitFor()
    await act('reports').click()
    await page.locator('[data-visual=flow] .recharts-bar-rectangle path[fill*="stripe-"]').first().waitFor()
    await act('entries').click()
    assert.equal(await query.inputValue(),'không có kết quả 1234')
    await page.getByRole('button',{name:'Xóa bộ lọc',exact:true}).click()
    await page.locator('.transaction').first().waitFor()
    await act('add').click()
    const amount=dlg.locator('[name=amount]')
    await dlg.locator('[name=note]').fill('Tổng thu chi quý IV')
    await amount.fill('-7000')
    await dlg.locator('form .primary').click()
    await dlg.locator('#amount-error').waitFor()
    assert.equal(await amount.getAttribute('aria-describedby'),'amount-error')
    assert.equal(await dlg.locator('[name=note]').inputValue(),'Tổng thu chi quý IV')
    await amount.fill('7000')
    assert.equal(await dlg.locator('#amount-error').count(),0)
    await key('Escape')
    // Simulate a 1440×900 display with a 200% zoom layout viewport.
    for(const width of [768,720,320,360,1440]){
      await page.setViewportSize({width,height:width===720?450:850})
      for(const route of ['home','budget','goals','reports','entries']){
        await act(route).click()
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),route+' overflow '+width)
        if(route==='entries'){
          const last=page.locator('.transaction').last()
          await last.evaluate(el=>el.scrollIntoView({block:'end'}))
          if(width<1001)assert.ok(await last.evaluate(el=>el.getBoundingClientRect().bottom<=document.querySelector('aside').getBoundingClientRect().top+1))
        }
      }
    }
    assert.deepEqual(errors,[])
    console.log('PASS presentation, keyboard, filters, error recovery, minimum sampled text contrast',Math.min(...results).toFixed(2))
  }finally{await page.close()}
}
