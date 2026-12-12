// Card pool for Warung Tengah Malam. Every card is a warung staple turned
// into a weapon, a shield, or a second wind. Effects are plain data so the
// engine in state.js can resolve any card without special cases:
//   dmg/hits  damage per hit and how many hits (aoe hits every enemy)
//   block     shield that absorbs damage until your next turn
//   draw      cards drawn, energy  energy gained, heal  HP restored
//   burn      "Pedas": damage at the start of the enemy turn, then -1
//   weak      "Lemas": enemy deals 25% less damage for that many turns
//   vuln      "Rentan": enemy takes 50% more damage for that many turns
//   strength  "Semangat": +damage on every hit for the rest of the fight
//   exhaust   the card leaves the fight after one use

export const CARD_POOL = [
  // --- starter staples (also in the reward pool) ---
  { id: 'tusuk-sate', name: 'Tusuk Sate', cost: 1, type: 'attack', rarity: 'starter', icon: 'sate', dmg: 6,
    text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' } },
  { id: 'kerupuk', name: 'Kerupuk Shield', cost: 1, type: 'skill', rarity: 'starter', icon: 'kerupuk', block: 5,
    text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' } },
  { id: 'kopi-tubruk', name: 'Kopi Tubruk', cost: 0, type: 'skill', rarity: 'starter', icon: 'kopi', draw: 1,
    text: 'Draw 1 card.', up: { draw: 2, text: 'Draw 2 cards.' } },

  // --- common rewards ---
  { id: 'gorengan', name: 'Gorengan Panas', cost: 1, type: 'attack', rarity: 'common', icon: 'gorengan', dmg: 8,
    text: 'Deal 8 damage.', up: { dmg: 11, text: 'Deal 11 damage.' } },
  { id: 'sambal', name: 'Sambal Level 5', cost: 1, type: 'attack', rarity: 'common', icon: 'sambal', dmg: 4, burn: 3,
    text: 'Deal 4 damage. Apply 3 Pedas.', up: { dmg: 6, burn: 4, text: 'Deal 6 damage. Apply 4 Pedas.' } },
  { id: 'es-teh', name: 'Es Teh Manis', cost: 0, type: 'skill', rarity: 'common', icon: 'esteh', energy: 1, exhaust: true,
    text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' } },
  { id: 'indomie', name: 'Indomie Telur', cost: 1, type: 'skill', rarity: 'common', icon: 'mie', block: 6, heal: 2,
    text: 'Gain 6 Block. Heal 2 HP.', up: { block: 9, heal: 3, text: 'Gain 9 Block. Heal 3 HP.' } },
  { id: 'tutup-panci', name: 'Tutup Panci', cost: 1, type: 'skill', rarity: 'common', icon: 'panci', block: 8,
    text: 'Gain 8 Block.', up: { block: 12, text: 'Gain 12 Block.' } },
  { id: 'sapu-lidi', name: 'Sapu Lidi', cost: 1, type: 'attack', rarity: 'common', icon: 'sapu', dmg: 4, hits: 2,
    text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' } },
  { id: 'pisang-goreng', name: 'Pisang Goreng', cost: 1, type: 'skill', rarity: 'common', icon: 'pisang', heal: 5, exhaust: true,
    text: 'Heal 5 HP. Exhaust.', up: { heal: 8, text: 'Heal 8 HP. Exhaust.' } },
  { id: 'kecap', name: 'Kecap Manis', cost: 1, type: 'skill', rarity: 'common', icon: 'kecap', weak: 2,
    text: 'Apply 2 Lemas (enemy deals 25% less).', up: { weak: 3, cost: 0, text: 'Apply 3 Lemas.' } },
  { id: 'jeruk-nipis', name: 'Jeruk Nipis', cost: 1, type: 'skill', rarity: 'common', icon: 'jeruk', vuln: 2,
    text: 'Apply 2 Rentan (enemy takes 50% more).', up: { vuln: 3, text: 'Apply 3 Rentan.' } },

  // --- uncommon rewards ---
  { id: 'wajan', name: 'Wajan Sakti', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'wajan', dmg: 14,
    text: 'Deal 14 damage.', up: { dmg: 19, text: 'Deal 19 damage.' } },
  { id: 'sate-madura', name: 'Sate Madura', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'sate', dmg: 5, hits: 3,
    text: 'Deal 5 damage 3 times.', up: { dmg: 7, text: 'Deal 7 damage 3 times.' } },
  { id: 'nasi-kucing', name: 'Nasi Kucing', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'nasi', block: 5, draw: 1,
    text: 'Gain 5 Block. Draw 1 card.', up: { block: 8, draw: 1, text: 'Gain 8 Block. Draw 1 card.' } },
  { id: 'kopi-joss', name: 'Kopi Joss', cost: 1, type: 'power', rarity: 'uncommon', icon: 'kopi', strength: 2,
    text: 'Gain 2 Semangat (+2 damage per hit).', up: { strength: 3, text: 'Gain 3 Semangat.' } },
  { id: 'cabai-rawit', name: 'Cabai Rawit', cost: 0, type: 'attack', rarity: 'uncommon', icon: 'cabai', dmg: 3, burn: 2, exhaust: true,
    text: 'Deal 3 damage. Apply 2 Pedas. Exhaust.', up: { dmg: 5, burn: 3, text: 'Deal 5 damage. Apply 3 Pedas. Exhaust.' } },
  { id: 'gerobak', name: 'Tabrak Gerobak', cost: 2, type: 'attack', rarity: 'uncommon', icon: 'gerobak', dmg: 9, aoe: true,
    text: 'Deal 9 damage to ALL enemies.', up: { dmg: 13, text: 'Deal 13 damage to ALL enemies.' } },
  { id: 'air-putih', name: 'Air Putih Gratis', cost: 0, type: 'skill', rarity: 'uncommon', icon: 'air', block: 4, exhaust: true,
    text: 'Gain 4 Block. Exhaust.', up: { block: 7, text: 'Gain 7 Block. Exhaust.' } },
  { id: 'tempe-mendoan', name: 'Tempe Mendoan', cost: 1, type: 'skill', rarity: 'uncommon', icon: 'tempe', block: 7, energy: 1, exhaust: true,
    text: 'Gain 7 Block and 1 Energy. Exhaust.', up: { block: 11, text: 'Gain 11 Block and 1 Energy. Exhaust.' } },

  // --- rare rewards ---
  { id: 'rendang', name: 'Rendang Semalam', cost: 2, type: 'attack', rarity: 'rare', icon: 'rendang', dmg: 18, heal: 4,
    text: 'Deal 18 damage. Heal 4 HP.', up: { dmg: 24, heal: 6, text: 'Deal 24 damage. Heal 6 HP.' } },
  { id: 'sambal-terasi', name: 'Sambal Terasi', cost: 2, type: 'attack', rarity: 'rare', icon: 'sambal', dmg: 6, aoe: true, burn: 4,
    text: 'Deal 6 damage and 4 Pedas to ALL enemies.', up: { dmg: 9, burn: 5, text: 'Deal 9 damage and 5 Pedas to ALL.' } },
  { id: 'dangdut', name: 'Dangdut Koplo', cost: 1, type: 'power', rarity: 'rare', icon: 'radio', strength: 1, draw: 2,
    text: 'Gain 1 Semangat. Draw 2 cards.', up: { strength: 2, draw: 2, text: 'Gain 2 Semangat. Draw 2 cards.' } },
  { id: 'beras-karung', name: 'Karung Beras', cost: 2, type: 'skill', rarity: 'rare', icon: 'beras', block: 16,
    text: 'Gain 16 Block.', up: { block: 22, text: 'Gain 22 Block.' } },
  { id: 'jamu', name: 'Jamu Kuat', cost: 1, type: 'skill', rarity: 'rare', icon: 'jamu', heal: 10, exhaust: true,
    text: 'Heal 10 HP. Exhaust.', up: { heal: 14, cost: 0, text: 'Heal 14 HP. Exhaust.' } },
  { id: 'petasan', name: 'Petasan Banting', cost: 1, type: 'attack', rarity: 'rare', icon: 'petasan', dmg: 7, hits: 2, aoe: true, exhaust: true,
    text: 'Deal 7 damage twice to ALL. Exhaust.', up: { dmg: 10, text: 'Deal 10 damage twice to ALL. Exhaust.' } },
];

export const STARTER_DECK = [
  'tusuk-sate', 'tusuk-sate', 'tusuk-sate', 'tusuk-sate', 'tusuk-sate',
  'kerupuk', 'kerupuk', 'kerupuk', 'kerupuk',
  'kopi-tubruk',
];

const BY_ID = new Map(CARD_POOL.map((c) => [c.id, c]));

/** A fresh, mutable copy of a card definition (upgraded when asked). */
export function makeCard(id, upgraded = false) {
  const base = BY_ID.get(id);
  if (!base) throw new Error(`unknown card ${id}`);
  const card = { ...base, hits: base.hits ?? 1, upgraded };
  if (upgraded && base.up) Object.assign(card, base.up);
  if (upgraded) card.name = `${base.name}+`;
  delete card.up;
  return card;
}

export function cardDef(id) {
  return BY_ID.get(id);
}
