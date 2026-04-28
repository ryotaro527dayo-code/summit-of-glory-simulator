const STORAGE_KEY = "savage-survival-simulator:v2";
const matchTemplate = document.querySelector("#match-template");
const fighterTemplate = document.querySelector("#fighter-template");
const matchesEl = document.querySelector("#matches");

const defaultData = [
  {
    actualWinner: "b",
    a: { characterName: "A1 Ratnik", odds: 1.85, tier: 8, soldiers: 120499, deadSoldiers: 120499, kills: 25459, soldierBuff: 0, dinoBuff: 0, dinoPressure: 0, skill: 0, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, displayPowerDelta: -569555, attackBuff: 108.81, defenseBuff: 96.31, hpBuff: 3.38, damageBuff: 2.75, beastPower: 0 },
    b: { characterName: "B1 준준", odds: 2.05, tier: 8, soldiers: 175700, deadSoldiers: 25459, kills: 120499, soldierBuff: 0, dinoBuff: 0, dinoPressure: 0, skill: 0, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, displayPowerDelta: -97680, attackBuff: 197.25, defenseBuff: 190.13, hpBuff: 11.5, damageBuff: 11.63, beastPower: 0 },
  },
  {
    actualWinner: "",
    a: { characterName: "左 2番手", odds: 1.92, tier: 9, soldiers: 72000, deadSoldiers: 21000, kills: 35000, soldierBuff: 160, dinoBuff: 18, dinoPressure: 6, skill: 15, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
    b: { characterName: "右 2番手", odds: 1.95, tier: 9, soldiers: 76000, deadSoldiers: 17000, kills: 33000, soldierBuff: 154, dinoBuff: 25, dinoPressure: 4, skill: 12, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
  },
  {
    actualWinner: "",
    a: { characterName: "左 3番手", odds: 2.1, tier: 7, soldiers: 105000, deadSoldiers: 44000, kills: 46000, soldierBuff: 118, dinoBuff: 15, dinoPressure: 10, skill: 16, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
    b: { characterName: "右 3番手", odds: 1.78, tier: 8, soldiers: 96000, deadSoldiers: 22000, kills: 41000, soldierBuff: 130, dinoBuff: 22, dinoPressure: 9, skill: 14, synergy: 0, formationPower: 0, displayPowerBefore: 0, displayPowerAfter: 0, attackBuff: 0, defenseBuff: 0, hpBuff: 0, damageBuff: 0, beastPower: 0 },
  },
];

const saved = loadSavedData();
let state = normalizeState(saved?.state || defaultData);

function normalizeFighter(fighter, fallbackName) {
  return {
    characterName: fallbackName,
    odds: 2,
    tier: 1,
    soldiers: 0,
    deadSoldiers: 0,
    kills: 0,
    soldierBuff: 0,
    dinoBuff: 0,
    dinoPressure: 0,
    skill: 0,
    synergy: 0,
    formationPower: 0,
    displayPowerBefore: 0,
    displayPowerAfter: 0,
    displayPowerDelta: 0,
    unitBreakdown: [],
    attackBuff: 0,
    defenseBuff: 0,
    hpBuff: 0,
    damageBuff: 0,
    beastPower: 0,
    ...fighter,
  };
}

function normalizeState(matches) {
  return Array.from({ length: 3 }, (_, index) => {
    const match = matches[index] || {};
    return {
      actualWinner: match.actualWinner || "",
      a: normalizeFighter(match.a, `左 ${index + 1}番手`),
      b: normalizeFighter(match.b, `右 ${index + 1}番手`),
    };
  });
}

function loadSavedData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function collectControls() {
  return {
    iterations: document.querySelector("#iterations").value,
    variance: document.querySelector("#variance").value,
    lossWeight: document.querySelector("#loss-weight").value,
  };
}

function restoreControls(controls = {}) {
  if (controls.iterations) document.querySelector("#iterations").value = controls.iterations;
  if (controls.variance) document.querySelector("#variance").value = controls.variance;
  if (controls.lossWeight) document.querySelector("#loss-weight").value = controls.lossWeight;
}

function saveData() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      version: 2,
      savedAt: new Date().toISOString(),
      controls: collectControls(),
      state,
    }),
  );
}

function createFighter(data) {
  const node = fighterTemplate.content.cloneNode(true);

  Object.entries({
    characterName: ".character-name",
    odds: ".odds",
    tier: ".tier",
    soldiers: ".soldiers",
    deadSoldiers: ".dead-soldiers",
    kills: ".kills",
    soldierBuff: ".soldier-buff",
    dinoBuff: ".dino-buff",
    dinoPressure: ".dino-pressure",
    skill: ".skill",
    synergy: ".synergy",
    formationPower: ".formation-power",
    displayPowerBefore: ".display-power-before",
    displayPowerAfter: ".display-power-after",
    displayPowerDelta: ".display-power-delta",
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
    const actualWinner = node.querySelector(".actual-winner");
    node.querySelector(".match-label").textContent = `MATCH ${index + 1}`;
    node.querySelector(".match-title").textContent = `${match.a.characterName || "左"} vs ${match.b.characterName || "右"}`;
    actualWinner.value = match.actualWinner || "";
    actualWinner.dataset.match = index;
    actualWinner.addEventListener("change", handleActualWinner);
    fighterA.dataset.side = "a";
    fighterA.dataset.match = index;
    fighterB.dataset.side = "b";
    fighterB.dataset.match = index;
    fighterA.append(createFighter(match.a));
    fighterB.append(createFighter(match.b));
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
  saveData();
}

function handleActualWinner(event) {
  const matchIndex = Number(event.target.dataset.match);
  state[matchIndex].actualWinner = event.target.value;
  calculate();
  saveData();
}

function getNumber(id) {
  return Number(document.querySelector(`#${id}`).value);
}

function powerScore(fighter, soldiers = fighter.soldiers) {
  const base = Math.max(0, soldiers) * Math.max(1, fighter.tier);
  const advancedBuff = fighter.attackBuff * 0.35 + fighter.defenseBuff * 0.25 + fighter.hpBuff * 0.2 + fighter.damageBuff * 0.2;
  const buffMultiplier = 1 + (fighter.soldierBuff + fighter.dinoBuff + fighter.skill + fighter.synergy + advancedBuff - fighter.dinoPressure) / 100;
  const killBonus = Math.sqrt(Math.max(0, fighter.kills)) * Math.max(1, fighter.tier);
  const formationBonus = Math.max(0, fighter.formationPower) * 0.08;
  const beastBonus = Math.max(0, fighter.beastPower) * 4;
  return Math.max(1, base * Math.max(0.1, buffMultiplier) + killBonus + formationBonus + beastBonus);
}

function powerBreakdown(fighter) {
  const soldiers = Math.max(0, fighter.soldiers);
  const deadSoldiers = Math.min(soldiers, Math.max(0, fighter.deadSoldiers || 0));
  const aliveSoldiers = Math.max(0, soldiers - deadSoldiers);
  const estimatedBefore = powerScore(fighter, soldiers);
  const estimatedCurrent = powerScore(fighter, aliveSoldiers);
  const displayBefore = Math.max(0, fighter.displayPowerBefore || 0);
  const displayAfter = Math.max(0, fighter.displayPowerAfter || 0);
  const displayDelta = Number(fighter.displayPowerDelta || 0);
  const hasDisplayedRange = displayBefore > 0 || displayAfter > 0;
  const before = displayBefore || estimatedBefore;
  const current = hasDisplayedRange ? displayAfter || estimatedCurrent : Math.max(1, estimatedBefore + displayDelta);
  const drop = Math.max(0, before - current);
  const dropRate = before > 0 ? drop / before : 0;
  return { before, current, drop, dropRate, aliveSoldiers, deadSoldiers, estimatedBefore, estimatedCurrent, displayDelta };
}

function randomNormal() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function duelProbability(a, b) {
  const aBreakdown = powerBreakdown(a);
  const bBreakdown = powerBreakdown(b);
  const lossWeight = getNumber("loss-weight");
  const aPower = aBreakdown.current * Math.max(0.15, 1 - aBreakdown.dropRate * lossWeight);
  const bPower = bBreakdown.current * Math.max(0.15, 1 - bBreakdown.dropRate * lossWeight);
  const gap = Math.log(aPower / bPower);
  const variance = getNumber("variance") / 100;
  const logistic = 1 / (1 + Math.exp(-(gap / Math.max(0.04, variance))));
  return Math.min(0.97, Math.max(0.03, logistic));
}

function runSeries(matchProbabilities, iterations) {
  let teamAWins = 0;
  let patternA30 = 0;
  let patternA21 = 0;
  let patternB30 = 0;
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
      if (aScore === 3) patternA30 += 1;
      else patternA21 += 1;
    } else if (bScore === 3) {
      patternB30 += 1;
    } else {
      patternB21 += 1;
    }
  }

  return { teamAWins, patternA30, patternA21, patternB30, patternB21, singleWins };
}

function summarizeActualResults(probabilities) {
  const filled = state.filter((match) => match.actualWinner).length;
  const aWins = state.filter((match) => match.actualWinner === "a").length;
  const bWins = state.filter((match) => match.actualWinner === "b").length;
  const hits = state.filter((match, index) => {
    if (!match.actualWinner) return false;
    const predicted = probabilities[index] >= 0.5 ? "a" : "b";
    return predicted === match.actualWinner;
  }).length;

  return { filled, aWins, bWins, hits };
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
  const actual = summarizeActualResults(probabilities);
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
    ["左 3-0", result.patternA30],
    ["左 2-1", result.patternA21],
    ["右 3-0", result.patternB30],
    ["右 2-1", result.patternB21],
  ].sort((a, b) => b[1] - a[1]);
  document.querySelector("#series-pattern").textContent = `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`;

  document.querySelector("#actual-result").textContent = actual.filled ? `左 ${actual.aWins} - 右 ${actual.bWins}` : "未入力";
  document.querySelector("#model-accuracy").textContent = actual.filled ? `予測一致 ${actual.hits}/${actual.filled}` : "実際の勝者を選択";

  document.querySelectorAll(".match-card").forEach((card, index) => {
    const match = state[index];
    const aPower = powerBreakdown(match.a);
    const bPower = powerBreakdown(match.b);
    const winrate = result.singleWins[index] / iterations;
    const predictedWinner = probabilities[index] >= 0.5 ? "a" : "b";
    const predictionCheck = card.querySelector(".prediction-check");
    card.querySelector(".match-title").textContent = `${match.a.characterName || "左"} vs ${match.b.characterName || "右"}`;
    card.querySelector(".match-winrate").textContent = `左 ${formatPercent(winrate)}`;
    card.querySelector(".fighter-a .power-before").textContent = formatNumber(aPower.before);
    card.querySelector(".fighter-a .power-score").textContent = formatNumber(aPower.current);
    card.querySelector(".fighter-a .power-drop").textContent = `-${formatPercent(aPower.dropRate)}`;
    card.querySelector(".fighter-a .alive-soldiers").textContent = formatNumber(aPower.aliveSoldiers);
    card.querySelector(".fighter-b .power-before").textContent = formatNumber(bPower.before);
    card.querySelector(".fighter-b .power-score").textContent = formatNumber(bPower.current);
    card.querySelector(".fighter-b .power-drop").textContent = `-${formatPercent(bPower.dropRate)}`;
    card.querySelector(".fighter-b .alive-soldiers").textContent = formatNumber(bPower.aliveSoldiers);

    predictionCheck.classList.remove("is-hit", "is-miss");
    if (!match.actualWinner) {
      predictionCheck.textContent = `予測: ${predictedWinner === "a" ? "左" : "右"}`;
    } else if (match.actualWinner === predictedWinner) {
      predictionCheck.textContent = "予測一致";
      predictionCheck.classList.add("is-hit");
    } else {
      predictionCheck.textContent = `不一致: 予測は${predictedWinner === "a" ? "左" : "右"}`;
      predictionCheck.classList.add("is-miss");
    }
  });
}

function emptyFighter(name) {
  return normalizeFighter({}, name);
}

function handleControlInput() {
  calculate();
  saveData();
}

function exportData() {
  const payload = JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), controls: collectControls(), state }, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `savage-survival-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function importData(file) {
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const payload = JSON.parse(reader.result);
      state = normalizeState(payload.state || payload);
      restoreControls(payload.controls);
      saveData();
      render();
    } catch {
      alert("JSONを読み込めませんでした。");
    }
  });
  reader.readAsText(file);
}

document.querySelector("#iterations").addEventListener("input", handleControlInput);
document.querySelector("#variance").addEventListener("input", handleControlInput);
document.querySelector("#loss-weight").addEventListener("input", handleControlInput);
document.querySelector("#sample-data").addEventListener("click", () => {
  state = normalizeState(defaultData);
  saveData();
  render();
});
document.querySelector("#reset-data").addEventListener("click", () => {
  state = Array.from({ length: 3 }, (_, index) => ({
    actualWinner: "",
    a: emptyFighter(`左 ${index + 1}番手`),
    b: emptyFighter(`右 ${index + 1}番手`),
  }));
  saveData();
  render();
});
document.querySelector("#export-data").addEventListener("click", exportData);
document.querySelector("#import-data").addEventListener("click", () => document.querySelector("#import-file").click());
document.querySelector("#import-file").addEventListener("change", (event) => {
  const [file] = event.target.files;
  if (file) importData(file);
  event.target.value = "";
});

restoreControls(saved?.controls);
render();
