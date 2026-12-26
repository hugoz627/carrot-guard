import type { Species, TowerKind } from '../types'
type Stats = {
  name: string
  note: string
  color: string
  cost: number[]
  range: number[]
  power: number[]
  delay: number[]
}
export const towers: Record<TowerKind, Stats> = {
  bottle: {
    name: '瓶子炮',
    note: '价格低，满级后快速连射。',
    color: '#42c899',
    cost: [80, 100, 140],
    range: [2.2, 2.5, 2.85],
    power: [11, 17, 23],
    delay: [0.4, 0.29, 0.18],
  },
  slime: {
    name: '粘液减速塔',
    note: '集中攻击一个目标，持续减速。',
    color: '#86c436',
    cost: [90, 105, 145],
    range: [2.55, 2.85, 3.1],
    power: [20, 36, 67],
    delay: [0.68, 0.59, 0.52],
  },
  fan: {
    name: '回旋风扇塔',
    note: '飞叶穿透前方整列怪物和道具。',
    color: '#28b7b2',
    cost: [120, 150, 200],
    range: [2.7, 3, 3.4],
    power: [18, 32, 60],
    delay: [0.8, 0.7, 0.58],
  },
  sunflower: {
    name: '太阳花塔',
    note: '发出环形热浪，同时清理周围道具。',
    color: '#ff9837',
    cost: [150, 175, 235],
    range: [1.65, 1.95, 2.3],
    power: [20, 35, 57],
    delay: [0.84, 0.73, 0.62],
  },
  snowflake: {
    name: '雪花冰星塔',
    note: '冰霜冲击群体减速，满级短暂冰冻。',
    color: '#32b8f1',
    cost: [125, 155, 190],
    range: [1.8, 2.15, 2.5],
    power: [11, 19, 33],
    delay: [1.15, 1, 0.9],
  },
  star: {
    name: '星星溅射塔',
    note: '落点爆炸，波及附近怪物和道具。',
    color: '#ffba24',
    cost: [140, 180, 220],
    range: [2.45, 2.75, 3.1],
    power: [29, 54, 91],
    delay: [0.95, 0.81, 0.7],
  },
  rocket: {
    name: '火箭导弹塔',
    note: '超远程重击，沿途尾焰灼伤敌人。',
    color: '#f76b53',
    cost: [200, 240, 310],
    range: [4, 4.65, 5.45],
    power: [83, 165, 300],
    delay: [1.6, 1.45, 1.25],
  },
}
export const towerKinds = Object.keys(towers) as TowerKind[]
export const enemies: Record<
  Species,
  { name: string; hp: number; speed: number; coins: number; color: string; note: string; armor: number }
> = {
  bud: {
    name: '豆豆怪',
    hp: 49,
    speed: 1,
    coins: 9,
    color: '#ac79ed',
    note: '成群结队，爱吃新鲜蔬菜。',
    armor: 0,
  },
  runner: {
    name: '疾风耳',
    hp: 36,
    speed: 1.82,
    coins: 9,
    color: '#ff9186',
    note: '跑得很快，冰霜能拖住它。',
    armor: 0,
  },
  tank: {
    name: '铁甲蜗',
    hp: 142,
    speed: 0.74,
    coins: 17,
    color: '#78a3be',
    note: '硬壳抵消部分伤害，适合重击。',
    armor: 7,
  },
  split: {
    name: '果冻双子',
    hp: 85,
    speed: 1.04,
    coins: 12,
    color: '#5bdab6',
    note: '被击倒后分裂出两只小果冻。',
    armor: 0,
  },
  tiny: {
    name: '小果冻',
    hp: 21,
    speed: 1.42,
    coins: 3,
    color: '#8be6bc',
    note: '个头小，移动灵活。',
    armor: 0,
  },
  elite: {
    name: '尖角骑士',
    hp: 250,
    speed: 1.18,
    coins: 24,
    color: '#fe9a53',
    note: '又快又结实，靠近会咬掉两颗心。',
    armor: 4,
  },
  boss: {
    name: '王冠巨兽',
    hp: 1550,
    speed: 0.65,
    coins: 130,
    color: '#b06ae1',
    note: '体型庞大，一口咬掉十颗心。',
    armor: 8,
  },
}
