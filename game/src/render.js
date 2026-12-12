// DOM rendering for Warung Tengah Malam. One render(run, ui) call redraws
// the whole stage from engine state; main.js owns input and animation
// classes. The night-kampung backdrop is inline SVG drawn by backdropSvg().

import { icon, ROOM_LABELS } from './icons.js';
import { intentDamage, reachableNodes, runScore, MAX_FLOOR } from './state.js';
import { isMuted } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function backdropSvg(dawn = false) {
  const sky = dawn
    ? ['#2b3a67', '#b56576', '#f4a261', '#ffd9a0']
    : ['#0b1026', '#17224a', '#27356b', '#3a4470'];
  const windows = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rnd() * 1280);
    const y = 300 + Math.floor(rnd() * 190);
    const warm = rnd() > 0.35;
    windows.push(`<rect x="${x}" y="${y}" width="7" height="10" rx="1" fill="${warm ? '#ffd166' : '#9fd8ff'}" opacity="${0.35 + rnd() * 0.6}"/>`);
  }
  const stars = dawn ? '' : Array.from({ length: 70 }, () => {
    const x = Math.floor(rnd() * 1280); const y = Math.floor(rnd() * 260);
    return `<circle cx="${x}" cy="${y}" r="${(rnd() * 1.6 + 0.6).toFixed(1)}" fill="#fff" opacity="${(0.3 + rnd() * 0.7).toFixed(2)}"/>`;
  }).join('');
  const lanterns = Array.from({ length: 9 }, (_, i) => {
    const x = 70 + i * 145;
    const y = 118 + Math.sin(i * 1.1) * 16;
    const hue = ['#ff9f43', '#ff6b6b', '#ffd166', '#7bed9f'][i % 4];
    return `<line x1="${x - 72}" y1="${y - 26}" x2="${x + 72}" y2="${y - 26}" stroke="#0008" stroke-width="2"/>
      <circle cx="${x}" cy="${y}" r="17" fill="${hue}" opacity="0.28"/>
      <ellipse cx="${x}" cy="${y}" rx="11" ry="14" fill="${hue}"/>
      <rect x="${x - 5}" y="${y - 18}" width="10" height="5" rx="2" fill="#5b3a1e"/>`;
  }).join('');
  return `<svg class="backdrop" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${sky[0]}"/><stop offset="0.45" stop-color="${sky[1]}"/>
      <stop offset="0.75" stop-color="${sky[2]}"/><stop offset="1" stop-color="${sky[3]}"/>
    </linearGradient></defs>
    <rect width="1280" height="800" fill="url(#sky)"/>
    ${stars}
    <circle cx="${dawn ? 640 : 1130}" cy="${dawn ? 470 : 105}" r="${dawn ? 74 : 44}" fill="${dawn ? '#ffb703' : '#f6f1d3'}"/>
    <circle cx="${dawn ? 640 : 1130}" cy="${dawn ? 470 : 105}" r="${dawn ? 110 : 66}" fill="${dawn ? '#ffb703' : '#f6f1d3'}" opacity="0.18"/>
    ${dawn ? '' : '<circle cx="1112" cy="92" r="38" fill="#1a2450" opacity="0.55"/>'}
    <path d="M0 520 L120 470 L210 520 L330 455 L450 520 L580 465 L700 520 L830 450 L950 520 L1080 470 L1280 525 L1280 800 L0 800 Z" fill="#141c3d"/>
    ${windows.join('')}
    <path d="M0 610 L160 565 L300 610 L470 558 L640 612 L810 560 L980 612 L1140 570 L1280 612 L1280 800 L0 800 Z" fill="#0d1330"/>
    <rect y="700" width="1280" height="100" fill="#090e24"/>
    ${lanterns}
  </svg>`;
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

function statusChips(entity, isPlayer = false) {
  const chips = [];
  if (entity.block > 0) chips.push(`<span class="chip block">🛡️ ${entity.block} Block</span>`);
  if (entity.burn > 0) chips.push(`<span class="chip burn">🌶️ Pedas ${entity.burn}</span>`);
  if (entity.weak > 0) chips.push(`<span class="chip weak">💤 Lemas ${entity.weak}</span>`);
  if (entity.vuln > 0) chips.push(`<span class="chip vuln">🎯 Rentan ${entity.vuln}</span>`);
  if (entity.strength > 0) chips.push(`<span class="chip str">🔥 ${isPlayer ? 'Semangat' : 'Kuat'} +${entity.strength}</span>`);
  return chips.length ? `<div class="chips">${chips.join('')}</div>` : '';
}

export function cardHtml(card, opts = {}) {
  const playable = opts.playable !== false;
  const cls = ['card', `type-${card.type}`, `rarity-${card.rarity}`, playable ? '' : 'unplayable', opts.small ? 'small' : ''].join(' ');
  const key = opts.key ? `<span class="cardkey">${opts.key}</span>` : '';
  return `<button class="${cls}" ${opts.attrs ?? ''} ${playable ? '' : 'disabled'} title="${esc(card.name)} — ${esc(card.text)}">
    <span class="cost">${card.cost}</span>${key}
    <span class="cardart">${icon(card.icon)}</span>
    <span class="cardname">${esc(card.name)}</span>
    <span class="cardtype">${card.type} · ${card.rarity}</span>
    <span class="cardtext">${esc(card.text)}</span>
  </button>`;
}

function intentHtml(enemy) {
  const it = enemy.intent;
  if (!it) return '';
  let badge;
  if (it.kind === 'attack') badge = `⚔️ ${intentDamage(enemy)}${it.hits > 1 ? ` ×${it.hits}` : ''}`;
  else if (it.kind === 'block') badge = `🛡️ +${it.amount}`;
  else if (it.kind === 'buff') badge = `🔥 +${it.strength}`;
  else badge = it.weak ? '💤 Lemas' : '🎯 Rentan';
  return `<div class="intent intent-${it.kind}" title="Next move: ${esc(it.label)}">${badge}<small>${esc(it.label)}</small></div>`;
}

function hudHtml(run) {
  const relics = run.relics.map((r) => `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${icon(r.icon)}</span>`).join('');
  const hour = String((20 + Math.max(1, run.floor)) % 24).padStart(2, '0');
  const clock = run.floor >= MAX_FLOOR ? '🌅 Fajar' : `🌙 Jam ${hour}:00 · Lantai ${Math.max(1, run.floor)}/${MAX_FLOOR}`;
  return `<header class="hud">
    <div class="hud-left">
      <span class="logo">🍜 WARUNG TENGAH MALAM</span>
      <span class="hud-hp">❤️ ${Math.max(0, run.hp)}/${run.maxHp}</span>
      <span class="hud-gold">🪙 ${run.gold}</span>
      <span class="hud-clock">${clock}</span>
    </div>
    <div class="hud-right">
      <span class="relics">${relics}</span>
      <button class="hudbtn" data-action="deck" title="Lihat dek (D)">🂠 Dek ${run.deck.length}</button>
      <button class="hudbtn" data-action="help" title="Cara main (H)">? Bantuan</button>
      <button class="hudbtn" data-action="mute" title="Suara (M)">${isMuted() ? '🔇' : '🔊'}</button>
      <button class="hudbtn" data-action="restart" title="Mulai ulang run">↻ Run baru</button>
    </div>
  </header>`;
}

function logHtml(run) {
  const lines = run.log.slice(-4);
  return `<div class="log">${lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`;
}

function combatHtml(run, ui) {
  const c = run.combat;
  const enemies = c.enemies.map((enemy, i) => {
    const dead = enemy.hp <= 0;
    const targeted = !dead && c.target === i;
    return `<button class="enemy tier-${enemy.tier} ${dead ? 'dead' : ''} ${targeted ? 'targeted' : ''} ${ui.shake === i ? 'shake' : ''}"
        data-action="target" data-index="${i}" ${dead ? 'disabled' : ''} title="Target: ${esc(enemy.name)}">
      ${dead ? '' : intentHtml(enemy)}
      <span class="enemy-art">${dead ? '💨' : icon(enemy.icon)}</span>
      <span class="enemy-name">${esc(enemy.name)}${enemy.tier !== 'normal' ? ` <em>${enemy.tier.toUpperCase()}</em>` : ''}</span>
      ${hpBar(enemy.hp, enemy.maxHp)}
      ${statusChips(enemy)}
    </button>`;
  }).join('');
  const hand = c.hand.map((card, i) => cardHtml(card, {
    playable: card.cost <= c.energy,
    key: i + 1,
    attrs: `data-action="play" data-index="${i}" style="--i:${i};--n:${c.hand.length}"`,
  })).join('');
  return `<section class="stage combat">
    <div class="arena">
      <div class="player ${ui.hurt ? 'hurt' : ''}">
        <div class="player-art">🧑‍🍳</div>
        <div class="player-name">Bang Penjaga Warung</div>
        ${hpBar(run.hp, run.maxHp, 'player-hp')}
        ${statusChips(c, true)}
      </div>
      <div class="versus">VS<br><small>Giliran ${c.turn}</small></div>
      <div class="enemies">${enemies}</div>
    </div>
    ${logHtml(run)}
    <div class="handbar">
      <div class="pile" title="Draw pile">🂠<b>${c.drawPile.length}</b><small>Draw</small></div>
      <div class="energy" title="Energy"><span>${c.energy}</span><small>ENERGY</small></div>
      <div class="hand">${hand || '<div class="empty-hand">Tangan kosong — akhiri giliran.</div>'}</div>
      <div class="pile" title="Discard pile">♻️<b>${c.discardPile.length}</b><small>Discard</small></div>
      <button class="endturn" data-action="endturn">Akhiri Giliran ⏎<small>musuh bergerak</small></button>
    </div>
    <p class="hint">Klik kartu (atau tekan 1–${Math.max(1, c.hand.length)}) untuk memainkan · klik musuh / ←→ untuk target · E = akhiri giliran</p>
  </section>`;
}

function mapHtml(run) {
  const reachable = new Set(reachableNodes(run));
  const rows = [...run.map].reverse().map((floorNodes) => {
    const nodes = floorNodes.map((node) => {
      const state = node.done ? 'done' : reachable.has(node) ? 'open' : 'locked';
      const here = run.position && run.position.floor === node.floor && run.position.col === node.col;
      return `<button class="mapnode type-${node.type} ${state} ${here ? 'here' : ''}"
          data-action="node" data-floor="${node.floor}" data-col="${node.col}" ${state === 'open' ? '' : 'disabled'}
          title="${ROOM_LABELS[node.type]} — lantai ${node.floor}">
        <span class="node-icon">${node.done ? '✓' : icon(node.type)}</span>
        <span class="node-label">${ROOM_LABELS[node.type]}</span>
      </button>`;
    }).join('<span class="maplink">·</span>');
    return `<div class="maprow"><span class="floorno">${floorNodes[0].floor === MAX_FLOOR ? '🌅' : floorNodes[0].floor}</span>${nodes}</div>`;
  }).join('');
  return `<section class="stage panel-stage">
    <div class="panel map-panel">
      <h2>🗺️ Peta Gang Kampung</h2>
      <p class="sub">Pilih ruangan bercahaya untuk lanjut. Delapan lantai sampai fajar — lantai terakhir dijaga <b>Juragan Parkir Liar</b>. HP ${run.hp}/${run.maxHp} · 🪙 ${run.gold} · Dek ${run.deck.length} kartu.</p>
      <div class="map">${rows}</div>
      <div class="legend"><span>⚔️ Bertarung</span><span>💀 Elite (jimat!)</span><span>🛖 Pos ronda: sembuh / asah kartu</span><span>🏪 Toko</span><span>❓ Kejadian</span><span>👑 Boss</span></div>
      ${logHtml(run)}
    </div>
  </section>`;
}

function rewardHtml(run) {
  const r = run.reward;
  const cards = r.cards.map((card, i) => cardHtml(card, {
    attrs: `data-action="reward" data-index="${i}"`,
  })).join('');
  return `<section class="stage panel-stage">
    <div class="panel reward-panel">
      <h2>🎉 Lorong Aman! +${r.gold} gold</h2>
      ${r.relic ? `<p class="relic-banner">${icon(r.relic.icon)} Jimat baru: <b>${esc(r.relic.name)}</b> — ${esc(r.relic.text)}</p>` : ''}
      <p class="sub">Pilih <b>satu kartu resep</b> untuk masuk dekmu — atau lewati biar dek tetap ramping dan konsisten.</p>
      <div class="reward-cards">${cards}</div>
      <button class="bigbtn ghost" data-action="reward" data-index="-1">Lewati kartu →</button>
    </div>
  </section>`;
}

function restHtml(run) {
  const upgradable = run.deck.map((card, i) => ({ card, i })).filter(({ card }) => !card.upgraded);
  const cards = upgradable.map(({ card, i }) => cardHtml(card, {
    small: true, attrs: `data-action="upgrade" data-index="${i}"`,
  })).join('');
  return `<section class="stage panel-stage">
    <div class="panel">
      <h2>🛖 Pos Ronda</h2>
      <p class="sub">Bangku panjang, kentongan, dan teh hangat. Pilih satu: tidur nyenyak, atau asah satu resep jadi versi <b>+</b> yang lebih kuat.</p>
      <button class="bigbtn" data-action="heal">😴 Tidur — sembuh ${Math.round(run.maxHp * 0.3)} HP (sekarang ${run.hp}/${run.maxHp})</button>
      <h3>…atau asah satu kartu:</h3>
      <div class="deckgrid">${cards || '<p>Semua kartu sudah diasah.</p>'}</div>
    </div>
  </section>`;
}

function eventHtml(run) {
  const ev = run.event;
  const body = ev.resolved
    ? `<p class="event-result">${esc(ev.resolved)}</p>
       <button class="bigbtn" data-action="leave">Lanjut jalan →</button>`
    : `<div class="event-choices">${ev.choices.map((choice, i) =>
        `<button class="bigbtn choice" data-action="event" data-index="${i}">${esc(choice.label)}</button>`).join('')}</div>`;
  return `<section class="stage panel-stage">
    <div class="panel event-panel">
      <div class="event-art">${icon(ev.icon)}</div>
      <h2>${esc(ev.title)}</h2>
      <p class="sub">${esc(ev.body)}</p>
      ${body}
    </div>
  </section>`;
}

function shopHtml(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => `
    <div class="shopitem ${item.sold ? 'sold' : ''}">
      ${cardHtml(item.card, { playable: !item.sold && run.gold >= item.price, attrs: `data-action="buy-card" data-index="${i}"` })}
      <div class="price">${item.sold ? 'TERJUAL' : `🪙 ${item.price}`}</div>
    </div>`).join('');
  const relic = shop.relic ? `
    <div class="shopitem wide ${shop.relic.sold ? 'sold' : ''}">
      <button class="relic-card" data-action="buy-relic" ${shop.relic.sold || run.gold < shop.relic.price ? 'disabled' : ''}>
        <span class="cardart">${icon(shop.relic.icon)}</span>
        <b>${esc(shop.relic.name)}</b><small>${esc(shop.relic.text)}</small>
      </button>
      <div class="price">${shop.relic.sold ? 'TERJUAL' : `🪙 ${shop.relic.price}`}</div>
    </div>` : '';
  return `<section class="stage panel-stage">
    <div class="panel shop-panel">
      <h2>🏪 Toko Kelontong 24 Jam</h2>
      <p class="sub">Gold kamu: <b>🪙 ${run.gold}</b>. Kartu resep, jimat, dan makanan kenyang — semua ada.</p>
      <div class="reward-cards">${cards}${relic}</div>
      <div class="shop-row">
        <button class="bigbtn" data-action="buy-heal" ${shop.healed || run.gold < shop.healPrice || run.hp >= run.maxHp ? 'disabled' : ''}>
          🍚 Makan kenyang +${shop.healAmount} HP — 🪙 ${shop.healPrice}${shop.healed ? ' (sudah)' : ''}</button>
        <button class="bigbtn ghost" data-action="leave">Keluar toko →</button>
      </div>
    </div>
  </section>`;
}

function endHtml(run, won) {
  const s = run.stats;
  return `<section class="stage panel-stage">
    <div class="panel end-panel">
      <div class="event-art">${won ? '🌅' : '🌧️'}</div>
      <h2>${won ? 'FAJAR TIBA — WARUNG SELAMAT!' : 'WARUNG TUTUP LEBIH AWAL…'}</h2>
      <p class="sub">${won
        ? 'Juragan Parkir Liar kabur dikejar ayam tetangga. Kamu menyeduh kopi terakhir, menutup gerobak, dan pulang sebagai legenda gang.'
        : `Kamu tumbang di lantai ${run.floor} dari ${MAX_FLOOR}. Besok malam, warung buka lagi — dek baru, nasib baru.`}</p>
      <div class="stats">
        <div><b>${runScore(run)}</b><small>SKOR</small></div>
        <div><b>${s.fightsWon}</b><small>Menang tarung</small></div>
        <div><b>${run.deck.length}</b><small>Kartu di dek</small></div>
        <div><b>${run.relics.length}</b><small>Jimat</small></div>
        <div><b>${s.cardsPlayed}</b><small>Kartu dimainkan</small></div>
        <div><b>${s.damageDealt}</b><small>Total damage</small></div>
      </div>
      <button class="bigbtn" data-action="restart">↻ Buka Warung Lagi (run baru)</button>
    </div>
  </section>`;
}

function titleHtml(run) {
  return `<section class="stage panel-stage">
    <div class="panel title-panel">
      <div class="title-art">🍜🏮☕</div>
      <h1>WARUNG<br>TENGAH MALAM</h1>
      <p class="tagline">Roguelike deckbuilder penjaga warung kopi. Susun dek resepmu, baca niat begal &amp; preman,
      pilih jalan lewat gang kampung, dan bertahan <b>8 lantai sampai fajar</b> melawan Juragan Parkir Liar.</p>
      <div class="howto">
        <span>🂠 <b>Draw 5</b> kartu tiap giliran</span>
        <span>⚡ <b>3 Energy</b> untuk memainkan kartu</span>
        <span>⚔️ Musuh menunjukkan <b>intent</b> — blokir atau habisi dulu</span>
        <span>🎁 Menang = pilih <b>1 dari 3 kartu</b> baru</span>
        <span>🗺️ Peta bercabang: elite, pos ronda, toko, kejadian</span>
        <span>🌶️ <b>Pedas</b> membakar · 💤 <b>Lemas</b> melemahkan · 🎯 <b>Rentan</b> +50% damage</span>
      </div>
      <button class="bigbtn start" data-action="start">▶ Buka Warung — Mulai Shift Malam</button>
      <p class="hint">Mouse + keyboard (1–9 main kartu · ←→ target · E akhiri giliran · D dek · M suara) · seed ${run.seed}</p>
    </div>
  </section>`;
}

function deckOverlayHtml(run) {
  const cards = run.deck.map((card) => cardHtml(card, { small: true, playable: false })).join('');
  const relics = run.relics.length
    ? run.relics.map((r) => `<div class="relic-line">${icon(r.icon)} <b>${esc(r.name)}</b> — ${esc(r.text)}</div>`).join('')
    : '<p>Belum ada jimat. Kalahkan elite untuk mendapatkannya.</p>';
  return `<div class="overlay" data-action="close-overlay">
    <div class="panel overlay-panel">
      <h2>🂠 Dek Kamu (${run.deck.length} kartu)</h2>
      <div class="deckgrid">${cards}</div>
      <h3>🧿 Jimat</h3>${relics}
      <button class="bigbtn" data-action="close-overlay">Tutup</button>
    </div>
  </div>`;
}

function helpOverlayHtml() {
  return `<div class="overlay" data-action="close-overlay">
    <div class="panel overlay-panel help">
      <h2>? Cara Main</h2>
      <p><b>Tujuan:</b> lewati 8 lantai gang kampung dan kalahkan Juragan Parkir Liar saat fajar. HP habis = run berakhir, mulai lagi dengan dek baru.</p>
      <p><b>Giliranmu:</b> draw 5 kartu, dapat 3 Energy. Klik kartu untuk memainkan (kartu serangan mengenai musuh yang ditarget — klik musuh untuk mengganti target). Block menyerap damage dan hilang di awal giliran berikutnya. Kartu sisa dibuang; tumpukan buangan dikocok ulang saat draw pile habis.</p>
      <p><b>Intent musuh</b> di atas kepala mereka adalah gerakan berikutnya yang pasti: ⚔️ menyerang sejumlah itu, 🛡️ memblokir, 🔥 menguat, 💤/🎯 memberi debuff. Rencanakan blokirmu dari situ.</p>
      <p><b>Status:</b> 🌶️ Pedas membakar di awal giliran musuh lalu berkurang 1. 💤 Lemas = damage −25%. 🎯 Rentan = menerima +50% damage. 🔥 Semangat = +damage tiap pukulan selama pertarungan.</p>
      <p><b>Di antara tarung:</b> pilih 1 dari 3 kartu hadiah, jelajahi peta bercabang, istirahat/asah kartu di pos ronda, belanja di toko, dan hadapi kejadian acak. Elite menjatuhkan jimat permanen.</p>
      <p><b>Keyboard:</b> 1–9 main kartu · ←/→ ganti target · E/Enter akhiri giliran · D lihat dek · H bantuan · M suara.</p>
      <button class="bigbtn" data-action="close-overlay">Siap, Gas!</button>
    </div>
  </div>`;
}

/** Full stage HTML for the current screen. ui: {screen:'title'|null, overlay, shake, hurt} */
export function renderHtml(run, ui) {
  const dawn = run.screen === 'win';
  let body;
  if (ui.screen === 'title') body = titleHtml(run);
  else if (run.screen === 'combat') body = combatHtml(run, ui);
  else if (run.screen === 'map') body = mapHtml(run);
  else if (run.screen === 'reward') body = rewardHtml(run);
  else if (run.screen === 'rest') body = restHtml(run);
  else if (run.screen === 'event') body = eventHtml(run);
  else if (run.screen === 'shop') body = shopHtml(run);
  else if (run.screen === 'win') body = endHtml(run, true);
  else body = endHtml(run, false);
  const overlay = ui.overlay === 'deck' ? deckOverlayHtml(run)
    : ui.overlay === 'help' ? helpOverlayHtml() : '';
  return `${backdropSvg(dawn)}<div class="vignette"></div>${hudHtml(run)}${body}${overlay}`;
}
