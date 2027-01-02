import { useId, type ReactNode } from 'react';
import type { BookDrink } from '@/lib/menu';

// Flight's 64-unit drawings. The open contour is both the stroke and the liquid
// clip. Keep the stem, pedestal and handle outside it, as in cocktail-art.json.
type Profile = {
  wall: string;
  lip: [x: number, y: number, rx: number, ry: number];
  level: [surface: number, depth: number];
  stem?: number;
  base?: string;
};

const profiles = {
  rocks: {
    wall: 'M11 18L13 51Q13 56 32 56T51 51L53 18',
    lip: [32, 18, 21, 3.4], level: [29, 7],
  },
  martini: {
    wall: 'M7 16L29 37Q32 39 32 41Q32 39 35 37L57 16',
    lip: [32, 16, 25, 3.4], level: [24.7, 9], stem: 40,
  },
  coupe: {
    wall: 'M8 16C9 28 18 33 27 35Q32 36 32 40Q32 36 37 35C46 33 55 28 56 16',
    lip: [32, 16, 24, 3.4], level: [24.2, 10], stem: 40,
  },
  nick: {
    wall: 'M14 15Q15 35 28 39Q32 40 32 43Q32 40 36 39Q49 35 50 15',
    lip: [32, 15, 18, 3.4], level: [24, 10], stem: 42,
  },
  collins: {
    wall: 'M20.2 16V55Q20.2 59 32 59T43.8 55V16',
    lip: [32, 16, 11.8, 2.6], level: [24.2, 12],
  },
  highball: {
    wall: 'M18.5 16V55Q18.5 59 32 59T45.5 55V16',
    lip: [32, 16, 13.5, 2.6], level: [24.2, 12],
  },
  footed: {
    wall: 'M20.2 16V45Q20.2 49 32 49T43.8 45V16',
    lip: [32, 16, 11.8, 2.6], level: [24.2, 12],
    base: 'M29 49V53L22 56Q15 60 32 60Q49 60 42 56L35 53V49',
  },
  sling: {
    wall: 'M18 16Q24 34 22 43Q21 50 32 50T42 43Q40 34 46 16',
    lip: [32, 16, 14, 2.6], level: [24, 12], stem: 50,
  },
  wine: {
    wall: 'M19 16C16 26 13 40 27 43Q32 44 32 46Q32 44 37 43C51 40 48 26 45 16',
    lip: [32, 16, 13, 2.6], level: [26, 12], stem: 45,
  },
  goblet: {
    wall: 'M15 16C15 27 11 34 18 40Q23 44 32 46Q41 44 46 40C53 34 49 27 49 16',
    lip: [32, 16, 17, 3.4], level: [25, 10], stem: 45,
  },
  flute: {
    wall: 'M24 16L25 36Q26 42 32 44Q38 42 39 36L40 16',
    lip: [32, 16, 8, 2.6], level: [23, 15], stem: 44,
  },
  glencairn: {
    wall: 'M21 16C24 31 7 35 20 47Q24 51 32 51Q40 51 44 47C57 35 40 31 43 16',
    lip: [32, 16, 11, 2.6], level: [35, 11],
    base: 'M24 50L22 56Q32 60 42 56L40 50',
  },
  hurricane: {
    wall: 'M17 19C27 34 11 34 19 46Q23 51 32 51Q41 51 45 46C53 34 37 34 47 19',
    lip: [32, 19, 15, 3.4], level: [27, 10],
    base: 'M32 51V55Q32 57 23 58Q16 61 32 61Q48 61 41 58Q32 57 32 55',
  },
  mug: {
    wall: 'M10 21L12 51Q27 59 42 51L44 21',
    lip: [27, 21, 17, 3.4], level: [30, 9],
    base: 'M43.6 27Q58 22 57 34Q57 44 42.5 44M18 12C22 9 15 7 19 3M26 12C30 9 23 7 27 3',
  },
  mule: {
    wall: 'M10 19Q12 24 9.5 31C5 47 14 55 27.5 55C41 55 50 47 45.5 31Q43 24 45 19',
    lip: [27.5, 19, 17.5, 3.4], level: [28, 10],
    base: 'M44.6 28C62 19 64 44 45.9 45',
  },
  pint: {
    wall: 'M17 16L21 55Q32 60 43 55L47 16',
    lip: [32, 16, 15, 2.6], level: [24, 10],
  },
  pilsner: {
    wall: 'M18.5 16C20 29 26 33 26 51Q32 53 38 51C38 33 44 29 45.5 16',
    lip: [32, 16, 13.5, 2.6], level: [24, 10],
    base: 'M26 51L22 55Q16 59 32 59Q48 59 42 55L38 51',
  },
  fizz: {
    wall: 'M22 16Q23 40 26 55Q32 59 38 55Q41 40 42 16',
    lip: [32, 16, 10, 2.6], level: [23, 14],
  },
  ramos: {
    wall: 'M17 17L20 54Q20 59 32 59T44 54L47 17',
    lip: [32, 17, 15, 3], level: [26, 10],
  },
  soda: {
    wall: 'M18 20Q24 35 25 47Q32 50 39 47Q40 35 46 20',
    lip: [32, 20, 14, 3.4], level: [28, 10],
    base: 'M25 47L23 53Q16 59 32 59T41 53L39 47',
  },
  julep: {
    wall: 'M13 22L18 51Q32 55 46 51L51 22',
    lip: [32, 22, 19, 3.4], level: [31, 8],
    base: 'M18 51L15 55Q32 61 49 55L46 51',
  },
  punch: {
    wall: 'M4 23Q7 48 32 48Q57 48 60 23',
    lip: [32, 23, 28, 3.4], level: [33, 7],
    base: 'M24 47L20 54Q32 58 44 54L40 47',
  },
  drip: {
    wall: 'M14 25C16.5 36 18.7 43.5 28 45.2Q32 46.2 32 50Q32 46.2 36 45.2C45.3 43.5 47.5 36 50 25',
    lip: [32, 25, 18, 2.6], level: [34, 10], stem: 49,
  },
} satisfies Record<string, Profile>;

type Glass = keyof typeof profiles | 'shaker';

type Garnish =
  | 'apple' | 'beans' | 'berries' | 'berryWheel' | 'biscuit' | 'bloodWheel'
  | 'candy' | 'caviar' | 'celery' | 'cherries' | 'cherry' | 'cloves'
  | 'coil' | 'cucumber' | 'cucumberSpear' | 'dill' | 'dust' | 'flower'
  | 'frond' | 'fronds' | 'fruit' | 'ginger' | 'grapefruit' | 'grass'
  | 'halfOrange' | 'ladle' | 'leaf' | 'lemonCloves' | 'lemonPeel' | 'lemonTwist'
  | 'lemonWedge' | 'lemonWheel' | 'limeTwist' | 'limeWedge' | 'limeWheel' | 'lined'
  | 'mint' | 'mist' | 'muddle' | 'olive' | 'orangePeel' | 'orangeTwist'
  | 'orangeWedge' | 'peach' | 'pickle' | 'pineapple' | 'pinned' | 'rosemary'
  | 'sageCherry' | 'sakura' | 'spear' | 'spoon' | 'sunken' | 'swirl';

type Drawing = {
  glass: Glass;
  color: string;
  garnish?: Garnish;
  ice?: 'cube' | 'large' | 'sphere' | 'double';
  fizz?: 'gold' | 'light';
  rim?: 'spice' | 'salt' | 'halfSalt' | 'sugar';
  top?: 'crushed' | 'frozen' | 'cream' | 'foam' | 'froth' | 'scoop';
};

// Visual choices only. The same public icon can represent several different pours.
// Keep the icon alongside the ID so an unrelated record can't inherit its artwork by ID.
const drawings: Record<number, Drawing & { icon: string }> = {
  1: { icon: 'coupe-berry', glass: 'coupe', color: '#de7181', garnish: 'berries', top: 'foam' },
  2: { icon: 'flute-twist', glass: 'flute', color: '#e6c074', garnish: 'lemonTwist', fizz: 'gold' },
  3: { icon: 'vglass-wheel', glass: 'martini', color: '#b5be7d', garnish: 'limeWheel' },
  4: { icon: 'low-plain-peel', glass: 'rocks', color: '#e2a547', garnish: 'lemonPeel' },
  5: { icon: 'nick-beans', glass: 'nick', color: '#703621', garnish: 'beans' },
  6: { icon: 'tall-wedge', glass: 'collins', color: '#e5757e', garnish: 'limeWedge', ice: 'cube', fizz: 'gold' },
  7: { icon: 'low-cubes-cucumber', glass: 'rocks', color: '#a7c578', garnish: 'cucumber', ice: 'cube' },
  8: { icon: 'mug-orange', glass: 'mug', color: '#c8803f', garnish: 'orangeTwist' },
  9: { icon: 'nick-twist', glass: 'nick', color: '#974634', garnish: 'orangeTwist' },
  10: { icon: 'tall-tropical-foot', glass: 'footed', color: '#e78e63', garnish: 'fronds', top: 'crushed' },
  11: { icon: 'coupe-wheel', glass: 'coupe', color: '#e6b662', garnish: 'limeWheel' },
  12: { icon: 'goblet-flamingo', glass: 'goblet', color: '#f0bdac', garnish: 'pinned', top: 'frozen' },
  13: { icon: 'coupe-cherryCaviar', glass: 'coupe', color: '#aac576', garnish: 'caviar' },
  14: { icon: 'coupe-lined', glass: 'coupe', color: '#b9cf90', garnish: 'lined', fizz: 'light' },
  15: { icon: 'coupe-wheel', glass: 'coupe', color: '#e77564', garnish: 'bloodWheel' },
  16: { icon: 'vglass-peel', glass: 'martini', color: '#cf633e', garnish: 'lemonPeel' },
  17: { icon: 'low-cube', glass: 'rocks', color: '#c27a3b', ice: 'large' },
  18: { icon: 'low-cube-plane', glass: 'rocks', color: '#d96643', garnish: 'lemonWheel', ice: 'large' },
  19: { icon: 'exotic-bamboo', glass: 'hurricane', color: '#dc7252', garnish: 'halfOrange', top: 'crushed' },
  20: { icon: 'vglass', glass: 'martini', color: '#e7d593' },
  21: { icon: 'tall-mintWheel', glass: 'collins', color: '#e9d48f', garnish: 'mint', top: 'crushed', fizz: 'light' },
  22: { icon: 'low-cubes-cherries', glass: 'rocks', color: '#b45730', garnish: 'cherry', ice: 'cube' },
  23: { icon: 'tall-leaf', glass: 'collins', color: '#ead3a6', garnish: 'sakura', ice: 'cube', fizz: 'light' },
  24: { icon: 'wine-half', glass: 'wine', color: '#e98458', garnish: 'halfOrange', ice: 'cube', fizz: 'gold' },
  25: { icon: 'coupe', glass: 'coupe', color: '#d5b465' },
  26: { icon: 'low-cube-pineapple', glass: 'rocks', color: '#d9a450', garnish: 'pineapple', ice: 'large' },
  27: { icon: 'coupe-twist', glass: 'coupe', color: '#ad7546', garnish: 'limeTwist' },
  28: { icon: 'low-cubes-peel', glass: 'rocks', color: '#b16433', garnish: 'orangePeel', ice: 'cube' },
  29: { icon: 'coupe', glass: 'coupe', color: '#bb4f57' },
  30: { icon: 'low-cube-spritz', glass: 'rocks', color: '#95394b', garnish: 'mist', ice: 'large' },
  31: { icon: 'low-cubes-peel', glass: 'rocks', color: '#d36972', garnish: 'lemonPeel', ice: 'cube' },
  32: { icon: 'coupe-peel', glass: 'coupe', color: '#b86438', garnish: 'orangePeel' },
  33: { icon: 'tall-flower-foot', glass: 'footed', color: '#d46155', garnish: 'flower' },
  34: { icon: 'nick-cherry', glass: 'nick', color: '#e7cb7d', garnish: 'sunken' },
  35: { icon: 'low-cubes-rosemary', glass: 'rocks', color: '#c76c44', garnish: 'rosemary', ice: 'cube' },
  36: { icon: 'low-cubes-pickle', glass: 'rocks', color: '#c5c883', garnish: 'pickle', ice: 'cube' },
  37: { icon: 'glencairn', glass: 'glencairn', color: '#943f32', garnish: 'orangeTwist' },
  38: { icon: 'nick-twist', glass: 'nick', color: '#e9949d', garnish: 'limeTwist', fizz: 'gold' },
  39: { icon: 'low-cubes-flower', glass: 'rocks', color: '#e6c278', garnish: 'flower', ice: 'cube' },
  40: { icon: 'tall-wedge', glass: 'collins', color: '#e7a18b', garnish: 'limeWedge', ice: 'cube', fizz: 'gold' },
  41: { icon: 'low-cubes-peel', glass: 'rocks', color: '#98452c', garnish: 'lemonPeel', ice: 'cube' },
  42: { icon: 'low-cube-peel', glass: 'rocks', color: '#c67731', garnish: 'orangePeel', ice: 'large' },
  43: { icon: 'goblet-bitters', glass: 'goblet', color: '#ba824c', garnish: 'swirl', top: 'foam' },
  44: { icon: 'tall-sling', glass: 'sling', color: '#e27546', garnish: 'orangePeel', ice: 'cube', fizz: 'gold' },
  45: { icon: 'nick-salt', glass: 'nick', color: '#e6794e', garnish: 'limeTwist', rim: 'spice' },
  46: { icon: 'coupe-cherryLeaf', glass: 'coupe', color: '#99547e', garnish: 'sageCherry' },
  47: { icon: 'low-cubes-candy', glass: 'rocks', color: '#ed829b', garnish: 'candy', ice: 'cube', rim: 'sugar' },
  48: { icon: 'coupe', glass: 'coupe', color: '#f1c27a' },
  49: { icon: 'tall-wedge-pilsner', glass: 'pilsner', color: '#d49b40', garnish: 'lemonWedge', ice: 'cube', fizz: 'gold' },
  50: { icon: 'tall-grass', glass: 'collins', color: '#d6aa54', garnish: 'grass', ice: 'cube', fizz: 'gold' },
  51: { icon: 'low-cube-dill', glass: 'rocks', color: '#dabc77', garnish: 'dill', ice: 'large' },
  52: { icon: 'coupe-peach', glass: 'coupe', color: '#e8aa70', garnish: 'peach' },
  53: { icon: 'tall-celery-pint', glass: 'pint', color: '#b53e32', garnish: 'celery', ice: 'cube' },
  54: { icon: 'low-fizz-mint', glass: 'rocks', color: '#d3d392', garnish: 'mint', ice: 'cube', fizz: 'light' },
  55: { icon: 'mug-mule', glass: 'mule', color: '#d4914e', garnish: 'limeWedge', ice: 'cube', fizz: 'gold' },
  56: { icon: 'coupe-twist', glass: 'coupe', color: '#e1d5ac', garnish: 'lemonTwist' },
  57: { icon: 'tall-salt-highball', glass: 'highball', color: '#974428', garnish: 'limeWedge', ice: 'cube', fizz: 'gold', rim: 'spice' },
  58: { icon: 'wine-cucumber', glass: 'wine', color: '#dbd598', garnish: 'cucumber', ice: 'cube', fizz: 'light' },
  59: { icon: 'coupe-twist', glass: 'coupe', color: '#cf9351', garnish: 'lemonTwist' },
  60: { icon: 'tall-cucumber-highball', glass: 'highball', color: '#b86941', garnish: 'cucumber', ice: 'cube', fizz: 'gold' },
  61: { icon: 'goblet-fruit', glass: 'goblet', color: '#cd864b', garnish: 'fruit', top: 'crushed' },
  62: { icon: 'wine-wedge', glass: 'wine', color: '#b33f34', garnish: 'orangeWedge', ice: 'cube' },
  63: { icon: 'low-fizz-half', glass: 'rocks', color: '#e87139', garnish: 'halfOrange', ice: 'cube', fizz: 'gold' },
  64: { icon: 'wine-twist', glass: 'wine', color: '#b14866', garnish: 'lemonTwist' },
  65: { icon: 'flute-coil', glass: 'flute', color: '#eac076', garnish: 'coil', fizz: 'gold' },
  66: { icon: 'drip', glass: 'drip', color: '#b5cd93', garnish: 'spoon' },
  67: { icon: 'exotic-pina', glass: 'hurricane', color: '#f4d895', garnish: 'frond', top: 'frozen' },
  68: { icon: 'low-lime', glass: 'rocks', color: '#c4cf78', garnish: 'muddle', ice: 'cube' },
  69: { icon: 'coupe-cucumber', glass: 'coupe', color: '#a3bf77', garnish: 'cucumber' },
  70: { icon: 'coupe-frozen', glass: 'coupe', color: '#f1cbb1', garnish: 'limeWheel', top: 'frozen' },
  71: { icon: 'shaker', glass: 'shaker', color: '#e6af90' },
  72: { icon: 'tall-mint', glass: 'collins', color: '#c4ce87', garnish: 'mint', ice: 'cube', fizz: 'light' },
  73: { icon: 'bowl', glass: 'punch', color: '#c7a454', garnish: 'ladle', top: 'crushed' },
  74: { icon: 'coupe-twist', glass: 'coupe', color: '#9b4435', garnish: 'orangeTwist' },
  75: { icon: 'coupe', glass: 'coupe', color: '#d9ac66', fizz: 'gold' },
  76: { icon: 'low-cubes-twist', glass: 'rocks', color: '#c1462d', garnish: 'orangeTwist', ice: 'cube' },
  77: { icon: 'coupe-foam', glass: 'coupe', color: '#e9d595', top: 'foam' },
  78: { icon: 'coupe-twist', glass: 'coupe', color: '#e69579', garnish: 'lemonTwist' },
  79: { icon: 'coupe', glass: 'coupe', color: '#dfce8c' },
  80: { icon: 'coupe-twist', glass: 'coupe', color: '#b36038', garnish: 'orangeTwist' },
  81: { icon: 'tall-froth', glass: 'ramos', color: '#f2d7ac', top: 'froth', fizz: 'light' },
  82: { icon: 'coupe', glass: 'coupe', color: '#a8bf6e' },
  83: { icon: 'coupe', glass: 'coupe', color: '#e9d69a' },
  84: { icon: 'coupe', glass: 'coupe', color: '#ae91be' },
  85: { icon: 'fizzGlass', glass: 'fizz', color: '#ead083', fizz: 'light' },
  86: { icon: 'coupe-wheel', glass: 'coupe', color: '#b6c873', garnish: 'limeWheel' },
  87: { icon: 'tall-club', glass: 'collins', color: '#d2d9c5', garnish: 'limeWedge', ice: 'cube', fizz: 'light' },
  88: { icon: 'coupe-olive', glass: 'coupe', color: '#e5d9b4', garnish: 'olive' },
  89: { icon: 'coupe-twist', glass: 'coupe', color: '#df6380', garnish: 'orangeTwist' },
  90: { icon: 'low-double-clove', glass: 'rocks', color: '#a84a4d', garnish: 'cloves', ice: 'double' },
  91: { icon: 'wine-wheel', glass: 'wine', color: '#d58175', garnish: 'lemonWheel', ice: 'large', fizz: 'gold' },
  92: { icon: 'tall-orchard', glass: 'collins', color: '#c48838', garnish: 'apple', ice: 'cube', fizz: 'gold' },
  93: { icon: 'coupe', glass: 'coupe', color: '#e6a571' },
  94: { icon: 'cup', glass: 'julep', color: '#c68f47', garnish: 'mint', top: 'crushed' },
  95: { icon: 'coupe', glass: 'coupe', color: '#b75034' },
  96: { icon: 'mug-coffee', glass: 'mug', color: '#663423', top: 'cream' },
  97: { icon: 'coupe-cookie', glass: 'coupe', color: '#a05632', garnish: 'biscuit' },
  98: { icon: 'coupe-twist', glass: 'coupe', color: '#af592b', garnish: 'orangeTwist' },
  99: { icon: 'coupe-cherry', glass: 'coupe', color: '#975079', garnish: 'cherry' },
  100: { icon: 'low-plain', glass: 'rocks', color: '#b85d32' },
  101: { icon: 'coupe', glass: 'coupe', color: '#9bb85d' },
  102: { icon: 'coupe', glass: 'coupe', color: '#e3b76c' },
  103: { icon: 'low-cube-three', glass: 'rocks', color: '#9d3d32', garnish: 'cherries', ice: 'large' },
  104: { icon: 'coupe-twist', glass: 'coupe', color: '#9e4839', garnish: 'lemonTwist' },
  105: { icon: 'coupe-twist', glass: 'coupe', color: '#d77850', garnish: 'orangeTwist' },
  106: { icon: 'low-pebble-tiki', glass: 'rocks', color: '#dc9b4d', garnish: 'mint', top: 'crushed' },
  107: { icon: 'low-tiki', glass: 'rocks', color: '#d4a252', garnish: 'muddle', top: 'crushed' },
  108: { icon: 'coupe-wheel', glass: 'coupe', color: '#d6d88b', garnish: 'limeWheel' },
  109: { icon: 'tall-wedge', glass: 'collins', color: '#ef9099', garnish: 'limeWedge', ice: 'cube', fizz: 'gold' },
  110: { icon: 'coupe', glass: 'coupe', color: '#b77342' },
  111: { icon: 'coupe-three', glass: 'coupe', color: '#a34b32', garnish: 'cherries' },
  112: { icon: 'coupe-twist', glass: 'coupe', color: '#d5a044', garnish: 'lemonTwist' },
  113: { icon: 'mug-cloves', glass: 'mug', color: '#c88537', garnish: 'lemonCloves' },
  114: { icon: 'low-sphere-twist', glass: 'rocks', color: '#b9432e', garnish: 'orangeTwist', ice: 'sphere' },
  115: { icon: 'goblet-fizz', glass: 'goblet', color: '#e7be68', fizz: 'gold' },
  116: { icon: 'low-cube-twist', glass: 'rocks', color: '#b64429', garnish: 'orangeTwist', ice: 'large' },
  117: { icon: 'low-sphere-black', glass: 'rocks', color: '#ad673a', garnish: 'dust', ice: 'sphere' },
  118: { icon: 'low-fizz-salted', glass: 'rocks', color: '#ed9983', garnish: 'grapefruit', ice: 'cube', fizz: 'gold', rim: 'salt' },
  119: { icon: 'low-cubes', glass: 'rocks', color: '#d9c56f', ice: 'cube' },
  120: { icon: 'goblet-ice', glass: 'goblet', color: '#ddcf82', ice: 'cube' },
  121: { icon: 'coupe-salted', glass: 'coupe', color: '#d6ce77', garnish: 'limeWedge', rim: 'halfSalt' },
  122: { icon: 'coupe-twist', glass: 'coupe', color: '#bb503b', garnish: 'orangeTwist' },
  123: { icon: 'coupe', glass: 'coupe', color: '#ebd98d' },
  124: { icon: 'coupe-twist', glass: 'coupe', color: '#d5b042', garnish: 'lemonTwist' },
  125: { icon: 'low-cubes-diablo', glass: 'rocks', color: '#b94b68', garnish: 'berryWheel', ice: 'cube' },
  126: { icon: 'low-cubes-ginger', glass: 'rocks', color: '#d9954e', garnish: 'ginger', ice: 'cube' },
  127: { icon: 'low-sphere', glass: 'rocks', color: '#d8bb81', ice: 'sphere' },
  128: { icon: 'coupe-bitters', glass: 'coupe', color: '#d4cd80', garnish: 'swirl', top: 'foam' },
  129: { icon: 'tall-pineapple-highball', glass: 'highball', color: '#e7ba56', garnish: 'spear' },
  130: { icon: 'coupe', glass: 'coupe', color: '#e39d43' },
  131: { icon: 'coupe', glass: 'coupe', color: '#d95767' },
  132: { icon: 'coupe', glass: 'coupe', color: '#c7ac51' },
  133: { icon: 'coupe', glass: 'coupe', color: '#9c4932' },
  134: { icon: 'coupe-cherry', glass: 'coupe', color: '#de8194', garnish: 'cherry' },
  135: { icon: 'coupe-ball', glass: 'coupe', color: '#d7a754', ice: 'sphere', fizz: 'gold' },
  136: { icon: 'tall-maid', glass: 'collins', color: '#d8ae61', garnish: 'cucumberSpear', ice: 'cube' },
  137: { icon: 'low-sphere-twist', glass: 'rocks', color: '#d49b5f', garnish: 'lemonTwist', ice: 'sphere' },
  138: { icon: 'tall-nutmeg-highball', glass: 'highball', color: '#b37363', garnish: 'dust', top: 'foam' },
  139: { icon: 'low-cube', glass: 'rocks', color: '#c18432', ice: 'large' },
  140: { icon: 'coupe-leaf', glass: 'coupe', color: '#d79c5f', garnish: 'leaf' },
  141: { icon: 'exotic-cream', glass: 'soda', color: '#99c995', garnish: 'mint', top: 'scoop' },
  142: { icon: 'low-cube-black', glass: 'rocks', color: '#c59570', garnish: 'dust', ice: 'large' },
};

const glassNames: Record<string, Glass> = {
  'coupe': 'coupe',
  'Champagne flute': 'flute',
  'Martini glass': 'martini',
  'rocks': 'rocks',
  'Nick & Nora': 'nick',
  'Collins glass': 'collins',
  'mug': 'mug',
  'Footed Collins': 'footed',
  'Footed rocks or goblet': 'goblet',
  'Hurricane glass': 'hurricane',
  'wine': 'wine',
  'Footed highball glass': 'footed',
  'Footed Glencairn glass': 'glencairn',
  'Fancy goblet': 'goblet',
  'Sling glass or Collins glass': 'sling',
  'Pilsner': 'pilsner',
  'Pint': 'pint',
  'punch': 'punch',
  'Fizz': 'fizz',
  'Julep': 'julep',
  'highball': 'highball',
};

function drawingFor(drink: BookDrink): Drawing {
  const icon = drink.icon;
  const known = drawings[drink.id];
  if (known && known.icon === icon) return known;

  // Old tickets can lack an icon. Don't guess a signature from an ID alone.
  let glass: Glass = Object.hasOwn(glassNames, drink.glass) ? glassNames[drink.glass] : 'rocks';
  if (drink.glass === 'unspecified') {
    if (icon === 'drip' || /\bdrip\b/i.test(drink.board_name)) glass = 'drip';
    if (icon === 'shaker' || /\bshake(n)?\b/i.test(drink.board_name)) glass = 'shaker';
  }
  return { glass, color: '#cc9251' };
}

const paper = '#421821';
const centered = { transformBox: 'fill-box', transformOrigin: 'center' } as const;

type Piece = [x: number, y: number, size: number, angle: number, round?: boolean];

function icePieces({ glass, ice, garnish }: Drawing): Piece[] {
  if (!ice) return [];
  if (ice === 'double') return [[23.4, 37.8, 14, 0, true], [40.6, 34.5, 14, 0, true]];
  if (ice === 'sphere') return glass === 'coupe' ? [[32, 27.5, 12.8, 0, true]] : [[32, 36, 21, 0, true]];
  switch (glass) {
    case 'rocks':
      if (ice === 'large') return [[32, 36.4, 17.5, -14]];
      if (garnish === 'muddle') return [[40, 35, 12, 15]];
      return [[32, 34.7, 13.5, garnish === 'cherry' ? -10 : -14]];
    case 'wine': return [[31, 30, ice === 'large' ? 13 : 10.5, 16]];
    case 'goblet': return [[32, 30, 13.5, -14]];
    case 'mule': return [[27.5, 34, 13, -14]];
    case 'pilsner': return [[32, 28.5, 9, -18]];
    case 'sling': return [[32, 29, 10, -12]];
    default: return [[32, 29.6, 11.4, -14]];
  }
}

type Point = [number, number, number];

function bubbles(glass: Glass, hasIce: boolean): Point[] {
  switch (glass) {
    case 'flute': return [[30, 28, 1], [34.3, 32, 0.85], [31.6, 37, 1.06]];
    case 'wine': return [[41, 30, 1.1], [39.5, 35, 0.85], [33, 39.6, 1]];
    case 'coupe': return hasIce ? [[17, 25, 1.1], [21, 29, 0.9]] : [[40, 26.8, 1], [33, 30, 1.1], [23, 27.5, 0.8]];
    case 'nick': case 'goblet': return [[39, 28, 1.1], [29, 31.5, 0.94], [34, 35, 1.05]];
    case 'sling': case 'pilsner': return [[29, 37.5, 1], [35, 40.5, 0.85], [31, 45, 1]];
    case 'mule': return [[39, 36, 1.18], [33, 45, 0.94], [24, 48, 1.1]];
    case 'rocks': return [[19, 35, 1.18], [36, 45, 0.94], [25, 48, 1.1]];
    default: return [[37.7, 41.2, 1.18], [29, 44.5, 0.9], [32, 50.2, 1.1]];
  }
}

export function FlightArt({ drink, ink = false }: { drink: BookDrink; ink?: boolean }) {
  const clip = 'flight-' + useId() + 'b';
  const drawing = drawingFor(drink);
  const { glass, garnish, top } = drawing;
  const gold = ink ? '#d9b58d' : '#efcc9f';
  const paint = (color: string) => ink ? paper : color;
  const color = paint(drawing.color);
  const path = (d: string, fill = 'none', stroke = gold, width = 1.8) =>
    <path d={d} stroke={stroke} fill={fill} strokeWidth={width} />;
  const oval = (cx: number, cy: number, rx: number, ry: number, fill = paper, stroke = gold, width = 1.8) =>
    <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} stroke={stroke} strokeWidth={width} />;
  const dot = (x: number, y: number, r: number, fill = gold) => oval(x, y, r, r, fill, 'none');
  const detail = (children: ReactNode) => <g className="garnish" style={centered}>{children}</g>;
  const foot = (y: number) =>
    path(`M32 ${y}V51Q32 55 22 57Q18 58.7 23 59.6Q32 61 41 59.6Q46 58.7 42 57Q32 55 32 51`, paper);

  function fluid({ wall, level: [surface, depth], lip: [x, y] }: Profile) {
    const edge = `M-12 ${surface - depth} Q${2 * x - 32} ${surface + depth} 76 ${surface - depth}`;
    const pieces = icePieces(drawing);
    // Match club-glyph's oversize fill and wash. Both waterlines rotate about
    // the same point so the bit above the liquid stays light throughout a tilt.
    const liquid = (
      <g className="liquid" style={{ transformOrigin: `${x}px ${surface}px`, transformBox: 'view-box' }}>
        {path(edge + 'V80H-12Z', color, ink ? gold : 'none', 1.4)}
      </g>
    );
    const ice = (layer: 'fill' | 'edge' | 'line') => pieces.map(([cx, cy, size, angle, round], i) => {
      const half = size / 2;
      const attrs = {
        fill: ink ? paper : layer === 'edge' ? 'none' : '#fff2d6',
        fillOpacity: ink ? 1 : 0.8,
        stroke: ink ? gold : layer === 'fill' ? 'none' : '#f8dbb1',
        strokeWidth: 1.5,
      };
      return (
        <g key={i} transform={`translate(${cx} ${cy}) rotate(${angle})`}>
          <g className="icebit" style={centered}>
            {round ? <circle r={half} {...attrs} /> :
              <rect x={-half} y={-half} width={size} height={size} rx="2.35" {...attrs} />}
          </g>
        </g>
      );
    });
    const capColor = top === 'scoop' ? '#c5dfad' : top === 'frozen' || top === 'crushed' ? '#ffe7c4' : '#f9dfb6';
    const bubbleColor = !ink && drawing.fizz === 'light' ? '#fff4d7' : gold;
    return (
      <>
        <defs><clipPath id={clip}><path d={wall + 'Z'} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          {top && path(`M0 ${y}H64V${surface + 4}H0Z`, paint(capColor), 'none')}
          {liquid}
          {pieces.length > 0 && (ink ? ice('line') : <>
            {ice('fill')}<g opacity=".56">{liquid}</g>{ice('edge')}
          </>)}
          {drawing.fizz && <g className="bubbles" style={centered}>
            {bubbles(glass, !!drawing.ice).map(([cx, cy, r], i) =>
              <ellipse key={i} cx={cx} cy={cy} rx={r} ry={r} fill={bubbleColor} stroke="none" strokeWidth="1.8" />)}
          </g>}
          {garnish === 'sunken' && detail(oval(32, 34, 4.9, 4.9, paint('#922d40'), gold, 1.45))}
          {garnish === 'muddle' && detail(path('M16 39L29 32A7.6 7.6 0 0 1 16 39Z', paint('#93ac53'), gold, 1.5))}
        </g>
      </>
    );
  }


  function trim({ lip: [x, y, rx] }: Profile) {
    const right = x + rx;
    const lemon = paint('#f8c056'), orange = paint('#ed8b42'), leaf = paint('#89aa63');
    const lime = paint('#9bb46d'), red = paint('#c84954');
    const at = (cx: number, cy: number, shape: ReactNode, turn = 0) =>
      <g transform={`translate(${cx} ${cy}) rotate(${turn})`}>{shape}</g>;
    const disc = (fill: string, cx = right - 3.5, cy = y - 3.5) => oval(cx, cy, 6.9, 7.5, fill, gold, 1.6);
    const slice = (fill: string) => path('M-12.8 3L3.7 -11.2A11.3 11.3 0 0 1 -12.8 3Z', fill, gold, 1.6);
    const spot = ink ? gold : paper;
    const twist = (fill: string) => at(Math.max(x + 2, right - 10), y - 1,
      path('M-9 3C-6 -3 1 -6 7 -6L9 -3Q0 -3 -6 4Z', fill, gold, 1.5));
    const cloves = <>{dot(-3, -2, 0.9, spot)}{dot(0, -4.8, 0.9, spot)}{dot(1, -1, 0.9, spot)}</>;
    const branch = path('M-5 5Q-8 -6 6 -10Q8 2 -5 5Z', leaf, gold, 1.55);
    const cherry = (cx: number, cy: number) => oval(cx, cy, 4.8, 4.8, red, gold, 1.65);
    switch (garnish) {
      case 'lemonWheel': return glass === 'rocks' ? disc(paint('#f2bc56'), 49.45, 13.9) : disc(lemon);
      case 'limeWheel': return glass === 'martini' ? disc(paint('#8fa95a'), 50, 12.7) : disc(lime);
      case 'bloodWheel': return disc(paint('#c74439'));
      case 'pinned': return <>{disc(lime)}{cherry(right - 8, y - 2)}</>;
      case 'berryWheel': return <>{disc(lemon)}{oval(right - 8, y - 2, 4, 4.7, paint('#813d60'), gold, 1.5)}</>;
      case 'cucumber': case 'lined': case 'ginger':
        return at(right - 4, y - 3, <>
          {disc(leaf, 0, 0)}
          {oval(0, 0, 4.5, 5, paint('#d3d68b'), gold, 1.2)}
          {garnish === 'ginger' && path('M-11 0L-7 -5L-2 -1L-6 4Z', lemon, gold, 1.4)}
        </>);
      case 'limeWedge':
        if (glass === 'collins') return path('M31 19L47.5 4.8A11.3 11.3 0 0 1 31 19Z', lime, gold, 1.6);
        return at(right, y, slice(lime));
      case 'grapefruit': return at(right, y, slice(paint('#e77368')));
      case 'orangeWedge': case 'halfOrange': return at(right, y, slice(orange), garnish === 'halfOrange' ? 9 : 0);
      case 'lemonCloves': return at(right, y, <>{slice(lemon)}{cloves}</>);
      case 'lemonWedge': return at(right, y, slice(lemon));
      case 'lemonTwist': return twist(lemon);
      case 'orangeTwist': return twist(orange);
      case 'limeTwist': return twist(lime);
      case 'orangePeel': case 'lemonPeel':
        if (glass === 'rocks' && garnish === 'lemonPeel')
          return path('M15.5 18.6Q21 11.3 31.5 10.6L34 13.6Q25.7 14.2 20 20.6Z', lemon, gold, 1.5);
        return at(x - rx + 4.5, y, path('M0 .6Q5.5 -6.7 16 -7.4L18.5 -4.4Q10.2 -3.8 4.5 2.6Z',
          garnish === 'orangePeel' ? orange : lemon, gold, 1.5));
      case 'cloves': return <>{twist(orange)}{at(right - 10, y - 1, cloves)}</>;
      case 'coil': return path('M32 16C34 9 44 9 44 15S40 21 43 24Q46 27 45 30', 'none', ink ? gold : lemon, 2.35);
      case 'cherry':
        return glass === 'rocks' ? <>{path('M38 14Q39 6.3 46 5', 'none', gold, 1.55)}{cherry(37.8, 15.9)}</> :
          <>{path('M38 12Q39 5 46 3', 'none', gold, 1.55)}{cherry(37.8, 13.9)}</>;
      case 'cherries': return at(x, y - 3, <>
        {path('M-18 0H18', 'none', gold, 1.5)}
        {cherry(-9.6, 0)}{cherry(0, 0)}{cherry(9.6, 0)}
      </>, -12);
      case 'caviar': return <>{cherry(38, 13)}{dot(36, 9, 1.5, spot)}{dot(39, 8, 1.5, spot)}{dot(40, 11, 1.5, spot)}</>;
      case 'sageCherry': return <>{at(42, 13, branch, 26)}{cherry(34, 14)}</>;
      case 'olive': return at(37, 13, <>
        {path('M-13 0H14', 'none', gold, 1.5)}
        {oval(0, 0, 7, 5, leaf, gold, 1.6)}{oval(3, 0, 1.6, 2.3, ink ? gold : red, 'none')}
      </>, -32);
      case 'peach': return <>{at(44, 13, branch, 30)}{disc(paint('#eb925d'), 35, 13)}</>;
      case 'berries': return at(32, 13, <>
        {path('M-19 0H19', 'none', gold, 1.5)}
        {[-5, 5].map(dx => <g key={dx} transform={`translate(${dx} 0)`}>
          {path('M-4 2Q-6 -4 -2.5 -4Q0 -7 2.5 -4Q6 -4 4 2Q0 8 -4 2Z', red, gold, 1.5)}
        </g>)}
      </>, -9);
      case 'fruit': return at(right, y, <>{slice(orange)}{cherry(-10, -2)}</>);
      case 'biscuit': return at(52, 48, <>
        {path('M-7 -4H8V5H-7Z', paint('#de9d55'), gold, 1.5)}
        {dot(-4, 0, 0.85, spot)}{dot(0, 0, 0.85, spot)}{dot(4, 0, 0.85, spot)}
      </>, -25);
      case 'candy': return at(41, 13, <>
        {path('M-5 -3C-10 -8 -5 -12 -2 -8Q0 -8 2 -8C5 -12 10 -8 5 -3C10 4 4 6 0 6S-10 4 -5 -3Z', red, gold, 1.45)}
        {dot(-2, 0, 0.9, spot)}{dot(2, 0, 0.9, spot)}
      </>, 16);
      case 'flower': return at(right - 5, y - 3, <>
        {path('M-2.5 -3C-5 -12 5 -12 2.5 -3C10 -8 13 2 4 2C10 9 0 12 0 4C-3 13 -11 7 -5 2C-14 3 -10 -7 -2.5 -3Z',
          paint(glass === 'rocks' ? '#e77e91' : '#ad6ca6'), gold, 1.5)}
        {dot(0, 0, 1.85)}
      </>, 14);
      case 'mint': return at(right - 6, y + 1, path(
        'M0 1Q-9 1 -10 -8Q-5 -9 -2 -5Q-3 -10 0 -15Q4 -10 2 -5Q5 -9 10 -9Q9 0 0 1Z', leaf, gold, 1.55), 16);
      case 'leaf': case 'sakura': return at(right - 7, y - 4, <>{branch}{path('M-7 8L1 -3', 'none', gold, 1.35)}</>);
      case 'rosemary': case 'dill': return at(39, 19, <>
        {path('M0 0V-17M0 -4L-5 -11M0 -10L-4 -15M0 -5L5 -11M0 -11L4 -16', 'none', ink ? gold : leaf, 2)}
        {garnish === 'dill' && path('M0 -6L-7 -8M0 -7L7 -10', 'none', gold, 1.25)}
      </>, 28);
      case 'grass': return path('M34 18Q34 10 30 3M38 17L44 4M36 17L37 2', 'none', ink ? gold : lime, 1.85);
      case 'celery': return at(37, 19, path('M-2 0L-4 -10L-8 -14L-4 -13L-1 -17L1 -13L5 -16L3 -9L2 0Z', leaf, gold, 1.55), 20);
      case 'pickle': return at(42, 14, <>
        {path('M-4 7Q-9 -1 -6 -10Q-2 -15 2 -11Q1 -4 5 3Q4 11 -4 7Z', leaf, gold, 1.55)}
        {dot(-2, -6, 1)}{dot(1, 2, 1)}
      </>, 35);
      case 'fronds': return at(36, 18, path('M0 0Q-7 -6 -9 -13L-3 -8L0 -16L3 -8L10 -14Q8 -4 0 0Z', leaf, gold, 1.5), 20);
      case 'frond': return path('M36 21Q36 8 49 3Q46 16 36 21Z', leaf, gold, 1.5);
      case 'spear': case 'cucumberSpear': return at(37, 18, path('M-3 0V-15H4L2 0Z', garnish === 'spear' ? lemon : leaf, gold, 1.55), 25);
      case 'pineapple': return <>{path('M31 20L53 6', 'none', gold, 1.5)}{path('M32 18L42 5L49 14Z', lemon, gold, 1.6)}</>;
      case 'apple': return path('M30 18Q23 12 25 5Q31 6 34 10L35 3Q41 5 39 11L46 7Q47 15 34 18Z', red, gold, 1.6);
      case 'mist': return <>{dot(22, 10, 1)}{dot(28, 5, 1)}{dot(31, 10, 1.15)}{dot(36, 7, 1)}{dot(41, 4, 0.9)}</>;
      case 'dust': {
        const fleck = top === 'foam' ? spot : ink ? gold : '#db9360';
        return at(x, y, <>
          {dot(-7, 0, 1, fleck)}{dot(-3, -1.2, 0.9, fleck)}{dot(1, 0.5, 1, fleck)}
          {dot(5, -1, 0.9, fleck)}{dot(8, 1, 1, fleck)}
        </>);
      }
      case 'swirl': return path('M21 16Q24 12 29 16T38 16Q40 14 43 15', 'none', ink ? gold : '#ae4831', 1.75);
      case 'spoon': return <>
        {path('M32 2C31 5 29 6 29 8A3 3 0 0 0 35 8C35 6 33 5 32 2Z', color, gold, 1.5)}
        {path('M27 24V15H37V24Z', paint('#fff2d6'), gold, 1.5)}
        {path('M8 24H46L57 22.4Q61 22 61 24T57 25.6L46 24', gold)}
      </>;
      case 'ladle': return path('M40 25L51 5Q58 1 55 8');
      case 'beans': case 'sunken': case 'muddle': case undefined: return null;
    }
  }


  function espresso(wall: string) {
    return <>
      {foot(42)}
      {path(wall, color)}
      {path('M14 15Q14.3 20 16 24Q32 30 48 24Q49.7 20 50 15Z', paint('#e0ad77'), gold, 1.5)}
      {oval(32, 15, 18, 6.55, paint('#ffe1af'))}
      {detail([[22.9, 15.3, -27], [32, 13.8, 3], [41.1, 15.3, 27]].map(([x, y, r]) =>
        <g key={x} transform={`translate(${x} ${y}) rotate(${r})`}>
          {oval(0, 0, 3.55, 2.48, ink ? gold : paper, 'none')}
          {path('M-2.2 .3Q-1-.5 0 0T2.2-.3', 'none', ink ? paper : gold, 0.82)}
        </g>))}
    </>;
  }

  function crown(x: number, y: number, rx: number) {
    if (top === 'froth') return path('M17 17Q15 12 19 10Q20 6 25 7Q29 2 35 6Q42 4 43 10Q49 10 47 17Q32 23 17 17Z', paint('#ffe8c6'));
    if (top === 'scoop') return path('M18 20Q18 14 23 14Q27 5 34 12Q42 10 46 20Q32 26 18 20Z', paint('#c5dfad'));
    if (top === 'cream') return path('M10 21Q10 15 19 17Q26 11 33 16Q44 14 44 21Q27 27 10 21Z', paint('#ffe8c6'));
    if (top !== 'crushed' && top !== 'frozen') return null;
    const w = rx * 0.85;
    const d = top === 'frozen'
      ? `M${-w} 1Q${-w * 0.7} -6 -4 -6Q2 -12 ${w} 1Q0 5 ${-w} 1Z`
      : `M${-w} 1L${-w * 0.65} -5L-4 -4L0 -9L5 -5L${w * 0.75} -4L${w} 1Q0 5 ${-w} 1Z`;
    return <g transform={`translate(${x} ${y})`}>
      <g className="icebit" style={centered}>{path(d, paint('#ffe7c4'), gold, 1.5)}</g>
    </g>;
  }

  function serve(profile: Profile) {
    const { wall, lip: [x, y, rx, ry], stem, base } = profile;
    if (garnish === 'beans') return espresso(wall);
    const support = stem ? foot(stem) : base ? path(base) : null;
    const back = oval(x, y, rx, ry);
    const garnishArt = trim(profile);
    const cap = crown(x, y, rx);
    const foam = top === 'foam';
    if (glass === 'coupe' && !garnishArt && !cap && !foam) {
      return <>{support}{fluid(profile)}{path(wall)}{back}</>;
    }

    // The front arc passes over the garnish. Mask only the portion inside
    // the glass, then lay the moving contents under the final outline.
    const left = x - rx, right = x + rx;
    const front = `M${left} ${y}A${rx} ${ry} 0 0 0 ${right} ${y}`;
    const cover = glass === 'rocks' ? 'L52 26H12Z' :
      glass === 'martini' ? 'L48 24H16Z' :
      glass === 'collins' ? 'V23H20Z' : `V${y + 8}H${left}Z`;
    const rim = drawing.rim;
    const rimColor = ink ? gold : rim === 'spice' ? '#e48a53' : rim === 'sugar' ? '#fa99ab' : '#fff0d3';
    return <>
      {support}
      {!foam && back}
      {!foam && cap}
      {!foam && garnishArt && detail(garnishArt)}
      {!foam && path(front + cover, paper, 'none')}
      {fluid(profile)}
      {path(wall)}
      {foam ? <>
        {oval(x, y, rx, 5.4, paint('#ffe5bf'))}
        {garnishArt && detail(garnishArt)}
      </> : path(front)}
      {rim && <path d={rim === 'halfSalt' ? `M${left} ${y}Q${left} ${y + ry} ${x} ${y + ry}` : front}
        stroke={rimColor} strokeWidth="2.5" strokeDasharray="0.35 3.2" />}
    </>;
  }

  // The shaken variation has a method icon and no specified serving glass.
  return (
    <svg aria-hidden="true" className="cut" viewBox="0 0 64 64" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="glass" style={{ transformOrigin: '32px 54px' }}>
        {glass === 'shaker' ? <>
          {path('M17.8 26L23 56.4C23.8 59.8 40.2 59.8 41 56.4L46.2 26Z', color)}
          {path('M25.3 12.4L24.6 6Q32 3.4 39.4 6L38.7 12.4Q32 14.6 25.3 12.4C19 15 16.8 19 16.6 25.5C20 28.8 44 28.8 47.4 25.5C47.2 19 45 15 38.7 12.4', paper)}
          {path('M17 21.5Q32 25.4 47 21.5M23.2 32.2L26 48.2', 'none', gold, 1.5)}
        </> : serve(profiles[glass])}
      </g>
    </svg>
  );
}
