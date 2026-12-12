// The night-shift rogues of the kampung. Each enemy telegraphs its next
// move as an intent: attack (with the exact damage), block, buff, or a
// debuff on the player. Patterns cycle with a little seeded wobble so a
// run never plays out exactly the same way twice.

export const ENEMIES = {
  tikus: {
    name: 'Tikus Got Raksasa', icon: 'tikus', hp: [20, 26], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 5, label: 'Gigitan' },
      { kind: 'attack', dmg: 4, hits: 2, label: 'Cakar-cakar' },
      { kind: 'block', amount: 6, label: 'Sembunyi di got' },
    ],
  },
  begal: {
    name: 'Begal Helm', icon: 'begal', hp: [30, 38], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 8, label: 'Ayunan rantai' },
      { kind: 'attack', dmg: 6, label: 'Tendangan motor' },
      { kind: 'buff', strength: 2, label: 'Gas pol!' },
    ],
  },
  preman: {
    name: 'Preman Pasar', icon: 'preman', hp: [36, 44], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 9, label: 'Pungli paksa' },
      { kind: 'block', amount: 9, label: 'Tato naga' },
      { kind: 'attack', dmg: 7, hits: 2, label: 'Dua pukulan' },
    ],
  },
  debt: {
    name: 'Debt Collector', icon: 'debt', hp: [34, 42], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 7, label: 'Tagihan bunga' },
      { kind: 'debuff', weak: 1, label: 'Surat peringatan' },
      { kind: 'attack', dmg: 11, label: 'Sita gerobak' },
    ],
  },
  kunti: {
    name: 'Penunggu Pos Ronda', icon: 'kunti', hp: [28, 34], tier: 'normal',
    moves: [
      { kind: 'attack', dmg: 6, label: 'Tawa cekikikan' },
      { kind: 'debuff', vuln: 1, label: 'Bau melati' },
      { kind: 'attack', dmg: 10, label: 'Kuku panjang' },
    ],
  },
  ormas: {
    name: 'Ketua Ormas', icon: 'ormas', hp: [62, 72], tier: 'elite',
    moves: [
      { kind: 'attack', dmg: 11, label: 'Orasi keras' },
      { kind: 'buff', strength: 3, label: 'Panggil massa' },
      { kind: 'attack', dmg: 8, hits: 2, label: 'Sweeping' },
      { kind: 'block', amount: 12, label: 'Barisan pengawal' },
    ],
  },
  pocong: {
    name: 'Pocong Loncat', icon: 'pocong', hp: [56, 66], tier: 'elite',
    moves: [
      { kind: 'attack', dmg: 13, label: 'Loncat sundul' },
      { kind: 'attack', dmg: 6, hits: 3, label: 'Loncat-loncat' },
      { kind: 'debuff', weak: 2, label: 'Tatapan kosong' },
    ],
  },
  juragan: {
    name: 'Juragan Parkir Liar', icon: 'juragan', hp: [100, 110], tier: 'boss',
    moves: [
      { kind: 'attack', dmg: 12, label: 'Tarif naik!' },
      { kind: 'buff', strength: 2, label: 'Setoran aman' },
      { kind: 'attack', dmg: 9, hits: 2, label: 'Sempritan maut' },
      { kind: 'block', amount: 14, label: 'Tembok karcis' },
      { kind: 'attack', dmg: 17, label: 'Gembok roda' },
    ],
  },
};

// Which packs can appear on each floor band. Floors run 1..8, boss on 8.
export const ENCOUNTERS = {
  early: [['tikus'], ['tikus', 'tikus'], ['begal']],
  mid: [['begal'], ['preman'], ['debt'], ['kunti'], ['tikus', 'begal'], ['preman', 'tikus']],
  late: [['preman', 'debt'], ['kunti', 'begal'], ['debt', 'kunti'], ['preman', 'preman']],
  elite: [['ormas'], ['pocong']],
  boss: [['juragan']],
};

export const RELICS = [
  { id: 'termos', name: 'Termos Ajaib', icon: 'termos', text: 'Start each fight with 1 extra Energy on turn 1.' },
  { id: 'jimat', name: 'Jimat Kaki Lima', icon: 'jimat', text: 'Start each fight with 6 Block.' },
  { id: 'sendok', name: 'Sendok Pusaka', icon: 'sendok', text: 'Your attacks deal +1 damage per hit.' },
  { id: 'ember', name: 'Ember Bocor', icon: 'ember', text: 'Heal 3 HP after every fight you win.' },
  { id: 'lampu', name: 'Lampu Petromak', icon: 'lampu', text: 'Draw 1 extra card on turn 1 of each fight.' },
  { id: 'dompet', name: 'Dompet Kulit', icon: 'dompet', text: 'Gain 40% more gold from fights.' },
];

export const EVENTS = [
  {
    id: 'ojol', title: 'Abang Ojol Ngantuk', icon: 'ojol',
    body: 'An ojek driver is dozing on his bike outside the warung. A free coffee would wake him — and he always repays a kindness.',
    choices: [
      { label: 'Traktir kopi (−15 gold)', effect: { gold: -15, relic: true }, result: 'He presses a lucky charm into your hand. "Buat jaga-jaga, Bang."' },
      { label: 'Biarkan tidur', effect: { heal: 6 }, result: 'You nap against the counter too. +6 HP.' },
    ],
  },
  {
    id: 'kucing', title: 'Kucing Warung', icon: 'kucing',
    body: 'The warung cat drags in something shiny from the gutter and drops it at your feet, very proud.',
    choices: [
      { label: 'Ambil hadiahnya', effect: { gold: 45 }, result: 'A lost wallet, no ID. +45 gold.' },
      { label: 'Kasih makan ikan', effect: { card: 'rare' }, result: 'She leads you to a stash behind the crates: a rare recipe card!' },
    ],
  },
  {
    id: 'hujan', title: 'Hujan Deras', icon: 'hujan',
    body: 'Rain hammers the zinc roof. The alley floods ankle-deep and every shortcut home is underwater.',
    choices: [
      { label: 'Terobos banjir (−8 HP)', effect: { hp: -8, gold: 60 }, result: 'Soaked, but you fish out dropped coins on the way. +60 gold.' },
      { label: 'Tunggu reda', effect: { heal: 10 }, result: 'Indomie, rain sounds, peace. +10 HP.' },
    ],
  },
  {
    id: 'ronda', title: 'Ronda Keliling', icon: 'ronda',
    body: 'The neighbourhood watch passes with kentongan drums. "Malam ini rawan, Bang. Mau ikut patroli?"',
    choices: [
      { label: 'Ikut ronda', effect: { upgrade: true }, result: 'You sharpen a recipe on patrol. One random card upgraded!' },
      { label: 'Jaga warung saja', effect: { gold: 35 }, result: 'Late customers keep coming. +35 gold.' },
    ],
  },
];
