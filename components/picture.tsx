import { media, type MediaId } from '@/content/media'
import manifest from '@/lib/media-manifest.json'

export function Picture({ id, sizes, priority, className }: { id: MediaId; sizes: string; priority?: boolean; className?: string }) {
  const m = (manifest as Record<string, { width: number; height: number; widths: number[] }>)[id]
  const set = (ext: string) => m.widths.map((w) => `/media/${id}-${w}.${ext} ${w}w`).join(', ')
  return (
    <picture className="contents">
      <source type="image/avif" srcSet={set('avif')} sizes={sizes} />
      <img src={`/media/${id}-${m.widths.at(-1)}.webp`} srcSet={set('webp')} sizes={sizes} alt={media[id].alt} width={m.width} height={m.height}
        loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : undefined} decoding="async" className={className} />
    </picture>
  )
}
