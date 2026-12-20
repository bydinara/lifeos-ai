/* LIFEOS AI — 12 Visual Theme Collections, Fonts, Banners & Card Styles */
window.LifeOS = window.LifeOS || {};

window.LifeOS.THEMES = [
  // ================= FOR GIRL (6 Collections) =================
  {
    id: 'pink-scrapbook',
    world: 'girl',
    name: 'Pink Scrapbook',
    tagline: 'Pastel pink, cream paper, bows & teddy bears',
    emoji: '🧸',
    swatch: ['#fff4f7', '#f48fb1', '#b8a2f2', '#9ed8c3'],
    bannerStyle: 'linear-gradient(135deg, #ffd6e6 0%, #fcebf4 38%, #e4dbfd 72%, #d8f2eb 100%)',
    defaultStickers: [
      { type: 'teddy', x: 10, y: 24, size: 70, rot: -8 },
      { type: 'bow', x: 84, y: 20, size: 58, rot: 12 },
      { type: 'daisy', x: 25, y: 66, size: 48, rot: 6 },
      { type: 'heart', x: 70, y: 62, size: 44, rot: -10 },
      { type: 'sparkle', x: 52, y: 18, size: 42, rot: 4 }
    ]
  },
  {
    id: 'lavender-dream',
    world: 'girl',
    name: 'Lavender Dream',
    tagline: 'Lilac clouds, periwinkle, stars & soft glow',
    emoji: '💜',
    swatch: ['#f6f2ff', '#a78bfa', '#93c5fd', '#fbcfe8'],
    bannerStyle: 'linear-gradient(135deg, #e7dcff 0%, #f3ecff 40%, #dbeafe 78%, #fce7f3 100%)',
    defaultStickers: [
      { type: 'cloud', x: 14, y: 28, size: 74, rot: -4 },
      { type: 'moon', x: 82, y: 24, size: 58, rot: 10 },
      { type: 'sparkle', x: 46, y: 20, size: 44, rot: -6 },
      { type: 'butterfly', x: 68, y: 62, size: 52, rot: 8 },
      { type: 'heart', x: 30, y: 66, size: 42, rot: -12 }
    ]
  },
  {
    id: 'coquette',
    world: 'girl',
    name: 'Coquette',
    tagline: 'Ballet rose, pearl cream & vintage wine ribbons',
    emoji: '🎀',
    swatch: ['#fff8f6', '#e8a0b4', '#9e4762', '#f3dfd8'],
    bannerStyle: 'linear-gradient(135deg, #f9e2e9 0%, #fff7f3 48%, #f1d4dc 100%)',
    defaultStickers: [
      { type: 'bow', x: 12, y: 26, size: 66, rot: -10 },
      { type: 'heart', x: 84, y: 26, size: 50, rot: 12 },
      { type: 'milk', x: 26, y: 60, size: 52, rot: 5 },
      { type: 'sparkle', x: 54, y: 18, size: 40, rot: 0 },
      { type: 'daisy', x: 74, y: 64, size: 48, rot: -6 }
    ]
  },
  {
    id: 'vintage-diary',
    world: 'girl',
    name: 'Vintage Diary',
    tagline: 'Warm parchment, dried rose, sage & sepia ink',
    emoji: '📜',
    swatch: ['#faf3e8', '#c88d84', '#7f9b86', '#9b7157'],
    bannerStyle: 'linear-gradient(135deg, #f0dfc8 0%, #f8f0e2 50%, #dce6d8 100%)',
    defaultStickers: [
      { type: 'diary', x: 12, y: 28, size: 66, rot: -7 },
      { type: 'coffee', x: 83, y: 28, size: 58, rot: 9 },
      { type: 'daisy', x: 30, y: 66, size: 48, rot: -4 },
      { type: 'washiStrip', x: 50, y: 16, size: 78, rot: 3 },
      { type: 'butterfly', x: 70, y: 62, size: 50, rot: -8 }
    ]
  },
  {
    id: 'soft-academia',
    world: 'girl',
    name: 'Soft Academia',
    tagline: 'Oatmeal linen, dusty cocoa, sage & study notes',
    emoji: '☕',
    swatch: ['#f6f2eb', '#8d735b', '#7fa088', '#dfa9a9'],
    bannerStyle: 'linear-gradient(135deg, #ebe2d3 0%, #f7f3ec 45%, #dbe5dc 100%)',
    defaultStickers: [
      { type: 'coffee', x: 12, y: 26, size: 62, rot: -6 },
      { type: 'diary', x: 82, y: 24, size: 62, rot: 8 },
      { type: 'sparkle', x: 46, y: 22, size: 40, rot: 6 },
      { type: 'cloud', x: 28, y: 66, size: 60, rot: -3 },
      { type: 'bow', x: 70, y: 64, size: 48, rot: 10 }
    ]
  },
  {
    id: 'kawaii-garden',
    world: 'girl',
    name: 'Kawaii Garden',
    tagline: 'Pastel mint, butter cream, peach & daisies',
    emoji: '🌼',
    swatch: ['#f2fbf6', '#6ec49c', '#ffb696', '#ffe38e'],
    bannerStyle: 'linear-gradient(135deg, #d7f5e5 0%, #fff6d6 48%, #ffe1d6 100%)',
    defaultStickers: [
      { type: 'daisy', x: 12, y: 26, size: 64, rot: -8 },
      { type: 'butterfly', x: 82, y: 22, size: 58, rot: 10 },
      { type: 'teddy', x: 28, y: 60, size: 56, rot: 5 },
      { type: 'cloud', x: 56, y: 18, size: 66, rot: 0 },
      { type: 'milk', x: 74, y: 64, size: 48, rot: -9 }
    ]
  },

  // ================= FOR BOY (6 Collections) =================
  {
    id: 'midnight',
    world: 'boy',
    name: 'Midnight',
    tagline: 'Deep navy, slate charcoal, silver & night blue',
    emoji: '🌙',
    swatch: ['#0d1424', '#1d2b44', '#6898d8', '#9eb0c9'],
    bannerStyle: 'linear-gradient(135deg, #0b1220 0%, #16243d 48%, #1e334f 100%)',
    defaultStickers: [
      { type: 'planet', x: 12, y: 24, size: 70, rot: -10 },
      { type: 'mountain', x: 80, y: 30, size: 74, rot: 4 },
      { type: 'compass', x: 28, y: 64, size: 48, rot: -6 },
      { type: 'cube', x: 54, y: 18, size: 44, rot: 8 },
      { type: 'moonBoy', x: 70, y: 60, size: 48, rot: 6 }
    ]
  },
  {
    id: 'forest',
    world: 'boy',
    name: 'Forest',
    tagline: 'Deep pine, mossy charcoal, sage & mountain fog',
    emoji: '🌲',
    swatch: ['#101916', '#1e352b', '#4f8a6e', '#a9b8ad'],
    bannerStyle: 'linear-gradient(135deg, #0f1b16 0%, #1b3328 50%, #274436 100%)',
    defaultStickers: [
      { type: 'mountain', x: 12, y: 26, size: 74, rot: -4 },
      { type: 'pine', x: 84, y: 24, size: 62, rot: 6 },
      { type: 'compass', x: 30, y: 64, size: 50, rot: 10 },
      { type: 'cube', x: 55, y: 20, size: 40, rot: -6 },
      { type: 'headphones', x: 70, y: 60, size: 48, rot: -8 }
    ]
  },
  {
    id: 'minimal-tech',
    world: 'boy',
    name: 'Minimal Tech',
    tagline: 'Obsidian grid, graphite & crisp electric cyan',
    emoji: '💻',
    swatch: ['#0f1115', '#1d222b', '#4cb8c4', '#b4bcc9'],
    bannerStyle: 'linear-gradient(135deg, #0e1015 0%, #1a212c 55%, #163038 100%)',
    defaultStickers: [
      { type: 'code', x: 12, y: 26, size: 62, rot: -6 },
      { type: 'controller', x: 82, y: 24, size: 66, rot: 8 },
      { type: 'cube', x: 28, y: 64, size: 46, rot: 12 },
      { type: 'headphones', x: 54, y: 18, size: 46, rot: -4 },
      { type: 'car', x: 70, y: 64, size: 62, rot: -3 }
    ]
  },
  {
    id: 'space-explorer',
    world: 'boy',
    name: 'Space Explorer',
    tagline: 'Cosmic indigo, void black & muted starlight gold',
    emoji: '🪐',
    swatch: ['#0c0e1c', '#20264a', '#d8a657', '#7fa1e8'],
    bannerStyle: 'linear-gradient(135deg, #090b16 0%, #191d3a 50%, #262344 100%)',
    defaultStickers: [
      { type: 'planet', x: 12, y: 24, size: 74, rot: -8 },
      { type: 'rocket', x: 82, y: 22, size: 64, rot: 12 },
      { type: 'moonBoy', x: 28, y: 62, size: 46, rot: -5 },
      { type: 'cube', x: 54, y: 18, size: 42, rot: 6 },
      { type: 'compass', x: 70, y: 64, size: 48, rot: 8 }
    ]
  },
  {
    id: 'urban-dark',
    world: 'boy',
    name: 'Urban Dark',
    tagline: 'Asphalt black, dark burgundy, concrete & steel',
    emoji: '🏎️',
    swatch: ['#141315', '#4b1f29', '#a64d5e', '#9ea3ad'],
    bannerStyle: 'linear-gradient(135deg, #121013 0%, #2a181e 52%, #24262d 100%)',
    defaultStickers: [
      { type: 'car', x: 12, y: 28, size: 78, rot: -4 },
      { type: 'ball', x: 84, y: 24, size: 54, rot: 10 },
      { type: 'headphones', x: 30, y: 62, size: 48, rot: -8 },
      { type: 'code', x: 54, y: 20, size: 46, rot: 4 },
      { type: 'chess', x: 72, y: 62, size: 52, rot: -6 }
    ]
  },
  {
    id: 'vintage-academia',
    world: 'boy',
    name: 'Vintage Academia',
    tagline: 'Dark espresso, leather burgundy & antique brass',
    emoji: '♟️',
    swatch: ['#171311', '#3b2420', '#c49b57', '#a69a8d'],
    bannerStyle: 'linear-gradient(135deg, #171210 0%, #2d1f1b 48%, #222923 100%)',
    defaultStickers: [
      { type: 'chess', x: 12, y: 24, size: 64, rot: -6 },
      { type: 'compass', x: 82, y: 24, size: 60, rot: 10 },
      { type: 'mountain', x: 28, y: 62, size: 66, rot: 4 },
      { type: 'cube', x: 54, y: 18, size: 42, rot: -4 },
      { type: 'pine', x: 70, y: 64, size: 52, rot: 6 }
    ]
  }
];

window.LifeOS.BANNER_PRESETS = {
  girl: [
    { id: 'collection', label: 'Collection Default', css: '' },
    { id: 'sunset-pastel', label: 'Peach Cloud', css: 'linear-gradient(135deg, #ffd4cf 0%, #fff0df 50%, #f5d8f0 100%)' },
    { id: 'dreamy-sky', label: 'Cotton Sky', css: 'linear-gradient(135deg, #d6ecff 0%, #eef4ff 48%, #f8dcf0 100%)' },
    { id: 'meadow-mint', label: 'Matcha Cream', css: 'linear-gradient(135deg, #d5f0e2 0%, #f7f4e8 50%, #ffe6ed 100%)' },
    { id: 'vintage-paper', label: 'Kraft Diary', css: 'linear-gradient(135deg, #e7d5be 0%, #f5ece0 50%, #ebd1d1 100%)' }
  ],
  boy: [
    { id: 'collection', label: 'Collection Default', css: '' },
    { id: 'carbon-slate', label: 'Carbon Slate', css: 'linear-gradient(135deg, #101318 0%, #1f2733 50%, #2c3543 100%)' },
    { id: 'deep-alpine', label: 'Alpine Pine', css: 'linear-gradient(135deg, #0d1814 0%, #1d362c 52%, #192633 100%)' },
    { id: 'burgundy-night', label: 'Burgundy Noir', css: 'linear-gradient(135deg, #130f12 0%, #3a1a24 52%, #1d222b 100%)' },
    { id: 'cosmos-gold', label: 'Deep Orbit', css: 'linear-gradient(135deg, #090b17 0%, #181d3b 55%, #30281d 100%)' }
  ]
};

window.LifeOS.getTheme = function (themeId) {
  return window.LifeOS.THEMES.find((t) => t.id === themeId) || window.LifeOS.THEMES[0];
};

window.LifeOS.getThemesByWorld = function (world) {
  return window.LifeOS.THEMES.filter((t) => t.world === world);
};
