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
    // Store screenshots with the captions and descriptions Ryan approved for the Play listing (2026-11-03)
    shots: [
      ['03-blizzard.png', 'Brave the blizzards', 'A blizzard hazes the camp at dusk as workers carry logs, and a banner warns that the furnace now burns twice as fast.'],
      ['04-night-camp.png', 'Keep the fire alive', 'Nightfall in a snowy camp: the furnace glows orange while workers haul wood and stone past lamp posts and pines.'],
      ['05-developed-camp.png', 'Hire workers, grow your camp', 'A busy winter camp by day: a stone furnace, a market stall, cabins and workers carrying wood, fish and stone.'],
      ['06-lake.png', 'Fish the frozen lake', 'The frozen lake with fishing holes and wooden docks, where a fisher works and the leader hauls a stack of fish.'],
    ],
  },
];
