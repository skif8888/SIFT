((S) => {
  const paths = {
    pairs:
      '<path d="M9 5H7a4 4 0 0 0 0 8h2m6-2h2a4 4 0 0 1 0 8h-2M7 9h4a5 5 0 0 1 5 5v1M17 15h-4a5 5 0 0 1-5-5V9" transform="rotate(-45 12 12)"/>',
    turn: '<path d="M20 6v6h-6M20 12a8 8 0 1 0-2 5"/><path d="M9 10h4v4H9Z" fill="currentColor"/>',
    mirror: '<path d="M12 2v3m0 5v4m0 5v3M8 5 2 17h6Zm8 0 6 12h-6Z"/>',
    trail:
      '<path d="M3 19h12a3.5 3.5 0 0 0 0-7H8a3.5 3.5 0 0 1 0-7h4" /><circle cx="4" cy="19" r="2" fill="currentColor"/><path fill="currentColor" d="m18 2 1.1 2.3 2.7.4-1.9 1.9.4 2.7L18 8l-2.4 1.3.5-2.7-2-1.9 2.7-.4Z"/>',
    restore:
      '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="14.5" y="2.5" width="7" height="7" rx="1.5" transform="rotate(18 18 6)" fill="currentColor"/>',
    mixed:
      '<path d="M3 5h2.5c5.5 0 7.5 14 13 14H21m-4-4 4 4-4 3M3 19h2.5Q8 19 10 15m4-6q2-4 4.5-4H21m-4-3 4 3-4 4"/>',
    classic: '<path d="M12 3 21 8v8l-9 5-9-5V8zm0 10 9-5m-9 5L3 8m9 5v8"/>',
    change: '<circle cx="7" cy="8" r="4"/><path d="M11 15l5-6 6 6-6 6zM3 15v4h4M16 3h4v4"/>',
    share:
      '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 10.5 6.8-4m-6.8 7 6.8 4"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M5 16a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h8a2 2 0 0 1 2 2"/>',
    play: '<path d="M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z" fill="currentColor" stroke="none"/>',
    right: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
    back: '<path d="M20 12H4m7 7-7-7 7-7"/>',
    x: '<path d="m6 6 12 12M6 18 18 6"/>',
    pause: '<path stroke-width="4.3" d="M7.5 5v14m9-14v14"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.3 9a2.8 2.8 0 1 1 4.4 2.2Q12 12.2 12 13.7M12 17h.01"/>',
    graph: '<path d="M4 19V9h3v10zm6.5 0V4h3v15zm6.5 0v-7h3v7z" fill="currentColor" stroke-width="1.4"/>',
    trophy:
      '<path d="M6.5 4h11v5a5.5 5.5 0 1 1-11 0zM6 6H2v1q0 5 5.5 5M18 6h4v1q0 5-5.5 5M12 15v5M7 21h10"/>',
    sound:
      '<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M19 5.5a9 9 0 0 1 0 13"/>',
    muted: '<path d="M3 9h4l5-4v14l-5-4H3Z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
    sliders:
      '<path d="M3 7h3m5 0h10M3 17h10m5 0h3"/><circle cx="8.5" cy="7" r="2.6"/><circle cx="15.5" cy="17" r="2.6"/>',
    gear: '<path d="M10 3 9 5 7 6 4.8 5.6l-2 3.6L4.5 11v2l-1.7 1.8 2 3.6L7 18l2 1 1 2h4l1-2 2-1 2.2.4 2-3.6-1.7-1.8v-2l1.7-1.8-2-3.6L17 6l-2-1-1-2Z"/><circle cx="12" cy="12" r="3.3"/>',
    tick: '<path stroke-width="3" d="M4 12l5 5L20 6"/>',
    lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 15v2"/>',
    swap: '<path d="m15 3 5 5-5 5m5-5H5m4 3-5 5 5 5m-5-5h15"/>',
    space:
      '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1" fill="currentColor"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    signal: '<path d="M2 12h4l3-7 5 14 3-7h5"/>',
    hunt: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10l2 2 4-4"/>',
    redo: '<path d="M3 11a9 9 0 1 1 1.5 6M3 4v7h7"/>',
    star: '<path d="M12 2l3 6 6.7 1-4.9 5 1.2 7-6-3.2L6 21l1.2-7-4.9-5L9 8Z" fill="currentColor" stroke-width="1.5"/>',
    time: '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
    down: '<path d="m6 9 6 6 6-6"/>',
    spark:
      '<path fill="currentColor" d="M10 5q0 10 9 10-9 0-9 8 0-8-9-8 9 0 9-10ZM18 1q0 5 5 5-5 0-5 5 0-5-5-5 5 0 5-5Z"/>',
  };
  const icon = (name, size = 22) =>
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>';
  paths.sequence =
    '<path d="M5 6h12a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h12"/><circle cx="5" cy="6" r="2" fill="currentColor"/><circle cx="19" cy="18" r="2" fill="currentColor"/>';
  paths.recall =
    '<rect x="4" y="5" width="12" height="16" rx="3"/><path d="M9 2h8a3 3 0 0 1 3 3v12M8 11h4m-4 4h3"/>';
  paths.focus =
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.25" fill="currentColor"/>';
  paths.next = '<path d="m9 5 7 7-7 7"/>';
  paths.reset = '<path d="M3 9h5m-5 0V4m1 4a9 9 0 1 1 0 8"/>';
  paths.download = '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>';
  Object.assign(S, { icon, brand: 'SIFT', path: (id) => 'assets/cards/' + id + '.svg' });
})(Game);
