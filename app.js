const matchTemplate = document.querySelector("#match-template");
const fighterTemplate = document.querySelector("#fighter-template");
const matchesEl = document.querySelector("#matches");

const fields = [
  "characterName",
  "odds",
  "tier",
  "soldiers",
  "kills",
  "soldierBuff",
  "dinoBuff",
  "dinoPressure",
  "skill",
  "synergy",
  "formationPower",
  "attackBuff",
  "defenseBuff",
  "hpBuff",
  "damageBuff",
  "beastPower",
];

const defaultData = [
  {
    a: { characterName: "Ratnik", odds: 1.85, tier: 8, soldiers: 120499, kills: 0, soldierBuff: 0, dinoBuff: 0, dinoPressure: 0, skill: 0, synergy: 0, formationPower: 10660544, attackBuff: 119.25, defenseBuff: 111.25, hpBuff: 3.38, damageBuff: 2.75, beastPower: 0 },
    b: { characterName: "敵 1番手", odds: 2.05, tier: 8, soldiers: 0, kills: 0, soldierBuff: 0, dinoBuff: 0, dinoPressure: 0, skill: 0, synergy: 0, formationPower: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
  },
  {
    a: { characterName: "左 2番手", odds: 1.92, tier: 9, soldiers: 72000, kills: 35000, soldierBuff: 160, dinoBuff: 18, dinoPressure: 6, skill: 15, synergy: 0, formationPower: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
    b: { characterName: "右 2番手", odds: 1.95, tier: 9, soldiers: 76000, kills: 33000, soldierBuff: 154, dinoBuff: 25, dinoPressure: 4, skill: 12, synergy: 0, formationPower: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
  },
  {
    a: { characterName: "左 3番手", odds: 2.1, tier: 7, soldiers: 105000, kills: 46000, soldierBuff: 118, dinoBuff: 15, dinoPressure: 10, skill: 16, synergy: 0, formationPower: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
    b: { characterName: "右 3番手", odds: 1.78, tier: 8, soldiers: 96000, kills: 41000, soldierBuff: 130, dinoBuff: 22, dinoPressure: 9, skill: 14, synergy: 0, formationPower: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
  },
];

let state = structuredClone(defaultData);

function createFighter(side, data, matchIndex) {
  const node = fighterTemplate.content.cloneNode(true);

  Object.entries({
    characterName: ".character-name",
    odds: ".odds",
    tier: ".tier",
    soldiers: ".soldiers",
    kills: ".kills",
    soldierBuff: ".soldier-buff",
    dinoBuff: ".dino-buff",
    dinoPressure: ".dino-pressure",
    skill: ".skill",
    synergy: ".synergy",
    formationPower: ".formation-power",
    attackBuff: ".attack-buff",
    defenseBuff: ".defense-buff",
    hpBuff: ".hp-buff",
    damageBuff: ".damage-buff",
    beastPower: ".beast-power",
  }).forEach(([key, selector]) => {
    const input = node.querySelector(selector);
    input.value = data[key] ?? "";
    input.dataset.key = key;
    input.addEventListener("input", handleInput);
  });

  return node;
}

function render() {
  matchesEl.innerHTML = "";
  state.forEach((match, index) => {
    const node = matchTemplate.content.cloneNode(true);
    const fighterA = node.querySelector(".fighter-a");
    const fighterB = node.querySelector(".fighter-b");
    node.querySelector(".match-label").textContent = `MATCH ${index + 1}`;
    node.querySelector(".match-title").textContent = `${match.a.characterName || "左"} vs ${match.b.characterName || "右"}`;
    fighterA.dataset.side = "a";
    fighterA.dataset.match = index;
    fighterB.dataset.side = "b";
    fighterB.dataset.match = index;
    fighterA.append(createFighter("a", match.a, index));
    fighterB.append(createFighter("b", match.b, index));
    matchesEl.append(node);
  });
  calculate();
}

function handleInput(event) {
  const input = event.target;
  const fighter = input.closest(".fighter");
  const matchIndex = Number(fighter.dataset.match);
  const side = fighter.dataset.side;
  const key = input.dataset.key;
  state[matchIndex][side][key] = key === "characterName" ? input.value : Number(input.value || 0);
  calculate();
}

function getNumber(id) {
  return Number(document.querySelector(`#${id}`).value);
}

function powerScore(fighter) {
  const base = Math.max(0, fighter.soldiers) * Math.max(1, fighter.tier);
  const advancedBuff = fighter.attackBuff * 0.35 + fighter.defenseBuff * 0.25 + fighter.hpBuff * 0.2 + fighter.damageBuff * 0.2;
  const buffMultiplier = 1 + (fighter.soldierBuff + fighter.dinoBuff + fighter.skill + fighter.synergy + advancedBuff - fighter.dinoPressure) / 100;
  const killBonus = Math.sqrt(Math.max(0, fighter.kills)) * getNumber("kill-weight") * Math.max(1, fighter.tier);
  const formationBonus = Math.max(0, fighter.formationPower) * 0.08;
  const beastBonus = Math.max(0, fighter.beastPower) * 4;
  return Math.max(1, base * Math.max(0.1, buffMultiplier) + killBonus + formationBonus + beastBonus);
}

function randomNormal() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function duelProbability(a, b) {
  const aPower = powerScore(a);
  const bPower = powerScore(b);
  const gap = Math.log(aPower / bPower);
  const variance = getNumber("variance") / 100;
  const logistic = 1 / (1 + Math.exp(-(gap / Math.max(0.04, variance))));
  return Math.min(0.97, Math.max(0.03, logistic));
}

function runSeries(matchProbabilities, iterations) {
  let teamAWins = 0;
  let patternA20 = 0;
  let patternA21 = 0;
  let patternB20 = 0;
  let patternB21 = 0;
  const singleWins = [0, 0, 0];

  for (let i = 0; i < iterations; i += 1) {
    let aScore = 0;
    let bScore = 0;
    for (let j = 0; j < 3; j += 1) {
      const noise = randomNormal() * 0.015;
      const aWins = Math.random() < Math.min(0.99, Math.max(0.01, matchProbabilities[j] + noise));
      if (aWins) {
        aScore += 1;
        singleWins[j] += 1;
      } else {
        bScore += 1;
      }
    }
    if (aScore > bScore) {
      teamAWins += 1;
      if (aScore === 3) patternA20 += 1;
      else patternA21 += 1;
    } else if (bScore === 3) {
      patternB20 += 1;
    } else {
      patternB21 += 1;
    }
  }

  return { teamAWins, patternA20, patternA21, patternB20, patternB21, singleWins };
}

function formatPercent(value) {
  return `${(value * 100).toFixed(1)}%`;
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("ja-JP");
}

function expectedValue(probability, odds) {
  return probability * odds - 1;
}

function calculate() {
  const iterations = getNumber("iterations");
  document.querySelector("#run-count").textContent = iterations.toLocaleString("ja-JP");

  const probabilities = state.map((match) => duelProbability(match.a, match.b));
  const result = runSeries(probabilities, iterations);
  const aSeries = result.teamAWins / iterations;
  const bSeries = 1 - aSeries;
  const aOdds = state.reduce((sum, match) => sum + Number(match.a.odds || 1), 0) / 3;
  const bOdds = state.reduce((sum, match) => sum + Number(match.b.odds || 1), 0) / 3;
  const aEv = expectedValue(aSeries, aOdds);
  const bEv = expectedValue(bSeries, bOdds);

  document.querySelector("#team-a-series").textContent = formatPercent(aSeries);
  document.querySelector("#team-b-series").textContent = formatPercent(bSeries);
  document.querySelector("#team-a-meter").style.width = `${aSeries * 100}%`;
  document.querySelector("#team-b-meter").style.width = `${bSeries * 100}%`;
  document.querySelector("#team-a-ev").textContent = `期待値: ${aEv >= 0 ? "+" : ""}${aEv.toFixed(3)}`;
  document.querySelector("#team-b-ev").textContent = `期待値: ${bEv >= 0 ? "+" : ""}${bEv.toFixed(3)}`;

  const edge = Math.abs(aSeries - bSeries);
  const recommendation = aEv === bEv ? "様子見" : aEv > bEv ? "左チーム" : "右チーム";
  document.querySelector("#recommended-side").textContent = recommendation;
  document.querySelector("#edge-rate").textContent = formatPercent(edge);
  document.querySelector("#confidence").textContent = edge > 0.18 ? "優位差大" : edge > 0.08 ? "優位差あり" : "接戦";

  const patterns = [
    ["左 3-0", result.patternA20],
    ["左 2-1", result.patternA21],
    ["右 3-0", result.patternB20],
    ["右 2-1", result.patternB21],
  ].sort((a, b) => b[1] - a[1]);
  document.querySelector("#series-pattern").textContent = `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`;

  document.querySelectorAll(".match-card").forEach((card, index) => {
    const match = state[index];
    const aPower = powerScore(match.a);
    const bPower = powerScore(match.b);
    const winrate = result.singleWins[index] / iterations;
    card.querySelector(".match-title").textContent = `${match.a.characterName || "左"} vs ${match.b.characterName || "右"}`;
    card.querySelector(".match-winrate").textContent = `左 ${formatPercent(winrate)}`;
    card.querySelector(".fighter-a .power-score").textContent = formatNumber(aPower);
    card.querySelector(".fighter-b .power-score").textContent = formatNumber(bPower);
  });
}

document.querySelector("#iterations").addEventListener("input", calculate);
document.querySelector("#variance").addEventListener("input", calculate);
document.querySelector("#kill-weight").addEventListener("input", calculate);
document.querySelector("#sample-data").addEventListener("click", () => {
  state = structuredClone(defaultData);
  render();
});
document.querySelector("#reset-data").addEventListener("click", () => {
  const emptyFighter = (name) => ({
    characterName: name,
    odds: 2,
    tier: 1,
    soldiers: 0,
    kills: 0,
    soldierBuff: 0,
    dinoBuff: 0,
    dinoPressure: 0,
    skill: 0,
    synergy: 0,
    formationPower: 0,
    attackBuff: 0,
    defenseBuff: 0,
    hpBuff: 0,
    damageBuff: 0,
    beastPower: 0,
  });
  state = Array.from({ length: 3 }, (_, index) => ({
    a: emptyFighter(`左 ${index + 1}番手`),
    b: emptyFighter(`右 ${index + 1}番手`),
  }));
  render();
});

render();
