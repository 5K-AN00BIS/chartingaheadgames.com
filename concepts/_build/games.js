// Every game on the site is one entry here, plus its art module in games/.
// Adding a game means adding an entry and its art, then rebuilding. The trail, the game's card and its page all come from this.
// Every sentence here is shown on the site, so each one must be true and checked by Ryan before it goes live.
module.exports = [
  {
    slug: 'emberstead',
    name: 'Emberstead',
    art: './games/emberstead-art',
    // On the home page's trail
    tag: 'Our first game · Android',
    line: 'A cozy survival camp builder. Keep the fire alive in a frozen valley.',
    status: 'Coming soon to Google Play',
    // The game's own page. Its words come from the live home page's Emberstead card, unchanged.
    body: 'live-card',
    title: 'Emberstead · Charting Ahead Games',
    description: 'Emberstead is a cozy survival camp builder for Android, coming soon to Google Play.',
    fireLabel: 'Stoke the furnace',
    theme: '#1c1738',
    palette: { band: '#221b45', ink: '#eef2fb', accent: '#ffc94a', shade: '#f0641e', light: '#eef2fb', lightInk: '#221b45' },
    plate: 'emberstead-feature-1024x500.jpg',
    // the same picture at twice the size, for sharper screens: feature.jpg enlarged 2x with Topaz Image Upscale (High Fidelity V3), 2026-11-07
    plate2x: 'games/emberstead/feature-2x.jpg',
    // Store screenshots with the captions and descriptions Ryan approved for the Play listing (2026-11-03)
    shots: [
      ['03-blizzard.png', 'Brave the blizzards', 'A blizzard hazes the camp at dusk as workers carry logs, and a banner warns that the furnace now burns twice as fast.'],
      ['04-night-camp.png', 'Keep the fire alive', 'Nightfall in a snowy camp: the furnace glows orange while workers haul wood and stone past lamp posts and pines.'],
      ['05-developed-camp.png', 'Hire workers, grow your camp', 'A busy winter camp by day: a stone furnace, a market stall, cabins and workers carrying wood, fish and stone.'],
      ['06-lake.png', 'Fish the frozen lake', 'The frozen lake with fishing holes and wooden docks, where a fisher works and the leader hauls a stack of fish.'],
    ],
  },
  {
    slug: 'leviathan-keeper',
    name: 'Leviathan Keeper',
    art: './games/leviathan-keeper-art',
    tag: 'In development',
    line: 'Climb and care for leviathans, huge living creatures. Heal one and it glows again.',
    status: null,
    // Ryan will rework this description as development continues (2026-11-07). Add screenshots to `shots` and a screenshots band appears.
    body: [
      'Climb and care for leviathans, huge living creatures. The first is Old Marrow, a giant turtle about a kilometre long that carries a village on its mossy shell.',
      'Scrape away the barnacle crust and pull out the burrowing ticks. A creature you heal glows again.',
      'Leviathan Keeper is in development.',
    ],
    title: 'Leviathan Keeper · Charting Ahead Games',
    description: 'Leviathan Keeper is in development at Charting Ahead Games.',
    fireClass: 'glow-spot',
    fireLabel: 'Heal Old Marrow',
    sparks: ['#66e6d8', '#d8fffa', '#35b9ae'],
    css: require('./games/leviathan-keeper-art').css,
    theme: '#1b1638',
    palette: { band: '#1b1638', ink: '#eef4f4', accent: '#6fe3d6', shade: '#2f7d86', light: '#d7e2ea', lightInk: '#1b1638' },
    shots: [],
  },
];
