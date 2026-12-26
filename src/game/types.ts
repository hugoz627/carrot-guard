export type Point = { x: number; y: number }
export type Cell = [number, number]
export type TowerKind = 'bottle' | 'slime' | 'fan' | 'sunflower' | 'snowflake' | 'star' | 'rocket'
export type Species = 'bud' | 'runner' | 'tank' | 'split' | 'elite' | 'boss' | 'tiny'
export type PropKind = 'mushroom' | 'pumpkin' | 'log' | 'tree' | 'crystal' | 'snowman' | 'chest' | 'pine'
export type Theme = 'garden' | 'frost'
export type PropSpec = Point & { w: number; h: number; kind: PropKind; hiddenTower?: TowerKind }
export type Wave = { group: Species[]; gap: number; power: number }
export type Level = {
  id: string
  name: string
  theme: Theme
  coins: number
  routes: Cell[][]
  props: PropSpec[]
  waves: Wave[]
  hint: string
}
export type Tower = Point & { kind: TowerKind; level: number; cooldown: number; angle: number }
export type Target = Point & { id: number; hp: number; maxHp: number; flash: number }
export type Prop = Target & PropSpec
export type Enemy = Target & {
  species: Species
  route: number
  distance: number
  slow: number
  freeze: number
  speed: number
}
export type Cue =
  | 'build'
  | 'upgrade'
  | 'sell'
  | 'shoot'
  | 'ice'
  | 'boom'
  | 'kill'
  | 'bite'
  | 'break'
  | 'discover'
  | 'win'
  | 'lose'
  | 'boss'
  | 'pop'
export type GameEvent = Point & {
  cue: Cue
  text?: string
  source?: Point
  tower?: TowerKind
  radius?: number
}
export type Medal = { gold: boolean; clear: boolean }
