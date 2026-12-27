// Resizes every image in content/media.ts to AVIF and WebP and strips metadata, including GPS.
import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'
import { media } from '../content/media.ts'

const OUT = 'public/media'
const WIDTHS = [400, 800, 1200, 1800, 2400]
await fs.mkdir(OUT, { recursive: true })
const manifest = {}
for (const [id, { file, alt }] of Object.entries(media)) {
  if (!alt || /todo/i.test(alt)) throw new Error(`content/media.ts: "${id}" needs alt text`)
  const source = path.join('content/media-src', file)
  const { mtimeMs } = await fs.stat(source)
  const img = sharp(source).rotate()
  const { info } = await img.clone().toBuffer({ resolveWithObject: true })
  const widths = [...WIDTHS.filter((w) => w < info.width), Math.min(info.width, WIDTHS.at(-1))]
  for (const w of widths)
    for (const ext of ['avif', 'webp']) {
      const out = path.join(OUT, `${id}-${w}.${ext}`)
      const fresh = await fs.stat(out).then((s) => s.mtimeMs >= mtimeMs, () => false)
      if (fresh) continue
      await img.clone().resize({ width: w })[ext]({ quality: ext === 'avif' ? 62 : 82 }).toFile(out)
      const meta = await sharp(out).metadata()
      if (meta.exif || meta.xmp || meta.iptc) throw new Error(`Metadata was left in ${out}`)
    }
  manifest[id] = { width: info.width, height: info.height, widths }
}
await fs.writeFile('lib/media-manifest.json', JSON.stringify(manifest))
console.log(`images: ${Object.keys(manifest).length} ready`)
