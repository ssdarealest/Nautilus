import assert from 'node:assert/strict'

// Regression based on the 1845 × 956 desktop capture. Compare rendered edges,
// not CSS declarations, so an accidental max-width or gutter is caught.
export async function checkWorkspace(browser,url) {
  const page=await browser.newPage({viewport:{width:1845,height:956},reducedMotion:'reduce',timezoneId:'Asia/Ho_Chi_Minh'})
  const action=name=>page.locator('[data-action="'+name+'"]:visible').first()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(8000)
  await page.clock.setFixedTime(new Date('2026-12-18T03:00:00Z'))
  try {
    await page.goto(url)
    async function check(width,theme){
      await page.setViewportSize({width,height:956})
      await page.emulateMedia({colorScheme:theme})
      await page.locator('.amount').waitFor()
      await page.evaluate(()=>document.fonts.ready)
      await page.locator('.recharts-area').first().waitFor()
      const box=await page.evaluate(()=>{
        const bounds=s=>document.querySelector(s).getBoundingClientRect()
        const rail=bounds('aside'), main=bounds('main'), summary=bounds('.hero')
        const trend=bounds('.pace'), mix=bounds('.breakdown'), recent=bounds('.recent')
        const overlaps=Array.from(document.querySelectorAll('header button,.summary b,.plot-head h2,.category-row,.amount')).filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1)
        return {gap:main.left-rail.right,left:summary.left-rail.right,right:document.documentElement.clientWidth-summary.right,
          height:summary.height,aligned:Math.abs(trend.bottom-mix.bottom),top:Math.abs(trend.top-mix.top),
          row:recent.top,budget:bounds('.limits').top,wide:document.documentElement.scrollWidth>innerWidth,
          overlaps:overlaps.map(el=>el.textContent)}
      })
      assert.ok(Math.abs(box.gap)<=1,'rail gap '+JSON.stringify(box))
      assert.ok(Math.abs(box.left-box.right)<=1&&box.left<=48,'asymmetric inset '+JSON.stringify(box))
      assert.ok(box.height<=180&&box.aligned<2&&box.top<2,'summary or charts '+JSON.stringify(box))
      assert.ok(Math.abs(box.row-box.budget)<=1,'second row '+JSON.stringify(box))
      if(width===1845)assert.ok(box.row<740,'recent transactions below fold '+JSON.stringify(box))
      assert.equal(box.wide,false)
      assert.deepEqual(box.overlaps,[])
      if(process.env.SCREENSHOTS)await page.screenshot({path:'demo-workspace-'+width+'-'+theme+'.png'})
      console.log('PASS workspace',width,theme,JSON.stringify(box))
    }
    for(const width of [1845,1440,1280,1024,1001,1920,2560])await check(width,width===1440||width===1024?'light':'dark')
    await action('rail').click()
    await page.reload()
    await page.locator('.amount').waitFor()
    assert.ok((await page.locator('aside').boundingBox()).width<=80)
    await check(1845,'light')
    await action('rail').click()
    await action('month-out').click()
    const search=name=>page.locator('.search [name="'+name+'"]')
    assert.equal(await search('kind').inputValue(),'out')
    assert.equal(await search('from').inputValue(),'2026-12-01')
    assert.equal(await page.locator('.transaction').count(),8)
    await action('home').click()
    await page.locator('.category-row').first().click()
    assert.equal(await search('category').inputValue(),'Ăn uống')
    assert.equal(await page.locator('.transaction').count(),3)
    await action('reports').click()
    const reportPanels=await page.locator('.report-grid>section').evaluateAll(cards=>cards.map(c=>c.getBoundingClientRect().bottom))
    assert.equal(reportPanels.length,2)
    assert.ok(Math.abs(reportPanels[0]-reportPanels[1])<2)
    await action('prev').click()
    await page.locator('.category-row').first().click()
    assert.equal(await search('from').inputValue(),'2026-11-01')
    assert.equal(await search('to').inputValue(),'2026-11-30')
    assert.equal(await page.locator('.transaction').count(),1)
    await page.setViewportSize({width:390,height:844})
    await action('home').click()
    await action('month-in').click()
    assert.equal(await search('kind').inputValue(),'in')
    assert.equal(await search('from').inputValue(),'2026-12-01')
    assert.equal(await page.locator('.transaction').count(),1)
    assert.deepEqual(errors,[])
  } finally {await page.close()}
}
