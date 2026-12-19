/** The original square artwork is bundled locally, never fetched remotely. */
export function BrandLogo({ size = 32 }: { size?: number }) {
  return <img className="logo" src="/formyx.webp" width={size} height={size} style={{ width: size, height: size }} alt="" aria-hidden="true" />;
}
