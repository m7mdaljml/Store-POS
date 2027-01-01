/** Inline SVG paths used by checkout components. */
export const ICON_PATHS = {
  barcode: '<path d="M3 8V5a1 1 0 011-1h3M21 8V5a1 1 0 00-1-1h-3M3 16v3a1 1 0 001 1h3M21 16v3a1 1 0 01-1 1h-3M7 9v6M10 9v6M13 9v6M17 9v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  chev: '<path d="M6 9l6 6 6-6"/>',
  lock: '<rect x="4" y="10" width="16" height="11" rx="3"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.2"/>',
  back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  print: '<path d="M7 9V4h10v5M6 18H4v-7h16v7h-2M7 14h10v6H7z"/>',
  bk: '<path d="M21 5H9l-6 7 6 7h12zM15 10l-4 4M11 10l4 4"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  cart: '<path d="M3 4h2l2.4 11h10.2L20 7H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.7-4.5 4-7 8-7s7.3 2.5 8 7"/>',
  card: '<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M3 10h18M7 15h3"/>',
} as const;

export type IconName = keyof typeof ICON_PATHS;
