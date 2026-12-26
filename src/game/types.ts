export type Point = { x: number; y: number }
export type Cell = [number, number]
export type TowerKind =
  | 'bottle'
  | 'slime'
  | 'fan'
  | 'sunflower'
  | 'snowflake'
  | 'star'
  | 'rocket'
  | 'lightning'
  | 'poison'
  | 'anchor'
  | 'magnet'
export type Species =
  | 'bud'
  | 'runner'
  | 'tank'
  | 'split'
  | 'elite'
  | 'boss'
  | 'tiny'
  | 'shield'
  | 'healer'
  | 'ghost'
  | 'treasure'
  | 'starfish'
export type PropKind =
  | 'mushroom'
  | 'pumpkin'
  | 'log'
  | 'tree'
  | 'crystal'
  | 'snowman'
  | 'chest'
  | 'pine'
  | 'mystery'
  | 'palm'
  | 'parasol'
  | 'coral'
  | 'driftwood'
  | 'shellStar'
  | 'wreck'
  | 'gemcap'
  | 'hat'
  | 'dial'
  | 'ore'
  | 'meteor'
export type Theme = 'garden' | 'frost' | 'bay' | 'cosmos'
export type Outfit = 'scarf' | 'straw' | 'wool' | 'captain' | 'crown'
export type Tile = 'hill' | 'ice' | 'shoal'
export type Portal = [Cell, Cell]
export type PropSpec = Point & { w: number; h: number; kind: PropKind; hiddenTower?: TowerKind }
export type Wave = { group: Species[]; gap: number; power: number }
export type Level = {
  id: string
  name: string
  theme: Theme
  coins: number
  availableTowers: TowerKind[]
  tiles?: Partial<Record<Tile, Cell[]>>
  portals?: Portal[]
  routes: Cell[][]
  props: PropSpec[]
  waves: Wave[]
  hint: string
}
export type Tower = Point & {
  kind: TowerKind
  level: number
  cooldown: number
  angle: number
  stun: number
  chill: number
}
export type Target = Point & { id: number; hp: number; maxHp: number; flash: number }
export type Prop = Target & PropSpec
export type Enemy = Target & {
  species: Species
  summoned: boolean
  route: number
  distance: number
  shield: number
  ability: number
  hidden: boolean
  reveal: number
  poison: number
  venom: number
  poisonTick: number
  drag: number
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
  | 'burst'
  | 'heal'
  | 'rain'
  | 'drain'
  | 'warning'
  | 'cast'
  | 'warp'
export type GameEvent = Point & {
  cue: Cue
  text?: string
  source?: Point
  tower?: TowerKind
  radius?: number
}
export type Medal = { gold: boolean; clear: boolean }
