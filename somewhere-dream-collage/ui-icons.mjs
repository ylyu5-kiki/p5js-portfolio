const paths = {
  begin: '<path d="m9 5 11 7-11 7Z"/><path d="M3 7v10M2 3h2m-1-1v2M3 21h2"/>',
  more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
  scissors: '<circle cx="6" cy="7" r="3"/><circle cx="6" cy="17" r="3"/><path d="m8.5 8.5 12 12m-12-5 12-12M12 12h.01"/>',
  peace: '<path d="m9.5 13-3-8.5a1.5 1.5 0 0 1 2.8-1l3.1 8.1 2-9a1.5 1.5 0 0 1 3 .7l-1.8 8.4c.6-1.7 3.2-1.2 3.2.6v1.1c.9-1.2 2.8-.5 2.8 1v1.8c0 3.6-2.8 6-6.5 6h-2.4c-2.4 0-4.1-1.1-5.5-3l-3.4-4.8a1.6 1.6 0 0 1 2.3-2.1l3.8 3.1M15.6 11.7l-.4 3.5m3.6-1.8-.3 2.7"/>',
  timer: '<circle cx="12" cy="14" r="8"/><path d="M12 9v5l3 1M9 2h6m-3 0v4"/>',
  fist: '<path d="M5 13V8a2 2 0 0 1 4 0V6a2 2 0 0 1 4 0v1a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5c0 2.6-1.3 4-3 5v2H9v-2c-2-.8-3.3-2.1-4.3-3.5L2.5 12a1.8 1.8 0 0 1 2.8-2L9 13h3M9 8v2m4-3v3m4-1v2"/>',
  fold: '<path d="M3 5h6l3 3 3-3h6v14h-6l-3-3-3 3H3ZM12 8v8M1 12h7m-3-3 3 3-3 3m18-3h-7m3-3-3 3 3 3"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  fragments: '<rect x="3" y="4" width="14" height="16" rx="2"/><path d="m17 8 4 1-3 13-4-1M6 15l3-4 3 3 2-2M7 8h.01"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.5 1.5 0 0 1 1-2.8h2a4 4 0 0 0 4-4C21 6 17 3 12 3Z"/><circle cx="7.5" cy="10" r=".8"/><circle cx="11" cy="6.7" r=".8"/><circle cx="16" cy="8" r=".8"/>',
  hand: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v6-8a1.5 1.5 0 0 1 3 0v8-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7c0 4-2 6-6 6h-1c-3 0-4-2-6-4l-3-4a1.5 1.5 0 0 1 2-2Z"/>',
  sound: '<path d="M11 4 6 8H3v8h3l5 4ZM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
  muted: '<path d="m11 4-5 4H3v8h3l5 4ZM16 9l5 6m0-6-5 6"/>',
  save: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  wake: '<path d="M4 12s3-6 8-6 8 6 8 6-3 6-8 6-8-6-8-6Z"/><circle cx="12" cy="12" r="2.6"/>',
  restore: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6M12 7v5l3 2"/>',
  undo: '<path d="m8 4-5 5 5 5M3 9h10a7 7 0 0 1 7 7v4"/>',
  reset: '<path d="M20 8a8 8 0 1 0 0 9M20 3v5h-5"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  rotateLeft: '<path d="M4 10a8 8 0 1 1 1 8M4 4v6h6"/>',
  rotateRight: '<path d="M20 10a8 8 0 1 0-1 8M20 4v6h-6"/>',
  flip: '<path d="M12 3v18M3 18l5-12v12ZM21 18 16 6v12Z"/>',
  front: '<path d="m3 13 9 4 9-4M3 18l9 4 9-4"/><rect x="6" y="6" width="12" height="7" rx="1.5"/><path d="M12 9V1m-3 3 3-3 3 3"/>',
  back: '<path d="m3 5 9-4 9 4-9 4ZM3 10l9 4 9-4M3 15l5 2m8 0 5-2M12 13v9m-3-3 3 3 3-3"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H3V3h13v2"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  layers: '<path d="m12 3 10 5-10 5L2 8ZM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .7-1.5 1-1.5 3M12 17h.01"/>',
  focus: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  stars: '<path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5ZM20 2v4m-2-2h4"/>',
  move: '<path d="M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4"/>',
  pinch: '<path d="M7 21c-3-4-5-7-3-9s4 2 5 2V5a2 2 0 0 1 4 0v7c6-4 9 0 7 5l-2 4"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5M4 4l6 6m4 4 6 6M20 4l-6 6m-4 4-6 6"/>',
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name] || paths.fragments}</svg>`;
}
export function mountIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach(element => element.innerHTML = icon(element.dataset.icon));
}

