// Disposable local browser for editing and demonstrating Meadow Guide.
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const tools = path.resolve(__dirname, '../../MeadowTools');
if (require('node:fs').existsSync(path.join(tools, 'browsers'))) {
  process.env.PLAYWRIGHT_BROWSERS_PATH ||= path.join(tools, 'browsers');
}
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, tools] }));

async function preview() {
  const smoke = process.argv.includes('--check');
  const enabled = !process.argv.includes('--off');
  const browser = await chromium.launch({ headless: smoke });
  try {
    const page = await browser.newPage({ offline: true, viewport: null });
    const url = pathToFileURL(path.resolve(__dirname, '../index.html'));
    url.search = '?flag=meadowGuide:' + (enabled ? 'on' : 'off') + '&flag=accounts:off&flag=pwa:off';
    await page.goto(url.href);
    if (!process.argv.includes('--empty')) {
      await page.evaluate(() => {
        addSamplePlan();
        go('dashboard');
      });
      await page.locator('#quickInput').waitFor();
      if (!await page.locator('html.meadow.meadow-backdrop').count()) {
        throw Error('The current Meadow dashboard background is missing.');
      }
    }
    if (enabled) {
      await page.locator('.meadow-guide > summary').click();
      await page.locator('#guideSearch').waitFor();
    } else if (await page.locator('.meadow-guide').count()) {
      throw Error('Guide unexpectedly visible with the flag off');
    }
    if (!smoke) {
      await page.evaluate(() => { document.title = 'MeadowGuide preview | ' + document.title; });
      console.log('Offline preview. Save changes in Cursor and refresh this window. Close it to discard sample data.');
      await page.waitForEvent('close', { timeout: 0 });
    }
  } finally {
    await browser.close();
  }
}
preview().catch(error => { console.error(error); process.exitCode = 1; });
