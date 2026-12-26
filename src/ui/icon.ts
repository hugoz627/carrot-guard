const paths = {
  ice: 'M16 2 V30 M4 9 L28 23 M4 23 L28 9 M11 5 L16 9 L21 5 M11 27 L16 23 L21 27',
  guard: 'M16 3 Q21 7 28 7 Q28 24 16 29 Q4 24 4 7 Q11 7 16 3Z M11 16 L15 20 L22 12',
  play: 'M9 5 L25 16 L9 27Z',
  back: 'M15 5 L4 16 L15 27 L15 20 H28 V12 H15Z',
  pause: 'M7 6 H13 V26 H7Z M19 6 H25 V26 H19Z',
  restart: 'M8 11 A10 10 0 1 1 6 20 M8 4 V12 H16',
  book: 'M16 8 Q10 4 3 6 V25 Q11 23 16 27 Q21 23 29 25 V6 Q22 4 16 8 V27',
  music:
    'M12 22 V8 L26 5 V19 M12 13 L26 10 M12 22 a4 4 0 1 0 -8 2 a4 4 0 1 0 8 -2 M26 19 a4 4 0 1 0 -8 2 a4 4 0 1 0 8 -2',
  sfx: 'M4 12 H10 L17 6 V26 L10 20 H4 Z M22 12 Q26 16 22 20 M25 7 Q34 16 25 25',
  close: 'M7 7 L25 25 M7 25 L25 7',
  heart: 'M16 27 Q-2 14 6 7 Q11 3 16 10 Q22 2 27 8 Q34 15 16 27',
  lock: 'M9 14 V10 A7 7 0 0 1 23 10 V14 M6 14 H26 V28 H6 Z M16 20 V23',
  up: 'M4 17 L16 5 L28 17 H21 V27 H11 V17Z',
  crown: 'M4 9 L11 15 L16 5 L21 15 L28 9 L25 25 H7Z',
  check: 'M4 16 L13 24 L28 7',
  flag: 'M6 28 V5 Q11 2 18 6 Q22 8 27 5 V19 Q22 22 16 19 Q12 17 6 19',
  sale: 'M6 11 L8 28 H24 L26 11 M4 10 H28 M11 9 V5 H21 V9 M13 15 V23 M19 15 V23',
  fast: 'M3 7 L15 16 L3 25 Z M17 7 L29 16 L17 25Z',
}
export function icon(name: keyof typeof paths) {
  const solid = ['play', 'back', 'pause', 'heart', 'up', 'crown', 'fast'].includes(name)
  return (
    '<svg aria-hidden="true" viewBox="0 0 32 32"><path d="' +
    paths[name] +
    '" fill="' +
    (solid ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  )
}
