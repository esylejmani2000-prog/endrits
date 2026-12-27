/**
 * The supplied logo artwork, cut from the logo overview image. When the SVG files are
 * available, drop them in public/brand and change the two file names here.
 */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <>
      <img src="/brand/logo-with-name-for-dark.png" alt="Endrit Sylejmani" width={488} height={100} className={`logo-dark ${className}`} />
      <img src="/brand/logo-with-name-for-light.png" alt="Endrit Sylejmani" width={488} height={100} className={`logo-light ${className}`} />
    </>
  )
}
export function Symbol({ className = '', alt = '' }: { className?: string; alt?: string }) {
  return (
    <>
      <img src="/brand/symbol-gold-for-dark.png" alt={alt} width={135} height={141} className={`logo-dark ${className}`} />
      <img src="/brand/symbol-navy-for-light.png" alt={alt} width={135} height={141} className={`logo-light ${className}`} />
    </>
  )
}
