// track-definitions.js — the four Emberwake cup circuits: control points, biomes, shortcuts.
// Each circuit is a closed loop through its control points. Every circuit hides one shortcut
// chord: a narrower dirt cut between two points on the loop, found by trying the gap.

export const LANTERNS_PER_TRACK = 80; // 80 x 4 tracks = 320 lanterns lit across the cup

export const TRACKS = [
  {
    id: 'harbour', name: 'Dusk Harbour', subtitle: 'lanterns over black water',
    width: 118,
    points: [[0,-330],[300,-300],[470,-120],[420,90],[540,250],[330,390],[60,330],[-120,430],[-380,360],[-520,140],[-430,-110],[-560,-280],[-320,-390]],
    shortcut: { from: 0.30, to: 0.44 },
    biome: { ground: '#1d2b4a', ground2: '#16213c', water: '#0e3a5c', road: '#3a3f52', roadEdge: '#ffb347', kerbA: '#e8452c', kerbB: '#f5efe0', decor: 'harbour', sky: '#2a1e4f' },
  },
  {
    id: 'pinewood', name: 'Pinewood Hollow', subtitle: 'mist between the firs',
    width: 112,
    points: [[0,-360],[260,-330],[380,-140],[250,20],[430,170],[360,380],[90,300],[-60,440],[-330,380],[-470,170],[-340,-20],[-500,-220],[-260,-380]],
    shortcut: { from: 0.55, to: 0.68 },
    biome: { ground: '#17351f', ground2: '#102818', water: '#1c4a3a', road: '#4a4238', roadEdge: '#ffd97a', kerbA: '#e8452c', kerbB: '#f5efe0', decor: 'pine', sky: '#0f2a1e' },
  },
  {
    id: 'saltflat', name: 'Salt-Flat Mirage', subtitle: 'white ground, violet heat',
    width: 126,
    points: [[0,-320],[340,-280],[520,-60],[380,140],[560,300],[300,420],[20,320],[-180,440],[-460,340],[-540,80],[-400,-140],[-580,-300],[-300,-400]],
    shortcut: { from: 0.12, to: 0.25 },
    biome: { ground: '#e8ddc8', ground2: '#d9c9a8', water: '#b8d4e0', road: '#5a4a5e', roadEdge: '#ff7a3c', kerbA: '#c22e4a', kerbB: '#fff6e8', decor: 'salt', sky: '#7a4a7e' },
  },
  {
    id: 'rooftops', name: 'Lantern Rooftops', subtitle: 'tiles, chimneys and festival light',
    width: 108,
    points: [[0,-340],[280,-360],[460,-180],[330,-10],[500,190],[340,400],[70,310],[-90,450],[-370,370],[-510,150],[-360,-60],[-530,-260],[-280,-390]],
    shortcut: { from: 0.72, to: 0.85 },
    biome: { ground: '#3a2438', ground2: '#2c1a2e', water: '#241430', road: '#4e3a4a', roadEdge: '#ffc94d', kerbA: '#e8452c', kerbB: '#ffe9c9', decor: 'roofs', sky: '#1e1230' },
  },
];

export const RACERS = [
  { name: 'YOU',   colour: '#ffcf3f', helmet: '#e8452c', skill: 1.00 },
  { name: 'MIRA',  colour: '#e8452c', helmet: '#f5efe0', skill: 0.985 },
  { name: 'JUNO',  colour: '#2ec4b6', helmet: '#123a4a', skill: 0.975 },
  { name: 'PIKE',  colour: '#4361ee', helmet: '#ffd97a', skill: 0.965 },
  { name: 'SABLE', colour: '#9b5de5', helmet: '#1a1a2e', skill: 0.955 },
  { name: 'OTTO',  colour: '#f15bb5', helmet: '#f5efe0', skill: 0.945 },
  { name: 'FERN',  colour: '#06d6a0', helmet: '#0b3d2e', skill: 0.935 },
  { name: 'BRAM',  colour: '#ff7a3c', helmet: '#3a1c0a', skill: 0.925 },
];

export const CUP_POINTS = [15, 12, 10, 8, 6, 4, 2, 1];
export const TOTAL_LAPS = 3;
