export const PATHS = {
  marketplace: 'M4 7h16v13H4zM8 7V4h8v3M8 11v2m8-2v2',
  openVsx: 'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
  obsidian: 'M13 2l6 6-2 12-8 2-5-7 3-9zM13 2l-2 11 6 7M4 15l7-2',
  npm: 'M3 6h18v12H3zM7 10v4m5-4v4m5-4v4',
  github: 'M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.3 9.39 7.87 10.91.58.1.79-.25.79-.55v-2.14c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.02 1.75 2.69 1.24 3.34.95.1-.74.4-1.24.73-1.53-2.55-.29-5.23-1.28-5.23-5.69 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.05 0 0 .96-.31 3.16 1.18a11.04 11.04 0 0 1 5.75 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.59.23 2.76.11 3.05.73.81 1.18 1.84 1.18 3.1 0 4.42-2.69 5.4-5.25 5.69.41.36.78 1.06.78 2.13v3.15c0 .3.21.66.8.55A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z',
  external: 'M14 4h6v6m0-6L10 14M10 4H4v16h16v-6',
  copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  check: 'M5 12l4 4L19 6',
  up: 'M12 20V4m-7 7 7-7 7 7',
  download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20.5 14.2A8.6 8.6 0 0 1 9.8 3.5a8.6 8.6 0 1 0 10.7 10.7z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
  notes: 'M14 3H5v18h14V8zM14 3v5h5M9 13h6m-6 4h6',
  plus: 'M12 5v14M5 12h14',
  more: 'M6 9l6 6 6-6',
  minimise: 'M5 12h14',
  maximise: 'M5 5h14v14H5z',
  close: 'M6 6l12 12M18 6L6 18',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4',
} as const;

export const icon = (name: keyof typeof PATHS): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="${name === 'github' ? 'currentColor' : 'none'}" stroke="${name === 'github' ? 'none' : 'currentColor'}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PATHS[name]}" /></svg>`;
