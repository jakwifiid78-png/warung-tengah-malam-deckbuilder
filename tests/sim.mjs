// Autoplay balance simulator: a greedy bot plays full runs through the
// exact engine the browser uses. Run: node tests/sim.mjs [runs]
import {
  createRun, chooseNode, playCard, endTurn, pickReward, restHeal, restUpgrade,
  chooseEvent, leaveRoom, buyShopCard, buyShopRelic, buyShopHeal,
  reachableNodes, intentDamage,
} from '../game/src/state.js';

function cardValue(card) {
  return (card.dmg ?? 0) * (card.hits ?? 1) * (card.aoe ? 1.7 : 1)
    + (card.block ?? 0) * 0.9 + (card.burn ?? 0) * 1.6 + (card.draw ?? 0) * 3
    + (card.energy ?? 0) * 3 + (card.heal ?? 0) * 0.8 + (card.strength ?? 0) * 4
    + (card.weak ?? 0) * 2.5 + (card.vuln ?? 0) * 2.5 - card.cost * 1.2;
}

function botCombat(run) {
  let guard = 0;
  while (run.screen === 'combat' && guard++ < 200) {
    const c = run.combat;
    const incoming = c.enemies.filter((e) => e.hp > 0)
      .reduce((sum, e) => sum + intentDamage(e) * (e.intent?.hits ?? 1), 0);
    // Play the best affordable card; prefer block when a big hit is coming.
    let best = -1; let bestScore = -Infinity;
    c.hand.forEach((card, i) => {
      if (card.cost > c.energy) return;
      let score = cardValue(card);
      if (incoming - c.block > 6 && card.block) score += card.block * 1.4;
      if (card.heal && run.hp > run.maxHp - 8) score -= 6;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best === -1) { endTurn(run); continue; }
    const target = c.enemies.reduce((low, e, i) =>
      (e.hp > 0 && (low === -1 || e.hp < c.enemies[low].hp) ? i : low), -1);
    if (!playCard(run, best, target)) endTurn(run);
  }
}

function botRun(seed) {
  const run = createRun(seed);
  let guard = 0;
  while (!['win', 'lose'].includes(run.screen) && guard++ < 300) {
    if (run.screen === 'map') {
      const options = reachableNodes(run);
      if (!options.length) break;
      const prefer = run.hp < 26 ? ['rest', 'shop', 'event', 'battle', 'elite', 'boss']
        : ['elite', 'battle', 'event', 'shop', 'rest', 'boss'];
      options.sort((a, b) => prefer.indexOf(a.type) - prefer.indexOf(b.type));
      chooseNode(run, options[0]);
    } else if (run.screen === 'combat') botCombat(run);
    else if (run.screen === 'reward') {
      const best = run.reward.cards.reduce((bi, card, i) =>
        (cardValue(card) > cardValue(run.reward.cards[bi]) ? i : bi), 0);
      pickReward(run, best);
    } else if (run.screen === 'rest') {
      const idx = run.deck.findIndex((c) => !c.upgraded && c.dmg);
      if (run.hp < run.maxHp * 0.55 || idx === -1) restHeal(run);
      else restUpgrade(run, idx);
    } else if (run.screen === 'event') {
      if (!chooseEvent(run, 0)) chooseEvent(run, 1);
      leaveRoom(run);
    } else if (run.screen === 'shop') {
      buyShopRelic(run);
      for (let i = 0; i < 3; i++) buyShopCard(run, i);
      buyShopHeal(run);
      leaveRoom(run);
    } else break;
  }
  return run;
}

const runs = Number(process.argv[2]) || 500;
let wins = 0; let floors = 0; let hpLeft = 0;
const deathFloors = {};
for (let seed = 1; seed <= runs; seed++) {
  const run = botRun(seed);
  if (run.screen === 'win') { wins++; hpLeft += run.hp; }
  else deathFloors[run.floor] = (deathFloors[run.floor] ?? 0) + 1;
  floors += run.floor;
}
console.log(JSON.stringify({
  runs, wins, winRate: +(wins / runs).toFixed(3),
  avgFloor: +(floors / runs).toFixed(2),
  avgHpOnWin: wins ? +(hpLeft / wins).toFixed(1) : 0,
  deathFloors,
}, null, 2));
