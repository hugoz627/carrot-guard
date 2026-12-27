import { paths, solidIcon, type Icon } from '../game/render/icons'

export function icon(name: Icon) {
  const solid = solidIcon(name)
  return (
    '<svg aria-hidden="true" viewBox="0 0 32 32"><path d="' +
    paths[name] +
    '" fill="' +
    (solid ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  )
}
