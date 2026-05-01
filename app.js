const FAMILY_LABELS = {
  infantry: "蛮兵",
  brute: "蛮兵",
  cavalry: "騎兵",
  ranged: "射兵",
  beast: "巨獣",
};

const FAMILY_ORDER = ["infantry", "cavalry", "ranged", "beast"];
const NAME_OVERRIDES = {
  "1:a": "A1 Ratnik",
  "1:b": "B1 준준",
  "2:a": "A2 maldw",
  "2:b": "B2 Altriga",
  "3:a": "A3 돌돌",
  "3:b": "B3 킬방원",
};

const matchTemplate = document.querySelector("#match-template");
const fighterTemplate = document.querySelector("#fighter-template");
const matchesEl = document.querySelector("#matches");

Object.assign(NAME_OVERRIDES, {
  "4:a": "Repeat A1 Ratnik",
  "4:b": "Repeat B1",
  "5:a": "Repeat A2 maldw",
  "5:b": "Repeat B2 Altriga",
  "6:a": "Repeat A3",
  "6:b": "Repeat B3",
});

let battleData = null;
let unitReference = null;
let repeatData = null;
let beastBuffRules = null;
let lightweightRepeatData = null;
let repeatCalibration = { bySlot: new Map(), defaultNoise: 0.012 };
let unitStats = new Map();

function $(selector) {
  return document.querySelector(selector);
}

function formatNumber(value) {
  return Math.round(Number(value) || 0).toLocaleString("ja-JP");
}

function formatPercent(value) {
  return `${((Number(value) || 0) * 100).toFixed(1)}%`;
}

function getControl(id) {
  return Number($(`#${id}`).value);
}

function normalizeType(type) {
  return type === "brute" ? "infantry" : type;
}

function rowList(side) {
  return side.unitBreakdown || side.unitBreakdownPartial || [];
}

function displayName(match, sideKey) {
  return NAME_OVERRIDES[`${match.slot}:${sideKey}`] || match[sideKey].name || `${sideKey.toUpperCase()}${match.slot}`;
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeSideFromBase(baseSide, currentSide) {
  const inherited = cloneData(baseSide || {});
  const current = cloneData(currentSide || {});
  return {
    ...inherited,
    ...current,
    warriorStatusBuffs: current.warriorStatusBuffs || inherited.warriorStatusBuffs,
    dinosaurs: current.dinosaurs || inherited.dinosaurs,
    unitBreakdown: current.unitBreakdown || inherited.unitBreakdown,
    unitBreakdownPartial: current.unitBreakdownPartial || inherited.unitBreakdownPartial,
  };
}

function resolveMatches(matches) {
  const bySlot = new Map((matches || []).map((match) => [match.slot, match]));
  return (matches || []).map((match) => {
    if (!match.sameSetupAsSlot) return match;
    const base = bySlot.get(match.sameSetupAsSlot);
    if (!base) return match;
    return {
      ...cloneData(base),
      ...cloneData(match),
      a: mergeSideFromBase(base.a, match.a),
      b: mergeSideFromBase(base.b, match.b),
      inheritedFrom: base.slot,
    };
  });
}

function buildUnitStats(reference) {
  unitStats = new Map();
  for (const unit of reference.units || []) {
    unitStats.set(`${normalizeType(unit.family)}:${unit.tier}`, unit.stats);
  }
}

function getUnitStat(type, tier) {
  const stats = unitStats.get(`${normalizeType(type)}:${tier}`);
  if (stats) return stats;
  const fallbackPower = Math.max(1, tier || 1);
  return {
    power: fallbackPower,
    attack: fallbackPower * 7,
    defense: fallbackPower * 5,
    hp: fallbackPower * 3,
    speed: 8,
  };
}

function normalizeBeastName(name) {
  return String(name || "").replace(/\s+/g, "").toLowerCase();
}

function findBeastRule(dino) {
  if (!beastBuffRules) return null;
  const name = normalizeBeastName(dino.name);
  return (beastBuffRules.rules || []).find((rule) => {
    return (rule.aliases || []).some((alias) => name.includes(normalizeBeastName(alias)));
  });
}

function statKeyForFamily(family, stat) {
  return `${family}${stat === "attack" ? "AttackPercent" : "DefensePercent"}`;
}

function inferDinoFamilyStats(dino, rule) {
  const family = rule.targetFamily;
  const combat = dino.combatStats || {};
  const directAttack = Number(combat[statKeyForFamily(family, "attack")]);
  const directDefense = Number(combat[statKeyForFamily(family, "defense")]);
  if (Number.isFinite(directAttack) && Number.isFinite(directDefense)) {
    return { family, attackPercent: directAttack, defensePercent: directDefense, source: "visible-combat" };
  }

  const anchor = rule.anchor || {};
  const levelGrowth = rule.levelGrowth || {};
  const starGrowth = rule.starGrowth || {};
  const attackPerLevel = Number(levelGrowth.attackPercentPerLevel);
  const defensePerLevel = Number(levelGrowth.defensePercentPerLevel);
  const attackPerStar = Number(starGrowth.attackPercentPerStar) || 0;
  const defensePerStar = Number(starGrowth.defensePercentPerStar) || 0;
  const anchorAttack = Number(anchor.attackPercent);
  const anchorDefense = Number(anchor.defensePercent);
  if (
    !Number.isFinite(anchorAttack) ||
    !Number.isFinite(anchorDefense) ||
    !Number.isFinite(attackPerLevel) ||
    !Number.isFinite(defensePerLevel)
  ) {
    return null;
  }

  const levelDelta = (Number(dino.level) || 0) - (Number(anchor.level) || 0);
  const starDelta = (Number(dino.stars) || 0) - (Number(anchor.stars) || 0);
  return {
    family,
    attackPercent: anchorAttack + levelDelta * attackPerLevel + starDelta * attackPerStar,
    defensePercent: anchorDefense + levelDelta * defensePerLevel + starDelta * defensePerStar,
    source: "estimated-level-star",
  };
}

function inferWarriorStatusBuffs(side) {
  const inferred = {};
  for (const dino of side.dinosaurs || []) {
    const rule = findBeastRule(dino);
    if (!rule) continue;
    const stats = inferDinoFamilyStats(dino, rule);
    if (!stats) continue;
    const current = inferred[stats.family] || {};
    inferred[stats.family] = {
      ...current,
      attackPercent: Math.max(Number(current.attackPercent) || 0, stats.attackPercent),
      defensePercent: Math.max(Number(current.defensePercent) || 0, stats.defensePercent),
      inferredFrom: stats.source,
    };
  }
  return inferred;
}

function getBuff(side, type) {
  const buffs = side.warriorStatusBuffs || side.estimatedWarriorStatusBuffs || inferWarriorStatusBuffs(side);
  const family = type === "infantry" ? "brute" : type;
  return buffs[family] || {};
}

function buffMultipliers(side, type) {
  const buff = getBuff(side, type);
  const attack = 1 + (Number(buff.attackPercent) || 0) / 100;
  const defense = 1 + (Number(buff.defensePercent) || 0) / 100;
  const hp = 1 + (Number(buff.hpPercent) || 0) / 100;
  const damage = 1 + (Number(buff.damagePercent) || 0) / 100;
  return { attack, defense, hp, damage };
}

function dinosaurScore(side) {
  return (side.dinosaurs || []).reduce((sum, dino) => {
    const visible = dino.visibleCombat || {};
    const combat = dino.combatStats || {};
    const crossed = Number(visible.crossedSwords) || 0;
    const claw = Number(visible.claw) || 0;
    const levelStars = (Number(dino.level) || 0) * Math.max(1, Number(dino.stars) || 1);
    const limit = Number(combat.warriorLimit) || 0;
    return sum + crossed + claw * 220 + levelStars * 18 + limit * 0.04;
  }, 0);
}

function summarizeRows(rows) {
  const byType = new Map();
  const totals = { soldiers: 0, kills: 0, deaths: 0, wounded: 0, survived: 0 };
  for (const row of rows) {
    const type = normalizeType(row.type);
    const current = byType.get(type) || { soldiers: 0, kills: 0, deaths: 0, survived: 0 };
    for (const key of Object.keys(totals)) totals[key] += Number(row[key]) || 0;
    current.soldiers += Number(row.soldiers) || 0;
    current.kills += Number(row.kills) || 0;
    current.deaths += Number(row.deaths) || 0;
    current.survived += Number(row.survived) || 0;
    byType.set(type, current);
  }
  return { byType, totals };
}

function safeDivide(value, total) {
  return total ? value / total : 0;
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function standardDeviation(values) {
  if (values.length < 2) return 0;
  const avg = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - avg) ** 2)));
}

function sideRepeatMetrics(side, opponent) {
  const soldiers = Number(side.soldiers) || 0;
  const opponentSoldiers = Number(opponent.soldiers) || 0;
  const powerLoss = Math.abs(Number(side.displayPowerDelta ?? side.powerDelta) || 0);
  return {
    deathRate: safeDivide(Number(side.deaths) || 0, soldiers),
    survivalRate: safeDivide(Number(side.survived) || 0, soldiers),
    killRate: safeDivide(Number(side.kills) || 0, opponentSoldiers),
    powerLossPerSoldier: safeDivide(powerLoss, soldiers),
  };
}

function collectRepeatMatches(data) {
  const matches = [...(data.matches || [])];
  for (const set of data.sets || []) {
    for (const match of set.matches || []) {
      matches.push({
        slot: match.slot,
        actualWinner: match.actualWinner === "left" ? "a" : match.actualWinner === "right" ? "b" : match.actualWinner,
        a: match.left,
        b: match.right,
      });
    }
  }
  return matches;
}

function buildRepeatCalibration(...datasets) {
  const groups = new Map();
  for (const match of datasets.flatMap((data) => collectRepeatMatches(data || {}))) {
    const a = sideRepeatMetrics(match.a || {}, match.b || {});
    const b = sideRepeatMetrics(match.b || {}, match.a || {});
    const rows = groups.get(match.slot) || [];
    rows.push({
      deathRate: a.deathRate - b.deathRate,
      survivalRate: a.survivalRate - b.survivalRate,
      killRate: a.killRate - b.killRate,
      powerLossPerSoldier: a.powerLossPerSoldier - b.powerLossPerSoldier,
    });
    groups.set(match.slot, rows);
  }

  const bySlot = new Map();
  const noises = [];
  for (const [slot, rows] of groups.entries()) {
    const sd = {
      deathRate: standardDeviation(rows.map((row) => row.deathRate)),
      survivalRate: standardDeviation(rows.map((row) => row.survivalRate)),
      killRate: standardDeviation(rows.map((row) => row.killRate)),
      powerLossPerSoldier: standardDeviation(rows.map((row) => row.powerLossPerSoldier)),
    };
    const probabilityNoise = Math.min(
      0.08,
      Math.max(0.012, 0.008 + sd.deathRate * 0.55 + sd.killRate * 0.22 + sd.powerLossPerSoldier * 0.012),
    );
    const calibration = { samples: rows.length, sd, probabilityNoise };
    bySlot.set(slot, calibration);
    noises.push(probabilityNoise);
  }

  return { bySlot, defaultNoise: mean(noises) || 0.012 };
}

function repeatSlotKey(match) {
  if (typeof match.slot === "string" && match.slot.includes("B")) return match.slot;
  const slot = Number(match.sameSetupAsSlot || match.slot);
  return slot === 1 ? "A1B1" : slot === 2 ? "A2B2" : slot === 3 ? "A3B3" : String(match.slot);
}

function calibratedNoiseForMatch(match) {
  const calibration = repeatCalibration.bySlot.get(repeatSlotKey(match));
  return calibration ? calibration.probabilityNoise : repeatCalibration.defaultNoise;
}

function sideModel(side) {
  const rows = rowList(side);
  let attackBase = 0;
  let defenseBase = 0;
  let rawPower = 0;

  for (const row of rows) {
    const type = normalizeType(row.type);
    const stats = getUnitStat(type, row.tier);
    const buffs = buffMultipliers(side, type);
    const soldiers = Number(row.soldiers) || 0;
    const attackRole = type === "ranged" ? 1.12 : type === "cavalry" ? 1.08 : type === "beast" ? 1.04 : 1;
    const frontRole = type === "infantry" ? 1.22 : type === "cavalry" ? 1.04 : type === "beast" ? 1.02 : 0.88;
    const unitAttack = soldiers * stats.attack * buffs.attack * buffs.damage * attackRole;
    const unitDefense = soldiers * (stats.defense + stats.hp * 1.8) * buffs.defense * buffs.hp * frontRole;
    attackBase += unitAttack;
    defenseBase += unitDefense;
    rawPower += soldiers * (Number(stats.power) || 1);
  }

  const dinoWeight = getControl("dino-weight") / 100;
  const casualtyWeight = getControl("casualty-weight") / 100;
  const triggerBonus = $("#trigger-skills").checked ? 1.035 : 1;
  const dino = dinosaurScore(side) * dinoWeight;
  const killEfficiency = side.soldiers ? side.kills / side.soldiers : 0;
  const lossRate = side.soldiers ? side.deaths / side.soldiers : 0;
  const observed = Math.max(0.35, 1 + killEfficiency * 0.22 - lossRate * 0.28 * casualtyWeight);
  const score = (Math.sqrt(Math.max(1, attackBase) * Math.max(1, defenseBase)) / 1000 + rawPower * 18 + dino * 26) * observed * triggerBonus;

  return {
    attackBase,
    defenseBase,
    rawPower,
    dino,
    killEfficiency,
    lossRate,
    observed,
    score,
    rowSummary: summarizeRows(rows),
  };
}

function duelProbability(a, b) {
  const variance = Math.max(0.05, getControl("variance") / 100);
  const ratio = Math.log(Math.max(1, a.score) / Math.max(1, b.score));
  return Math.min(0.985, Math.max(0.015, 1 / (1 + Math.exp(-ratio / variance))));
}

function survivalWinner(match) {
  const aSurvived = Number(match.a.survived) || 0;
  const bSurvived = Number(match.b.survived) || 0;
  if (aSurvived === 0 && bSurvived > 0) return "b";
  if (bSurvived === 0 && aSurvived > 0) return "a";
  return null;
}

function adjustedProbability(match, aModel, bModel) {
  const survival = survivalWinner(match);
  if (survival === "a") return 0.985;
  if (survival === "b") return 0.015;
  return duelProbability(aModel, bModel);
}

function predictedWinner(match, probability) {
  return survivalWinner(match) || (probability >= 0.5 ? "a" : "b");
}

function randomNormal() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function runSeries(probabilities, iterations, matches = []) {
  const result = { aWins: 0, patterns: { "A 3-0": 0, "A 2-1": 0, "B 3-0": 0, "B 2-1": 0 }, singleWins: [0, 0, 0] };
  for (let i = 0; i < iterations; i += 1) {
    let aScore = 0;
    let bScore = 0;
    probabilities.forEach((probability, index) => {
      const noise = matches[index] ? calibratedNoiseForMatch(matches[index]) : repeatCalibration.defaultNoise;
      const noisy = Math.min(0.99, Math.max(0.01, probability + randomNormal() * noise));
      if (Math.random() < noisy) {
        aScore += 1;
        result.singleWins[index] += 1;
      } else {
        bScore += 1;
      }
    });
    if (aScore > bScore) {
      result.aWins += 1;
      result.patterns[aScore === 3 ? "A 3-0" : "A 2-1"] += 1;
    } else {
      result.patterns[bScore === 3 ? "B 3-0" : "B 2-1"] += 1;
    }
  }
  return result;
}

function setText(selector, value) {
  const el = typeof selector === "string" ? $(selector) : selector;
  if (el) el.textContent = value;
}

function renderFighter(container, match, sideKey, model) {
  const side = match[sideKey];
  const node = fighterTemplate.content.cloneNode(true);
  setText(node.querySelector(".side-label"), sideKey === "a" ? "A側" : "B側");
  setText(node.querySelector(".fighter-name"), displayName(match, sideKey));
  setText(node.querySelector(".score"), formatNumber(model.score));
  setText(node.querySelector(".soldiers"), formatNumber(side.soldiers));
  setText(node.querySelector(".kills"), formatNumber(side.kills));
  setText(node.querySelector(".deaths"), formatNumber(side.deaths));
  setText(node.querySelector(".survived"), formatNumber(side.survived));
  setText(node.querySelector(".attack-score"), formatNumber(model.attackBase / 1000));
  setText(node.querySelector(".defense-score"), formatNumber(model.defenseBase / 1000));
  setText(node.querySelector(".dino-score"), formatNumber(model.dino));
  setText(node.querySelector(".loss-rate"), formatPercent(model.lossRate));

  const bars = node.querySelector(".unit-bars");
  const maxSoldiers = Math.max(...Array.from(model.rowSummary.byType.values()).map((value) => value.soldiers), 1);
  for (const type of FAMILY_ORDER) {
    const data = model.rowSummary.byType.get(type);
    if (!data) continue;
    const item = document.createElement("div");
    item.className = "unit-bar";
    item.innerHTML = `
      <span>${FAMILY_LABELS[type]}</span>
      <div class="bar-track"><i class="bar-${type}" style="width:${Math.max(3, (data.soldiers / maxSoldiers) * 100)}%"></i></div>
      <strong>${formatNumber(data.soldiers)}</strong>
    `;
    bars.append(item);
  }
  container.append(node);
}

function predictionReason(aModel, bModel) {
  const attackGap = aModel.attackBase / Math.max(1, bModel.attackBase);
  const defenseGap = aModel.defenseBase / Math.max(1, bModel.defenseBase);
  const dinoGap = aModel.dino - bModel.dino;
  const parts = [];
  parts.push(attackGap >= 1 ? `A攻撃 ${attackGap.toFixed(2)}倍` : `B攻撃 ${(1 / attackGap).toFixed(2)}倍`);
  parts.push(defenseGap >= 1 ? `A耐久 ${defenseGap.toFixed(2)}倍` : `B耐久 ${(1 / defenseGap).toFixed(2)}倍`);
  if (Math.abs(dinoGap) > 500) parts.push(dinoGap > 0 ? "A恐竜優勢" : "B恐竜優勢");
  return parts.join(" / ");
}

function predictionReasonForMatch(match, aModel, bModel) {
  const survival = survivalWinner(match);
  if (survival === "a") return "B側の生存が0のため、A側を優先判定";
  if (survival === "b") return "A側の生存が0のため、B側を優先判定";
  const calibration = repeatCalibration.bySlot.get(repeatSlotKey(match));
  const repeatNote = calibration ? ` / repeat noise ${formatPercent(calibration.probabilityNoise)}` : "";
  return `${predictionReason(aModel, bModel)}${repeatNote}`;
}

function render() {
  if (!battleData || !unitReference) return;
  matchesEl.innerHTML = "";
  const iterations = getControl("iterations");
  const probabilities = [];
  const perMatchModels = [];

  battleData.matches.forEach((match) => {
    const aModel = sideModel(match.a);
    const bModel = sideModel(match.b);
    const probability = adjustedProbability(match, aModel, bModel);
    probabilities.push(probability);
    perMatchModels.push({ aModel, bModel, probability });
  });

  const series = runSeries(probabilities, iterations, battleData.matches);
  const aSeries = series.aWins / iterations;
  const bSeries = 1 - aSeries;
  const patterns = Object.entries(series.patterns).sort((a, b) => b[1] - a[1]);
  const hits = battleData.matches.filter((match, index) => {
    const predicted = predictedWinner(match, probabilities[index]);
    return predicted === match.actualWinner;
  }).length;

  setText("#iterations-value", iterations.toLocaleString("ja-JP"));
  setText("#variance-value", getControl("variance").toString());
  setText("#casualty-value", `${getControl("casualty-weight")}%`);
  setText("#dino-value", `${getControl("dino-weight")}%`);
  setText("#team-a-series", formatPercent(aSeries));
  setText("#team-b-series", formatPercent(bSeries));
  setText("#team-a-pattern", `単戦平均: ${formatPercent(probabilities.reduce((a, b) => a + b, 0) / probabilities.length)}`);
  setText("#team-b-pattern", `単戦平均: ${formatPercent(1 - probabilities.reduce((a, b) => a + b, 0) / probabilities.length)}`);
  $("#team-a-meter").style.width = `${aSeries * 100}%`;
  $("#team-b-meter").style.width = `${bSeries * 100}%`;
  setText("#recommended-side", aSeries >= bSeries ? "A側" : "B側");
  setText("#edge-rate", formatPercent(Math.abs(aSeries - bSeries)));
  setText("#model-accuracy", `${hits}/${battleData.matches.length}`);
  setText("#series-pattern", `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`);
  setText("#confidence", Math.abs(aSeries - bSeries) > 0.2 ? "差は大きめ" : "接戦寄り");
  setText("#data-status", `${battleData.matches.length}戦`);
  setText("#data-note", "battle-01.json と unit-reference.json");

  battleData.matches.forEach((match, index) => {
    const node = matchTemplate.content.cloneNode(true);
    const { aModel, bModel, probability } = perMatchModels[index];
    const predicted = predictedWinner(match, probability);
    setText(node.querySelector(".match-label"), `MATCH ${match.slot}`);
    setText(node.querySelector(".match-title"), `${displayName(match, "a")} vs ${displayName(match, "b")}`);
    setText(node.querySelector(".match-winrate"), `A ${formatPercent(probability)}`);
    renderFighter(node.querySelector(".fighter-a"), match, "a", aModel);
    renderFighter(node.querySelector(".fighter-b"), match, "b", bModel);
    setText(node.querySelector(".actual-winner"), match.actualWinner === "a" ? "A側" : "B側");
    const check = node.querySelector(".prediction-check");
    const isHit = predicted === match.actualWinner;
    check.classList.add(isHit ? "prediction-hit" : "prediction-miss");
    setText(check, isHit ? `一致 (${predicted.toUpperCase()}側)` : `不一致: 予測は${predicted.toUpperCase()}側`);
    setText(node.querySelector(".reason"), predictionReasonForMatch(match, aModel, bModel));
    matchesEl.append(node);
  });
}

function renderResolved() {
  if (!battleData || !unitReference) return;
  matchesEl.innerHTML = "";
  const iterations = getControl("iterations");
  const matches = resolveMatches(battleData.matches);
  const primaryMatches = matches.filter((match) => !match.sameSetupAsSlot);
  const probabilities = [];
  const primaryProbabilities = [];
  const perMatchModels = [];

  matches.forEach((match) => {
    const aModel = sideModel(match.a);
    const bModel = sideModel(match.b);
    const probability = adjustedProbability(match, aModel, bModel);
    probabilities.push(probability);
    if (!match.sameSetupAsSlot) primaryProbabilities.push(probability);
    perMatchModels.push({ aModel, bModel, probability });
  });

  const seriesProbabilities = primaryProbabilities.length ? primaryProbabilities : probabilities;
  const primaryAverage = seriesProbabilities.reduce((a, b) => a + b, 0) / seriesProbabilities.length;
  const series = runSeries(seriesProbabilities, iterations, primaryMatches);
  const aSeries = series.aWins / iterations;
  const bSeries = 1 - aSeries;
  const patterns = Object.entries(series.patterns).sort((a, b) => b[1] - a[1]);
  const hits = matches.filter((match, index) => {
    const predicted = predictedWinner(match, probabilities[index]);
    return predicted === match.actualWinner;
  }).length;

  setText("#iterations-value", iterations.toLocaleString("ja-JP"));
  setText("#variance-value", getControl("variance").toString());
  setText("#casualty-value", `${getControl("casualty-weight")}%`);
  setText("#dino-value", `${getControl("dino-weight")}%`);
  setText("#team-a-series", formatPercent(aSeries));
  setText("#team-b-series", formatPercent(bSeries));
  setText("#team-a-pattern", `average ${formatPercent(primaryAverage)}`);
  setText("#team-b-pattern", `average ${formatPercent(1 - primaryAverage)}`);
  $("#team-a-meter").style.width = `${aSeries * 100}%`;
  $("#team-b-meter").style.width = `${bSeries * 100}%`;
  setText("#recommended-side", aSeries >= bSeries ? "A" : "B");
  setText("#edge-rate", formatPercent(Math.abs(aSeries - bSeries)));
  setText("#model-accuracy", `${hits}/${matches.length}`);
  setText("#series-pattern", `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`);
  setText("#confidence", Math.abs(aSeries - bSeries) > 0.2 ? "clear edge" : "close");
  setText("#data-status", `${matches.length} samples / ${primaryMatches.length} primary`);
  setText("#data-note", `battle-01.json + unit-reference.json + ${repeatCalibration.bySlot.size} repeat slots`);

  matches.forEach((match, index) => {
    const node = matchTemplate.content.cloneNode(true);
    const { aModel, bModel, probability } = perMatchModels[index];
    const predicted = predictedWinner(match, probability);
    const repeatLabel = match.sameSetupAsSlot ? ` / repeat of ${match.sameSetupAsSlot}` : "";
    setText(node.querySelector(".match-label"), `MATCH ${match.slot}${repeatLabel}`);
    setText(node.querySelector(".match-title"), `${displayName(match, "a")} vs ${displayName(match, "b")}`);
    setText(node.querySelector(".match-winrate"), `A ${formatPercent(probability)}`);
    renderFighter(node.querySelector(".fighter-a"), match, "a", aModel);
    renderFighter(node.querySelector(".fighter-b"), match, "b", bModel);
    setText(node.querySelector(".actual-winner"), match.actualWinner === "a" ? "A" : "B");
    const check = node.querySelector(".prediction-check");
    const isHit = predicted === match.actualWinner;
    check.classList.add(isHit ? "prediction-hit" : "prediction-miss");
    setText(check, isHit ? `hit (${predicted.toUpperCase()})` : `miss: predicted ${predicted.toUpperCase()}`);
    setText(node.querySelector(".reason"), predictionReasonForMatch(match, aModel, bModel));
    matchesEl.append(node);
  });
}

async function loadData() {
  try {
    const [battleResponse, unitResponse, repeatResponse, beastRulesResponse, lightweightRepeatResponse] = await Promise.all([
      fetch("./samples/battle-01.json"),
      fetch("./samples/unit-reference.json"),
      fetch("./samples/repeat-results-2026-04-30.json"),
      fetch("./samples/beast-buff-rules.json"),
      fetch("./samples/lightweight-repeats-2026-05-01.json"),
    ]);
    battleData = await battleResponse.json();
    unitReference = await unitResponse.json();
    repeatData = await repeatResponse.json();
    beastBuffRules = await beastRulesResponse.json();
    lightweightRepeatData = await lightweightRepeatResponse.json();
    repeatCalibration = buildRepeatCalibration(repeatData, lightweightRepeatData);
    buildUnitStats(unitReference);
    renderResolved();
  } catch (error) {
    setText("#data-status", "未読込");
    setText("#data-note", "ローカルサーバー経由で開いてください");
    matchesEl.innerHTML = `<article class="match-card"><h2>データを読み込めませんでした</h2><p class="lead">この画面は samples のJSONを読み込みます。フォルダでローカルサーバーを起動してから開くと動きます。</p></article>`;
  }
}

["iterations", "variance", "casualty-weight", "dino-weight", "trigger-skills"].forEach((id) => {
  $(`#${id}`).addEventListener("input", renderResolved);
  $(`#${id}`).addEventListener("change", renderResolved);
});

loadData();
