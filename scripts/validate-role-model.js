const fs = require("fs");

const controls = {
  "#dino-weight": { value: 80, checked: false, addEventListener() {} },
  "#casualty-weight": { value: 55, checked: false, addEventListener() {} },
  "#variance": { value: 16, checked: false, addEventListener() {} },
  "#iterations": { value: 1000, checked: false, addEventListener() {} },
  "#trigger-skills": { value: 0, checked: false, addEventListener() {} },
};

global.document = {
  querySelector(selector) {
    return controls[selector] || {
      value: 0,
      checked: false,
      addEventListener() {},
      content: {
        cloneNode() {
          return { querySelector() { return null; } };
        },
      },
    };
  },
  createElement() {
    return {
      className: "",
      innerHTML: "",
      after() {},
      append() {},
      style: {},
      classList: { add() {} },
    };
  },
};

let source = fs.readFileSync("app.js", "utf8").replace(/loadData\(\);\s*$/, "");
source += `
battleData = JSON.parse(fs.readFileSync("samples/battle-01.json", "utf8"));
unitReference = JSON.parse(fs.readFileSync("samples/unit-reference.json", "utf8"));
repeatData = JSON.parse(fs.readFileSync("samples/repeat-results-2026-04-30.json", "utf8"));
lightweightRepeatData = JSON.parse(fs.readFileSync("samples/lightweight-repeats-2026-05-01.json", "utf8"));
beastBuffRules = JSON.parse(fs.readFileSync("samples/beast-buff-rules.json", "utf8"));
repeatCalibration = buildRepeatCalibration(repeatData, lightweightRepeatData);
buildUnitStats(unitReference);
const matches = [
  ...resolveMatches(battleData.matches).map((match) => ({ ...match, dataset: "battle-01" })),
  ...collectRepeatMatches(repeatData).map((match) => ({ ...match, dataset: "repeat-2026-04-30" })),
  ...collectRepeatMatches(lightweightRepeatData).map((match) => ({ ...match, dataset: "lightweight-2026-05-01" })),
];
const bad = [];
const rows = [];
for (const match of matches) {
  const a = sideModel(match.a);
  const b = sideModel(match.b);
  const probability = adjustedProbability(match, a, b);
  for (const [side, model] of [["a", a], ["b", b]]) {
    for (const key of ["score", "roleAttackBase", "roleShieldBase", "protectedFirepower", "shieldCoverage", "exposurePenalty", "deathPowerLoss", "deathPowerLossDiff", "predictedDeathPowerLoss", "t8PlusPower", "t7BruteShieldPower", "t8BruteFirepowerPower", "nonBruteHighTierFirepowerPower", "nonBruteFireBuffPower"]) {
      if (!Number.isFinite(model[key])) bad.push(match.slot + ":" + side + ":" + key + "=" + model[key]);
    }
  }
  if (!Number.isFinite(probability) || probability < 0 || probability > 1) bad.push(match.slot + ":probability=" + probability);
  const aPreBattle = preBattleEstimate(match.a, a, b, probability);
  const bPreBattle = preBattleEstimate(match.b, b, a, 1 - probability);
  attachPowerLossRatios(aPreBattle, bPreBattle);
  for (const [side, estimate] of [["a", aPreBattle], ["b", bPreBattle]]) {
    for (const key of ["estimatedPowerLoss", "maxPowerLoss", "low", "high", "estimatedDeaths"]) {
      if (!Number.isFinite(estimate[key])) bad.push(match.slot + ":" + side + ":preBattle:" + key + "=" + estimate[key]);
    }
    if (estimate.high > estimate.maxPowerLoss) bad.push(match.slot + ":" + side + ":preBattle high exceeds max");
    if (estimate.low > estimate.high) bad.push(match.slot + ":" + side + ":preBattle low exceeds high");
  }
  rows.push({
    dataset: match.dataset,
    slot: match.slot,
    actual: match.actualWinner,
    predicted: predictedWinner(match, probability),
    probability: Number(probability.toFixed(4)),
    aScore: Math.round(a.score),
    bScore: Math.round(b.score),
    aShield: Math.round(a.shieldSoldiers),
    bShield: Math.round(b.shieldSoldiers),
    aFire: Math.round(a.firepowerSoldiers),
    bFire: Math.round(b.firepowerSoldiers),
    aDeathPower: Math.round(a.deathPowerLoss),
    bDeathPower: Math.round(b.deathPowerLoss),
    aPredictedDeathPower: Math.round(a.predictedDeathPowerLoss),
    bPredictedDeathPower: Math.round(b.predictedDeathPowerLoss),
    aT8Plus: Math.round(a.t8PlusPower),
    bT8Plus: Math.round(b.t8PlusPower),
    aT7BruteShield: Math.round(a.t7BruteShieldPower),
    bT7BruteShield: Math.round(b.t7BruteShieldPower),
    aPowerDeltaRange: "-" + Math.round(aPreBattle.low) + "..-" + Math.round(aPreBattle.high),
    bPowerDeltaRange: "-" + Math.round(bPreBattle.low) + "..-" + Math.round(bPreBattle.high),
  });
}
console.log(JSON.stringify({ matches: matches.length, bad, rows }, null, 2));
if (bad.length) throw new Error("Role model validation failed");
`;

eval(source);
