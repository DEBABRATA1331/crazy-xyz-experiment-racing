// ─────────────────────────────────────────────────────────
//  Crazy XYZ — Crew Characters  (8 members)
//  Individual portrait images stored in /public/portrait_<id>.png
// ─────────────────────────────────────────────────────────

/**
 * Returns the URL for a character's portrait image.
 */
export function getPortraitSrc(id) {
  return `/portrait_${id}.png`;
}

/** Legacy no-op — kept so old canvas code doesn't crash */
export function getPortraitCrop(_id) {
  return null;
}

export const CHARACTERS = [
  {
    id: 'amit',
    name: 'Amit Sharma',
    role: 'Main Creator',
    shortRole: 'Leader',
    color: '#f59e0b',
    accentColor: '#fef3c7',
    bio: 'Face of the brand. Leads every experiment, narration and key decisions.',
    ability: {
      name: 'Direction Call',
      desc: 'Highlights nearest uncollected part for 6s',
      cooldown: 15,
      icon: '📍',
      duration: 6,
    },
    stats: { speed: 6, luck: 8, chaos: 5 },
    aiPersonality: 'leader',
  },
  {
    id: 'bablu',
    name: 'Bablu',
    role: 'Comic Relief',
    shortRole: 'Chaotic',
    color: '#ec4899',
    accentColor: '#fce7f3',
    bio: 'Funny and unpredictable. Often fails, but always entertaining.',
    ability: {
      name: 'Chaos Magnet',
      desc: 'Forces a random chaos event RIGHT NOW',
      cooldown: 20,
      icon: '🌀',
      duration: 0,
    },
    stats: { speed: 8, luck: 3, chaos: 10 },
    aiPersonality: 'chaotic',
  },
  {
    id: 'kartar',
    name: 'Kartar',
    role: 'Risk Taker',
    shortRole: 'Bold',
    color: '#dc2626',
    accentColor: '#fee2e2',
    bio: "Bold and fearless. Goes where others won't, does what others can't.",
    ability: {
      name: 'Danger Zone',
      desc: 'Double speed + chaos immunity for 5s',
      cooldown: 12,
      icon: '⚡',
      duration: 5,
    },
    stats: { speed: 10, luck: 6, chaos: 7 },
    aiPersonality: 'bold',
  },
  {
    id: 'sashi',
    name: 'Sashi',
    role: 'Support',
    shortRole: 'Steady',
    color: '#0891b2',
    accentColor: '#e0f2fe',
    bio: 'Supportive and neutral. The steady backbone of every experiment.',
    ability: {
      name: 'Steady Hand',
      desc: 'Cancel current chaos effect for 8s',
      cooldown: 18,
      icon: '🛡️',
      duration: 8,
    },
    stats: { speed: 6, luck: 7, chaos: 3 },
    aiPersonality: 'support',
  },
  {
    id: 'ankit',
    name: 'Ankit',
    role: 'Helper',
    shortRole: 'Balanced',
    color: '#7c3aed',
    accentColor: '#ede9fe',
    bio: 'Helpful and all-round balanced. Gets the job done every time.',
    ability: {
      name: 'Multitask',
      desc: 'Next 3 part pickups each count as 2',
      cooldown: 16,
      icon: '✨',
      duration: 15,
    },
    stats: { speed: 7, luck: 7, chaos: 5 },
    aiPersonality: 'balanced',
  },
  {
    id: 'mohit',
    name: 'Mohit',
    role: 'Smart Analyst',
    shortRole: 'Smart',
    color: '#059669',
    accentColor: '#d1fae5',
    bio: "Logical and controlled. Always knows what's about to happen.",
    ability: {
      name: 'Predict',
      desc: 'Preview + prepare for next chaos event 5s early',
      cooldown: 22,
      icon: '🔮',
      duration: 5,
    },
    stats: { speed: 5, luck: 9, chaos: 4 },
    aiPersonality: 'smart',
  },
  {
    id: 'rahul',
    name: 'Rahul',
    role: 'Cameraman',
    shortRole: 'Scout',
    color: '#d97706',
    accentColor: '#fef3c7',
    bio: 'Always behind the lens, catching the wildest moments in action.',
    ability: {
      name: 'Wide Angle',
      desc: 'Reveals all part locations on minimap for 8s',
      cooldown: 18,
      icon: '📸',
      duration: 8,
    },
    stats: { speed: 7, luck: 8, chaos: 6 },
    aiPersonality: 'balanced',
  },
  {
    id: 'sandeep',
    name: 'Sandeep',
    role: 'Editor',
    shortRole: 'Techie',
    color: '#6366f1',
    accentColor: '#e0e7ff',
    bio: 'The quiet genius behind every viral video edit and post-production.',
    ability: {
      name: 'Fast Cut',
      desc: 'Teleports to nearest experiment trigger instantly',
      cooldown: 25,
      icon: '🎬',
      duration: 0,
    },
    stats: { speed: 8, luck: 6, chaos: 6 },
    aiPersonality: 'smart',
  },
];
