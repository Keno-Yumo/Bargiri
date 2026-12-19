// تست سرتاسری برنامه با مرورگر Chrome (playwright-core)
// اجرا:  bun run test:e2e   (سرور پیش‌نمایش باید روی http://127.0.0.1:4173 در حال اجرا باشد)
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const APP_URL = process.env.APP_URL || 'http://127.0.0.1:4173/'
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const out = path.join(os.tmpdir(), 'bargiri-e2e-shots')
fs.mkdirSync(out, { recursive: true })

const results = []
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`)
  if (!cond) process.exitCode = 1
}
const waitFor = async (fn, timeout = 3000) => {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    if (await fn()) return true
    await new Promise((r) => setTimeout(r, 80))
  }
  return false
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  locale: 'fa-IR',
  acceptDownloads: true,
})
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text())
})

const bodyText = () => page.locator('body').innerText()
const wait = (ms) => page.waitForTimeout(ms)
const shot = (name, fullPage = false) => page.screenshot({ path: path.join(out, name), fullPage })

// ---------- 1. خانه ----------
await page.goto(APP_URL, { waitUntil: 'networkidle' })
ok('home renders title', (await bodyText()).includes('ثبت بارگیری و توزین کیسه‌ها'))
await shot('01-home.png')

// ---------- 2. فرم اطلاعات بارگیری ----------
await page.getByRole('button', { name: /بارگیری جدید/ }).click()
await page.waitForSelector('#customer')
const dateValues = await page.locator('select[aria-label]').evaluateAll((els) => els.map((e) => e.value))
ok('default date selects exist', dateValues.length === 3, dateValues.join('/'))
await shot('02-form.png')

await page.getByRole('button', { name: /ادامه و توزین/ }).click()
await wait(100)
ok('customer required', (await bodyText()).includes('نام مشتری را وارد کنید'))

await page.fill('#customer', 'کارخانه آرد البرز')
await page.fill('#driver', 'علی رضایی')
await page.fill('#vehicleNumber', '۱۲ ب ۳۴۵')
await page.getByRole('button', { name: 'کامیون', exact: true }).click()
await page.fill('#notes', 'بارگیری صبح\nتحویل به انبار شماره ۲')
await shot('03-form-filled.png')
await page.getByRole('button', { name: /ادامه و توزین/ }).click()
await page.waitForSelector('#weight')
ok('navigated to weighing', (await bodyText()).includes('وزن کیسه (کیلوگرم)'))

// ---------- 3. وزن‌های نامعتبر ----------
const tryWeight = async (v) => {
  await page.fill('#weight', v)
  await page.getByRole('button', { name: /ثبت وزن و کیسه بعدی/ }).click()
  await wait(100)
  return bodyText()
}
let t = await tryWeight('')
ok('reject empty', t.includes('وزن کیسه را وارد کنید'))
t = await tryWeight('0')
ok('reject zero', t.includes('وزن نمی‌تواند صفر باشد'))
t = await tryWeight('-5')
ok('reject negative', t.includes('وزن نمی‌تواند منفی باشد'))
t = await tryWeight('abc')
ok('reject non numeric', t.includes('وزن واردشده معتبر نیست'))
ok('no bags added on invalid', (await page.locator('ul li').count()) === 0)

// ---------- 4. وزن‌های معتبر (اعشاری و ارقام فارسی) ----------
await tryWeight('25.5')
await tryWeight('24.75')
await tryWeight('۲۵')
await wait(150)
t = await bodyText()
ok('3 bags listed', (await page.locator('ul li').count()) === 3)
ok('count 3', t.includes('کیسه‌های ثبت‌شده (۳)'), t.match(/کیسه‌های ثبت‌شده \([^)]*\)/)?.[0])
ok('total 75.25', t.includes('۷۵.۲۵'))
ok('avg 25.08', t.includes('۲۵.۰۸'))
ok('min 24.75', t.includes('۲۴.۷۵'))
ok('max 25.5', t.includes('۲۵.۵'))
await shot('04-weighing.png', true)

// ---------- 5. ویرایش وزن ----------
await page.getByRole('button', { name: 'ویرایش وزن کیسه 2' }).click()
await wait(100)
ok('edit prefills input', (await page.inputValue('#weight')) === '24.75', await page.inputValue('#weight'))
ok('edit label shown', (await bodyText()).includes('ویرایش وزن کیسه شماره ۲'))
await page.fill('#weight', '26')
await page.getByRole('button', { name: /ذخیره ویرایش وزن/ }).click()
await wait(150)
t = await bodyText()
ok('after edit total 76.5', t.includes('۷۶.۵'))
ok('after edit count still 3', (await page.locator('ul li').count()) === 3)
const listAfterEdit = await page.locator('ul li').allInnerTexts()
ok('edited bag shows 26', listAfterEdit.some((x) => x.includes('۲۶')), JSON.stringify(listAfterEdit))

// ---------- 6. حذف کیسه با تأیید ----------
await page.getByRole('button', { name: 'حذف کیسه 1' }).click()
await wait(100)
ok('delete asks confirm', (await bodyText()).includes('شماره کیسه‌های بعدی جابه‌جا می‌شوند'))
await shot('05-delete-confirm.png')
await page.getByRole('button', { name: 'حذف کیسه', exact: true }).last().click()
await wait(150)
t = await bodyText()
ok('after delete 2 bags', (await page.locator('ul li').count()) === 2)
ok('after delete total 51', t.includes('۵۱') && !t.includes('۷۶.۵'))
const listAfterDelete = await page.locator('ul li').allInnerTexts()
ok('bag numbers renumbered 1 and 2', listAfterDelete.length === 2 && listAfterDelete.some((x) => x.trim().startsWith('۱')) && listAfterDelete.some((x) => x.trim().startsWith('۲')), JSON.stringify(listAfterDelete))

// ---------- 7. بازیابی پس از خروج ناگهانی ----------
await page.reload({ waitUntil: 'networkidle' })
await waitFor(async () => (await bodyText()).includes('بارگیری‌های نیمه‌کاره'))
t = await bodyText()
ok('draft recovery banner on home', t.includes('بارگیری‌های نیمه‌کاره') && t.includes('کارخانه آرد البرز'), t.slice(0, 150).replace(/\n/g, ' / '))
await shot('06-home-draft.png')
await page.getByRole('button', { name: 'ادامه', exact: true }).click()
await page.waitForSelector('#weight')
ok('draft bags recovered', (await page.locator('ul li').count()) === 2)

// ---------- 8. بازگشت و اصلاح اطلاعات ----------
await page.getByRole('button', { name: /اصلاح اطلاعات/ }).click()
await page.waitForSelector('#customer')
ok('form prefilled after back', (await page.inputValue('#customer')) === 'کارخانه آرد البرز' && (await page.inputValue('#driver')) === 'علی رضایی')
ok('vehicle type prefilled', (await page.inputValue('#vehicleType')) === 'کامیون')
await page.getByRole('button', { name: /ذخیره و ادامه توزین/ }).click()
await page.waitForSelector('#weight')
ok('bags kept after editing info', (await page.locator('ul li').count()) === 2)

// ---------- 9. گزارش نهایی ----------
await page.getByRole('button', { name: /اتمام بارگیری و مشاهده گزارش/ }).click()
await wait(300)
t = await bodyText()
ok('report title', t.includes('گزارش نهایی بارگیری'))
ok('report info present', t.includes('کارخانه آرد البرز') && t.includes('علی رضایی') && t.includes('۱۲ ب ۳۴۵') && t.includes('کامیون') && t.includes('بارگیری صبح'))
ok('report bag rows 2', (await page.locator('.no-print table tbody tr').count()) === 2)
ok('report totals block', t.includes('مجموع تعداد کیسه‌ها') && t.includes('مجموع کل وزن'))
ok('report total 51', t.includes('۵۱'))
await shot('07-report.png', true)

// ---------- 10. چاپ ----------
await page.emulateMedia({ media: 'print' })
await wait(100)
ok('print-only visible in print media', await page.locator('.print-only').isVisible())
const noPrintVis = await page.locator('.no-print').first().isVisible()
ok('no-print hidden in print media', !noPrintVis)
const printText = await page.locator('.print-only').innerText()
ok('print copy has info and table', printText.includes('کارخانه آرد البرز') && printText.includes('جدول وزن کیسه‌ها') && printText.includes('مجموع کل وزن') && printText.includes('توضیحات') && printText.includes('۵۱'))
await shot('08-print-preview.png', true)
const pdfPath = path.join(out, 'report.pdf')
await page.pdf({ path: pdfPath, format: 'A4', printBackground: true })
ok('pdf generated', fs.existsSync(pdfPath) && fs.statSync(pdfPath).size > 5000, String(fs.statSync(pdfPath).size))
await page.emulateMedia({ media: 'screen' })

// ---------- 11. بارگیری دوم ----------
await page.getByRole('button', { name: 'بازگشت به خانه' }).last().click()
await wait(150)
ok('no draft banner after finishing', !(await bodyText()).includes('بارگیری‌های نیمه‌کاره'))
await page.getByRole('button', { name: /بارگیری جدید/ }).click()
await page.waitForSelector('#customer')
await page.fill('#customer', 'شرکت پخش نور')
await page.fill('#driver', 'محمد کریمی')
await page.fill('#vehicleNumber', '45 ج 789')
await page.getByRole('button', { name: 'نیسان', exact: true }).click()
await page.getByRole('button', { name: /ادامه و توزین/ }).click()
await page.waitForSelector('#weight')
await tryWeight('10')
await tryWeight('12.25')
await page.getByRole('button', { name: /اتمام بارگیری و مشاهده گزارش/ }).click()
await wait(250)
ok('second report total 22.25', (await bodyText()).includes('۲۲.۲۵'))

// ---------- 12. تاریخچه: فهرست، جستجو، فیلتر تاریخ ----------
await page.getByRole('button', { name: 'بازگشت به خانه' }).last().click()
await page.getByRole('button', { name: /تاریخچه بارگیری‌ها/ }).click()
await wait(200)
t = await bodyText()
ok('history lists 2 loadings', t.includes('۲ بارگیری ذخیره‌شده') && t.includes('کارخانه آرد البرز') && t.includes('شرکت پخش نور'))
await shot('09-history.png', true)

await page.fill('input[aria-label="جستجو بر اساس نام مشتری"]', 'نور')
await wait(150)
t = await bodyText()
ok('search by customer', t.includes('شرکت پخش نور') && !t.includes('کارخانه آرد البرز'))

await page.fill('input[aria-label="جستجو بر اساس نام مشتری"]', '')
await page.fill('input[aria-label="جستجو بر اساس نام راننده"]', 'رضایی')
await wait(150)
t = await bodyText()
ok('search by driver', t.includes('کارخانه آرد البرز') && !t.includes('شرکت پخش نور'))
await page.fill('input[aria-label="جستجو بر اساس نام راننده"]', '')

await page.getByRole('button', { name: 'فیلتر بر اساس تاریخ' }).click()
await wait(100)
// تغییر «از تاریخ» به سال آخر فهرست (۲ سال بعد) تا هر دو بارگیری حذف شوند
const fromYear = page.locator('#from-day').locator('xpath=ancestor::div[contains(@class,"grid")][1]').locator('select').nth(2)
await fromYear.selectOption({ index: 0 })
await wait(200)
t = await bodyText()
ok('date filter excludes loadings', !t.includes('کارخانه آرد البرز') && !t.includes('شرکت پخش نور') && t.includes('در نتیجه فیلتر'), t.match(/[۰-۹]+ مورد در نتیجه فیلتر/)?.[0])
await shot('10-history-filter.png', true)
await page.getByRole('button', { name: 'پاک کردن فیلترها' }).click()
await wait(200)
ok('clear filters restores list', (await bodyText()).includes('کارخانه آرد البرز') && (await bodyText()).includes('شرکت پخش نور'))

// ---------- 13. خروجی JSON و CSV ----------
const [dlJson] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /خروجی JSON/ }).click()])
const jsonPath = path.join(out, 'backup.json')
await dlJson.saveAs(jsonPath)
const backup = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
ok('json export has 2 loadings', backup.app === 'bargiri' && backup.loadings.length === 2, String(backup.loadings?.length))
const [dlCsv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: /خروجی CSV/ }).click()])
const csvPath = path.join(out, 'loadings.csv')
await dlCsv.saveAs(csvPath)
const csv = fs.readFileSync(csvPath, 'utf8')
ok('csv export contains data', csv.includes('کارخانه آرد البرز') && csv.includes('51'))

// ---------- 14. مشاهده مجدد و چاپ مجدد ----------
await page.evaluate(() => {
  window.__printed = 0
  window.print = () => window.__printed++
})
await page.getByRole('button', { name: /چاپ مجدد/ }).first().click()
await wait(800)
ok('reprint calls window.print', (await page.evaluate(() => window.__printed)) === 1, String(await page.evaluate(() => window.__printed)))
ok('reprint shows report', (await bodyText()).includes('گزارش نهایی بارگیری'))
await page.getByRole('button', { name: 'بازگشت به تاریخچه' }).last().click()
await wait(250)

// ---------- 15. حذف بارگیری با تأیید ----------
const deleteButtons = page.getByRole('button', { name: 'حذف', exact: true })
await deleteButtons.first().click()
await wait(100)
ok('delete loading asks confirm', (await bodyText()).includes('قابل بازگشت نیست'))
await page.getByRole('button', { name: 'حذف بارگیری', exact: true }).last().click()
await wait(250)
t = await bodyText()
ok('one loading left after delete', t.includes('۱ بارگیری ذخیره‌شده'), t.match(/[۰-۹]+ بارگیری ذخیره‌شده/)?.[0])

// ---------- 16. بازیابی پشتیبان (ادغام) ----------
await page.locator('input[type=file]').setInputFiles(jsonPath)
await wait(300)
ok('restore dialog shown', (await bodyText()).includes('ادغام با اطلاعات فعلی'))
await page.getByRole('button', { name: 'ادغام با اطلاعات فعلی' }).click()
await wait(450)
t = await bodyText()
ok('restore merged back to 2 loadings', t.includes('۲ بارگیری ذخیره‌شده'), t.match(/[۰-۹]+ بارگیری ذخیره‌شده/)?.[0])

// ---------- 17. آفلاین: Service Worker و اجرا بدون اینترنت ----------
await page.goto(APP_URL, { waitUntil: 'networkidle' })
await page.evaluate(async () => {
  await navigator.serviceWorker.ready
})
const swControlled = await waitFor(() => page.evaluate(() => !!navigator.serviceWorker.controller), 5000)
ok('service worker controls page', swControlled)
await wait(400)
await ctx.setOffline(true)
await page.reload({ waitUntil: 'domcontentloaded' })
await waitFor(async () => (await bodyText()).includes('تاریخچه بارگیری‌ها'), 5000)
t = await bodyText()
ok('app loads offline', t.includes('ثبت بارگیری و توزین کیسه‌ها') && t.includes('تاریخچه بارگیری‌ها'), t.slice(0, 100).replace(/\n/g, ' / '))
await page.getByRole('button', { name: /بارگیری جدید/ }).click()
await page.waitForSelector('#customer')
await page.fill('#customer', 'مشتری آفلاین')
await page.getByRole('button', { name: /ادامه و توزین/ }).click()
await page.waitForSelector('#weight')
await tryWeight('30.5')
await wait(200)
t = await bodyText()
ok('offline weighing works', (await page.locator('ul li').count()) === 1 && t.includes('۳۰.۵'), t.match(/کیسه‌های ثبت‌شده \([^)]*\)/)?.[0])
await shot('11-offline-weighing.png', true)
await ctx.setOffline(false)

// ---------- 18. ماندگاری داده و Manifest ----------
await page.goto(APP_URL, { waitUntil: 'networkidle' })
await wait(400)
t = await bodyText()
ok('data persisted across reloads', t.includes('بارگیری‌های نیمه‌کاره') && t.includes('مشتری آفلاین'))
ok('PWA manifest linked', (await page.locator('link[rel=manifest]').count()) === 1)
const manifestHref = await page.locator('link[rel=manifest]').getAttribute('href')
const man = await (await page.request.get(new URL(manifestHref, APP_URL).href)).json()
ok('manifest valid', man.display === 'standalone' && man.icons.length === 3 && man.dir === 'rtl' && man.lang === 'fa')
const iconsOk = []
for (const icon of man.icons) {
  const r = await page.request.get(new URL(icon.src, APP_URL).href)
  iconsOk.push(r.status() === 200)
}
ok('manifest icons reachable', iconsOk.every(Boolean), JSON.stringify(iconsOk))

await page.setViewportSize({ width: 1280, height: 900 })
await shot('12-home-desktop.png')

ok('no console/page errors', errors.length === 0, errors.join(' | '))

await browser.close()
console.log(results.join('\n'))
const failed = results.filter((r) => r.startsWith('FAIL')).length
console.log(`\nFAILED: ${failed} / ${results.length}`)
console.log('Screenshots: ' + out)
