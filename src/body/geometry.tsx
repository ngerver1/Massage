import type { ReactNode } from 'react';

// Both bodies share this coordinate system. The figure is symmetric about x = 100.
export const VIEWBOX = '0 0 200 520';

// Reflects the figure's left-hand side (viewer's left) onto the right.
export const MIRROR = 'matrix(-1 0 0 1 200 0)';

/** Draws its children on the viewer's left and a mirrored copy on the right. */
export function Pair({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform={MIRROR}>{children}</g>
    </>
  );
}
