// Glyphs for cards, enemies, rooms and relics. Big readable pictographs
// keep the hand and the intents legible even in a thumbnail screenshot.

export const ICONS = {
  sate: '🍢', kerupuk: '🍪', kopi: '☕', gorengan: '🍤', sambal: '🌶️',
  esteh: '🧋', mie: '🍜', panci: '🍳', sapu: '🧹', pisang: '🍌',
  kecap: '🍶', jeruk: '🍊', wajan: '🥘', nasi: '🍙', cabai: '🌶️',
  gerobak: '🛒', air: '🥤', tempe: '🫓', rendang: '🍛', radio: '📻',
  beras: '🍚', jamu: '🧪', petasan: '🧨',
  tikus: '🐀', begal: '🏍️', preman: '💪', debt: '🧾', kunti: '🦇',
  ormas: '📣', pocong: '👻', juragan: '🅿️',
  termos: '🫖', jimat: '🧿', sendok: '🥄', ember: '🪣', lampu: '🏮', dompet: '👛',
  ojol: '🛵', kucing: '🐈', hujan: '🌧️', ronda: '🔦',
  battle: '⚔️', elite: '💀', boss: '👑', rest: '🛖', event: '❓', shop: '🏪',
};

export function icon(name) {
  return ICONS[name] ?? '✦';
}

export const ROOM_LABELS = {
  battle: 'Lorong Gelap',
  elite: 'Elite',
  boss: 'BOSS — Fajar',
  rest: 'Pos Ronda',
  event: 'Kejadian',
  shop: 'Toko Kelontong',
};
