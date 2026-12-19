// بررسی وب‌سایت معرفی برنامه روی سرور محلی
// اجرا: bun tests/site-check.mjs   (آدرس پیش‌فرض: http://127.0.0.1:4180/)
import { chromium } from 'playwright-core'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const APP_URL = process.env.SITE_URL || 'http://127.0.0.1:4180/'
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const out = path.join(os.tmpdir(), 'bargiri-site-shots')
fs.mkdirSync(out, { recursive: true })

const results = []
const ok = (name, cond, extra = '') => {
  results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? '  -> ' + extra : ''}`)
  if (!cond) process.exitCode = 1
}

const browser = await chromium.launch({ executablePath: CHROME, headless: true })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'fa-IR', acceptDownloads: true })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })
page.on('response', (r) => { if (r.status() >= 400) errors.push(`http ${r.status()}: ${r.url()}`) })

await page.goto(APP_URL, { waitUntil: 'networkidle' })
const text = await page.locator('body').innerText()
ok('page title', (await page.title()).includes('بارگیری'))
ok('hero heading', text.includes('ثبت بارگیری و توزین کیسه‌ها'))
ok('features section', text.includes('امکانات') && text.includes('محاسبه لحظه‌ای'))
ok('install section', text.includes('نصب مستقیم روی اندروید') && text.includes('دانلود APK'))
ok('faq section', text.includes('سوال‌های رایج'))
const fontsLoaded = await page.evaluate(() => document.fonts.check('16px Vazirmatn'))
ok('persian font loaded', fontsLoaded)

// همه تصاویر بارگذاری شده‌اند (تصاویر lazy با اسکرول فعال می‌شوند)
await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = 'eager')))
await page.waitForFunction(() => Array.from(document.images).every((i) => i.complete), null, { timeout: 8000 }).catch(() => {})
const broken = await page.evaluate(() =>
  Array.from(document.images).filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute('src')),
)
ok('all images loaded', broken.length === 0, JSON.stringify(broken))

// لینک‌ها
const apkHref = await page.locator('a[href="Bargiri-1.0.0.apk"]').first().getAttribute('href')
const apkRes = await page.request.get(new URL(apkHref, APP_URL).href)
ok('apk link works', apkRes.status() === 200 && Number(apkRes.headers()['content-length'] || 0) > 1000000, `status ${apkRes.status()}`)
const appRes = await page.request.get(new URL('app/', APP_URL).href)
const appHtml = await appRes.text()
ok('app link serves the PWA', appRes.status() === 200 && appHtml.includes('manifest.webmanifest'))

// اسکرین‌شات دسکتاپ
await page.screenshot({ path: path.join(out, 'site-desktop-top.png') })
await page.screenshot({ path: path.join(out, 'site-desktop-full.png'), fullPage: true })

// موبایل
await page.setViewportSize({ width: 390, height: 844 })
await page.reload({ waitUntil: 'networkidle' })
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
ok('no horizontal overflow on mobile', !overflow)
await page.screenshot({ path: path.join(out, 'site-mobile-top.png') })
await page.screenshot({ path: path.join(out, 'site-mobile-full.png'), fullPage: true })

// کلیک روی «باز کردن برنامه آنلاین» و بررسی باز شدن برنامه
await page.locator('.hero-actions a[href="app/"]').click()
await page.waitForSelector('#root')
await page.waitForTimeout(500)
const appText = await page.locator('body').innerText()
ok('app opens from website link', appText.includes('بارگیری جدید') && appText.includes('تاریخچه بارگیری‌ها'))
await page.screenshot({ path: path.join(out, 'site-mobile-app.png') })

// دانلود APK از لینک سایت
await page.goto(APP_URL, { waitUntil: 'networkidle' })
const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('a[href="Bargiri-1.0.0.apk"]').first().click()])
ok('apk downloads', dl.suggestedFilename().endsWith('.apk'), dl.suggestedFilename())

ok('no console/page/http errors', errors.length === 0, errors.join(' | '))

await browser.close()
console.log(results.join('\n'))
const failed = results.filter((r) => r.startsWith('FAIL')).length
console.log(`\nFAILED: ${failed} / ${results.length}`)
console.log('Screenshots: ' + out)
