const paths: Record<string, string> = {
  scene: '<path d="m3 7 9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5"/>',
  camera: '<rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10 5-3v10l-5-3z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  volume: '<path d="M11 4 6 9H3v6h3l5 5zM15 8c2.4 2.2 2.4 5.8 0 8M18 5c4.3 4 4.3 10 0 14"/>',
  mute: '<path d="M11 4 6 9H3v6h3l5 5zM16 9l6 6m0-6-6 6"/>',
  settings:
    '<circle cx="12" cy="12" r="3.3"/><path d="m9.5 3 .6-1h3.8l.6 2.2 2.5 1.4 2.2-.5 2 3.4-1.6 1.7v3.4l1.6 1.7-2 3.5-2.2-.5-2.5 1.5-.6 2.2h-3.8l-.6-2.2L7 18.3l-2.2.5-2-3.5 1.6-1.7v-3.4L2.8 8.5l2-3.4 2.2.5 2.5-1.4z"/>',
  full: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.3 2.4c-1 .6-1.6 1.1-1.6 2.3M12 17v.1"/>',
  reset: '<path d="M3.3 9a9 9 0 1 1 .6 7M3 4v5h5"/>',
  pause: '<path d="M8.5 5.6v12.8m7-12.8v12.8" stroke-width="3.5"/>',
  play: '<path d="M6 4.6v14.8l13-7.4z" fill="currentColor"/>',
  step: '<path d="M5 5v14l10-7zM19 5v14"/>',
  replay: '<path d="M2.8 10a9 9 0 1 1 1 6M3 4v6h5"/><path fill="currentColor" d="M10 9v6l5-3z"/>',
  move: '<path d="M3 12h18M12 3v18M6 9l-3 3 3 3m12-6 3 3-3 3M9 6l3-3 3 3M9 18l3 3 3-3"/>',
  aim: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="2"/><path d="M2 12h4m12 0h4M12 2v4m0 12v4"/>',
  photo:
    '<path d="M3 9a2 2 0 0 1 2-2h2l2-3h6l2 3h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.6"/>',
  fibers:
    '<path d="M4 3c0 3 2 4 2 8s-2 6-2 10M11 3c0 3 2 4 2 8s-2 6-2 10M18 3c0 3 2 4 2 8s-2 6-2 10M2 7c5 0 6 2 10 2s5-2 10-2M2 15c5 0 6 2 10 2s5-2 10-2"/>',
  stats: '<path d="M2 12h5l3-8 4 16 3-8h5"/>',
  cue: '<circle cx="18" cy="6" r="3.25" fill="currentColor"/><path d="m2 19 10.7-9.2 1.5 1.5L5 22zM10 12.1l1.9 1.9"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  eye: '<path d="M2 12q10-16 20 0-10 16-20 0"/><circle cx="12" cy="12" r="3"/>',
  chalk: '<path d="M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4m-8 4v10"/>',
};
export function icon(name: string) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name]! +
    '</svg>'
  );
}
export const logo =
  '<svg viewBox="0 0 36 34" fill="none" stroke="currentColor" stroke-width="2.1" aria-hidden="true"><path d="M14.4 4.6c1.6-2.9 5.6-2.9 7.2 0l12 20.6c1.6 2.7-.5 6-3.6 6H6c-3.1 0-5.2-3.3-3.6-6Z"/><g fill="currentColor" stroke="none"><circle cx="18" cy="13.7" r="3.85"/><circle cx="13.35" cy="21.9" r="3.85"/><circle cx="22.65" cy="21.9" r="3.85"/></g></svg>';
