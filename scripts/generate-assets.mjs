import { mkdir } from 'node:fs/promises'
import sharp from 'sharp'

// Genera las fuentes de ícono/splash para @capacitor/assets a partir del pin de marca.
// Uso: node scripts/generate-assets.mjs && npx @capacitor/assets generate --android

const AMBER = '#FB9600'
const CREAM = '#FFF7EC'
const COCOA = '#8F4A08'
const PAPER = '#F7F1E6'

const PIN = `
  <path d="M32 10c8.8 0 16 6.5 16 14.5 0 7.4-6.3 14.4-12.2 19.4L32 47l-3.8-3.1C22.3 38.9 16 31.9 16 24.5 16 16.5 23.2 10 32 10Z" fill="${CREAM}"/>
  <path d="M32 10c3.6 0 6.9 1.1 9.4 3-2.9 3.2-4.6 7.4-4.6 11.5 0 7.4 4.2 14 10.9 18.4-1.7 1.5-3.4 2.9-5.1 4.2L32 47l-3.8-3.1C22.3 38.9 16 31.9 16 24.5 16 16.5 23.2 10 32 10Z" fill="${AMBER}" opacity=".55"/>
  <rect x="27" y="45" width="10" height="7" rx="2" fill="${COCOA}"/>
`

function pinGroup(scale, cx, cy) {
  // El pin en coordenadas 64x64 está centrado en (32, 31).
  const tx = cx - 32 * scale
  const ty = cy - 31 * scale
  return `<g transform="translate(${tx}, ${ty}) scale(${scale})">${PIN}</g>`
}

const iconOnly = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" rx="224" fill="${AMBER}"/>
  ${pinGroup(16, 512, 512)}
</svg>`

const iconForeground = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  ${pinGroup(12.5, 512, 512)}
</svg>`

const iconBackground = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <rect width="1024" height="1024" fill="${AMBER}"/>
</svg>`

const splash = `<svg xmlns="http://www.w3.org/2000/svg" width="2732" height="2732" viewBox="0 0 2732 2732">
  <rect width="2732" height="2732" fill="${PAPER}"/>
  <g transform="translate(1110, 1110) scale(0.5)">
    <rect width="1024" height="1024" rx="224" fill="${AMBER}"/>
    ${pinGroup(16, 512, 512)}
  </g>
</svg>`

await mkdir('assets', { recursive: true })

const outputs = [
  ['assets/icon-only.png', iconOnly],
  ['assets/icon-foreground.png', iconForeground],
  ['assets/icon-background.png', iconBackground],
  ['assets/splash.png', splash],
]

for (const [file, svg] of outputs) {
  await sharp(Buffer.from(svg)).png().toFile(file)
  console.log('generated', file)
}
