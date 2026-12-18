import assert from 'node:assert/strict'

export async function checkLayout(browser,url) {
  const context=await browser.newContext({timezoneId:'Asia/Ho_Chi_Minh',reducedMotion:'reduce'})
  const page=await context.newPage()
  page.setDefaultTimeout(8000)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const action=a=>page.locator('[data-action="'+a+'"]:visible').first().click()
  await page.clock.setFixedTime(new Date('2026-12-16T04:00:00Z'))
  await page.goto(url)
  await page.locator('.amount').waitFor()
  for(const width of [390,1440,320,360,440,680,780,1001,1280]) {
    await page.setViewportSize({width,height:width>700?900:844})
    await page.emulateMedia({colorScheme:width===1440 || width===360?'dark':'light'})
    async function inspect(name) {
      const result=await page.evaluate(()=>{
        const root=document.querySelector('dialog[open]')||document.querySelector('main')
        const bounds=root.getBoundingClientRect()
        const issues=[]
        if(document.documentElement.scrollWidth>innerWidth || root.scrollWidth>root.clientWidth+1)issues.push('container overflow')
        for(const el of root.querySelectorAll('button:not([hidden]),input,select,.transaction strong,.amount,h1,h2')) {
          const r=el.getBoundingClientRect()
          if(!r.width)continue
          if(r.right>bounds.right+1 || r.left<bounds.left-1)issues.push(el.outerHTML.slice(0,75))
          if(el.matches('button,.transaction strong,.amount') && el.scrollWidth>el.clientWidth+1)
            issues.push('clipped '+el.outerHTML.slice(0,75))
        }
        // A button can fit its box while a short word still breaks across two lines.
        for(const el of root.querySelectorAll('.seg button,.entry-actions button span,.transaction .detail small')) {
          const r=el.getBoundingClientRect()
          if(!r.width || (el.matches('small') && !el.closest('.recent')))continue
          const range=document.createRange()
          range.selectNodeContents(el)
          if(range.getBoundingClientRect().height>parseFloat(getComputedStyle(el).lineHeight)+4)
            issues.push('wrapped '+el.innerText)
        }
        return issues
      })
      if(process.env.SCREENSHOTS && [320,390,1440].includes(width))
        await page.screenshot({path:'demo-check-'+name+'-'+width+'.png'})
      assert.deepEqual(result,[],name+' at '+width+': '+result.join(', '))
    }
    await action('home')
    await inspect('home')
    if(width>=1001) {
      const gaps=await page.locator('.standard .stack').evaluateAll(stacks=>stacks.map(stack=>{
        const cards=Array.from(stack.querySelectorAll(':scope > section'),c=>c.getBoundingClientRect())
        return cards.slice(1).map((c,i)=>Math.round(c.top-cards[i].bottom))
      }))
      assert.equal(gaps.length,2)
      assert.equal(new Set(gaps.flat()).size,1)
    }
    for (const key of ['add','profile','wallets','customize']) {
      if(key==='customize'&&width<680)await action('utilities')
      await action(key)
      await page.locator('dialog[open]').waitFor()
      await inspect(key)
      const close=page.locator('dialog [data-action=close]')
      await page.locator('dialog').evaluate(d=>{d.scrollTop=d.scrollHeight})
      assert.ok(await close.evaluate(b=>b.getBoundingClientRect().top>=0),'dialog heading scrolled off screen')
      await close.click()
    }
    for(const key of ['entries','goals','budget','reports']) {
      await action(key)
      await inspect(key)
    }
    await action('prev')
    await inspect('previous')
    const positions=await page.locator('.period-nav button').evaluateAll(all=>all.map(b=>b.getBoundingClientRect().top))
    assert.equal(positions.length,2)
    assert.equal(positions[0],positions[1])
    await action('next')
  }
  // The submit bar must never cover a field after choosing an amount or expanding splits.
  for(const [width,height] of [[320,640],[390,844],[667,375],[740,360],[1366,768]]) {
    await page.setViewportSize({width,height})
    await action('home')
    await action('add')
    const dlg=page.locator('dialog[open]')
    const note=dlg.locator('[name=note]')
    const save=dlg.locator('.form-actions button')
    const start=await save.boundingBox()
    assert.ok(start.y+start.height<=height && start.y>=0)
    const top=(await note.boundingBox()).y
    await action('entry-price')
    assert.equal((await note.boundingBox()).y,top,'preset moved fields at '+width)
    assert.equal((await save.boundingBox()).y,start.y)
    const reachable=el=>{
      const r=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }
    for(const name of ['voice','scan'])assert.ok(await dlg.locator('[data-action='+name+']').evaluate(reachable))
    await dlg.locator('.parts summary').click()
    const expanded=await save.boundingBox()
    for(const name of ['partAmount1','tags','amount']) {
      const input=dlg.locator('[name='+name+']')
      await input.evaluate(el=>el.scrollIntoView({block:'center'}))
      assert.ok(await input.evaluate(reachable),name+' obscured at '+width)
      assert.equal((await save.boundingBox()).y,expanded.y)
      assert.ok(await save.evaluate(reachable))
    }
    await action('close')
    await action('profile')
    const bounds=await dlg.boundingBox()
    await dlg.locator('.pref-body').evaluate(el=>el.scrollTop=el.scrollHeight)
    if(width<=720)await action('settings-menu')
    await dlg.locator('.pref-nav [data-id=device]').click()
    await dlg.locator('.pref-nav [data-id=device][aria-pressed=true]').waitFor({state:'attached'})
    assert.deepEqual(await dlg.boundingBox(),bounds,'settings resized at '+width)
    assert.equal(await dlg.locator('.pref-body').evaluate(el=>el.scrollTop),0)
    await action('close')
  }
  console.log('PASS fixed submit bar, reachable split fields and stable settings at five viewport sizes')
  assert.deepEqual(errors,[])
  await context.close()
  console.log('PASS spacing across five pages, four dialogs and nine screen widths')
}
