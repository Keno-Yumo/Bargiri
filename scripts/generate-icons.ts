// تولید آیکون‌ها، آیکون اپل، تصاویر Splash و تصاویر منبع آیکون اندروید از روی SVG
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'

const OUT_ICONS = 'public/icons'
const OUT_SPLASH = 'public/splash'

const sack = `
  <path d="M92 70h72l-12 40c30 16 60 54 60 104 0 50-26 76-84 76s-84-26-84-76c0-50 30-88 60-104l-12-40z"
        fill="#ffffff"/>
  <rect x="88" y="58" width="80" height="18" rx="9" fill="#ccfbf1"/>
  <path d="M98 168h60" stroke="#0f766e" stroke-width="12" stroke-linecap="round"/>
  <path d="M128 148v40M112 168h32" stroke="#0f766e" stroke-width="0"/>
`

function iconSvg({ maskable }: { maskable: boolean }): string {
  const bg = maskable
    ? `<rect width="512" height="512" fill="#0f766e"/>`
    : `<rect width="512" height="512" rx="112" fill="#0f766e"/>
       <rect width="512" height="512" rx="112" fill="url(#g)"/>`
  const scale = maskable ? 0.78 : 1.08
  const size = 256 * scale
  const offset = (512 - size) / 2
  // مرکز اصلی شکل کیسه در viewBox 0..256 حدود (128, 140) است
  const innerOffset = offset - (256 - size) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#14b8a6"/>
        <stop offset="1" stop-color="#0f766e"/>
      </linearGradient>
    </defs>
    ${bg}
    <g transform="translate(${innerOffset} ${innerOffset}) scale(${scale})">${sack}</g>
  </svg>`
}

const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#14b8a6"/>
      <stop offset="1" stop-color="#0f766e"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#g)"/>
  <g transform="translate(52 40) scale(1.6)">${sack}</g>
</svg>
`

await mkdir(OUT_ICONS, { recursive: true })
await mkdir(OUT_SPLASH, { recursive: true })

await Bun.write('public/favicon.svg', favicon)

const standard = Buffer.from(iconSvg({ maskable: false }))
const maskable = Buffer.from(iconSvg({ maskable: true }))

await sharp(standard).resize(192, 192).png().toFile(`${OUT_ICONS}/icon-192.png`)
await sharp(standard).resize(512, 512).png().toFile(`${OUT_ICONS}/icon-512.png`)
await sharp(maskable).resize(512, 512).png().toFile(`${OUT_ICONS}/icon-maskable-512.png`)
await sharp(standard).resize(180, 180).flatten({ background: '#0f766e' }).png().toFile('public/apple-touch-icon.png')

const splashSizes: [number, number][] = [
  [1170, 2532],
  [1290, 2796],
  [1179, 2556],
  [1536, 2048],
]

for (const [w, h] of splashSizes) {
  const logo = await sharp(standard).resize(200, 200).png().toBuffer()
  await sharp({
    create: { width: w, height: h, channels: 4, background: '#0f766e' },
  })
    .composite([{ input: logo, gravity: 'center' }])
    .png()
    .toFile(`${OUT_SPLASH}/splash-${w}x${h}.png`)
}

// ---------- تصاویر منبع Capacitor برای آیکون و Splash اندروید ----------
const ASSETS = 'assets'
await mkdir(ASSETS, { recursive: true })

/** کیسه در مرکز بوم ۱۰۲۴×۱۰۲۴ */
function sackOnCanvas(size: number, sackScale: number, background: string): string {
  const s = sackScale
  const tx = size / 2 - 128 * s
  const ty = size / 2 - 140 * s
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#14b8a6"/>
        <stop offset="1" stop-color="#0f766e"/>
      </linearGradient>
    </defs>
    ${background}
    <g transform="translate(${tx} ${ty}) scale(${s})">${sack}</g>
  </svg>`
}

const roundedBg = `<rect width="1024" height="1024" rx="224" fill="url(#g)"/>`
const solidBg = `<rect width="1024" height="1024" fill="url(#g)"/>`

await sharp(Buffer.from(sackOnCanvas(1024, 3.9, roundedBg))).png().toFile(`${ASSETS}/icon-only.png`)
await sharp(Buffer.from(sackOnCanvas(1024, 2.7, solidBg))).png().toFile(`${ASSETS}/icon-foreground.png`)
await sharp(Buffer.from(sackOnCanvas(1024, 0, solidBg))).png().toFile(`${ASSETS}/icon-background.png`)
await sharp(Buffer.from(sackOnCanvas(2732, 7.2, solidBg))).png().toFile(`${ASSETS}/splash.png`)
await sharp(Buffer.from(sackOnCanvas(2732, 7.2, solidBg))).png().toFile(`${ASSETS}/splash-dark.png`)

console.log('Icons and splash screens generated.')
