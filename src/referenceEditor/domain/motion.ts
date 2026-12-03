/**
 * Reduced-motion helper (Ticket 008, E4 a11y pass). CSS honors
 * `prefers-reduced-motion` via the token overrides, but JS-driven scrolling
 * (e.g. "jump to first invalid") must opt out of smooth scroll too. Returns the
 * scroll behavior to use for programmatic `scrollIntoView`.
 */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function scrollBehavior(): ScrollBehavior {
  return prefersReducedMotion() ? 'auto' : 'smooth';
}
