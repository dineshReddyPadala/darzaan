import React from 'react';

type Variant = 'full' | 'compact' | 'mark';

const files: Record<Variant, string> = {
  /** Needle D, wordmark and tagline. For roomy places such as sign in and printed copies. */
  full: '/darzaan-logo.webp',
  /** Needle D and wordmark, without the tagline. For headers. */
  compact: '/darzaan-logo-compact.webp',
  /** The needle D alone. For narrow spaces. */
  mark: '/darzaan-mark.webp',
};

/** The Darzaan logo on a transparent background. `size` is the height in pixels; the width follows. */
export function BrandMark({ size = 44, variant = 'compact', className }: { size?: number; variant?: Variant; className?: string }) {
  return <img
    src={files[variant]}
    alt="Darzaan"
    draggable={false}
    className={`shrink-0 select-none object-contain ${className ?? ''}`}
    style={{ height: size, width: 'auto' }}
  />;
}
