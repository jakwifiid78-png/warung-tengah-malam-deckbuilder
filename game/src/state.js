// Pure game engine for Warung Tengah Malam: no DOM, no timers, seeded RNG.
// The browser UI (main.js/render.js) and the Node autoplay simulator both
// drive exactly these functions, so what is tested is what is played.
//
// A run is one night shift: 8 floors of branching rooms through the
// kampung alleys, ending with the Juragan Parkir Liar at dawn. Win the
// boss fight to finish the shift; hit 0 HP and the warung closes early.

import { CARD_POOL, STARTER_DECK, makeCard } from './cards.js';
import { ENEMIES, ENCOUNTERS, RELICS, EVENTS } from './enemies.js';

export const MAX_FLOOR = 8;
export const HAND_SIZE = 5;
export const BASE_ENERGY = 3;

// --- seeded RNG (mulberry32) -------------------------------------------------
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// --- run setup ---------------------------------------------------------------
export function createRun(seed = 1) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: 'map', // map | combat | reward | rest | event | shop | win | lose
    floor: 0, // rooms cleared so far; next room is floor+1
    hp: 72,
    maxHp: 72,
    gold: 40,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [],
    map: generateMap(rng),
    position: null, // {floor, col} of the room the player stands in
    combat: null,
    reward: null,
    event: null,
    log: ['Warung buka. Bertahan sampai fajar!'],
    stats: { fightsWon: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
  };
  return run;
}

// Branching map: floors 1..7 hold 2-3 rooms, floor 8 is the boss alone.
// Each room links to the nearest rooms on the next floor, so the player
// always has a real route choice but can never be stranded.
export function generateMap(rng) {
  const typeBag = [
    ['battle', 'battle'],
    ['battle', 'event'],
    ['battle', 'rest', 'battle'],
    ['elite', 'battle'],
    ['rest', 'event', 'shop'],
    ['battle', 'elite'],
    ['rest', 'battle'],
  ];
  const floors = [];
  for (let f = 0; f < MAX_FLOOR - 1; f++) {
    const types = shuffle(rng, [...typeBag[f]]);
    floors.push(types.map((type, col) => ({ floor: f + 1, col, type, links: [], done: false })));
  }
  floors.push([{ floor: MAX_FLOOR, col: 0, type: 'boss', links: [], done: false }]);
  for (let f = 0; f < floors.length - 1; f++) {
    const here = floors[f];
    const next = floors[f + 1];
    for (const node of here) {
      const x = here.length === 1 ? 0.5 : node.col / (here.length - 1);
      const sorted = [...next].sort((a, b) => {
        const ax = next.length === 1 ? 0.5 : a.col / (next.length - 1);
        const bx = next.length === 1 ? 0.5 : b.col / (next.length - 1);
        return Math.abs(ax - x) - Math.abs(bx - x);
      });
      node.links = sorted.slice(0, Math.min(2, next.length)).map((n) => n.col);
    }
    // guarantee every next-floor room is reachable from somewhere
    for (const node of next) {
      if (!here.some((h) => h.links.includes(node.col))) {
        pick(rng, here).links.push(node.col);
      }
    }
  }
  return floors;
}

export function reachableNodes(run) {
  if (run.floor >= MAX_FLOOR) return [];
  const nextFloor = run.map[run.floor]; // floor index = rooms cleared
  if (!run.position) return nextFloor;
  const current = run.map[run.position.floor - 1][run.position.col];
  return nextFloor.filter((n) => current.links.includes(n.col));
}

function hasRelic(run, id) {
  return run.relics.some((r) => r.id === id);
}

function log(run, line) {
  run.log.push(line);
  if (run.log.length > 40) run.log.shift();
}

// --- entering rooms ------------------------------------------------------------
export function chooseNode(run, node) {
  if (run.screen !== 'map') return false;
  if (!reachableNodes(run).includes(node)) return false;
  run.position = { floor: node.floor, col: node.col };
  run.floor = node.floor;
  node.done = true;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'rest') {
    run.screen = 'rest';
    log(run, 'Pos ronda sepi. Istirahat atau asah resep?');
  } else if (node.type === 'shop') {
    run.screen = 'shop';
    run.shop = rollShop(run);
    log(run, 'Toko kelontong 24 jam. Belanja dulu?');
  } else {
    run.screen = 'event';
    run.event = { ...pick(run.rng, EVENTS), resolved: null };
    log(run, run.event.title);
  }
  return true;
}

function rollShop(run) {
  const cards = rollCardChoices(run, 3).map((card) => ({
    card,
    price: card.rarity === 'rare' ? 95 : card.rarity === 'uncommon' ? 65 : 45,
    sold: false,
  }));
  const relicPool = RELICS.filter((r) => !hasRelic(run, r.id));
  const relic = relicPool.length ? { ...pick(run.rng, relicPool), price: 110, sold: false } : null;
  return { cards, relic, healPrice: 35, healAmount: 18, healed: false };
}

export function buyShopCard(run, index) {
  const item = run.shop?.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.card);
  log(run, `Beli ${item.card.name} seharga ${item.price} gold.`);
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop?.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.relics.push(item);
  log(run, `Dapat jimat: ${item.name}.`);
  return true;
}

export function buyShopHeal(run) {
  const shop = run.shop;
  if (!shop || shop.healed || run.gold < shop.healPrice || run.hp >= run.maxHp) return false;
  run.gold -= shop.healPrice;
  shop.healed = true;
  run.hp = Math.min(run.maxHp, run.hp + shop.healAmount);
  log(run, `Makan kenyang di toko. +${shop.healAmount} HP.`);
  return true;
}

export function leaveRoom(run) {
  if (run.screen === 'shop' || run.screen === 'rest' || run.screen === 'event') {
    run.screen = 'map';
    run.shop = null;
    run.event = null;
    return true;
  }
  return false;
}

// --- rest & event ---------------------------------------------------------------
export function restHeal(run) {
  if (run.screen !== 'rest') return false;
  const amount = Math.round(run.maxHp * 0.3);
  run.hp = Math.min(run.maxHp, run.hp + amount);
  log(run, `Tidur di pos ronda. +${amount} HP.`);
  run.screen = 'map';
  return true;
}

export function restUpgrade(run, deckIndex) {
  if (run.screen !== 'rest') return false;
  const card = run.deck[deckIndex];
  if (!card || card.upgraded) return false;
  run.deck[deckIndex] = makeCard(card.id, true);
  log(run, `${card.name} diasah jadi ${run.deck[deckIndex].name}.`);
  run.screen = 'map';
  return true;
}

export function chooseEvent(run, index) {
  if (run.screen !== 'event' || !run.event || run.event.resolved) return false;
  const choice = run.event.choices[index];
  if (!choice) return false;
  const fx = choice.effect;
  if (fx.gold) {
    if (fx.gold < 0 && run.gold < -fx.gold) return false;
    run.gold += fx.gold;
    if (fx.gold > 0) run.stats.goldEarned += fx.gold;
  }
  if (fx.hp) run.hp = Math.max(1, run.hp + fx.hp);
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.relic) {
    const pool = RELICS.filter((r) => !hasRelic(run, r.id));
    if (pool.length) run.relics.push(pick(run.rng, pool));
    else run.gold += 40;
  }
  if (fx.card) {
    const pool = CARD_POOL.filter((c) => c.rarity === fx.card);
    run.deck.push(makeCard(pick(run.rng, pool).id));
  }
  if (fx.upgrade) {
    const candidates = run.deck.map((c, i) => (c.upgraded ? -1 : i)).filter((i) => i >= 0);
    if (candidates.length) {
      const i = pick(run.rng, candidates);
      run.deck[i] = makeCard(run.deck[i].id, true);
    }
  }
  run.event.resolved = choice.result;
  log(run, choice.result);
  return true;
}

// --- combat ---------------------------------------------------------------------
function encounterFor(run, kind) {
  if (kind === 'boss') return ENCOUNTERS.boss[0];
  if (kind === 'elite') return pick(run.rng, ENCOUNTERS.elite);
  const band = run.floor <= 2 ? 'early' : run.floor <= 5 ? 'mid' : 'late';
  return pick(run.rng, ENCOUNTERS[band]);
}

export function startCombat(run, kind) {
  const ids = encounterFor(run, kind);
  const enemies = ids.map((id) => {
    const def = ENEMIES[id];
    const hp = def.hp[0] + Math.floor(run.rng() * (def.hp[1] - def.hp[0] + 1));
    return {
      id, name: def.name, icon: def.icon, tier: def.tier,
      hp, maxHp: hp, block: 0, burn: 0, weak: 0, vuln: 0, strength: 0,
      moveIndex: Math.floor(run.rng() * def.moves.length),
      intent: null,
    };
  });
  run.combat = {
    kind,
    turn: 0,
    energy: BASE_ENERGY,
    maxEnergy: BASE_ENERGY,
    block: hasRelic(run, 'jimat') ? 6 : 0,
    strength: 0,
    weak: 0,
    vuln: 0,
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies,
    target: 0,
    over: false,
  };
  run.screen = 'combat';
  for (const enemy of enemies) rollIntent(run, enemy);
  log(run, `${enemies.map((e) => e.name).join(' & ')} menghadang!`);
  beginPlayerTurn(run, true);
}

function rollIntent(run, enemy) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIndex % def.moves.length];
  enemy.moveIndex += 1;
  enemy.intent = { ...move, hits: move.hits ?? 1 };
}

export function intentDamage(enemy) {
  if (!enemy.intent || enemy.intent.kind !== 'attack') return 0;
  let dmg = enemy.intent.dmg + enemy.strength;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  return Math.max(0, dmg);
}

function drawCards(run, count) {
  const c = run.combat;
  for (let i = 0; i < count; i++) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(run.rng, c.discardPile);
      c.discardPile = [];
      log(run, 'Tumpukan buangan dikocok ulang.');
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
    else c.discardPile.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  c.block = first ? c.block : 0;
  c.energy = c.maxEnergy + (first && hasRelic(run, 'termos') ? 1 : 0);
  drawCards(run, HAND_SIZE + (first && hasRelic(run, 'lampu') ? 1 : 0));
}

function damageEnemy(run, enemy, raw) {
  let dmg = raw;
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  run.stats.damageDealt += dealt;
  return dealt;
}

function damagePlayer(run, raw) {
  const c = run.combat;
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  run.hp -= dmg - blocked;
  return dmg - blocked;
}

/** Play hand[index] at enemies[targetIndex] (aoe cards ignore the target). */
export function playCard(run, handIndex, targetIndex = run.combat?.target ?? 0) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  const card = c.hand[handIndex];
  if (!card || card.cost > c.energy) return false;
  const alive = c.enemies.filter((e) => e.hp > 0);
  let target = c.enemies[targetIndex];
  if (!target || target.hp <= 0) target = alive[0];
  if (!target) return false;

  c.energy -= card.cost;
  c.hand.splice(handIndex, 1);
  run.stats.cardsPlayed += 1;

  const targets = card.aoe ? alive : [target];
  if (card.dmg) {
    let perHit = card.dmg + c.strength + (hasRelic(run, 'sendok') ? 1 : 0);
    if (c.weak > 0) perHit = Math.max(0, Math.floor(perHit * 0.75)); // Lemas
    for (const enemy of targets) {
      for (let h = 0; h < (card.hits ?? 1) && enemy.hp > 0; h++) {
        damageEnemy(run, enemy, perHit);
      }
    }
    log(run, `${card.name} menghantam ${card.aoe ? 'semua musuh' : target.name}!`);
  }
  if (card.burn) for (const enemy of targets) if (enemy.hp > 0) enemy.burn += card.burn;
  if (card.weak) for (const enemy of targets) if (enemy.hp > 0) enemy.weak += card.weak;
  if (card.vuln) for (const enemy of targets) if (enemy.hp > 0) enemy.vuln += card.vuln;
  if (card.block) c.block += card.block;
  if (card.heal) run.hp = Math.min(run.maxHp, run.hp + card.heal);
  if (card.strength) c.strength += card.strength;
  if (card.energy) c.energy += card.energy;
  if (card.draw) drawCards(run, card.draw);

  if (card.exhaust || card.type === 'power') c.exhaustPile.push(card);
  else c.discardPile.push(card);

  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over || run.screen !== 'combat') return false;
  c.discardPile.push(...c.hand);
  c.hand = [];

  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    // Pedas burns before the enemy acts.
    if (enemy.burn > 0) {
      enemy.hp -= enemy.burn;
      log(run, `${enemy.name} kepedasan! −${enemy.burn} HP.`);
      enemy.burn -= 1;
      if (enemy.hp <= 0) continue;
    }
    enemy.block = 0;
    const intent = enemy.intent;
    if (intent.kind === 'attack') {
      const perHit = intentDamage(enemy);
      for (let h = 0; h < intent.hits && run.hp > 0; h++) {
        const taken = damagePlayer(run, perHit);
        log(run, `${enemy.name}: ${intent.label} −${taken} HP.`);
      }
    } else if (intent.kind === 'block') {
      enemy.block += intent.amount;
      log(run, `${enemy.name}: ${intent.label} (+${intent.amount} Block).`);
    } else if (intent.kind === 'buff') {
      enemy.strength += intent.strength;
      log(run, `${enemy.name}: ${intent.label} (+${intent.strength} kekuatan).`);
    } else if (intent.kind === 'debuff') {
      if (intent.weak) c.weak += intent.weak;
      if (intent.vuln) c.vuln += intent.vuln;
      log(run, `${enemy.name}: ${intent.label}.`);
    }
    if (enemy.weak > 0) enemy.weak -= 1;
    if (enemy.vuln > 0) enemy.vuln -= 1;
    rollIntent(run, enemy);
    if (run.hp <= 0) break;
  }

  if (run.hp <= 0) {
    run.hp = 0;
    c.over = true;
    run.screen = 'lose';
    log(run, 'Warung tutup lebih awal…');
    return true;
  }
  if (checkCombatEnd(run)) return true;

  if (c.weak > 0) c.weak -= 1;
  if (c.vuln > 0) c.vuln -= 1;
  beginPlayerTurn(run);
  return true;
}

function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  if (!c.enemies.every((e) => e.hp <= 0)) return false;
  c.over = true;
  run.stats.fightsWon += 1;
  if (hasRelic(run, 'ember')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (c.kind === 'boss') {
    run.screen = 'win';
    log(run, 'Fajar tiba! Juragan Parkir Liar kabur. Warung selamat!');
    return true;
  }
  const base = c.kind === 'elite' ? 55 + Math.floor(run.rng() * 25) : 18 + Math.floor(run.rng() * 16);
  const gold = Math.round(base * (hasRelic(run, 'dompet') ? 1.4 : 1));
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relicPool = RELICS.filter((r) => !hasRelic(run, r.id));
  run.reward = {
    gold,
    cards: rollCardChoices(run, 3),
    relic: c.kind === 'elite' && relicPool.length ? pick(run.rng, relicPool) : null,
    picked: false,
  };
  if (run.reward.relic) run.relics.push(run.reward.relic);
  run.screen = 'reward';
  log(run, `Menang! Dapat ${gold} gold. Pilih satu kartu resep.`);
  return true;
}

export function rollCardChoices(run, count) {
  const choices = [];
  const seen = new Set();
  let guard = 0;
  while (choices.length < count && guard++ < 60) {
    const roll = run.rng();
    const rarity = roll < 0.55 ? 'common' : roll < 0.87 ? 'uncommon' : 'rare';
    const pool = CARD_POOL.filter((c) => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const def = pick(run.rng, pool);
    seen.add(def.id);
    choices.push(makeCard(def.id));
  }
  return choices;
}

export function pickReward(run, index) {
  if (run.screen !== 'reward' || !run.reward || run.reward.picked) return false;
  if (index >= 0) {
    const card = run.reward.cards[index];
    if (!card) return false;
    run.deck.push(card);
    log(run, `${card.name} masuk dek.`);
  } else {
    log(run, 'Lewati kartu. Dek tetap ramping.');
  }
  run.reward.picked = true;
  run.reward = null;
  run.combat = null;
  run.screen = 'map';
  return true;
}

/** Score shown on the win/lose screens. */
export function runScore(run) {
  return (
    run.stats.fightsWon * 100 +
    run.floor * 40 +
    run.gold +
    Math.max(0, run.hp) * 2 +
    run.deck.length * 5 +
    run.relics.length * 60 +
    (run.screen === 'win' ? 500 : 0)
  );
}
