// Warung Tengah Malam — input wiring and screen flow. All rules live in
// state.js; this file only turns clicks and keys into engine calls and
// re-renders. Shot modes (?shot=combat|map|reward|win&seed=N) build a
// deterministic mid-run state so screenshots show the real game.

import {
  createRun, chooseNode, playCard, endTurn, pickReward, restHeal, restUpgrade,
  chooseEvent, leaveRoom, buyShopCard, buyShopRelic, buyShopHeal, reachableNodes,
} from './state.js';
import { renderHtml } from './render.js';
import { sfx, toggleMute } from './audio.js';
import { makeCard } from './cards.js';
import { RELICS } from './enemies.js';

const app = document.getElementById('app');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e9) + 1;

let run = createRun(seed);
const ui = { screen: 'title', overlay: null, shake: -1, hurt: false };

function render() {
  app.innerHTML = renderHtml(run, ui);
  const last = run.log[run.log.length - 1] ?? '';
  status.textContent = `${run.screen}. HP ${run.hp}/${run.maxHp}. ${last}`;
}

function freshRun() {
  run = createRun(Math.floor(Math.random() * 1e9) + 1);
  ui.screen = null;
  ui.overlay = null;
  render();
}

function afterAction(sound) {
  if (sound) sfx[sound]?.();
  if (run.screen === 'win') sfx.win();
  if (run.screen === 'lose') sfx.lose();
  render();
  ui.shake = -1;
  ui.hurt = false;
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const action = el.dataset.action;
  const index = Number(el.dataset.index ?? -1);

  if (action === 'start') { ui.screen = null; sfx.click(); render(); return; }
  if (action === 'restart') { sfx.click(); freshRun(); return; }
  if (action === 'mute') { toggleMute(); render(); return; }
  if (action === 'deck') { ui.overlay = 'deck'; render(); return; }
  if (action === 'help') { ui.overlay = 'help'; render(); return; }
  if (action === 'close-overlay') {
    if (event.target === el || el.classList.contains('bigbtn')) { ui.overlay = null; render(); }
    return;
  }
  if (ui.overlay) return;

  switch (action) {
    case 'node': {
      const node = run.map[Number(el.dataset.floor) - 1][Number(el.dataset.col)];
      if (chooseNode(run, node)) afterAction(run.screen === 'combat' ? 'hit' : 'click');
      break;
    }
    case 'target':
      if (run.combat) { run.combat.target = index; sfx.click(); render(); }
      break;
    case 'play': {
      const card = run.combat?.hand[index];
      const target = run.combat?.target ?? 0;
      if (card && playCard(run, index, target)) {
        ui.shake = card.dmg ? target : -1;
        afterAction(card.dmg ? 'hit' : card.heal ? 'heal' : card.block ? 'block' : 'play');
      }
      break;
    }
    case 'endturn': {
      const hpBefore = run.hp;
      if (endTurn(run)) {
        ui.hurt = run.hp < hpBefore;
        afterAction(ui.hurt ? 'hurt' : 'click');
      }
      break;
    }
    case 'reward': if (pickReward(run, index)) afterAction(index >= 0 ? 'coin' : 'click'); break;
    case 'heal': if (restHeal(run)) afterAction('heal'); break;
    case 'upgrade': if (restUpgrade(run, index)) afterAction('coin'); break;
    case 'event': if (chooseEvent(run, index)) afterAction('coin'); break;
    case 'leave': if (leaveRoom(run)) afterAction('click'); break;
    case 'buy-card': if (buyShopCard(run, index)) afterAction('coin'); break;
    case 'buy-relic': if (buyShopRelic(run)) afterAction('coin'); break;
    case 'buy-heal': if (buyShopHeal(run)) afterAction('heal'); break;
    default: break;
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { ui.overlay = null; render(); return; }
  if (ui.screen === 'title') {
    if (event.key === 'Enter' || event.key === ' ') { ui.screen = null; render(); }
    return;
  }
  const key = event.key.toLowerCase();
  if (key === 'm') { toggleMute(); render(); return; }
  if (key === 'd') { ui.overlay = ui.overlay === 'deck' ? null : 'deck'; render(); return; }
  if (key === 'h') { ui.overlay = ui.overlay === 'help' ? null : 'help'; render(); return; }
  if (ui.overlay) return;
  if ((run.screen === 'win' || run.screen === 'lose') && key === 'r') { freshRun(); return; }
  if (run.screen !== 'combat' || !run.combat) return;

  if (/^[1-9]$/.test(key)) {
    const index = Number(key) - 1;
    const card = run.combat.hand[index];
    if (card && playCard(run, index, run.combat.target)) {
      ui.shake = card.dmg ? run.combat.target : -1;
      afterAction(card.dmg ? 'hit' : 'play');
    }
  } else if (key === 'arrowleft' || key === 'arrowright') {
    const alive = run.combat.enemies.map((e, i) => (e.hp > 0 ? i : -1)).filter((i) => i >= 0);
    const pos = alive.indexOf(run.combat.target);
    const next = alive[(pos + (key === 'arrowright' ? 1 : -1) + alive.length) % alive.length];
    run.combat.target = next;
    render();
  } else if (key === 'e' || key === 'enter' || key === ' ') {
    event.preventDefault();
    const hpBefore = run.hp;
    if (endTurn(run)) { ui.hurt = run.hp < hpBefore; afterAction(ui.hurt ? 'hurt' : 'click'); }
  }
});

// --- deterministic screenshot states -----------------------------------------
function giveRelics(ids) {
  for (const id of ids) {
    const relic = RELICS.find((r) => r.id === id);
    if (relic && !run.relics.some((r) => r.id === id)) run.relics.push(relic);
  }
}

function setupShot(shot) {
  ui.screen = null;
  if (shot === 'map') {
    // Mid-run: three floors cleared, standing before an elite/rest/shop choice.
    run.floor = 3;
    run.hp = 54; run.gold = 128;
    run.deck.push(makeCard('sambal'), makeCard('wajan'), makeCard('es-teh'), makeCard('kopi-joss'));
    giveRelics(['termos', 'jimat']);
    for (let f = 0; f < 3; f++) run.map[f][0].done = true;
    run.position = { floor: 3, col: 0 };
    run.map[2][0].links = run.map[3].map((n) => n.col);
    run.screen = 'map';
    run.log = ['Elite tumbang! Jimat Termos Ajaib didapat.', 'Pilih jalan berikutnya, Bang.'];
  } else if (shot === 'reward') {
    run.floor = 4; run.hp = 47; run.gold = 203;
    run.deck.push(makeCard('gorengan'), makeCard('sambal'));
    giveRelics(['termos', 'sendok', 'lampu']);
    run.reward = {
      gold: 68,
      cards: [makeCard('rendang'), makeCard('gerobak'), makeCard('dangdut')],
      relic: RELICS.find((r) => r.id === 'lampu'),
      picked: false,
    };
    run.screen = 'reward';
  } else if (shot === 'win') {
    run.floor = 8; run.hp = 31; run.gold = 164;
    run.deck.push(makeCard('wajan', true), makeCard('rendang'), makeCard('sambal-terasi'), makeCard('jamu'));
    giveRelics(['termos', 'jimat', 'sendok', 'ember']);
    run.stats = { fightsWon: 6, cardsPlayed: 74, damageDealt: 512, goldEarned: 430 };
    run.screen = 'win';
  } else {
    // combat (cover): floor 4 elite fight, statuses up, full hand.
    run.floor = 3; run.hp = 58; run.gold = 128;
    run.deck.push(makeCard('sambal'), makeCard('wajan'), makeCard('es-teh'), makeCard('kopi-joss'), makeCard('indomie'));
    giveRelics(['termos', 'jimat', 'sendok']);
    const elite = run.map[3].find((n) => n.type === 'elite') ?? run.map[3][0];
    run.position = { floor: 3, col: 0 };
    run.map[2][0].links = [elite.col];
    chooseNode(run, elite);
    const c = run.combat;
    c.turn = 3;
    c.block = 8;
    c.strength = 2;
    c.energy = 3;
    c.hand = [makeCard('wajan'), makeCard('sambal'), makeCard('kerupuk'), makeCard('es-teh'), makeCard('tusuk-sate', true)];
    c.drawPile = run.deck.slice(0, 6).map((card) => ({ ...card }));
    c.discardPile = run.deck.slice(6, 9).map((card) => ({ ...card }));
    const enemy = c.enemies[0];
    enemy.hp = Math.round(enemy.maxHp * 0.62);
    enemy.burn = 4;
    enemy.vuln = 1;
    enemy.intent = { kind: 'attack', dmg: 11, hits: 1, label: enemy.id === 'pocong' ? 'Loncat sundul' : 'Orasi keras' };
    run.log = [`${enemy.name} kepedasan! −4 HP.`, 'Intent musuh: menyerang 11. Blokir atau habisi?'];
  }
}

const shot = params.get('shot');
if (shot) setupShot(shot);
render();

// Exposed for local play-testing in the console; harmless in production.
window.warung = { get run() { return run; }, reachableNodes };
