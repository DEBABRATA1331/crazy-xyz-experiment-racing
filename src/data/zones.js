// ─────────────────────────────────────────────────────────
//  Crazy XYZ Studio Zones — Top-down 2D world layout
//  World: 1700 x 1100 px (logical units)
// ─────────────────────────────────────────────────────────

export const WORLD_W = 1700;
export const WORLD_H = 1100;

// ── Crazy XYZ Tools used in the game ─────────────────────
export const STUDIO_TOOLS = [
  { id: 'gopro',     name: 'GoPro Hero 12',    desc: 'Action Camera',    color: '#1a1a1a' },
  { id: 'drone',     name: 'DJI Mini 4 Pro',   desc: 'Drone',            color: '#2563eb' },
  { id: 'sony',      name: 'Sony ZV-E10',      desc: 'Vlog Camera',      color: '#111827' },
  { id: 'rode',      name: 'RODE Wireless GO', desc: 'Wireless Mic',     color: '#374151' },
  { id: 'gimbal',    name: 'DJI OM 6',         desc: 'Gimbal',           color: '#1e3a5f' },
  { id: 'aputure',   name: 'Aputure 600d',     desc: 'Studio Light',     color: '#fef3c7' },
];

export const ZONES = [
  {
    id: 'house',
    name: 'House / Vlog Area',
    shortName: 'House',
    x: 20,  y: 20, w: 310, h: 240,
    floorColor: '#451a03',
    borderColor: '#92400e',
    accentColor: '#f59e0b',
    labelColor: '#fef3c7',
    // Part spawn positions — spread across zone, away from corners and edges
    partSpawns: [
      { x: 50,  y: 60  },
      { x: 260, y: 60  },
      { x: 50,  y: 220 },
      { x: 260, y: 220 },
      { x: 155, y: 140 },
    ],
    triggerX: 175, triggerY: 140,
    decorations: [
      { type: 'sofa',  x: 80,  y: 170, w: 120, h: 40 },
      { type: 'tv',    x: 230, y: 155, w: 50,  h: 60 },
      { type: 'plant', x: 290, y: 40,  r: 14   },
    ],
  },
  {
    id: 'substudio',
    name: 'Sub Studio',
    shortName: 'Sub Studio',
    x: 380, y: 20, w: 310, h: 240,
    floorColor: '#2e1065',
    borderColor: '#5b21b6',
    accentColor: '#a78bfa',
    labelColor: '#ede9fe',
    partSpawns: [
      { x: 410, y: 50  },
      { x: 650, y: 50  },
      { x: 410, y: 220 },
      { x: 650, y: 220 },
      { x: 530, y: 140 },
    ],
    triggerX: 535, triggerY: 140,
    decorations: [
      { type: 'camera', x: 480, y: 60,  w: 30, h: 40 },
      { type: 'camera', x: 560, y: 60,  w: 30, h: 40 },
      { type: 'light',  x: 620, y: 165, r: 16  },
    ],
  },
  {
    id: 'workshop',
    name: 'Workshop',
    shortName: 'Workshop',
    x: 740, y: 20, w: 310, h: 240,
    floorColor: '#1c0a00',
    borderColor: '#9a3412',
    accentColor: '#fb923c',
    labelColor: '#ffedd5',
    partSpawns: [
      { x: 770, y: 50  },
      { x: 1010,y: 50  },
      { x: 770, y: 220 },
      { x: 1010,y: 220 },
      { x: 895, y: 140 },
    ],
    triggerX: 895, triggerY: 140,
    decorations: [
      { type: 'bench', x: 760, y: 150, w: 150, h: 30 },
      { type: 'bench', x: 950, y: 150, w: 80,  h: 30 },
      { type: 'box',   x: 990, y: 200, w: 40,  h: 35 },
      { type: 'fawda', x: 770, y: 80,  l: 45, angle: 15 },
      { type: 'fawda', x: 910, y: 200, l: 45, angle: -30 },
    ],
  },
  {
    id: 'lab',
    name: 'Indoor Lab',
    shortName: 'Indoor Lab',
    x: 20, y: 310, w: 420, h: 275,
    floorColor: '#022c22',
    borderColor: '#065f46',
    accentColor: '#2dd4bf',
    labelColor: '#ccfbf1',
    partSpawns: [
      { x: 50,  y: 350 },
      { x: 400, y: 350 },
      { x: 50,  y: 550 },
      { x: 400, y: 550 },
      // Only 2 parts in the middle (was 5 clustered here before)
      { x: 230, y: 450 },
    ],
    triggerX: 230, triggerY: 450,
    decorations: [
      { type: 'table', x: 40,  y: 400, w: 100, h: 50 },
      { type: 'table', x: 310, y: 400, w: 100, h: 50 },
      { type: 'flask', x: 200, y: 350, r: 12  },
      { type: 'flask', x: 270, y: 350, r: 10  },
      { type: 'karchi', x: 140, y: 500, l: 30, angle: 45 },
      { type: 'karchi', x: 280, y: 410, l: 30, angle: -10 },
    ],
  },
  {
    id: 'mainStudio',
    name: 'Main Studio',
    shortName: 'Main Studio',
    x: 500, y: 310, w: 440, h: 275,
    floorColor: '#0a0f24',
    borderColor: '#1e3a5f',
    accentColor: '#60a5fa',
    labelColor: '#dbeafe',
    partSpawns: [
      { x: 540, y: 350 },
      { x: 900, y: 350 },
      { x: 540, y: 550 },
      { x: 900, y: 550 },
      { x: 720, y: 450 },
    ],
    triggerX: 720, triggerY: 450,
    decorations: [
      { type: 'camera', x: 600, y: 360, w: 30, h: 40 },
      { type: 'camera', x: 700, y: 360, w: 30, h: 40 },
      { type: 'camera', x: 800, y: 360, w: 30, h: 40 },
      { type: 'light',  x: 880, y: 420, r: 18 },
      { type: 'light',  x: 560, y: 420, r: 18 },
    ],
  },
  {
    id: 'outdoor',
    name: 'Outdoor Ground',
    shortName: 'Outdoor',
    x: 20,  y: 640, w: 1530, h: 440,
    floorColor: '#14532d',
    borderColor: '#166534',
    accentColor: '#4ade80',
    labelColor: '#dcfce7',
    partSpawns: [
      // Spread uniformly — 8 parts across 1530x440 area
      { x: 150,  y: 720 },
      { x: 450,  y: 840 },
      { x: 700,  y: 700 },
      { x: 950,  y: 830 },
      { x: 1250, y: 720 },
      { x: 1480, y: 860 },
      { x: 550,  y: 1000 },
      { x: 1100, y: 1000 },
    ],
    triggerX: 785, triggerY: 855,
    decorations: [
      { type: 'firepit',  x: 400,  y: 900, r: 25  },
      { type: 'cone',     x: 200,  y: 750, r: 8   },
      { type: 'cone',     x: 220,  y: 750, r: 8   },
      { type: 'cone',     x: 240,  y: 750, r: 8   },
      { type: 'tyre',     x: 1200, y: 920, r: 18  },
      { type: 'tyre',     x: 1250, y: 940, r: 18  },
    ],
    isBig: true,
  },
];

/** Get zone by id */
export function getZone(id) {
  return ZONES.find(z => z.id === id);
}

/** Which zone is a world point inside? Returns zone or null */
export function pointInZone(wx, wy) {
  for (const z of ZONES) {
    if (wx >= z.x && wx <= z.x + z.w && wy >= z.y && wy <= z.y + z.h) return z;
  }
  return null;
}
