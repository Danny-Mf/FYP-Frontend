/** The mark: a price tag with a clock inside, because the system is about
 * the time left on what is on the shelves. */
export function BrandMark({ className = "size-9", animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path d="M6 8a3 3 0 0 1 3-3h13.6a3 3 0 0 1 2.1.9l9.4 9.4a3 3 0 0 1 0 4.2L20.7 33.9a3 3 0 0 1-4.2 0L6.9 24.3A3 3 0 0 1 6 22.2Z" fill="#e4572e" />
      <circle cx="12.5" cy="11.5" r="2" fill="#141a2e" />
      <circle cx="20" cy="20" r="7" fill="#fff" />
      <path d="M20 15.5V20l3 2" stroke="#141a2e" strokeWidth="1.8" strokeLinecap="round" fill="none" className={animated ? "tick" : undefined} />
    </svg>
  );
}

/** Empty shelves, for pages with nothing to show yet. */
export function EmptyShelf({ className = "h-16" }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 64" className={className} aria-hidden>
      <rect x="6" y="6" width="108" height="52" rx="4" fill="none" stroke="#c9c2b4" strokeWidth="2" />
      <line x1="6" y1="32" x2="114" y2="32" stroke="#c9c2b4" strokeWidth="2" />
      <rect x="18" y="18" width="10" height="14" rx="2" fill="#e8e2d6" />
      <rect x="31" y="22" width="8" height="10" rx="2" fill="#e8e2d6" />
      <path d="M86 42h16l-3 12H89Z" fill="none" stroke="#e4572e" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="94" cy="47" r="1.5" fill="#e4572e" />
    </svg>
  );
}
