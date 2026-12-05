// Line icons drawn for the Cangu Edil design system (1.8px stroke, square joins).
const stroke = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"';

export const icons = {
  roof: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M2 13 12 5l10 8"/><path d="M16 8.2V4.5h2.5v5.7"/><path d="M5 11.5V20h14v-8.5"/><path d="M5 15h14"/></svg>`,
  renovation: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 20h16"/><path d="M6 20V9h12v11"/><path d="M6 13h12M10 9v4M14 13v4M9 17h6"/></svg>`,
  house: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M3 11 12 4l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-6h4v6"/></svg>`,
  pool: `<svg viewBox="0 0 24 24" ${stroke} stroke-linecap="round" aria-hidden="true"><path d="M8 15V5a2 2 0 0 1 4 0M16 15V5a2 2 0 0 0-2-2"/><path d="M8 9h8"/><path d="M2 18c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/><path d="M2 21.5c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5 2-1.5 4-1.5"/></svg>`,
  stone: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><rect x="3" y="14" width="8" height="6"/><rect x="13" y="14" width="8" height="6"/><rect x="7" y="8" width="10" height="6"/><rect x="9" y="3" width="6" height="5"/></svg>`,
  floor: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M3 9 12 4l9 5-9 5z"/><path d="M7.5 6.5l9 5M16.5 6.5l-9 5"/><path d="M3 14l9 5 9-5"/></svg>`,
  guarantee: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>`,
  calendar: `<svg viewBox="0 0 24 24" ${stroke} stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16"/><path d="M3 10h18M8 3v4M16 3v4M8 15h3"/></svg>`,
  person: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4-6.5 8-6.5s7 2 8 6.5"/></svg>`,
  other: `<svg viewBox="0 0 24 24" ${stroke} stroke-linecap="round" aria-hidden="true"><circle cx="6" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="18" cy="12" r="1.2"/></svg>`,
  phone: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" ${stroke} stroke-linecap="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17"/><path d="M9 4V2.8h6V4M8.5 10h7M8.5 14h7M8.5 18h4"/></svg>`,
  instagram: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>`,
  mail: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><rect x="3" y="5" width="18" height="14"/><path d="M3 6l9 7 9-7"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" ${stroke} aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>`,
  star: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/></svg>`,
  whatsapp: `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.3 21.8l4.9-1.3A9.8 9.8 0 1 0 12 2.2zm0 1.8a8 8 0 1 1-4.1 14.9l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 0 1 12 4z"/><path d="M9 7.4c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.3-.3.3-.9.9-.9 2.2s.9 2.6 1.1 2.7c.1.2 1.8 2.9 4.5 3.9 2.2.9 2.6.7 3.1.7s1.5-.6 1.7-1.2c.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3l-1.7-.8c-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-.3-.1-1.1-.4-2-1.3-.8-.7-1.3-1.5-1.4-1.8-.2-.3 0-.4.1-.5l.4-.5.3-.4v-.5z"/></svg>`
} as const;

export type IconName = keyof typeof icons;
